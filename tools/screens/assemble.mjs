// node tools/screens/assemble.mjs <film .mjs> <frames dir> <site dir> [--dry]
// Puts a film together from the frames capture.mjs drew: the markup into how-it-works.html (inside the film's
// .hw-win), its rules into films.css between /* film:NAME:start */ and /* film:NAME:end */, and prints the
// beat lengths films.js needs. A film is frames (states of the product) and beats: for each beat which frame
// shows, where the camera is, how far the page is scrolled, and what is pressed, typed or revealed.
//   spec = { demo, recipe, frames: [ids], note, rest, step, hidden: ['b:ban1', ...], beats: [{ ms, frame, swapAt, shot, press, type, flip, show, hide, css }], css }
//   rest = the beat reduced motion holds; step = the text of a function(sc, p) films.js calls at each beat (a counter, say)
//   shot = 'full' | 'same' | { on: 'markname' | [x, y, w, h], s: scale, vy: where its centre sits in the 1125 window, sy: page scroll }
//   a mark is written 'frame:name'
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { seamlessDecl } from '../grain.mjs';

const argv = process.argv.slice(2), dry = argv.includes('--dry');
const spec = (await import(pathToFileURL(resolve(argv[0])).href + '?t=' + Date.now())).default;
const dir = resolve(argv[1]), site = resolve(argv[2]);
const W = 2000, H = 1125;
const frames = Object.fromEntries(spec.frames.map(id => [id, JSON.parse(readFileSync(join(dir, spec.recipe + '-' + id + '.json'), 'utf8'))]));
const classes = JSON.parse(readFileSync(join(dir, spec.recipe + '.classes.json'), 'utf8'));
const n2 = v => { v = Math.round(v * 10) / 10; return v === 0 ? 0 : v; };
const S = '.hw-screen[data-demo="' + spec.demo + '"]';
const sel = m => { const [f, name] = m.split(':'); if (!frames[f]) throw new Error('no frame for ' + m); if (!frames[f].marks[name]) throw new Error('no mark ' + m + ' (frame ' + f + ' has: ' + Object.keys(frames[f].marks).join(', ') + ')'); return '.fz-f' + f + ' [data-fz="' + name + '"]'; };

/* ---- the camera: a shot is a scale, a page scroll and the offset that centres its subject */
let prev = { cx: 0, cy: 0, cs: 1, sy: {} };
const shots = spec.beats.map((b, p) => {
  const f = frames[b.frame]; if (!f) throw new Error('beat ' + p + ': no frame ' + b.frame);
  const sy = { ...prev.sy };
  let out;
  if (!b.shot || b.shot === 'same') out = { cx: prev.cx, cy: prev.cy, cs: prev.cs, sy };
  else if (b.shot === 'full') { sy[b.frame] = 0; out = { cx: 0, cy: 0, cs: 1, sy }; }
  else {
    let r = b.shot.on; if (typeof r === 'string') { const m = f.marks[r]; if (!m) throw new Error('beat ' + p + ': no mark ' + r + ' in frame ' + b.frame); r = [m.x, m.y, m.w, m.h, m.fixed]; }
    const s = b.shot.s || 1, tx = r[0] + r[2] / 2, ty = r[1] + r[3] / 2;
    let y;
    if (r[4]) { y = ty; if (b.shot.sy !== undefined) sy[b.frame] = b.shot.sy; }
    else { const want = b.shot.vy === undefined ? H / 2 : b.shot.vy; sy[b.frame] = b.shot.sy !== undefined ? b.shot.sy : Math.max(0, Math.min(Math.max(0, f.h - H), ty - want)); y = ty - sy[b.frame]; }
    out = { cx: Math.min(0, Math.max(W - W * s, W / 2 - tx * s)), cy: Math.min(0, Math.max(H - H * s, H / 2 - y * s)), cs: s, sy };
  }
  if (sy[b.frame] === undefined) sy[b.frame] = 0;
  prev = out; return out;
});
/* a frame's scroll is set a beat before it shows, so it does not arrive scrolling */
spec.beats.forEach((b, p) => { if (p && spec.beats[p - 1].frame !== b.frame) shots[p - 1].sy[b.frame] = shots[p].sy[b.frame]; });
for (let p = shots.length - 2; p >= 0; p--) for (const id of spec.frames) if (shots[p].sy[id] === undefined && shots[p + 1].sy[id] !== undefined && spec.beats.slice(0, p + 1).every(b => b.frame !== id)) shots[p].sy[id] = shots[p + 1].sy[id];

