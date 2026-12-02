#!/usr/bin/env node
/**
 * Draw the product screens again from the product.
 *
 *   node tools/screens/build.mjs                 every film that has a recipe, and the tour's captured screen
 *   node tools/screens/build.mjs catalogue match  these films (catalogue, match, design, recommend, launch; results is the tour's screen)
 *     --signin        sign in again as the webapp's seeded test account (the session is kept beside the frames)
 *     --frames <dir>  where the frames and the comparison pictures go (default: a folder in the system's temp)
 *     --dry           capture and compare, assemble nothing
 *
 * WHAT IT NEEDS. The webapp running locally from the workspace (apps/webapp, `npm run dev`, port 3000) against the
 * DEVELOPMENT database, whose seeded test account it signs in as. It refuses a webapp on another machine or
 * another database, and its browser lets through only reads of that webapp and of the development project
 * (tools/screens/README.md, "The door").
 *
 * WHAT IT DOES. For each film: tools/screens/capture.mjs runs films/<name>.recipe.mjs (the states of the product
 * the film moves through), draws each state as static markup by measurement and says how many pixels of the
 * drawing differ from the product's own picture; tools/screens/assemble.mjs puts the frames and
 * films/<name>.film.mjs (the beats) into how-it-works.html, films.css and films.js.
 *
 * Nothing it writes ships by itself. Read every beat (tools/screens/filmcap.mjs), then show the founder on desktop.
 */
import { existsSync, mkdirSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITE } from './env.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2);
const after = f => { const i = argv.indexOf(f); return i >= 0 ? argv[i + 1] : null; };
const frames = after('--frames') || join(tmpdir(), 'blend-screens');
const dry = argv.includes('--dry'), signin = argv.includes('--signin');
const all = readdirSync(join(HERE, 'films')).filter(f => f.endsWith('.recipe.mjs')).map(f => f.replace('.recipe.mjs', ''));
const want = argv.filter((a, i) => !a.startsWith('--') && argv[i - 1] !== '--frames');
const films = want.length ? want : all.filter(n => existsSync(join(HERE, 'films', n + '.film.mjs')) || existsSync(join(HERE, 'films', n + '.screen.mjs')));
mkdirSync(frames, { recursive: true });
let failed = 0, first = true;
for (const name of films) {
  const recipe = join(HERE, 'films', name + '.recipe.mjs'), film = join(HERE, 'films', name + '.film.mjs');
  if (!existsSync(recipe)) { console.log('no recipe for ' + name + ' (have: ' + all.join(', ') + ')'); failed++; continue; }
  console.log('\n==== ' + name + ': the product, drawn');
  const cap = spawnSync(process.execPath, [join(HERE, 'capture.mjs'), recipe, frames, ...(signin && first ? ['--signin'] : [])], { stdio: 'inherit' });
  first = false;
  if (cap.status !== 0) { console.log(name + ': capture failed; nothing assembled'); failed++; continue; }
  const screen = join(HERE, 'films', name + '.screen.mjs');
  if (existsSync(screen)) {
    /* a still screen (the home tour's): one state, placed in its page */
    if (dry) { console.log(name + ': captured; not placed (--dry)'); continue; }
    console.log('==== ' + name + ': the screen, placed');
    if (spawnSync(process.execPath, [join(HERE, 'screen.mjs'), screen, frames, SITE], { stdio: 'inherit' }).status !== 0) failed++;
    continue;
  }
  if (!existsSync(film)) { console.log(name + ': frames only (no films/' + name + '.film.mjs)'); continue; }
  console.log('==== ' + name + ': the film, assembled');
  const asm = spawnSync(process.execPath, [join(HERE, 'assemble.mjs'), film, frames, SITE, ...(dry ? ['--dry'] : [])], { stdio: 'inherit' });
  if (asm.status !== 0) failed++;
}
console.log('\nFrames and comparison pictures: ' + frames + (failed ? '\n' + failed + ' film(s) failed.' : ''));
process.exit(failed ? 1 : 0);
