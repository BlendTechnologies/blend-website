// node shot.mjs <site dir> <page.html> <css selector> <out png> [width] [wait ms] [scale] : one element of a site page, photographed.
import { spawn } from 'node:child_process';
import { SERVE, playwright } from './env.mjs';
const { chromium } = await playwright();
const [dir, pg, sel, out, w = '1440', wait = '2500', scale = '1'] = process.argv.slice(2);
const port = 8900 + Math.floor(Math.random() * 90);
const srv = spawn(process.execPath, [SERVE, dir], { env: { ...process.env, PORT: String(port) }, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 900));
const br = await chromium.launch();
try {
  const p = await br.newPage({ viewport: { width: +w, height: 900 }, deviceScaleFactor: +scale });
  p.on('pageerror', e => console.log('PAGE ERROR ' + e.message));
  await p.goto('http://127.0.0.1:' + port + '/' + pg, { waitUntil: 'load' });
  await p.evaluate(() => { document.querySelector('#blend-cookie-reject')?.click(); document.querySelector('#blend-cookie-banner')?.remove(); });
  const el = p.locator(sel).first(); await el.scrollIntoViewIfNeeded(); await p.waitForTimeout(+wait);
  await el.screenshot({ path: out }); console.log('ok ' + JSON.stringify(await el.boundingBox()));
} finally { await br.close(); srv.kill(); }