/* ---- the rules */
const css = [];
css.push('/* film:' + spec.demo + ':start', '   ' + spec.note.trim().split('\n').join('\n   '), '   Written by the screens rig from the product run locally: the frames are what its pages showed, drawn by', '   measurement, and every number below is their geometry. Change the recipe or the film, not these rules. */');
/* only the classes the film's own frames use: a recipe's throwaway frames (an editor visited to grab a screen) make classes too */
const usedClasses = new Set(); for (const id of spec.frames) for (const m of (frames[id].html + frames[id].fixed).matchAll(/class="([^"]*)"/g)) for (const c of m[1].split(/\s+/)) usedClasses.add(c);
/* a lit ground's grain goes out as a bitmap: the product's SVG tile shows a line between its repeats in Safari once a
   screen is scaled, and every screen here is (tools/grain.mjs) */
for (const [decl, name] of classes) if (usedClasses.has(name)) css.push('.fz .' + name + '{' + seamlessDecl(decl) + '}');
css.push(S + ' .fz-f{left:0;top:0;width:' + W + 'px;height:' + H + 'px;opacity:0;visibility:hidden;transition:opacity .35s ease,visibility 0s linear .35s}');
css.push(S + ' .fz-f' + spec.beats[0].frame + '{opacity:1;visibility:visible;transition:opacity .35s ease,visibility 0s}');
for (const id of spec.frames) css.push(S + ' .fz-f' + id + ' > .fz-page{width:' + W + 'px;height:' + n2(frames[id].h) + 'px;transform:translateY(calc(var(--sy-' + id + ',0px) * -1));transition:transform 1.2s cubic-bezier(.65,0,.25,1)}');
const vars = s => '--cx:' + n2(s.cx) + 'px;--cy:' + n2(s.cy) + 'px;--cs:' + s.cs + Object.entries(s.sy).map(([id, v]) => ';--sy-' + id + ':' + n2(v) + 'px').join('');
css.push(S + ' .kx-cam{' + vars(shots[0]) + '}');
for (const m of spec.hidden || []) css.push(S + ' ' + sel(m) + '{opacity:0;transition:opacity .4s ease}');
const typed = new Set(), flipped = new Set();
spec.beats.forEach(b => { (b.type || []).forEach(t => typed.add(t[0])); (b.flip || []).forEach(t => flipped.add(t[0])); });
for (const m of typed) css.push(S + ' ' + sel(m) + ' .fz-tv{clip-path:inset(0 100% 0 0)}', S + ' ' + sel(m) + ' .fz-ph{transition:opacity .15s ease}');
for (const m of flipped) css.push(S + ' ' + sel(m) + ' .fz-tv{opacity:0;transition:opacity .2s ease}', S + ' ' + sel(m) + ' .fz-ph{transition:opacity .15s ease}');
if (spec.css) css.push(spec.css(S).trim());
spec.beats.forEach((b, p) => {
  if (!p) return;
  const B = S + '.is-p' + p;
  if (vars(shots[p]) !== vars(shots[p - 1])) css.push(B + ' .kx-cam{' + vars(shots[p]) + '}');
  if (b.frame !== spec.beats[p - 1].frame) { const d = b.swapAt || 0; css.push(B + ' .fz-f{opacity:0;visibility:hidden;transition:opacity .35s ease ' + d + 's,visibility 0s linear ' + n2(d + .35) + 's}', B + ' .fz-f' + b.frame + '{opacity:1;visibility:visible;transition:opacity .35s ease ' + d + 's,visibility 0s linear ' + d + 's}'); }
  for (const [m, at = 0] of b.press || []) css.push(B + ' ' + sel(m) + '{animation:kx-press .45s cubic-bezier(.3,.8,.3,1) ' + at + 's forwards}');
  for (const [m, n, at = 0, dur = 1] of b.type || []) css.push(B + ' ' + sel(m) + ' .fz-ph{opacity:0;transition-delay:' + n2(Math.max(0, at - .05)) + 's}', B + ' ' + sel(m) + ' .fz-tv{clip-path:none;animation:kx-type ' + dur + 's steps(' + n + ',end) ' + at + 's backwards}');
  for (const [m, at = 0] of b.flip || []) css.push(B + ' ' + sel(m) + ' .fz-ph{opacity:0;transition-delay:' + at + 's}', B + ' ' + sel(m) + ' .fz-tv{opacity:1;transition-delay:' + n2(at + .1) + 's}');
  for (const [m, at = 0] of b.show || []) css.push(B + ' ' + sel(m) + '{opacity:1;transition-delay:' + at + 's}');
  for (const [m, at = 0] of b.hide || []) css.push(B + ' ' + sel(m) + '{opacity:0;transition-delay:' + at + 's}');
  if (b.css) css.push(b.css.replace(/&/g, B).replace(/\bS\b(?= )/g, S).trim());
});
css.push('/* film:' + spec.demo + ':end */');

