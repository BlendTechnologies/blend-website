#!/usr/bin/env node
// node tools/screens/demo-look.mjs            says whether demo-look.json is still the live demo quiz's look
// node tools/screens/demo-look.mjs --write    reads it again and writes demo-look.json
//
// The captured screens show Blend Demo in the look its live quiz has. That look is a brand's theme, saved in the
// product, so it moves whenever somebody restyles the demo and nothing in a repository says so. This reads it from
// the quiz's public page: ONE GET of the page a visitor opens, with no script run, so no quiz is started and
// nothing is recorded (the page is a read: apps/webapp/app/quiz/[embedKey]/page.tsx loads the theme and renders).
// The theme travels to the quiz runtime in the page's own payload, which is where it is taken from.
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

const kept = JSON.parse(readFileSync(FILE, 'utf8'));
const flat = (o, p = '', out = {}) => { for (const [k, v] of Object.entries(o || {})) { if (v && typeof v === 'object' && !Array.isArray(v)) flat(v, p + k + '.', out); else out[p + k] = JSON.stringify(v); } return out; };
const a = flat(kept.theme), b = flat(theme);
const moved = [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(k => a[k] !== b[k]).map(k => '  ' + k + ': was ' + a[k] + ', is ' + b[k]);
if (!moved.length) { console.log('demo-look.json is the live demo quiz\'s look (read ' + kept.read + ', ' + Object.keys(b).length + ' values compared).'); process.exit(0); }
console.log('The live demo quiz\'s look has moved since ' + kept.read + ':\n' + moved.join('\n'));
if (process.argv.includes('--write')) {
  writeFileSync(FILE, JSON.stringify({ _: kept._, read: new Date().toISOString().slice(0, 10), theme }, null, 2) + '\n');
  console.log('demo-look.json written. Draw the screens again: node tools/screens/build.mjs');
} else { console.log('Run with --write to take it, then draw the screens again.'); process.exitCode = 1; }
