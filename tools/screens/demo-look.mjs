#!/usr/bin/env node
// node tools/screens/demo-look.mjs            says whether demo-look.json is still the live demo quiz's look
// node tools/screens/demo-look.mjs --write    reads it again and writes demo-look.json
//
// The captured screens show Blend Demo in the look its live quiz has. That look is a brand's theme, saved in the
// product, so it moves whenever somebody restyles the demo and nothing in a repository says so. This reads it from
// the quiz's public page: ONE GET of the page a visitor opens, with no script run, so no quiz is started and
// nothing is recorded (the page is a read: apps/webapp/app/quiz/[embedKey]/page.tsx loads the theme and renders).
// The theme travels to the quiz runtime in the page's own payload, which is where it is taken from.
//
// Since 2026-12-02 a section of the quiz can carry a colour of its own (a screen's background tint, webapp #1884,
// and the Demo template gives each section one, #1910). That is not in the theme: it is on each screen, in the
// quiz's published definition. So a second GET reads the definition, the one the quiz runtime makes before it draws
// its first screen and tools/replay-sample-report.mjs --plan makes (app/api/embed/[embedKey]/quiz/route.ts: it
// resolves the brand, loads the current publication and returns it; it writes nothing). Kept as `tints`: every
// screen that has one, by its stable id.
//
// Since 2026-12-03 the results page's own words are read too. A brand words and styles the top of its report in the
// results editor (the title, the sentence under it, each section heading: report_config.labels and labelStyles), and
// on 3 December the demo's title became the customer's first name in a light italic, its headings regular weight and
// its sentence grey, hours after the films had been captured with the product's default words. That is in neither
// the theme nor the definition, and no public payload holds it as data, so it is read as the page renders it: a
// THIRD GET, of the results page of a submission this site already records (Alex's, the page
// tools/replay-sample-report.mjs --extract reads; nothing is submitted). Kept as `report`: the title's markup with the
// name left as {name}, the sentence's with the number left as {count}, and each heading's emphasis by its words.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const FILE = join(HERE, 'demo-look.json');
/* the demo's embed key lives in one place: the tool that replays the sample reports */
const KEY = (/const KEY = '([0-9a-f]{32})'/.exec(readFileSync(join(HERE, '..', 'replay-sample-report.mjs'), 'utf8')) || [])[1];
if (!KEY) { console.log('NOT MEASURED: tools/replay-sample-report.mjs no longer names the demo\'s embed key'); process.exit(2); }