/* ---- the markup */
let html = '<div class="kx fz" aria-hidden="true"><div class="kx-cam">';
for (const id of spec.frames) html += '<div class="fz-f fz-f' + id + '"><div class="fz-page">' + frames[id].html + '</div><div class="fz-fix">' + frames[id].fixed + '</div></div>';
html += '</div></div>';

console.log('film ' + spec.demo + ': ' + spec.frames.length + ' frames, ' + spec.beats.length + ' beats, markup ' + Math.round(html.length / 1024) + ' KB, rules ' + Math.round(css.join('\n').length / 1024) + ' KB (' + classes.filter(c => usedClasses.has(c[1])).length + ' classes)');
console.log('films.js  ' + spec.demo + ': { ms: [' + spec.beats.map(b => b.ms).join(', ') + '], n: ' + spec.beats.length + ', rest: ' + (spec.rest || 1) + ' }');
shots.forEach((s, p) => console.log('  beat ' + String(p).padStart(2) + '  frame ' + spec.beats[p].frame + '  ' + vars(s)));
for (const id of spec.frames) for (const l of frames[id].log) console.log('  note (' + id + '): ' + l);
if (dry) process.exit(0);

/* ---- into the site: every target is read and checked first, and only then is anything written */
if (spec.beats.length > 18) throw new Error('a film has at most 18 beats (films.js sets is-p1 to is-p17); this one has ' + spec.beats.length);
/* A captured page must not carry the place it was captured from into a public page. */
/* the site's own: a plain relative path to a file this repository holds (a product photograph under images/, the
   wordmark at the root), never an address */
