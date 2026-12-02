/* Where things are, for the screens rig. This site has no dependencies of its
   own: the headless browser and the static server are the workspace's
   (tools/visual-diff), and the webapp the rig draws is the workspace's too,
   run locally. tools/workspace.mjs finds the workspace from any checkout. */
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { findWorkspace } from '../workspace.mjs';

export const SITE = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const WORKSPACE = findWorkspace(SITE);
/** The local webapp: the development server on this machine, never a deployed one. */
export const BASE = process.env.BLEND_WEBAPP_LOCAL || 'http://localhost:3000';
/** The webapp's own local environment file: it names the database and the seeded test account. */
export const ENV_FILE = WORKSPACE ? join(WORKSPACE, 'apps/webapp/.env.local') : null;
/** The static server the visual-diff suite uses, for photographing a site folder. */
export const SERVE = WORKSPACE ? join(WORKSPACE, 'tools/visual-diff/serve.mjs') : null;
/** The site's own pictures, which the rig answers picture addresses from (the demo store's photographs). */
export const PICS = join(SITE, 'images');
/** The development database's project ref, from the workspace's own mapping (the only one it keeps:
 *  apps/webapp/scripts/lib/environments.mjs). The rig refuses any other database, and no ref is written here. */
export async function developmentRef() {
  if (!WORKSPACE) return null;
  const m = await import(pathToFileURL(join(WORKSPACE, 'apps/webapp/scripts/lib/environments.mjs')).href);
  return m.ENVIRONMENTS.development;
}

export async function playwright() {
  const where = [process.env.BLEND_PLAYWRIGHT, WORKSPACE && join(WORKSPACE, 'tools/visual-diff/node_modules/playwright/index.mjs')].filter(Boolean);
  for (const p of where) if (existsSync(p)) return import(pathToFileURL(p).href);
  throw new Error('no headless browser. This site borrows the workspace\'s Playwright (tools/visual-diff: run npm install there), or set BLEND_PLAYWRIGHT to a playwright/index.mjs.');
}
