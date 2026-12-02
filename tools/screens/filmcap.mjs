// node tools/screens/filmcap.mjs <site dir> <out dir> [film ...] [--scale N] : every beat of the films on /how-it-works, held still.
// films.js is kept from loading, so nothing advances by itself; this script sets the same is-pN classes it would,
// waits for the transitions, and photographs the film's window. One PNG per beat: film-<name>-<NN>.png.
// Also writes tour-<step>.png: each of the home tour's four screens as the tour frames it at 1440.
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { SERVE, playwright } from './env.mjs';
const { chromium } = await playwright();
const argv = process.argv.slice(2);
const si = argv.indexOf('--scale'); const scale = si >= 0 ? +argv[si + 1] : 1; if (si >= 0) argv.splice(si, 2);
const [dir, out, ...only] = argv; mkdirSync(out, { recursive: true });
/* how many beats each film has is the film's own business: read from the site's films.js, never kept here */
const BEATS = {};
for (const m of readFileSync(join(dir, 'films.js'), 'utf8').matchAll(/\n {4}([a-z]+): \{ ms: \[[^\]]*\], n: (\d+)/g)) BEATS[m[1]] = +m[2];
if (!Object.keys(BEATS).length) { console.log('no films found in ' + join(dir, 'films.js')); process.exit(1); }
for (let i = 0; i < only.length; i++) { const m = /^([a-z-]+):(\d+)$/.exec(only[i]); if (m) { BEATS[m[1]] = +m[2]; only[i] = m[1]; } }
const port = 8900 + Math.floor(Math.random() * 90);
const srv = spawn(process.execPath, [SERVE, dir], { env: { ...process.env, PORT: String(port) }, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 900));
const br = await chromium.launch();
const kill = setTimeout(() => { console.log('TIMEOUT'); process.exit(3); }, 560000);
const noBanner = p => p.evaluate(() => { document.querySelector('#blend-cookie-reject')?.click(); document.querySelector('#blend-cookie-banner')?.remove(); });
try {
  const ctx = await br.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: scale, reducedMotion: 'no-preference' });
  await ctx.route('**/films.js*', r => r.abort());
  const h = await ctx.newPage();
  h.on('pageerror', e => console.log('PAGE ERROR ' + e.message));
  await h.goto('http://127.0.0.1:' + port + '/how-it-works.html', { waitUntil: 'load', timeout: 30000 }); await noBanner(h);
  const films = await h.evaluate(() => [...document.querySelectorAll('.hw-screen, .hw-shot[data-demo]')].map(e => e.dataset.demo).filter(Boolean));
  console.log('films on the page: ' + [...new Set(films)].join(', '));
  for (const name of Object.keys(BEATS)) {
    if (only.length && !only.includes(name)) continue;
    const ok = await h.evaluate(async name => {
      const sc = document.querySelector('.hw-screen[data-demo="' + name + '"]') || document.querySelector('.hw-shot[data-demo="' + name + '"] .hw-screen');
      if (!sc) return false;
      const fig = sc.closest('.hw-shot');
      const step = fig.dataset.step; const anchor = document.querySelector('article.hw-zone[data-step="' + step + '"]');
      if (anchor) { const r = anchor.getBoundingClientRect(); window.scrollBy(0, r.top + r.height / 2 - innerHeight / 2); }
      await new Promise(r => setTimeout(r, 1100));
      document.querySelectorAll('.hw-shot').forEach(f => { f.classList.toggle('is-active', f === fig); f.classList.remove('is-down', 'is-up'); });
      await new Promise(r => setTimeout(r, 400));
      const w = sc.querySelector('.hw-win'); w.style.setProperty('--k', (w.clientWidth / 2000).toFixed(4));
      window.__sc = sc; return fig.classList.contains('is-active') ? 'active' : 'NOT ACTIVE (step ' + step + ')';
    }, name);
    console.log(name + ': ' + ok);
    if (!ok) continue;
    for (let p = 0; p < BEATS[name]; p++) {
      await h.evaluate(p => { const sc = window.__sc; for (let i = 1; i < 18; i++) sc.classList.toggle('is-p' + i, i <= p); }, p);
      await h.waitForTimeout(p === 0 ? 700 : 2600);
      const box = await h.evaluate(() => { const r = window.__sc.querySelector('.hw-win').getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; });
      await h.screenshot({ path: join(out, 'film-' + name + '-' + String(p).padStart(2, '0') + '.png'), clip: box });
    }
  }
  if (!only.length || only.includes('tour')) {
    const p = await ctx.newPage();
    await p.goto('http://127.0.0.1:' + port + '/index.html', { waitUntil: 'load', timeout: 30000 }); await noBanner(p);
    await p.waitForTimeout(800);
    const info = await p.evaluate(() => { const t = document.querySelector('#product'); const r = t.getBoundingClientRect(); return { top: r.top + scrollY, h: r.height, steps: t.querySelectorAll('.tour-media').length }; });
    console.log('tour: ' + JSON.stringify(info));
    const N = 24;
    for (let i = 0; i <= N; i++) {
      const y = info.top + (info.h - 900) * i / N;
      await p.evaluate(y => window.scrollTo({ top: y, behavior: 'instant' }), y); await p.waitForTimeout(900);
      const st = await p.evaluate(() => document.querySelector('#product').dataset.step);
      await p.screenshot({ path: join(out, 'tour-' + String(i).padStart(2, '0') + '-step' + st + '.png') });
    }
  }
  console.log('done');
} finally { clearTimeout(kill); await br.close(); srv.kill(); }