const own = src => /^[A-Za-z0-9_.\-\/]+$/.test(src) && !src.startsWith('/') && !src.includes('..') && existsSync(join(site, src));
const leaks = text => { const hits = [];
  for (const [what, re] of [['a local address', /localhost|127\.0\.0\.1/], ['a Supabase address', /supabase/i], ['a Next.js asset address', /_next\//], ['a database id', /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/], ['an email address off the example domains', /[\w.+-]+@(?!example\.(?:com|org|net)\b)[\w-]+\.[a-z]{2,}/i]]) { const m = re.exec(text); if (m) hits.push(what + ' ("' + text.slice(Math.max(0, m.index - 30), m.index + 50).replace(/\s+/g, ' ') + '")'); }
  /* the src of a tag, not the word in a text: the Embed panel prints a script tag as text */
  for (const m of text.matchAll(/<(?:img|image|source|video|iframe|script)\b[^>]*?\bsrc="([^"]*)"/g)) if (!own(m[1])) hits.push('a picture that is not the site\'s own (' + m[1].slice(0, 60) + ')');
  for (const m of text.matchAll(/url\((["']?)([^)"']*)/g)) /* '#n' and its encoded form '%23n' name a filter inside a data: picture (the lit ground's grain), not an address */
  if (!/^(data:|#|%23)/.test(m[2]) && !own(m[2])) hits.push('a stylesheet address that is not the site\'s own (' + m[2].slice(0, 60) + ')');
  return hits; };
const found = [...leaks(html), ...leaks(css.join('\n'))];
if (found.length) throw new Error('not written: the capture carries ' + found.slice(0, 4).join('; ') + '. Replace it in the recipe.');
/* The dashboard's bar carries Blend's wordmark, and the site holds that to one drawing on every page
   (tools/check-wordmark.mjs). A captured copy is the same letterforms written out differently (a fill on each path),
   so it takes the page's own markup for the wordmark, in the colour the product drew it in. */
const wordmark = (html, doc) => {
  const LOGO = /<svg[^>]*viewBox="-244\.6[^"]*"[^>]*>([\s\S]*?)<\/svg>/g;
  const own = [...doc.matchAll(LOGO)].find(m => !/style="left:/.test(m[0].slice(0, m[0].indexOf('>'))));
  if (!own) return html;
  return html.replace(LOGO, (all, body) => { const tag = all.slice(0, all.indexOf('>') + 1); const fill = (/fill="(#[0-9A-Fa-f]{3,8})"/.exec(tag) || /fill="(#[0-9A-Fa-f]{3,8})"/.exec(body) || [])[1] || '#18181B'; return tag + own[1].replace(/fill="#[0-9a-fA-F]{3,8}"/, 'fill="' + fill + '"') + '</svg>'; });
};
const page = join(site, 'how-it-works.html'); let doc = readFileSync(page, 'utf8');
html = wordmark(html, doc);
const open = '<div class="hw-screen" data-demo="' + spec.demo + '"><div class="hw-win">';
const a = doc.indexOf(open); if (a < 0) throw new Error('how-it-works.html: no ' + open);
let i = a + open.length, depth = 1; const re = /<div\b|<\/div>/g; re.lastIndex = i; let m;
while ((m = re.exec(doc))) { depth += m[0] === '</div>' ? -1 : 1; if (depth === 0) break; }
if (!m) throw new Error('how-it-works.html: the film window does not close');
const comment = '<!-- screen:' + spec.demo + ': /how-it-works only; drawn from the product by the screens rig, its rules are in films.css -->';
doc = doc.slice(0, i) + comment + html + doc.slice(m.index);
const sheet = join(site, 'films.css'); let cssDoc = readFileSync(sheet, 'utf8');
const s0 = cssDoc.indexOf('/* film:' + spec.demo + ':start'), e0 = cssDoc.indexOf('/* film:' + spec.demo + ':end */');
if (s0 < 0 || e0 < 0) throw new Error('films.css: no /* film:' + spec.demo + ':start */ ... :end */ markers; put them where the film\'s old rules were');
cssDoc = cssDoc.slice(0, s0) + css.join('\n') + cssDoc.slice(e0 + ('/* film:' + spec.demo + ':end */').length);
/* films.js: the film's entry in PLANS (beat lengths, how many, where reduced motion rests, and what a beat counts) */
const js = join(site, 'films.js'); let jsDoc = readFileSync(js, 'utf8');
const key = '\n    ' + spec.demo + ': {'; const k0 = jsDoc.indexOf(key); if (k0 < 0) throw new Error('films.js: no PLANS entry for ' + spec.demo);
let j = k0 + key.length, d = 1; while (d && j < jsDoc.length) { const ch = jsDoc[j++]; if (ch === '{') d++; else if (ch === '}') d--; }
if (d) throw new Error('films.js: the PLANS entry for ' + spec.demo + ' does not close');
const entry = '\n    ' + spec.demo + ': { ms: [' + spec.beats.map(b => b.ms).join(', ') + '], n: ' + spec.beats.length + ', rest: ' + (spec.rest || 1) + ', step: ' + (spec.step ? spec.step.trim() : 'function(){}') + ' }';
jsDoc = jsDoc.slice(0, k0) + entry + jsDoc.slice(j);
writeFileSync(page, doc); writeFileSync(sheet, cssDoc); writeFileSync(js, jsDoc);
console.log('written: how-it-works.html, films.css, films.js');
