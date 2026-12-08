#!/usr/bin/env node
// node tools/check-grain.mjs : no drawn, scaled screen of the product carries the grain as an SVG tile.
//
// A Lit ground's grain is an SVG tile in the product. Scaled, as every drawing of the product on this site is,
// Safari leaves a dark line between its repeats: the "small squares" the founder found on the Design film on
// 2026-12-08, which no capture in Chromium ever showed (tools/grain.mjs has the measurement). The screens rig and
// tools/sample-report-grounds.mjs now write the grain as a bitmap; this refuses a sheet where the tile came back,
// a ground that names the bitmap without sizing it, and a bitmap that is missing.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BITMAP, SCALED_SHEETS, TILE } from './grain.mjs';

const SITE = join(dirname(fileURLToPath(import.meta.url)), '..');
const fails = [];
let grounds = 0;
for (const name of SCALED_SHEETS) {
  const file = join(SITE, name);
  if (!existsSync(file)) { fails.push(name + ' is missing'); continue; }
  const css = readFileSync(file, 'utf8');
  const tiles = (css.match(/feTurbulence/g) || []).length;
  if (tiles) fails.push(name + ' carries the grain as an SVG tile in ' + tiles + ' place' + (tiles === 1 ? '' : 's') + ': Safari draws a line between its repeats when the screen is scaled. Run node tools/grain.mjs --apply (films, tour screens) or node tools/sample-report-grounds.mjs --write (sample reports).');
  /* every rule that names the bitmap gives its layer the tile's size, or it repeats at the bitmap's own 320 */
  for (const m of css.matchAll(/\{([^{}]*)\}/g)) {
    const decl = m[1]; if (!decl.includes(BITMAP)) continue;
    grounds++;
    const size = /(?:background-size|--rp-wash-size):\s*([^;]*)/.exec(decl);
    if (!size || !size[1].trim().startsWith(TILE + 'px ' + TILE + 'px')) fails.push(name + ': a ground names ' + BITMAP + ' and does not size it ' + TILE + 'px ' + TILE + 'px');
  }
}
const bitmap = join(SITE, BITMAP);
if (!existsSync(bitmap)) fails.push(BITMAP + ' is missing: node tools/grain.mjs --draw');
else if (statSync(bitmap).size < 2000) fails.push(BITMAP + ' is ' + statSync(bitmap).size + ' bytes, too small to be the grain');
/* a check that finds nothing to check has not passed */
if (!fails.length && !grounds) fails.push('no ground on the site names ' + BITMAP + ': this check found nothing to hold, which is not a pass');

if (fails.length) { console.error('check-grain.mjs: FAILED\n  ' + fails.join('\n  ')); process.exit(1); }
console.log('PASSED: ' + grounds + ' lit ground' + (grounds === 1 ? '' : 's') + ' across ' + SCALED_SHEETS.length + ' sheets carry the grain as a bitmap, sized ' + TILE + 'px, and none as an SVG tile.');
