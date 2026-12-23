// Tells the search engines that take IndexNow (Bing among them) that the pages
// in sitemap.xml have changed, so they fetch them again without waiting for
// their own schedule. Google does not take IndexNow: it reads the sitemap's
// dates, or is asked from Search Console.
//
//   node tools/indexnow.mjs --dry-run   prints what would be sent, sends nothing
//   node tools/indexnow.mjs             sends it
//
// Run it by hand after a change to what a page SAYS has been deployed, not on
// every merge. The key is the name and the whole content of the one
// 32-character .txt file at the root of the site. It is public by design: the
// engine fetches that file to see that whoever sent the list also runs the
// site. So the list is sent only once the live site serves the file.
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const site = join(dirname(fileURLToPath(import.meta.url)), '..');
const HOST = 'www.blend-technologies.com';
const dry = process.argv.includes('--dry-run');

const keyFiles = readdirSync(site).filter(f => /^[0-9a-f]{32}\.txt$/.test(f));
if (keyFiles.length !== 1) {
  console.error(`REFUSED: expected one key file at the root of the site, found ${keyFiles.length}.`);
  process.exit(1);
}
const key = keyFiles[0].slice(0, 32);
if (readFileSync(join(site, keyFiles[0]), 'utf8').trim() !== key) {
  console.error(`REFUSED: ${keyFiles[0]} does not contain its own name, so no engine would accept it.`);
  process.exit(1);
}

const urlList = [...readFileSync(join(site, 'sitemap.xml'), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
const stray = urlList.filter(u => new URL(u).host !== HOST);
if (!urlList.length || stray.length) {
  console.error(`REFUSED: sitemap.xml lists ${urlList.length} address(es), ${stray.length} of them not on ${HOST}.`);
  process.exit(1);
}
const keyLocation = `https://${HOST}/${keyFiles[0]}`;
const body = { host: HOST, key, keyLocation, urlList };

if (dry) {
  console.log(`DRY RUN: would send ${urlList.length} address(es) to api.indexnow.org, key file ${keyLocation}`);
  for (const u of urlList) console.log('  ' + u);
  process.exit(0);
}

const live = await fetch(keyLocation).then(async r => (r.ok ? (await r.text()).trim() : `HTTP ${r.status}`), e => String(e));
if (live !== key) {
  console.error(`REFUSED: the live site does not serve the key file yet (${keyLocation} answered "${live.slice(0, 40)}").\n`
    + '  Send the list after the deploy that carries the file, or the engine will reject it.');
  process.exit(1);
}

const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'content-type': 'application/json; charset=utf-8' },
  body: JSON.stringify(body),
});
if (res.status !== 200 && res.status !== 202) {
  console.error(`REFUSED by the engine: HTTP ${res.status} ${(await res.text()).slice(0, 200)}`);
  process.exit(1);
}
console.log(`SENT: ${urlList.length} address(es), HTTP ${res.status}`
  + (res.status === 202 ? ' (received; the key is still to be verified).' : ' (accepted).'));
