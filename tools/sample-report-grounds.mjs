#!/usr/bin/env node
// node tools/sample-report-grounds.mjs            says whether the grounds /sample-report draws are the product's, today
// node tools/sample-report-grounds.mjs --write    draws them again and writes sample-report.css
// node tools/sample-report-grounds.mjs --check    the same comparison, for the before-merging list and for CI
//
// THE GROUND BEHIND A SAMPLE REPORT IS THE PRODUCT'S OWN, DRAWN BY THE PRODUCT'S OWN CODE (2026-12-03; founder: "Use
// some of the new effects on background"). Since webapp #1879 to #1899 a brand picks the ground behind its quiz and
// behind its results page: Plain, Lit, Gradient, Soft or Glass (the Background control on the results editor's Style
// tab), each drawn from the brand's own page colour, text colour and highlight, with an optional tint. The three
// brands on /sample-report each pick one: `data-ground` on the report's frame, and `data-ground-tint` where the
// brand chose a tint.
//
// Nothing about a ground is typed here. This tool imports the workspace's apps/webapp/lib/theme/background-wash.ts
// and calls it with the three colours on the frame (--rp-paper, --rp-text, --rp-accent): the layers, their sizes
// and positions (the lights are held to the top 1000px of a tall report), and the opacity a card takes on a ground
// that is not plain. The light edge a card gets is read from lib/theme/css-vars.ts, where the product decides it.
// What comes back is written between the grounds markers in sample-report.css, one rule a brand.
//
// With no workspace to read (CI, or a checkout on its own) the product cannot be asked, and the tool says so: it
// then holds the page and the sheet to each other only (every frame that names a ground has a rule, every rule has
// a frame, and the rule was drawn for the ground and the colours the frame carries today), which is what stops a
// colour being changed on the page while yesterday's ground stays behind it.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { findWorkspace } from './workspace.mjs';
import { BITMAP, seamless } from './grain.mjs';

const SITE = join(dirname(fileURLToPath(import.meta.url)), '..');
const PAGE = join(SITE, 'sample-report.html'), SHEET = join(SITE, 'sample-report.css');
const START = '/* grounds:start', END = '/* grounds:end */';
const write = process.argv.includes('--write');
const GROUNDS = ['lit', 'gradient', 'soft', 'glass'];

/* ---- what the page asks for ------------------------------------------------ */
const html = readFileSync(PAGE, 'utf8');
const frames = [];
for (const m of html.matchAll(/<div class="report-split" id="ex-([a-z]+)"[^>]*>[\s\S]*?<div class="report-frame"([^>]*)>/g)) {
  const attrs = m[2], attr = n => (new RegExp('\\b' + n + '="([^"]*)"').exec(attrs) || [])[1] || null;
  const style = attr('style') || '', v = n => (new RegExp('(?:^|;)\\s*' + n + ':\\s*([^;]+)').exec(style) || [])[1] || null;
  frames.push({ who: m[1], ground: attr('data-ground'), tint: attr('data-ground-tint'), colors: { background: v('--rp-paper'), text: v('--rp-text'), accent: v('--rp-accent') } });
}
if (frames.length !== 3) { console.log('NOT MEASURED: the page has ' + frames.length + ' report frames, not three: this tool no longer reads it'); process.exit(2); }
const HEX = /^#[0-9a-fA-F]{6}$/;
const asked = frames.filter(f => f.ground && f.ground !== 'plain');
for (const f of asked) {
  if (!GROUNDS.includes(f.ground)) { console.log('REFUSED: ' + f.who + ' asks for the ground "' + f.ground + '", which the product does not have (' + GROUNDS.join(', ') + ')'); process.exit(1); }
  for (const [k, c] of Object.entries(f.colors)) if (!HEX.test(c || '')) { console.log('REFUSED: ' + f.who + '\'s ' + k + ' colour is ' + JSON.stringify(c) + ': the product draws a ground from three six-figure hex colours'); process.exit(1); }
  if (f.tint && !HEX.test(f.tint)) { console.log('REFUSED: ' + f.who + '\'s tint is ' + JSON.stringify(f.tint)); process.exit(1); }
}
/** what a rule was drawn from, written into the rule so the sheet can be held to the page with no product at hand */
const from = f => f.ground + ' ' + [f.colors.background, f.colors.text, f.colors.accent].join(' ').toUpperCase() + (f.tint ? ' tint ' + f.tint.toUpperCase() : '');

