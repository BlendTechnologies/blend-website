// node sheet.mjs <out png> <cols> <cell width> <img> [<img> ...] : a contact sheet, each picture labelled with its file name.
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { SERVE, playwright } from './env.mjs';
const { chromium } = await playwright();
const [out, cols, cw, ...imgs] = process.argv.slice(2);
const br = await chromium.launch();
try {
  const p = await br.newPage({ viewport: { width: +cols * (+cw + 12) + 12, height: 400 }, deviceScaleFactor: 1 });
  await p.setContent('<body style="margin:12px;background:#222;font:11px system-ui;color:#ddd"><div style="display:grid;grid-template-columns:repeat(' + cols + ',' + cw + 'px);gap:12px">' + imgs.map(f => '<figure style="margin:0"><img style="width:100%;display:block" src="data:image/png;base64,' + readFileSync(f).toString('base64') + '"><figcaption>' + basename(f) + '</figcaption></figure>').join('') + '</div></body>');
  await p.waitForTimeout(500); await p.screenshot({ path: out, fullPage: true });
} finally { await br.close(); }
