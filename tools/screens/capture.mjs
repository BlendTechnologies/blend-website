// node tools/screens/capture.mjs <recipe.mjs> <out dir> [--only id[,id]] [--signin] [--auth file]
// Draws screens of the LOCAL webapp (http://localhost:3000 unless BLEND_WEBAPP_LOCAL says otherwise; the development database) as static markup, by
// measurement: freeze.js runs in the page and writes one box per painted element and one span per line of text.
// It changes nothing. The door is shut before the first page loads: only reads of this machine's webapp and of the
// development project pass, the sign-in form's own post is the one write let through, and everything else is
// refused and counted. A recipe is node code and could open a browser of its own: the door guards against what the
// PRODUCT does when driven, not against a recipe written to get round it.
// A recipe is a module whose default export is
//   { name, prefix, width, height, frames: [{ id, path, root, stay, prepare(page, h), viewport }] }
// For each frame it writes <name>-<id>.json (html, fixed, w, h, marks, log), <name>-<id>.live.png (the product),
// <name>-<id>.frozen.png (the drawing, rendered alone with the product's own fonts) and says how many pixels differ.
// <name>.classes.json holds the classes all the frames of the recipe share.
import { chmodSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { BASE as LOCAL, ENV_FILE, SITE, developmentRef, playwright } from './env.mjs';
import { PICTURES } from './brand.mjs';
const { chromium } = await playwright();

const HERE = dirname(fileURLToPath(import.meta.url));
const BASE = LOCAL;
const ENV = ENV_FILE;
const refuse = why => { console.log('REFUSED: ' + why); process.exit(2); };
if (!ENV) refuse('no Blend-OS workspace above this checkout (or set BLEND_OS)');
if (!existsSync(ENV)) refuse('the workspace has no apps/webapp/.env.local (a worktree does not carry it: use the checkout the webapp runs from, or set BLEND_OS)');
const base = new URL(BASE);
if (!['localhost', '127.0.0.1', '[::1]'].includes(base.hostname)) refuse('only a webapp on this machine is drawn, and ' + base.hostname + ' is not this machine');
const argv = process.argv.slice(2);
const recipePath = resolve(argv[0]), out = resolve(argv[1]);
const only = argv.includes('--only') ? argv[argv.indexOf('--only') + 1].split(',') : null;
const signin = argv.includes('--signin');
/* the frames folder holds the session file, which is a bearer credential for the test account: never inside this (public) repository */
if ((out + sep).startsWith(resolve(SITE) + sep)) refuse('the frames folder must be outside the website repository (it holds the session file)');
mkdirSync(out, { recursive: true });
const AUTH = argv.includes('--auth') ? resolve(argv[argv.indexOf('--auth') + 1]) : join(out, '.auth.json');
if ((AUTH + sep).startsWith(resolve(SITE) + sep)) refuse('the session file must be outside the website repository');
const recipe = (await import(pathToFileURL(recipePath).href + '?t=' + Date.now())).default;
const FREEZE = readFileSync(join(HERE, 'freeze.js'), 'utf8');
/* the few rules every drawn screen needs live once, in product-screens.css; the comparison page borrows them. NOT
   the rules of a screen placed there (between screen:NAME:start and screen:NAME:end): those are an earlier capture's
   classes under the same names, and on 2026-12-02 they painted the old brand's pills round the new one's headings in
   the comparison picture and nowhere else, so the figure said 3.5% of a drawing that was right. */
export const BASE_CSS = readFileSync(join(SITE, 'product-screens.css'), 'utf8').replace(/\/\* screen:[a-z-]+:start[\s\S]*?\/\* screen:[a-z-]+:end \*\//g, '').split('\n').filter(l => /^\.fz[ .{]/.test(l)).join('\n');

const envOf = file => Object.fromEntries(readFileSync(file, 'utf8').split('\n').filter(l => /^[A-Z0-9_]+=/.test(l)).map(l => { const i = l.indexOf('='); return [l.slice(0, i), l.slice(i + 1).trim().replace(/^(['"])(.*)\1$/, '$2')]; }));
const env = envOf(ENV);
/* WHICH DATABASE. Three checks, because the first alone proves nothing about the server being driven:
   1. the files a `next dev` in the workspace loads, in its order of precedence, name the development project, by host;
   2. before the account's password is typed, the sign-in page's own scripts name no other project;
   3. the session the server sets is the development project's (its cookie carries the project's ref), checked again
      whenever a kept session is reused. A request to any other Supabase project stops the run. */
const DEV_REF = await developmentRef();
if (!DEV_REF) refuse('the workspace does not say which project is development (apps/webapp/scripts/lib/environments.mjs)');
const DEV_HOST = DEV_REF + '.supabase.co';
const effective = {};
for (const f of ['.env', '.env.development', '.env.local', '.env.development.local']) { const file = join(dirname(ENV), f); if (existsSync(file)) Object.assign(effective, envOf(file)); }
let named = ''; try { named = new URL(effective.NEXT_PUBLIC_SUPABASE_URL || '').hostname; } catch (e) { named = ''; }
if (named !== DEV_HOST) refuse('the webapp\'s environment files do not name the development database');
if (process.env.NEXT_PUBLIC_SUPABASE_URL && !process.env.NEXT_PUBLIC_SUPABASE_URL.includes('//' + DEV_HOST)) refuse('this shell names another database (NEXT_PUBLIC_SUPABASE_URL)');

const W = recipe.width || 2000, H = recipe.height || 1125;
const br = await chromium.launch();
const kill = setTimeout(() => { console.log('TIMEOUT'); process.exit(3); }, 560000);
let refused = 0, failed = 0, fatal = null; const refusedList = [], blockedReads = new Map();
let ctx = null;
try {
  /* service workers are blocked: a worker's requests would not pass through the door */
  ctx = await br.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, locale: 'en-GB', timezoneId: 'Europe/London', serviceWorkers: 'block', ...(existsSync(AUTH) && !signin ? { storageState: AUTH } : {}) });
  /* THE DOOR, shut before the first page loads.
     - The demo store's pictures and its logo are answered from the site's own files: nothing is fetched or uploaded.
     - A read (GET, HEAD) passes only to this machine's webapp, and there not to /api/ or /auth/ (some of the
       webapp's GET routes write: a product click is recorded by one), and to the development project.
     - The one write let through is the sign-in form's own post to this machine, while signing in.
     - A request to any other Supabase project stops the run. Everything else is refused and counted. */
  const served = [...PICTURES.served];
  const SRC_MAP = PICTURES.srcMap;
  let signingIn = false;
  const readable = u => (u.origin === base.origin && !/^\/(api|auth)\//.test(u.pathname)) || u.hostname === DEV_HOST;
  await ctx.route('**/*', route => {
    const r = route.request(), m = r.method(); let u; try { u = new URL(r.url()); } catch (e) { return route.abort(); }
    for (const [re, file, type] of served) { const k = re.exec(r.url()); if (k) { const f = typeof file === 'function' ? file(k) : file; return route.fulfill({ status: 200, contentType: type || (/\.svg$/.test(f) ? 'image/svg+xml' : /\.png$/.test(f) ? 'image/png' : 'image/jpeg'), body: readFileSync(f) }); } }
    if (/\.supabase\.(co|in|net)$/.test(u.hostname) && u.hostname !== DEV_HOST) { fatal = fatal || 'the webapp asked another Supabase project for something (' + u.hostname.replace(/^[a-z0-9]+/, '…') + '): this is not the development database'; return route.abort(); }
    if (m === 'GET' || m === 'HEAD') {
      if (readable(u)) return route.continue();
      const key = u.host + '/' + u.pathname.split('/').slice(1, 3).join('/'); blockedReads.set(key, (blockedReads.get(key) || 0) + 1); return route.abort();
    }
    if (signingIn && m === 'POST' && u.origin === base.origin && u.pathname === '/sign-in') return route.continue();
    refused++; if (refusedList.length < 8) refusedList.push(m + ' ' + r.url().replace(/\?.*/, '').slice(0, 90)); return route.abort();
  });
  /** the session the server sets names the project it was made by: sb-<ref>-auth-token */
  const sessionIsDevelopment = async () => { const refs = new Set((await ctx.cookies()).map(c => (/^sb-([a-z0-9]+)-auth-token/.exec(c.name) || [])[1]).filter(Boolean)); return refs.size === 1 && refs.has(DEV_REF); };
  const page = await ctx.newPage();
  page.on('pageerror', e => console.log('  page error: ' + e.message.split('\n')[0].slice(0, 160)));
  if (signin || !existsSync(AUTH)) {
    if (!env.E2E_TEST_EMAIL || !env.E2E_TEST_PASSWORD) refuse('no seeded test account in .env.local');
    /* before the password is typed: the page's own scripts must name no project but development */
    const others = new Set(), bodies = [];
    const scan = res => { if (res.request().resourceType() === 'script' && new URL(res.url()).origin === base.origin) bodies.push(res.text().then(t => { for (const k of t.matchAll(/([a-z0-9]{20})\.supabase\.co/g)) if (k[1] !== DEV_REF) others.add(k[1]); }).catch(() => {})); };
    page.on('response', scan);
    await page.goto(BASE + '/sign-in', { waitUntil: 'networkidle', timeout: 120000 });
    await Promise.all(bodies); page.off('response', scan);
    if (others.size || fatal) refuse('the webapp running at ' + base.host + ' is not on the development database; nothing was typed');
    signingIn = true;
    await page.getByLabel('Email').fill(env.E2E_TEST_EMAIL);
    await page.getByLabel('Password').fill(env.E2E_TEST_PASSWORD);
    await page.getByRole('button', { name: 'Sign in' }).click();
    await page.waitForURL(/\/dashboard/, { timeout: 120000 });
    signingIn = false;
    if (!(await sessionIsDevelopment())) { rmSync(AUTH, { force: true }); refuse('the session this webapp gave is not the development database\'s; it was not kept'); }
    await ctx.storageState({ path: AUTH }); chmodSync(AUTH, 0o600);
    console.log('signed in as the seeded test account');
  } else if (!(await sessionIsDevelopment())) refuse('the kept session is not the development database\'s: delete it and run with --signin');
  const h = {
    /** answers an address from a local file (a logo, a product picture): nothing is uploaded anywhere */
    serve: (re, file, type) => served.push([re, file, type]),
    /** replaces whole text nodes ({ 'Boost Energy': 'Energy & Tiredness' }), in the page and its same-origin frames */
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
    /* a frame that fails leaves no frame behind: an earlier run's must not be assembled in its place */
    rmSync(join(out, recipe.name + '-' + f.id + '.json'), { force: true });
    const fail = why => { failed++; console.log('[' + recipe.name + '-' + f.id + '] FAILED: ' + why); };
    if (f.viewport) await page.setViewportSize(f.viewport); else await page.setViewportSize({ width: W, height: H });
    let res;
    try {
      /* a path may be a function: an address that holds an id is read from the product at run time, never written down */
      if (!f.stay) { const path = typeof f.path === 'function' ? await f.path(page, h) : f.path; await page.goto(BASE + path, { waitUntil: 'networkidle', timeout: 180000 }); await page.waitForTimeout(1200); }
      await page.evaluate(() => window.scrollTo(0, 0));
      if (f.prepare) await f.prepare(page, h);
      await page.waitForTimeout(400);
      if (fatal) { fail(fatal); break; }
      /* a session that has run out sends every page to the sign-in form, and a drawing of that compares perfectly with itself */
      if (new URL(page.url()).pathname.startsWith('/sign-in')) { fail('the session has run out (the page is the sign-in form): run again with --signin'); break; }
      /* motion is held at a known moment: a looping animation at its start, a finishing one at its end. Two runs
         then draw the same thing, and a spinner is not caught wherever it happened to be */
      await page.evaluate(() => { const hold = doc => { for (const a of doc.getAnimations()) { try { const t = a.effect && a.effect.getComputedTiming(); if (t && t.iterations === Infinity) { a.pause(); a.currentTime = 0; } else a.finish(); } catch (e) {} } doc.querySelectorAll('iframe').forEach(f => { try { if (f.contentDocument) hold(f.contentDocument); } catch (e) {} }); }; hold(document); });
      await page.waitForTimeout(150);
      await page.evaluate(FREEZE);
      res = await page.evaluate(([root, prefix, classes, cutY, srcMap]) => window.__fz({ root, prefix, classes, cutY, srcMap }), [f.root || 'body', recipe.prefix || 'z', classes, f.cutY || 0, SRC_MAP]);
    } catch (e) { fail(e.message.split('\n')[0]); continue; }
    if (res.error) { fail(res.error); continue; }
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
  if (blockedReads.size) console.log('reads refused by the door: ' + [...blockedReads].map(([k, n]) => k + ' x' + n).join(' ; '));
  if (fatal) { console.log('STOPPED: ' + fatal); failed++; }
  /* the session's tokens rotate as it is used: keep the latest, for this machine's user only */
  if (!fatal && existsSync(AUTH)) { await ctx.storageState({ path: AUTH }).catch(() => {}); try { chmodSync(AUTH, 0o600); } catch (e) {} }
  if (failed) { console.log(failed + ' frame(s) failed: nothing of them was written'); process.exitCode = 1; }
} finally { clearTimeout(kill); await br.close(); }