/* ---- what the sheet holds ---------------------------------------------------- */
const css = readFileSync(SHEET, 'utf8');
const a = css.indexOf(START), b = css.indexOf(END);
if (a < 0 || b < a) { console.log('NOT MEASURED: sample-report.css has no grounds markers'); process.exit(2); }
const block = css.slice(a, b + END.length);
const held = new Map([...block.matchAll(/\/\* ([a-z]+): ([^*]+?) \*\/\n(#ex-[a-z]+ \.report-frame\{[^\n]*\})/g)].map(m => [m[1], { from: m[2], rule: m[3] }]));

/* ---- what the product draws ---------------------------------------------------- */
async function product() {
  const ws = findWorkspace(SITE);
  if (!ws) return { no: 'no Blend-OS workspace is reachable from here' };
  const WEBAPP = join(ws, 'apps/webapp'), WASH = join(WEBAPP, 'lib/theme/background-wash.ts'), VARS = join(WEBAPP, 'lib/theme/css-vars.ts');
  if (!existsSync(WASH) || !existsSync(VARS)) return { no: 'the workspace has no lib/theme/background-wash.ts' };
  const mod = await import('node:module');
  if (typeof mod.registerHooks !== 'function') return { no: 'this node (' + process.version + ') cannot load the product\'s TypeScript: 22.15 or later can' };
  /* the product's own import alias, and nothing else */
  mod.registerHooks({ resolve(spec, ctx, next) {
    if (!spec.startsWith('@/')) return next(spec, ctx);
    const p = join(WEBAPP, spec.slice(2));
    return next(pathToFileURL(existsSync(p + '.ts') ? p + '.ts' : existsSync(p + '.tsx') ? p + '.tsx' : join(p, 'index.ts')).href, ctx);
  } });
  const warn = process.emitWarning; process.emitWarning = () => {};
  let m, dark;
  try { m = await import(pathToFileURL(WASH).href); dark = (await import(pathToFileURL(join(WEBAPP, 'lib/theme/derive-palette.ts')).href)).isDarkGround; }
  catch (e) { return { no: 'the product\'s background-wash.ts did not load (' + String(e.message).split('\n')[0].slice(0, 120) + ')' }; }
  finally { process.emitWarning = warn; }
  if (typeof m.washFor !== 'function' || typeof m.washGeometry !== 'function' || typeof m.TRANSLUCENT_CARD_ALPHA !== 'number' || typeof dark !== 'function') return { no: 'background-wash.ts no longer exports washFor, washGeometry and TRANSLUCENT_CARD_ALPHA' };
  /* the edge a card takes on a ground: the product's own two values, from the line that decides them */
  const edge = /"--quiz-input-edge":\s*isDarkGround\(theme\.colors\.background\)\s*\?\s*"([\d ./]+)"\s*:\s*"([\d ./]+)"/.exec(readFileSync(VARS, 'utf8'));
  if (!edge) return { no: 'css-vars.ts no longer decides --quiz-input-edge the way this tool reads it' };
  /* a probe that cannot tell two grounds apart is a broken probe */
  const probe = { background: '#101010', text: '#FAFAFA', accent: '#C08040' };
  const seen = new Set(GROUNDS.map(g => m.washFor(g, probe)));
  if (seen.size !== GROUNDS.length || seen.has(null) || m.washFor('plain', probe) !== null) return { no: 'the product\'s washFor does not draw four different grounds and no plain one' };
  return { draw(f) {
    const drawn = m.washFor(f.ground, f.colors, f.tint || null), g = m.washGeometry(f.ground, f.colors, f.tint || null);
    if (!drawn || !g) return null;
    /* a lit ground's grain goes out as a bitmap: a report here is drawn at 0.725 or a half, and the product's SVG tile
       shows a line between its repeats in Safari once it is scaled (tools/grain.mjs). From the root: the value is a
       custom property, and where an address inside one is resolved from is not something to lean on. */
    const { image, size } = seamless(drawn, g.size, '/' + BITMAP);
    return '#ex-' + f.who + ' .report-frame{--rp-wash:' + image + ';--rp-wash-size:' + size + ';--rp-wash-repeat:' + g.repeat + ';--rp-wash-position:' + g.position
      + ';--rp-edge:rgb(' + (dark(f.colors.background) ? edge[1] : edge[2]) + ');--rp-card-alpha:' + Math.round(m.TRANSLUCENT_CARD_ALPHA * 100) + '%}';
  } };
}

const p = await product();
let bad = 0;
const say = (ok, line) => { if (!ok) bad++; console.log((ok ? '  ok   ' : '  FAIL ') + line); };

/* the page and the sheet, held to each other: this part needs nothing but the two files */
for (const f of asked) {
  const h = held.get(f.who);
  if (!h) say(write, f.who + ' asks for ' + f.ground + (write ? ': to be drawn' : ' and the sheet has no rule for it'));
  else if (h.from !== from(f)) say(write, f.who + '\'s rule was drawn for "' + h.from + '" and the frame now carries "' + from(f) + '"');
  else say(true, f.who + ': ' + from(f));
}
for (const who of held.keys()) if (!asked.some(f => f.who === who)) say(write, 'the sheet holds a ground for ' + who + ', whose frame asks for none');

if (p.no) {
  console.log('NOT MEASURED against the product: ' + p.no + '. The page and the sheet agree with each other' + (bad ? ', except as said above' : '') + '; whether the product still draws these grounds was not asked.');
  if (write) { console.log('nothing written: a ground is the product\'s to draw'); process.exit(2); }
  process.exit(bad ? 1 : 0);
}

const rules = [];
for (const f of asked) {
  const rule = p.draw(f);
  if (!rule) { say(false, 'the product drew nothing for ' + f.who + ' (' + from(f) + ')'); continue; }
  rules.push('/* ' + f.who + ': ' + from(f) + ' */\n' + rule);
  const h = held.get(f.who);
  if (!write) say(!!h && h.rule === rule, f.who + (h && h.rule === rule ? ' is what the product draws today' : ' is NOT what the product draws today: run with --write and look at the page'));
}
if (write) {
  const next = START + ' (generated by tools/sample-report-grounds.mjs from the product\'s lib/theme/background-wash.ts: do not edit, run the tool) */\n' + rules.join('\n') + '\n' + END;
  if (next === block) console.log('sample-report.css already holds what the product draws: nothing to write');
  else { writeFileSync(SHEET, css.slice(0, a) + next + css.slice(b + END.length)); console.log('wrote ' + rules.length + ' ground' + (rules.length === 1 ? '' : 's') + ' to sample-report.css: ' + asked.map(from).join('; ')); }
  process.exit(0);
}
console.log(bad ? 'the grounds drawn are not the product\'s: ' + bad + ' thing' + (bad === 1 ? '' : 's') + ' to mend' : 'the ' + asked.length + ' grounds drawn are the product\'s own, for the colours each frame carries');
process.exit(bad ? 1 : 0);
