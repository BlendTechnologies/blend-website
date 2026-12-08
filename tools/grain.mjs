#!/usr/bin/env node
// The lit ground's grain, without the small squares.
//
//   node tools/grain.mjs --draw     draws images/grain-lit.webp again from the product's own tile
//   node tools/grain.mjs --apply    takes the product's tile out of the drawn screens already on the site
//
// WHAT WENT WRONG (founder, 2026-12-08, with a picture of the Design film: "careful it shows small squares").
// A Lit ground in the product is six gradients under a grain: an SVG tile, 160 by 160, that runs a fractal-noise
// filter and repeats. At its own size every repeat lands on whole pixels. Every drawing of the product on this
// site is scaled (a film by its camera, a tour screen by its frame, a sample report by 0.725 or a half), so a tile
// is 72.7 or 116 or 145.44 pixels wide there, and Safari, which draws each repeat of an SVG tile as a picture of
// its own, leaves a line where two repeats do not meet: a pixel with no grain on it, about 14 levels darker than
// its neighbours, every tile, across and down. Chromium does not, which is why no capture and no baseline showed
// it. Measured in Playwright's WebKit at 1440 on the Design film's goals question: a dip of 43 (summed over the
// three channels) every 170 device pixels both ways. With the tile as a bitmap: nothing to measure.
//
// THE CURE. The same grain as a bitmap, which WebKit repeats as one pattern with no joins: 320 pixels square for
// a tile of 160, so it stays sharp up to two device pixels per CSS pixel, drawn once by Chromium from the same
// filter with the filter's region set to the tile, so its edges meet. `seamless` swaps the product's tile for it
// and gives that layer its size (a bitmap of 320 would otherwise repeat every 320).
//
// The product's tile is matched whole. If the product changes its grain (the noise, its strength, the tile's
// size) `seamless` refuses, rather than keep yesterday's bitmap under today's look: draw the bitmap again
// (--draw), bring SVG below up to date, and look at the result in WebKit as well as Chromium.
//
// The site's own grounds (theme.css) carry grain tiles too and are left alone: nothing scales them.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = join(dirname(fileURLToPath(import.meta.url)), '..');
/** The tile's side, in CSS pixels, as the product draws it. */
export const TILE = 160;
/** The product's grain, exactly as its lit ground carries it (apps/webapp/lib/theme/background-wash.ts). */
export const SVG = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .16 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`;
/** The same grain as a bitmap, by its path from the site's root. */
export const BITMAP = 'images/grain-lit.webp';
/** Every stylesheet of drawn, scaled product screens: none of them may carry the SVG tile. */
export const SCALED_SHEETS = ['films.css', 'product-screens.css', 'sample-report.css'];

/* the first comma that is not inside brackets: where a list's first layer ends */
const firstLayerEnd = list => { let depth = 0; for (let i = 0; i < list.length; i++) { const c = list[i]; if (c === '(') depth++; else if (c === ')') depth--; else if (c === ',' && depth === 0) return i; } return list.length; };

/**
 * A ground's layers, with the grain as a bitmap. `image` and `size` are the values of background-image and
 * background-size; `url` is how the bitmap is addressed from where the rule lives. A ground with no grain comes
 * back as it went in.
 */
export function seamless(image, size, url = BITMAP) {
  if (!/feTurbulence/.test(image)) return { image, size };
  if (!image.startsWith(SVG)) throw new Error('the grain on this ground is not the tile tools/grain.mjs knows (the product has changed its grain, or it is no longer the first layer). Draw the bitmap again with --draw, bring SVG in tools/grain.mjs up to date, and look in WebKit.');
  const end = firstLayerEnd(size), first = size.slice(0, end).trim();
  if (first !== 'auto') throw new Error('the grain layer\'s size is "' + first + '", not auto: tools/grain.mjs gives it the tile\'s size and cannot tell what this one means');
  return { image: 'url("' + url + '")' + image.slice(SVG.length), size: TILE + 'px ' + TILE + 'px' + size.slice(end) };
}

/** The same, for a block of declarations that sets background-image and background-size. */
export function seamlessDecl(decl, url = BITMAP) {
  if (!/feTurbulence/.test(decl)) return decl;
  const at = decl.indexOf('background-image:'), i0 = at + 'background-image:'.length;
  const sAt = decl.indexOf('background-size:'), s0 = sAt + 'background-size:'.length;
  if (at < 0 || sAt < 0 || sAt < at) throw new Error('a ground with grain that does not set background-image and then background-size: tools/grain.mjs cannot rewrite it');
  /* the tile's own text has no semicolon, so each value ends at the next one */
  const i1 = decl.indexOf(';', i0), s1 = decl.indexOf(';', s0) < 0 ? decl.length : decl.indexOf(';', s0);
  const r = seamless(decl.slice(i0, i1).trim(), decl.slice(s0, s1).trim(), url);
  return decl.slice(0, i0) + r.image + decl.slice(i1, s0) + r.size + decl.slice(s1);
}

/* ---- run as a command ------------------------------------------------------------ */
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const argv = process.argv.slice(2);
  if (argv.includes('--draw')) {
    const { playwright } = await import('./screens/env.mjs');
    const { chromium } = await playwright();
    const px = TILE * 2;
    const inner = decodeURIComponent(SVG.slice('url("data:image/svg+xml,'.length, -2));
    /* the product's own filter, its region set to the tile: stitchTiles makes a region's edges meet, and the
       default region is a tenth wider than the tile on every side */
    const svg = inner.replace("width='160' height='160'", "width='" + px + "' height='" + px + "' viewBox='0 0 " + TILE + ' ' + TILE + "'").replace("<filter id='n'>", "<filter id='n' x='0' y='0' width='100%' height='100%'>");
    if (svg === inner || !svg.includes("x='0' y='0'")) throw new Error('the tile is not written the way --draw reads it');
    const br = await chromium.launch();
    try {
      const p = await br.newPage();
      const r = await p.evaluate(async ([svg, px]) => {
        const img = new Image(); img.src = 'data:image/svg+xml,' + encodeURIComponent(svg); await img.decode();
        const c = document.createElement('canvas'); c.width = px; c.height = px; const g = c.getContext('2d'); g.drawImage(img, 0, 0, px, px);
        const d = g.getImageData(0, 0, px, px).data; let sum = 0, edge = 0, inside = 0;
        for (let i = 3; i < d.length; i += 4) sum += d[i];
        for (let y = 0; y < px; y++) { edge += Math.abs(d[(y * px + px - 1) * 4 + 3] - d[(y * px) * 4 + 3]); inside += Math.abs(d[(y * px + px / 2) * 4 + 3] - d[(y * px + px / 2 + 1) * 4 + 3]); }
        return { webp: c.toDataURL('image/webp', 1), mean: sum / (px * px), edge: edge / px, inside: inside / px };
      }, [svg, px]);
      /* a tile whose edges do not meet would put the squares back as a step in the grain */
      if (!(r.mean > 5) || r.edge > r.inside * 1.5) throw new Error('not written: the bitmap is empty or its edges do not meet (mean alpha ' + r.mean.toFixed(1) + ', step across the edge ' + r.edge.toFixed(1) + ' against ' + r.inside.toFixed(1) + ' inside)');
      const buf = Buffer.from(r.webp.split(',')[1], 'base64');
      writeFileSync(join(SITE, BITMAP), buf);
      console.log('written: ' + BITMAP + ', ' + px + ' by ' + px + ', ' + buf.length + ' bytes; mean alpha ' + r.mean.toFixed(1) + ' of 255, step across the edge ' + r.edge.toFixed(1) + ' against ' + r.inside.toFixed(1) + ' between two columns inside');
    } finally { await br.close(); }
  } else if (argv.includes('--apply')) {
    /* films.css and product-screens.css are the screens rig's (it now does this as it writes them); this is the
       same function over what it had already written. sample-report.css is tools/sample-report-grounds.mjs's. */
    for (const name of ['films.css', 'product-screens.css']) {
      const file = join(SITE, name); let n = 0;
      const css = readFileSync(file, 'utf8').replace(/\{([^{}]*feTurbulence[^{}]*)\}/g, (all, decl) => { n++; return '{' + seamlessDecl(decl) + '}'; });
      if (n) writeFileSync(file, css);
      console.log(name + ': ' + n + ' ground' + (n === 1 ? '' : 's') + ' rewritten');
    }
    console.log('sample-report.css: run node tools/sample-report-grounds.mjs --write');
  } else {
    console.log('node tools/grain.mjs --draw | --apply   (the check is tools/check-grain.mjs)');
  }
}
