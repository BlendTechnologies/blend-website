// The dates in sitemap.xml are the dates the pages last changed.
//
//   node tools/check-sitemap.mjs           refuses a date that has fallen behind its page
//   node tools/check-sitemap.mjs --write   writes each date from git
//
// A crawler reads <lastmod> to decide what to fetch again. On 2026-12-23 every
// date in the sitemap lay between 29 July and 11 October, though the price and
// the Terms had changed in December, and a search index was still returning the
// plans the site had dropped: "Starter from $49/month". Nothing compared the
// dates with the pages, so they were right on the day they were typed and
// never again.
//
// A page's date is the date of the last commit that touched its file (and, for
// the sample report, the three reports it draws). A squash merge is dated the
// day it merges, which can be days after the branch wrote the sitemap, so a
// date may trail its page by up to a week. More than that is refused.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const site = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITEMAP = join(site, 'sitemap.xml');
const ORIGIN = 'https://www.blend-technologies.com';
const SLACK_DAYS = 7;
const write = process.argv.includes('--write');

const git = (...args) => execFileSync('git', args, { cwd: site, encoding: 'utf8' }).trim();

/* A shallow checkout knows one commit, so every page would seem to have
   changed on the same day. Saying so is the only honest answer. */
if (git('rev-parse', '--is-shallow-repository') === 'true') {
  console.error('NOT MEASURED: this checkout is shallow, so git cannot say when each page last changed.\n'
    + '  Fetch the history in full (git fetch --unshallow; fetch-depth: 0 in a workflow) and run it again.');
  process.exit(1);
}

/** The files a page is drawn from. */
function sources(path) {
  const files = [];
  if (path === '/') files.push('index.html');
  else if (existsSync(join(site, path.slice(1) + '.html'))) files.push(path.slice(1) + '.html');
  else if (existsSync(join(site, path.slice(1), 'index.html'))) files.push(path.slice(1) + '/index.html');
  if (path === '/sample-report') files.push('sample-report-alex.json', 'sample-report-helen.json', 'sample-report-sam.json');
  return files;
}

const days = (a, b) => Math.round((Date.parse(a) - Date.parse(b)) / 86400000);
const today = new Date().toISOString().slice(0, 10);

let xml = readFileSync(SITEMAP, 'utf8');
const entries = [...xml.matchAll(/<url>\s*<loc>([^<]+)<\/loc>\s*<lastmod>([^<]+)<\/lastmod>/g)];
const urls = [...xml.matchAll(/<url>/g)].length;
const problems = [];
if (!entries.length || entries.length !== urls) {
  problems.push(`${urls} <url> entries, ${entries.length} of them with a <loc> followed by a <lastmod>: every entry needs both, in that order`);
}

let changed = 0;
for (const [whole, loc, lastmod] of entries) {
  if (!loc.startsWith(ORIGIN)) { problems.push(`${loc}: not an address on ${ORIGIN}`); continue; }
  const path = loc.slice(ORIGIN.length) || '/';
  const files = sources(path);
  if (!files.length) { problems.push(`${loc}: no page file for it in this repository`); continue; }
  const date = git('log', '-1', '--format=%cs', '--', ...files);
  if (!date) { problems.push(`${loc}: git has no commit for ${files.join(', ')}`); continue; }
  if (write) {
    if (date !== lastmod) {
      xml = xml.replace(whole, whole.replace(`<lastmod>${lastmod}</lastmod>`, `<lastmod>${date}</lastmod>`));
      console.log(`  ${path}: ${lastmod} -> ${date}`);
      changed++;
    }
    continue;
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(lastmod)) problems.push(`${loc}: "${lastmod}" is not a date written YYYY-MM-DD`);
  else if (days(date, lastmod) > SLACK_DAYS) problems.push(`${loc}: the sitemap says ${lastmod}, the page last changed on ${date} (${files[0]})`);
  else if (days(lastmod, today) > 1) problems.push(`${loc}: the sitemap says ${lastmod}, which has not happened yet`);
}

if (write && !problems.length) {
  if (changed) writeFileSync(SITEMAP, xml);
  console.log(changed ? `WROTE: ${changed} date(s) in sitemap.xml, from git.` : 'Nothing to write: every date is already the one git gives.');
  process.exit(0);
}
if (problems.length) {
  console.error('REFUSED: sitemap.xml and the pages disagree.\n  ' + problems.join('\n  ')
    + '\n\n  node tools/check-sitemap.mjs --write   writes the dates from git. Commit the pages first.');
  process.exit(1);
}
console.log(`PASSED: the ${entries.length} dates in sitemap.xml are within ${SLACK_DAYS} days of each page's last change.`);
