#!/usr/bin/env node
// node tools/screens/demo-look.mjs            says whether demo-look.json is still the live demo quiz's look
// node tools/screens/demo-look.mjs --write    reads it again and writes demo-look.json
//
// The captured screens show Blend Demo in the look its live quiz has. That look is a brand's theme, saved in the
// product, so it moves whenever somebody restyles the demo and nothing in a repository says so. This reads it from
// the quiz's public page: ONE GET of the page a visitor opens, with no script run, so no quiz is started and
// nothing is recorded (the page is a read: apps/webapp/app/quiz/[embedKey]/page.tsx loads the theme and renders).
// The theme travels to the quiz runtime in the page's own payload, which is where it is taken from.
//
// Since 2026-12-02 a section of the quiz can carry a colour of its own (a screen's background tint, webapp #1884,
// and the Demo template gives each section one, #1910). That is not in the theme: it is on each screen, in the
// quiz's published definition. So a second GET reads the definition, the one the quiz runtime makes before it draws
// its first screen and tools/replay-sample-report.mjs --plan makes (app/api/embed/[embedKey]/quiz/route.ts: it
// resolves the brand, loads the current publication and returns it; it writes nothing). Kept as `tints`: every
// screen that has one, by its stable id.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const FILE = join(HERE, 'demo-look.json');
/* the demo's embed key lives in one place: the tool that replays the sample reports */
const KEY = (/const KEY = '([0-9a-f]{32})'/.exec(readFileSync(join(HERE, '..', 'replay-sample-report.mjs'), 'utf8')) || [])[1];
if (!KEY) { console.log('NOT MEASURED: tools/replay-sample-report.mjs no longer names the demo\'s embed key'); process.exit(2); }

const res = await fetch('https://app.blend-technologies.com/quiz/' + KEY, { headers: { accept: 'text/html' } });
const html = await res.text();
const at = html.indexOf('\\"theme\\":');
if (res.status !== 200 || at < 0) { console.log('NOT MEASURED: the demo quiz page answered ' + res.status + ' and ' + (at < 0 ? 'carries no theme' : 'a theme')); process.exit(2); }
const text = html.slice(at + '\\"theme\\":'.length).replace(/\\"/g, '"').replace(/\\\\/g, '\\');
let depth = 0, end = -1;
for (let i = 0; i < text.length; i++) { if (text[i] === '{') depth++; else if (text[i] === '}' && --depth === 0) { end = i + 1; break; } }
let theme = null; try { theme = JSON.parse(text.slice(0, end)); } catch (e) { theme = null; }
/* a probe that reads nothing is a broken probe: the theme must have the parts a quiz cannot be drawn without */
if (!theme || !theme.colors || !theme.colors.background || !theme.layout || !theme.controls || !theme.typography) { console.log('NOT MEASURED: what the page carries is not a theme'); process.exit(2); }

/* the screens' own tints, from the published definition */
const dres = await fetch('https://app.blend-technologies.com/api/embed/' + KEY + '/quiz', { headers: { accept: 'application/json' } });
let def = null; try { def = await dres.json(); } catch (e) { def = null; }
const qs = def && def.definition && Array.isArray(def.definition.questions) ? def.definition.questions : [];
/* a definition with a handful of screens is not the demo's quiz: say so rather than report "no section has a colour" */
if (dres.status !== 200 || qs.length < 20 || !qs.every(q => q.stableQuestionId)) { console.log('NOT MEASURED: the demo quiz\'s definition answered ' + dres.status + ' with ' + qs.length + ' screens'); process.exit(2); }
const tints = {};
for (const q of qs) { const t = q.screenStyle && q.screenStyle.backgroundTint; if (t) tints[q.stableQuestionId] = t; }

const kept = JSON.parse(readFileSync(FILE, 'utf8'));
const flat = (o, p = '', out = {}) => { for (const [k, v] of Object.entries(o || {})) { if (v && typeof v === 'object' && !Array.isArray(v)) flat(v, p + k + '.', out); else out[p + k] = JSON.stringify(v); } return out; };
const a = flat({ theme: kept.theme, tints: kept.tints || {} }), b = flat({ theme, tints });
const moved = [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(k => a[k] !== b[k]).map(k => '  ' + k + ': was ' + a[k] + ', is ' + b[k]);
const colours = [...new Set(Object.values(tints))];
if (!moved.length) { console.log('demo-look.json is the live demo quiz\'s look (read ' + kept.read + ': ' + Object.keys(flat(theme)).length + ' values of the theme and ' + Object.keys(tints).length + ' of ' + qs.length + ' screens tinted, in ' + colours.length + ' colours).'); process.exit(0); }
console.log('The live demo quiz\'s look has moved since ' + kept.read + ':\n' + moved.join('\n'));
if (process.argv.includes('--write')) {
  writeFileSync(FILE, JSON.stringify({ _: kept._, read: new Date().toISOString().slice(0, 10), theme, tints }, null, 2) + '\n');
  console.log('demo-look.json written. Draw the screens again: node tools/screens/build.mjs');
} else { console.log('Run with --write to take it, then draw the screens again.'); process.exitCode = 1; }
