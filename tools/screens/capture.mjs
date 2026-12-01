// node tools/screens/capture.mjs <recipe.mjs> <out dir> [--only id[,id]] [--signin] [--auth file]
// Draws screens of the LOCAL webapp (http://localhost:3000 unless BLEND_WEBAPP_LOCAL says otherwise; the development database) as static markup, by
// measurement: freeze.js runs in the page and writes one box per painted element and one span per line of text.
// It changes nothing: after sign-in every request that is not a GET or a HEAD is refused and counted.
// A recipe is a module whose default export is
//   { name, prefix, width, height, frames: [{ id, path, root, stay, prepare(page, h), viewport }] }
// For each frame it writes <name>-<id>.json (html, fixed, w, h, marks, log), <name>-<id>.live.png (the product),
// <name>-<id>.frozen.png (the drawing, rendered alone with the product's own fonts) and says how many pixels differ.
// <name>.classes.json holds the classes all the frames of the recipe share.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { BASE as LOCAL, ENV_FILE, PICS as PICS_DIR, SITE, developmentRef, playwright } from './env.mjs';
const { chromium } = await playwright();

const HERE = dirname(fileURLToPath(import.meta.url));
const BASE = LOCAL;
const ENV = ENV_FILE;
if (!ENV) { console.log('REFUSED: no Blend-OS workspace above this checkout (or set BLEND_OS)'); process.exit(2); }
const argv = process.argv.slice(2);
const recipePath = resolve(argv[0]), out = resolve(argv[1]);
const only = argv.includes('--only') ? argv[argv.indexOf('--only') + 1].split(',') : null;
const signin = argv.includes('--signin');
mkdirSync(out, { recursive: true });
const AUTH = argv.includes('--auth') ? resolve(argv[argv.indexOf('--auth') + 1]) : join(out, '.auth.json');
const recipe = (await import(pathToFileURL(recipePath).href + '?t=' + Date.now())).default;
const FREEZE = readFileSync(join(HERE, 'freeze.js'), 'utf8');
/* the few rules every drawn screen needs live once, in product-screens.css; the comparison page borrows them */
export const BASE_CSS = readFileSync(join(SITE, 'product-screens.css'), 'utf8').split('\n').filter(l => /^\.fz[ .{]/.test(l)).join('\n');

const env = Object.fromEntries(readFileSync(ENV, 'utf8').split('\n').filter(l => /^[A-Z0-9_]+=/.test(l)).map(l => { const i = l.indexOf('='); return [l.slice(0, i), l.slice(i + 1).trim().replace(/^(['"])(.*)\1$/, '$2')]; }));
const DEV_REF = await developmentRef();
if (!DEV_REF || !(env.NEXT_PUBLIC_SUPABASE_URL || '').includes(DEV_REF)) { console.log('REFUSED: .env.local does not name the development database'); process.exit(2); }

const W = recipe.width || 2000, H = recipe.height || 1125;
const br = await chromium.launch();
const kill = setTimeout(() => { console.log('TIMEOUT'); process.exit(3); }, 560000);
let refused = 0; const refusedList = [];
try {
  const ctx = await br.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, locale: 'en-GB', timezoneId: 'Europe/London', ...(existsSync(AUTH) && !signin ? { storageState: AUTH } : {}) });
  const page = await ctx.newPage();
  page.on('pageerror', e => console.log('  page error: ' + e.message.split('\n')[0].slice(0, 160)));
  if (signin || !existsSync(AUTH)) {
    if (!env.E2E_TEST_EMAIL || !env.E2E_TEST_PASSWORD) { console.log('REFUSED: no seeded test account in .env.local'); process.exit(2); }
    await page.goto(BASE + '/sign-in', { waitUntil: 'networkidle', timeout: 120000 });
    await page.getByLabel('Email').fill(env.E2E_TEST_EMAIL);
    await page.getByLabel('Password').fill(env.E2E_TEST_PASSWORD);
    await page.getByRole('button', { name: 'Sign in' }).click();
    await page.waitForURL(/\/dashboard/, { timeout: 120000 });
    await ctx.storageState({ path: AUTH });
    console.log('signed in as the seeded test account');
  }
  /* the door: from here nothing but reads leaves this browser */
  /* the invented shop's pictures and logo are answered from the site's own files: nothing is fetched or uploaded */
  const PICS = PICS_DIR + '/';
  const served = [[/:\d+\/images\/alder\/([a-z0-9-]+)\.svg/, m => PICS + m[1] + '.svg'], [/alderandvale\.example\/img\/([a-z0-9-]+)\.svg/, m => PICS + m[1] + '.svg'], [/alderandvale\.example\/logo\.svg/, () => PICS + 'logo.svg']];
  const SRC_MAP = [['^https://alderandvale\\.example/img/', 'images/alder/'], ['^https://alderandvale\\.example/logo\\.svg', 'images/alder/logo.svg']];
  await ctx.route('**/*', route => {
    const r = route.request();
    for (const [re, file, type] of served) { const m = re.exec(r.url()); if (m) { const f = typeof file === 'function' ? file(m) : file; return route.fulfill({ status: 200, contentType: type || (/\.svg$/.test(f) ? 'image/svg+xml' : /\.png$/.test(f) ? 'image/png' : 'image/jpeg'), body: readFileSync(f) }); } }
    if (r.method() === 'GET' || r.method() === 'HEAD') return route.continue();
    refused++; if (refusedList.length < 8) refusedList.push(r.method() + ' ' + r.url().replace(/\?.*/, '').slice(0, 90)); return route.abort();
  });
  const h = {
    /** answers an address from a local file (a logo, a product picture): nothing is uploaded anywhere */
    serve: (re, file, type) => served.push([re, file, type]),
    /** replaces whole text nodes: { 'Blend Demo': 'Alder & Vale' }, in the page and its same-origin frames */
    words: (pg, map) => pg.evaluate(map => { const run = doc => { const w = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT); let n, k = 0; while ((n = w.nextNode())) { const t = n.nodeValue.trim(); if (t in map) { n.nodeValue = n.nodeValue.replace(t, map[t]); k++; } } doc.querySelectorAll('iframe').forEach(f => { try { if (f.contentDocument) k += run(f.contentDocument); } catch (e) {} }); return k; }; return run(document); }, map),
    /** names the first element matching the selector (or containing exactly the text) so a film can find it */
    mark: (pg, sel, name, nth = 0) => pg.evaluate(([sel, name, nth]) => { const els = [...document.querySelectorAll(sel)]; const el = els[nth]; if (!el) return false; el.setAttribute('data-fz', name); return true; }, [sel, name, nth]).then(ok => { if (!ok) console.log('  MARK NOT FOUND: ' + name + ' <- ' + sel); return ok; }),
    markText: (pg, tagSel, textRe, name, nth = 0, up = 0) => pg.evaluate(([tagSel, src, name, nth, up]) => { const re = new RegExp(src); let el = [...document.querySelectorAll(tagSel)].filter(e => re.test(e.textContent.trim().replace(/\s+/g, ' ')))[nth]; if (!el) return false; for (let i = 0; i < up; i++) el = el.parentElement; el.setAttribute('data-fz', name); return true; }, [tagSel, textRe.source, name, nth, up]).then(ok => { if (!ok) console.log('  MARK NOT FOUND: ' + name + ' <- ' + tagSel + ' ' + textRe); return ok; }),
    clickText: async (pg, t, sel = 'button, a, summary, [role="tab"], [role="button"], label') => { const el = pg.locator(sel).filter({ hasText: new RegExp('^\\s*' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*$') }).first(); if (await el.count()) await el.click({ timeout: 8000 }).catch(e => console.log('  click "' + t + '": ' + e.message.split('\n')[0])); else console.log('  NOT FOUND to click: "' + t + '"'); await pg.waitForTimeout(700); },
    wait: ms => page.waitForTimeout(ms),
    /** the local webapp's address, for a recipe that moves to another page itself */
    base: BASE,
  };
  let classes = existsSync(join(out, recipe.name + '.classes.json')) && only ? JSON.parse(readFileSync(join(out, recipe.name + '.classes.json'), 'utf8')) : [];
  for (const f of recipe.frames) {
    if (only && !only.includes(f.id)) continue;
    if (f.viewport) await page.setViewportSize(f.viewport); else await page.setViewportSize({ width: W, height: H });
    /* a path may be a function: an address that holds an id is read from the product at run time, never written down */
    if (!f.stay) { const path = typeof f.path === 'function' ? await f.path(page, h) : f.path; await page.goto(BASE + path, { waitUntil: 'networkidle', timeout: 180000 }).catch(e => console.log('  goto: ' + e.message.split('\n')[0])); await page.waitForTimeout(1200); }
    await page.evaluate(() => window.scrollTo(0, 0));
    if (f.prepare) await f.prepare(page, h);
    await page.waitForTimeout(400);
    await page.evaluate(FREEZE);
    const res = await page.evaluate(([root, prefix, classes, cutY, srcMap]) => window.__fz({ root, prefix, classes, cutY, srcMap }), [f.root || 'body', recipe.prefix || 'z', classes, f.cutY || 0, SRC_MAP]);
    if (res.error) { console.log('[' + f.id + '] ' + res.error); continue; }
    classes = res.classes;
    const fonts = await page.evaluate(() => { const o = []; for (const s of document.styleSheets) { let rules; try { rules = s.cssRules; } catch (e) { continue; } for (const r of rules) if (r.constructor.name === 'CSSFontFaceRule') o.push(r.cssText); } return o.join('\n'); });
    const clipH = Math.min(Math.round(res.h), f.compare || 2400);
    await page.screenshot({ path: join(out, recipe.name + '-' + f.id + '.live.png'), fullPage: true, clip: { x: 0, y: 0, width: W, height: clipH } }).catch(async () => { await page.screenshot({ path: join(out, recipe.name + '-' + f.id + '.live.png') }); });
    writeFileSync(join(out, recipe.name + '-' + f.id + '.json'), JSON.stringify({ id: f.id, w: res.w, h: res.h, marks: res.marks, log: res.log, html: res.html, fixed: res.fixed }));
    writeFileSync(join(out, recipe.name + '.classes.json'), JSON.stringify(classes));
    /* the drawing, alone, with the product's fonts: is it the picture the product gave? */
    const v = await ctx.newPage();
    await v.setViewportSize({ width: W, height: H });
    await v.goto(BASE + '/robots.txt', { waitUntil: 'load' }).catch(() => {});
    const css = classes.map(([d, n]) => '.fz .' + n + '{' + d + '}').join('\n');
    await v.setContent('<!doctype html><meta charset="utf-8"><style>' + fonts + '\nhtml,body{margin:0;background:#fff}\n.fz .fz-ph{display:none}\n' + BASE_CSS + '\n' + css + '</style><div class="fz" style="position:relative;overflow:hidden;width:' + res.w + 'px;height:' + res.h + 'px"><div class="fz-page" style="width:' + res.w + 'px;height:' + res.h + 'px">' + res.html + '</div><div class="fz-fix">' + res.fixed + '</div></div>', { waitUntil: 'load' });
    await v.evaluate(() => document.fonts.ready); await v.waitForTimeout(500);
    await v.screenshot({ path: join(out, recipe.name + '-' + f.id + '.frozen.png'), fullPage: true, clip: { x: 0, y: 0, width: W, height: clipH } });
    const a = readFileSync(join(out, recipe.name + '-' + f.id + '.live.png')).toString('base64'), b = readFileSync(join(out, recipe.name + '-' + f.id + '.frozen.png')).toString('base64');
    const d = await v.evaluate(async ([a, b]) => {
      const load = s => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = 'data:image/png;base64,' + s; });
      const [ia, ib] = await Promise.all([load(a), load(b)]); const w = Math.min(ia.width, ib.width), hh = Math.min(ia.height, ib.height);
      const mk = i => { const c = document.createElement('canvas'); c.width = w; c.height = hh; const x = c.getContext('2d'); x.drawImage(i, 0, 0); return x; };
      const xa = mk(ia), xb = mk(ib), da = xa.getImageData(0, 0, w, hh), db = xb.getImageData(0, 0, w, hh); let n = 0; const rows = new Uint32Array(Math.ceil(hh / 25));
      for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; if (Math.max(Math.abs(da.data[i] - db.data[i]), Math.abs(da.data[i + 1] - db.data[i + 1]), Math.abs(da.data[i + 2] - db.data[i + 2])) > 40) { n++; rows[Math.floor(y / 25)]++; da.data[i] = 255; da.data[i + 1] = 0; da.data[i + 2] = 60; } }
      xa.putImageData(da, 0, 0);
      const worst = [...rows].map((v, i) => [v, i * 25]).filter(r => r[0] > 0).sort((p, q) => q[0] - p[0]).slice(0, 8).map(r => 'y' + r[1] + ':' + r[0]);
      return { pct: (100 * n / (w * hh)).toFixed(3), n, w, h: hh, worst, png: xa.canvas.toDataURL('image/png').split(',')[1] };
    }, [a, b]);
    writeFileSync(join(out, recipe.name + '-' + f.id + '.diff.png'), Buffer.from(d.png, 'base64'));
    await v.close();
    const size = (res.html.length + res.fixed.length);
    console.log('[' + recipe.name + '-' + f.id + '] ' + res.w + 'x' + res.h + '  markup ' + Math.round(size / 1024) + ' KB  classes ' + classes.length + '  marks ' + Object.keys(res.marks).length + '  differs from the product in ' + d.pct + '% of ' + d.w + 'x' + d.h + ' px' + (d.worst.length ? '  (most at ' + d.worst.join(' ') + ')' : ''));
    for (const l of res.log) console.log('    note: ' + l);
  }
  console.log('requests refused by the door (writes): ' + refused + (refused ? '  e.g. ' + refusedList.join(' ; ') : ''));
} finally { clearTimeout(kill); await br.close(); }
