// node tools/screens/screen.mjs <screen .mjs> <frames dir> <site dir> : puts ONE drawn state into a page as a still screen
// (the home tour's), where assemble.mjs puts several into a film. The markup replaces the element the spec names
// (spec.within: a string that opens its parent; the first <div after it is the screen), and its rules go into the
// spec's stylesheet between /* screen:NAME:start */ and /* screen:NAME:end */.
//   spec = { name, recipe, frame, page, within, sheet, note, css }
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { seamlessDecl } from '../grain.mjs';
const argv = process.argv.slice(2);
const spec = (await import(pathToFileURL(resolve(argv[0])).href + '?t=' + Date.now())).default;
const dir = resolve(argv[1]), site = resolve(argv[2]);
const f = JSON.parse(readFileSync(join(dir, spec.recipe + '-' + spec.frame + '.json'), 'utf8'));
const classes = JSON.parse(readFileSync(join(dir, spec.recipe + '.classes.json'), 'utf8'));
const used = new Set(); for (const m of (f.html + f.fixed).matchAll(/class="([^"]*)"/g)) for (const c of m[1].split(/\s+/)) used.add(c);
const css = ['/* screen:' + spec.name + ':start', '   ' + spec.note.trim().split('\n').join('\n   '), '   Written by the screens rig (tools/screens) from the product run locally: change the recipe, not these rules. */'];
/* a lit ground's grain goes out as a bitmap: the product's SVG tile shows a line between its repeats in Safari once a
   screen is scaled, and every screen here is (tools/grain.mjs) */
for (const [decl, name] of classes) if (used.has(name)) css.push('.fz .' + name + '{' + seamlessDecl(decl) + '}');
if (spec.css) css.push(spec.css.trim());
css.push('/* screen:' + spec.name + ':end */');
let html = '<div class="bx fz" data-screen="' + spec.name + '" aria-hidden="true"><div class="fz-page" style="width:' + f.w + 'px;height:' + f.h + 'px">' + f.html + '</div><div class="fz-fix">' + f.fixed + '</div></div>';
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
/* every target is read and checked first, and only then is anything written */
const page = join(site, spec.page); let doc = readFileSync(page, 'utf8');
html = wordmark(html, doc);
const a0 = doc.indexOf(spec.within); if (a0 < 0) throw new Error(spec.page + ': no ' + spec.within);
const a = doc.indexOf('<div', a0 + spec.within.length); if (a < 0) throw new Error(spec.page + ': no screen after ' + spec.within);
const re = /<div\b|<\/div>/g; re.lastIndex = a; let depth = 0, m;
while ((m = re.exec(doc))) { depth += m[0] === '</div>' ? -1 : 1; if (depth === 0) break; }
if (!m) throw new Error(spec.page + ': the screen does not close');
doc = doc.slice(0, a) + html + doc.slice(m.index + 6);
const sheet = join(site, spec.sheet); let s = readFileSync(sheet, 'utf8');
const s0 = s.indexOf('/* screen:' + spec.name + ':start'), e0 = s.indexOf('/* screen:' + spec.name + ':end */');
if (s0 < 0 || e0 < 0) throw new Error(spec.sheet + ': no /* screen:' + spec.name + ':start */ ... :end */ markers');
s = s.slice(0, s0) + css.join('\n') + s.slice(e0 + ('/* screen:' + spec.name + ':end */').length);
writeFileSync(page, doc); writeFileSync(sheet, s);
console.log('screen ' + spec.name + ': markup ' + Math.round(html.length / 1024) + ' KB, ' + [...used].filter(c => classes.some(k => k[1] === c)).length + ' classes; written: ' + spec.page + ', ' + spec.sheet);
for (const l of f.log) console.log('  note: ' + l);
