// node crop.mjs <in png> <out png> <x> <y> <w> <h> [scale] : a part of a picture, optionally scaled.
import { readFileSync, writeFileSync } from 'node:fs';
import { SERVE, playwright } from './env.mjs';
const { chromium } = await playwright();
const [inp, out, x, y, w, h, s = '1'] = process.argv.slice(2);
const br = await chromium.launch();
try {
  const p = await br.newPage({ viewport: { width: Math.round(+w * +s), height: Math.round(+h * +s) }, deviceScaleFactor: 1 });
  await p.setContent('<body style="margin:0;overflow:hidden"><div style="width:' + w + 'px;height:' + h + 'px;overflow:hidden;transform:scale(' + s + ');transform-origin:0 0"><img style="display:block;margin:-' + y + 'px 0 0 -' + x + 'px" src="data:image/png;base64,' + readFileSync(inp).toString('base64') + '"></div></body>');
  await p.waitForTimeout(300); await p.screenshot({ path: out });
} finally { await br.close(); }