const res = await fetch('https://app.blend-technologies.com/quiz/' + KEY, { headers: { accept: 'text/html' } });
const html = await res.text();
const at = html.indexOf('\\"theme\\":');
if (res.status !== 200 || at < 0) { console.log('NOT MEASURED: the demo quiz page answered ' + res.status + ' and ' + (at < 0 ? 'carries no theme' : 'a theme')); process.exit(2); }
const text = html.slice(at + '\\"theme\\":'.length).replace(/\\"/g, '"').replace(/\\\\/g, '\\');
let depth = 0, end = -1;
for (let i = 0; i < text.length; i++) { if (text[i] === '{') depth++; else if (text[i] === '}' && --depth === 0) { end = i + 1; break; } }
let theme = null; try { theme = JSON.parse(text.slice(0, end)); } catch (e) { theme = null; }
/* a probe that reads nothing is a broken probe: the theme must have the parts a quiz cannot be drawn without */
if (!theme || !theme.colors || !theme.colors.background || !theme.layout || !theme.controls || !theme.typography) { console.log('NOT MEASURED: what the page carries is not a theme'); process.exit(2); }

/* the screens' own tints, from the published definition */
const dres = await fetch('https://app.blend-technologies.com/api/embed/' + KEY + '/quiz', { headers: { accept: 'application/json' } });
let def = null; try { def = await dres.json(); } catch (e) { def = null; }
const qs = def && def.definition && Array.isArray(def.definition.questions) ? def.definition.questions : [];
/* a definition with a handful of screens is not the demo's quiz: say so rather than report "no section has a colour" */
if (dres.status !== 200 || qs.length < 20 || !qs.every(q => q.stableQuestionId)) { console.log('NOT MEASURED: the demo quiz\'s definition answered ' + dres.status + ' with ' + qs.length + ' screens'); process.exit(2); }
const tints = {};
for (const q of qs) { const t = q.screenStyle && q.screenStyle.backgroundTint; if (t) tints[q.stableQuestionId] = t; }

/* the results page's words, as the brand saved them and as a customer sees them */
const ALEX = JSON.parse(readFileSync(join(HERE, '..', '..', 'sample-report-alex.json'), 'utf8'));
const who = String(((ALEX.request.values || []).find(v => v.question_id === '004XWHAT') || {}).value || '');
const rres = await fetch('https://app.blend-technologies.com/quiz/' + KEY + '/results/' + ALEX.run.submission_id, { headers: { accept: 'text/html' } });
const rhtml = await rres.text();
const attr = (attrs, n) => ((new RegExp('\\b' + n + '="([^"]*)"').exec(attrs) || [])[1] || '').replace(/&quot;/g, '"');
const words = h => h.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, '\u00a0').replace(/&amp;/g, '&').trim();
/* only the marks the product's rich text draws: anything else is not a title this tool knows how to keep */
const known = h => !/<(?!\/?(?:span|strong|em)\b)/i.test(h) && !/<[a-z]+\s[^>]*\b(?!style=|class=)[a-z-]+=/i.test(h);
const h1 = /<h1([^>]*)>([\s\S]*?)<\/h1>/.exec(rhtml);
const lead = h1 && /<p([^>]*)>([\s\S]*?)<\/p>/.exec(rhtml.slice(h1.index + h1[0].length, h1.index + h1[0].length + 3000));
const h2s = [...rhtml.matchAll(/<h2([^>]*)>([\s\S]*?)<\/h2>/g)].filter(m => words(m[2]));
/* a probe that reads nothing is a broken probe: the page must be Alex's report, with its sections and its count */
if (rres.status !== 200 || !who || !h1 || !lead || h2s.length < 4 || !/\d+ products? for you/.test(words(lead[2])) || !known(h1[2]) || !known(lead[2])) {
  console.log('NOT MEASURED: the demo\'s results page for the recorded submission answered ' + rres.status + ' and is not a report this tool reads (title ' + !!h1 + ', sentence ' + !!lead + ', ' + h2s.length + ' section headings)'); process.exit(2);
}
const titleHtml = h1[2].includes(who) ? h1[2].split(who).join('{name}') : h1[2];
const report = {
  customer: who,
  /* `hidden`: the brand has switched the title off (the report editor's "Hide title" on the top section). The product
     keeps the heading for screen readers and draws nothing: its h1 carries sr-only (components/wellness-report.tsx,
     hideTitle). Until 2026-12-08 this read the words and not the class, and a film drew a title no customer sees. */
  title: { style: attr(h1[1], 'style'), html: titleHtml, hidden: /(^|\s)sr-only(\s|$)/.test(attr(h1[1], 'class')) },
  intro: { style: attr(lead[1], 'style'), html: lead[2].replace(/(\d+)( products? for you)/, '{count}$2') },
  headings: Object.fromEntries(h2s.map(m => [words(m[2]), attr(m[1], 'style')])),
};

const kept = JSON.parse(readFileSync(FILE, 'utf8'));
const flat = (o, p = '', out = {}) => { for (const [k, v] of Object.entries(o || {})) { if (v && typeof v === 'object' && !Array.isArray(v)) flat(v, p + k + '.', out); else out[p + k] = JSON.stringify(v); } return out; };
const a = flat({ theme: kept.theme, tints: kept.tints || {}, report: kept.report || {} }), b = flat({ theme, tints, report });
const moved = [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(k => a[k] !== b[k]).map(k => '  ' + k + ': was ' + a[k] + ', is ' + b[k]);
const colours = [...new Set(Object.values(tints))];
if (!moved.length) { console.log('demo-look.json is the live demo\'s look (read ' + kept.read + ': ' + Object.keys(flat(theme)).length + ' values of the theme, ' + Object.keys(tints).length + ' of ' + qs.length + ' screens tinted, in ' + colours.length + ' colours, and the results page\'s title, sentence and ' + Object.keys(report.headings).length + ' section headings as the brand worded them).'); process.exit(0); }
console.log('The live demo\'s look has moved since ' + kept.read + ':\n' + moved.join('\n'));
if (process.argv.includes('--write')) {
  writeFileSync(FILE, JSON.stringify({ _: kept._, read: new Date().toISOString().slice(0, 10), theme, tints, report }, null, 2) + '\n');
  console.log('demo-look.json written. Draw the screens again: node tools/screens/build.mjs');
} else { console.log('Run with --write to take it, then draw the screens again.'); process.exitCode = 1; }
