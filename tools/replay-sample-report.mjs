#!/usr/bin/env node
/**
 * The three sample reports: re-run each persona through the live demo and say
 * what moved.
 *
 * WHY THIS EXISTS. /sample-report draws three reports from the engine's own
 * output for three personas, vendored as sample-report-{alex,sam,helen}.json
 * with the request that produced each. They were replayed on 2026-11-11 by a
 * script that lived in a session scratchpad and was never committed, so the
 * figures could be checked (tools/check-sample-report.mjs holds the page to the
 * files) but not re-run: the first refresh report (tools/refresh.mjs,
 * 2026-11-15) had to list all three under "needs a hand". This is that script,
 * committed, with the parts it was missing.
 *
 *   node tools/replay-sample-report.mjs --plan                 read-only: do the recorded requests still fit the live quiz?
 *   node tools/replay-sample-report.mjs --extract [who ...]    read the RECORDED submissions' results pages again; no new submission
 *   node tools/replay-sample-report.mjs --report  [who ...]    replay, extract, compare with the files here; write nothing
 *   node tools/replay-sample-report.mjs --write   [who ...]    replay, extract, write the files, redraw the page, stamp sources.json
 *   node tools/replay-sample-report.mjs --redraw [--check]     draw the page from the files here, no network; --check only says whether it would change
 *     --keep <dir>   save every results page, submission transcript and extract there
 *     --pages <dir>  with --extract: read the results pages an earlier --keep saved there, not the live ones
 *     --runs <dir>   with a named submission: the folder an earlier --keep left run-<persona>.json in, so the file
 *                    records the publication and the time of the replay that made that submission
 *     alex=<submission id>[:<recommendation id>]   with --extract, --report or --write: read THAT
 *                    submission's page instead of making one. For the day the reader breaks
 *                    after the results page is redesigned and the submissions already exist.
 *
 * WHAT A REPLAY IS. The request in each file is the persona's answers by their
 * stable ids. It is first planned against the live quiz definition
 * (GET /api/embed/<key>/quiz) with the webapp's own visibility rules
 * (lib/quiz/visibility.ts, ported below): a question the quiz would not show
 * must not be answered, a required one it would show must be, every id must
 * still exist, no chosen option may be gated off by another answer. A persona
 * whose request no longer fits is reported and not run. Then: one submission
 * pinned to the publication just read, one PUT per answered question, complete.
 * That is a REAL submission on the Blend Demo tenant and counts in the demo's
 * analytics, as the 2026-11-11 ones did; it is why --plan, --extract and
 * --redraw exist, and why --report says so before it runs.
 *
 * WHAT IS EXTRACTED. The figures are read from the submission's RENDERED
 * results page in a headless browser, not from the engine's JSON: the page is
 * what a customer sees, and everything a card says beyond the dose comes from
 * the brand's catalogue and the webapp's wording. The browser is the
 * workspace's Playwright (tools/visual-diff/node_modules), found through
 * tools/workspace.mjs or named by BLEND_PLAYWRIGHT; this site has no
 * dependencies of its own.
 *
 * THE PAGE IT READS. Written against the results page as redesigned on
 * 2026-11-19 and 2026-11-20 (webapp #1583 to #1605): a product is a list item
 * under "Recommended products" with its name, tier badge, goal pills, sub-goal
 * pills, why, a When/Serving row whose labels are visually hidden, "Your match"
 * dots and price; its <dialog> repeats that with the full description. The
 * products under "Other products in this range" are alternatives: listed by
 * name, never read as picks. The first reader keyed on every <dialog> and a
 * "Why:" prefix, and on 2026-11-20 it read 29 alternatives as picks and no why
 * at all; the guard below refused all three personas, as it should.
 *
 * AND AS IT STOOD ON 2026-11-27 (webapp #1716 to #1764). The other products
 * sit under a plain heading, "More from {brand}", the brand's top ten, some of
 * them behind a "Show more". A card's note is several lines. The boxed notes
 * after the plan have more than one title and may cite a "Source". The legal
 * footer opens with the diet statement. And the bars follow the cart: each bar
 * that can move carries the diet's share, every product's share by its id and
 * its share of the safe upper limit, each buy control carries its product's id,
 * and every nutrient that is on track is in the breakdown, hidden, for the cart
 * that takes it over its limit. All of that is read off the page as it is
 * served: no button is pressed. The reader of 2026-11-20 refused all three
 * personas that day, on the hidden rows, which have no sources line.
 *
 * AND AS IT STANDS SINCE 2026-12-02 (webapp #1899 to #1908). The sections were
 * renamed: "About you", "What you want to work on", "Your plan", "Your day at a
 * glance", "Nutrients to focus on". The intro counts products, not key areas
 * ("we have chosen 4 products for you", the count in the brand's accent). The
 * dots are "Fits your answers". A nutrient's food line opens "Found in" and a
 * row may say one thing more under it. The reader of 2026-11-27 found no
 * profile, no goals, no macros and no number in the intro, and refused all
 * three personas, as it should; it was mended against the recorded
 * submissions' pages, with no new submission.
 *
 * A PROBE THAT READS NOTHING IS BROKEN. A page with no products, no macros, a
 * bar in a colour this site has no class for, a macro label this tool has never
 * met: each is reported as "not measured" and nothing of that persona is
 * written. The measuring apparatus is the first suspect, never the engine
 * (workspace CLAUDE.md, Measurement Discipline).
 *
 * WHAT IS DRAWN. The chrome of each report (its hero, its headings, the retake
 * line, the disclaimer's place, the wellness-score stand-in) is the site's and
 * stays. The tool rewrites only what the engine said: the number of areas in
 * the intro, the profile and goal chips, the product cards, the other
 * products and their heading, the macros, the breakdown, the notices, the
 * legal footer. A report whose button adds to a cart (data-cta="cart" on its
 * list) gets real buttons and bars that carry their cart shares, and
 * sample-report.js moves them with the webapp's own arithmetic; one whose
 * button is a link gets neither. The answer cards' transcripts are rebuilt from the
 * submission as the demo stored it. --redraw from unchanged files must leave
 * the page byte-identical, and CI runs it that way: that is how the drawing
 * code is held honest, and why a card's markup is changed here and nowhere
 * else.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { findWorkspace } from './workspace.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PAGE = join(ROOT, 'sample-report.html');
const MANIFEST = join(ROOT, 'sources.json');
const DEMO_ANSWERS = join(ROOT, 'demo-answers.json');
const BASE = 'https://app.blend-technologies.com';
/* The Blend Demo tenant's embed key: the quiz /try embeds, the one the
   recorded runs answered. The tenant id the engine knows it by is
   request.quiz_main in each file. */
const KEY = '928d8ad4333a4dc4b13e7d86f7557526';
const WHO = ['alex', 'sam', 'helen'];

const argv = process.argv.slice(2);
const flag = f => argv.includes(f);
const after = f => { const i = argv.indexOf(f); return i >= 0 ? argv[i + 1] : null; };
const MODES = ['--plan', '--extract', '--report', '--write', '--redraw'];
const picked = MODES.filter(flag);
if (picked.length !== 1) {
  console.error(`usage: node tools/replay-sample-report.mjs ${MODES.join(' | ')} [alex sam helen] [--keep <dir>] [--check]`);
  process.exit(2);
}
const mode = picked[0].slice(2);
/* alex=<submission>[:<recommendation>] names a submission that already exists
   (today's replay, read again after the reader was mended) instead of making one. */
const GIVEN = {};
for (const a of argv) {
  const m = /^(alex|sam|helen)=([0-9a-f-]{36})(?::([0-9a-f-]{36}))?$/i.exec(a);
  if (m) GIVEN[m[1].toLowerCase()] = { submission_id: m[2], recommendation_id: m[3] || null };
}
const personas = WHO.filter(w => argv.includes(w) || GIVEN[w]);
if (!personas.length) personas.push(...WHO);
const keep = after('--keep');
/* --runs <dir>: where an earlier run of this tool kept run-<persona>.json (--keep). A submission named on the command
   line is read back with the record of the replay that made it (its publication, when it completed), which the
   embed API does not return; without it the file would say "not recorded" of a run that was. */
const runsDir = after('--runs');
/* --pages <dir>: read the results pages kept by an earlier --keep (results-<persona>.html) instead of fetching them
   again. The page is handed to the browser as the response for its own address, so the product's stylesheets still
   load as they did (a bar's colour may come from one), but the results page itself is not requested: a reader being
   mended is run again and again, and the live site is not a place to rehearse. */
const pagesDir = after('--pages');
const today = new Date().toISOString().slice(0, 10);

const read = f => readFileSync(f, 'utf8');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const cap = w => w[0].toUpperCase() + w.slice(1);
const fileOf = w => join(ROOT, `sample-report-${w}.json`);
const files = Object.fromEntries(WHO.map(w => [w, JSON.parse(read(fileOf(w)))]));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/* ---- the live demo ----------------------------------------------------------- */
async function call(method, path, body) {
  const res = await fetch(BASE + path, {
    method,
    headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  let json = null;
  try { json = text ? JSON.parse(text) : {}; } catch { json = null; }
  return { status: res.status, json, text };
}

async function liveQuiz() {
  const r = await call('GET', `/api/embed/${KEY}/quiz`);
  if (r.status !== 200 || !r.json?.definition?.questions) throw new Error(`GET .../quiz answered ${r.status}: ${r.text.slice(0, 160)}`);
  return r.json;
}

/* ---- planning: the webapp's visibility rules, ported ---------------------------
   lib/quiz/visibility.ts: four static checks (a brand-hidden question or gate,
   hides beat shows), then a fixed-point pass in which a conditional question
   is shown only when one of its condition answers is selected on a question
   that is itself visible. Options have their own gate (answerApplies). */
function visibility(questions, selected) {
  const byId = new Map(questions.map(q => [q.stableQuestionId, q]));
  const owner = new Map();
  for (const q of questions) for (const a of q.answers || []) owner.set(a.stableAnswerId, { qid: q.stableQuestionId, hidden: a.isHidden === true });
  const outcome = q => {
    if (q.isHidden) return 'hidden';
    if (q.hideIfQuestionHidden && byId.get(q.hideIfQuestionHidden)?.isHidden === true) return 'hidden';
    if (q.hideIfAnswerHidden && owner.get(q.hideIfAnswerHidden)?.hidden) return 'hidden';
    if (q.showIfQuestionHidden && byId.get(q.showIfQuestionHidden)?.isHidden === true) return 'shown';
    return q.conditionalDisplay ? 'conditional' : 'unconditional';
  };
  const kinds = new Map(questions.map(q => [q.stableQuestionId, outcome(q)]));
  const visible = new Map(questions.map(q => [q.stableQuestionId, ['shown', 'unconditional'].includes(kinds.get(q.stableQuestionId))]));
  for (let changed = true; changed;) {
    changed = false;
    for (const q of questions) {
      if (kinds.get(q.stableQuestionId) !== 'conditional' || visible.get(q.stableQuestionId)) continue;
      const ok = (q.conditionAnswer || []).some(aid => {
        const o = owner.get(aid);
        return o && visible.get(o.qid) && (selected.get(o.qid) || []).includes(aid);
      });
      if (ok) { visible.set(q.stableQuestionId, true); changed = true; }
    }
  }
  return visible;
}

/** The PUTs a request amounts to on this quiz, and everything that says it no longer fits. */
function plan(request, quiz) {
  const QS = quiz.definition.questions;
  const byId = new Map(QS.map(q => [q.stableQuestionId, q]));
  const choices = new Map(request.choices.map(c => [c.question_id, c.answer_ids]));
  const values = new Map(request.values.map(v => [v.question_id, v]));
  const issues = [];
  for (const qid of [...choices.keys(), ...values.keys()]) if (!byId.has(qid)) issues.push(`${qid} is no longer on the quiz`);
  for (const [qid, aids] of choices) {
    const q = byId.get(qid);
    if (!q) continue;
    const live = new Map((q.answers || []).map(a => [a.stableAnswerId, a]));
    for (const aid of aids) {
      const a = live.get(aid);
      if (!a) { issues.push(`${qid}: option ${aid} is no longer on the quiz`); continue; }
      if (a.isHidden) issues.push(`${qid}: option ${aid} "${a.optionText}" is switched off by the brand`);
      if (a.hideIfQuestion && a.hideIfAnswer && (choices.get(a.hideIfQuestion) || []).includes(a.hideIfAnswer)) issues.push(`${qid}: option ${aid} "${a.optionText}" is gated off by the answer to ${a.hideIfQuestion}`);
    }
    if (q.maxAnswers != null && aids.length > q.maxAnswers) issues.push(`${qid}: ${aids.length} answers, the quiz allows ${q.maxAnswers}`);
  }
  const visible = visibility(QS, choices);
  const steps = [];
  for (const q of QS) {
    const qid = q.stableQuestionId;
    if (!visible.get(qid)) {
      if (choices.has(qid) || values.has(qid)) issues.push(`${qid} "${q.questionText}" is answered, and the quiz would not show it`);
      continue;
    }
    if (q.questionType === null) continue; /* a section slide carries no answer */
    if (choices.has(qid)) steps.push({ kind: 'choice', qid, answerIds: choices.get(qid) });
    else if (values.has(qid)) steps.push({ kind: 'text', qid, value: String(values.get(qid).value) });
    else if (q.isRequired && q.questionType !== 'email_input') issues.push(`${qid} "${q.questionText}" is required, would be shown, and is not answered`);
  }
  return { steps, issues };
}

/* ---- the replay ---------------------------------------------------------------- */
async function replay(w, steps, publicationId, say) {
  const c = await call('POST', `/api/embed/${KEY}/submissions`, { publicationId });
  if (c.status !== 201) throw new Error(`creating the submission answered ${c.status}: ${c.text.slice(0, 200)}`);
  const sid = c.json.submissionId;
  for (const s of steps) {
    const body = s.kind === 'choice' ? { kind: 'choice', answerIds: s.answerIds } : { kind: 'text', value: s.value };
    const r = await call('PUT', `/api/embed/${KEY}/submissions/${sid}/responses/${encodeURIComponent(s.qid)}`, body);
    if (r.status !== 200) throw new Error(`PUT ${s.qid} answered ${r.status}: ${r.text.slice(0, 200)}`);
    await sleep(150);
  }
  let done = null;
  for (let attempt = 1; attempt <= 3 && !done; attempt++) {
    const r = await call('POST', `/api/embed/${KEY}/submissions/${sid}/complete`, {});
    if (r.status === 200) { done = r.json; break; }
    const again = attempt < 3 && (r.status >= 500 || r.status === 429);
    say(`  complete answered ${r.status}${again ? ', trying again in 8 s' : ''}: ${r.text.slice(0, 160)}`);
    if (!again) break;
    await sleep(8000);
  }
  if (!done) throw new Error(`submission ${sid} did not complete`);
  return {
    submission_id: sid,
    recommendation_id: done.recommendationId,
    publication_id: publicationId,
    completed: new Date().toISOString().replace(/\.\d+Z$/, 'Z'),
  };
}

async function submission(sid) {
  const r = await call('GET', `/api/embed/${KEY}/submissions/${sid}`);
  if (r.status !== 200 || !r.json?.definition) throw new Error(`GET .../submissions/${sid} answered ${r.status}`);
  return r.json;
}

/** The answers as the demo stored them, in the quiz's own words, one row per answered question. */
function transcript(sub) {
  const rows = [];
  for (const q of sub.definition.questions) {
    const r = sub.responses[q.stableQuestionId];
    if (!r) continue;
    let parts = null, a;
    if (r.kind === 'choice') {
      const m = new Map((q.answers || []).map(x => [x.stableAnswerId, x.optionText]));
      parts = r.answerIds.map(x => m.get(x) ?? x);
      a = parts.join(', ');
    } else a = String(r.value);
    const full = a;
    if (a.length > 83) a = a.slice(0, 82).trimEnd() + '…';
    rows.push({ q: q.questionText, a, parts, full });
  }
  return rows;
}

/* ---- reading the results page -------------------------------------------------- */
async function openBrowser() {
  let ws = null;
  try { ws = findWorkspace(ROOT); } catch { ws = null; }
  const where = [process.env.BLEND_PLAYWRIGHT, ws && join(ws, 'tools/visual-diff/node_modules/playwright/index.mjs')].filter(Boolean);
  for (const p of where) {
    if (!existsSync(p)) continue;
    const { chromium } = await import(pathToFileURL(p).href);
    return chromium.launch();
  }
  throw new Error('no headless browser. This site has no dependencies of its own and borrows the workspace\'s Playwright (tools/visual-diff: run npm install there), or set BLEND_PLAYWRIGHT to a playwright/index.mjs.');
}

/* Every `data-*` mark the results page carries that this tool has met, with what it does with it. The webapp names its
   blocks this way, so a mark that is not in this list is a block the tool is not drawing (CLAUDE.md, "The sample
   report": "one the tool has never heard of is a block it is not drawing"), and `shape` refuses the page naming it.
   Marks read and drawn: the cards and their dots, price slot and reason parts; the bars and their cart; the bands, the
   i and the notices; the safety boxes. Marks the tool deliberately does not draw: data-hero-logo (no report here has
   a logo), data-ground and data-brand-themed (the page's own grounds, drawn by sample-report-grounds.mjs),
   data-image-fit, data-detail-columns, data-section-rule, data-full-width and data-self-contained (layout the
   drawing's own attributes carry), data-base-color and data-base-text (the bar's resting colours), and React's own
   data-testid and data-precedence. A mark the webapp's source has and no recorded page has yet shown
   (data-added-by, data-results-box, data-referral-note, data-eating-disorder-notice, data-rich-*, data-monogram,
   data-frame, data-place, data-layout) is NOT in this list on purpose: the first page that carries one is refused. */
const KNOWN_DATA = [
  'data-main-photo', 'data-blend-price-for', 'data-blend-add-to-cart', 'data-blend-add-to-bundle', 'data-blend-pid', 'data-blend-group', 'data-blend-variant-id', 'data-blend-variant-name-for', 'data-blend-selling-plan',
  'data-why-part', 'data-why-parts', 'data-match-dots', 'data-card',
  'data-caution-row', 'data-caution-prefix', 'data-caution-partners', 'data-caution-line', 'data-caution-badge',
  'data-cart-row', 'data-cart-fill', 'data-cart-label', 'data-cart-grow', 'data-cart-bar', 'data-cart-reveal', 'data-cart-reveal-group', 'data-shares', 'data-food', 'data-over-label',
  'data-band-bar', 'data-band-tick', 'data-band-cart', 'data-band-cart-seg', 'data-band-amount',
  'data-macro-info', 'data-macro-distance', 'data-macro-notices', 'data-safety-wrap', 'data-safety-flags',
  'data-hero-logo', 'data-ground', 'data-brand-themed', 'data-image-fit', 'data-detail-columns', 'data-section-rule', 'data-full-width', 'data-self-contained', 'data-base-color', 'data-base-text',
  'data-testid', 'data-precedence',
];

/* Runs inside the page. Self-contained: nothing from this file is in scope.
   Structural where it can be (headings, list items, the hidden labels, the
   aria-label of the dots), never a Tailwind class. */
function readPage(knownData) {
  const T = el => (el ? el.textContent || '' : '').replace(/\s+/g, ' ').trim();
  const visible = el => { if (!el) return ''; const c = el.cloneNode(true); c.querySelectorAll('.sr-only').forEach(x => x.remove()); return T(c); };
  const headed = re => { for (const h of document.querySelectorAll('h1,h2,h3')) if (re.test(T(h))) return { h, sec: h.closest('section') || h.parentElement }; return null; };
  const lists = sec => sec ? [...sec.querySelectorAll('ul')].map(u => [...u.children].map(li => T(li)).filter(Boolean)) : [];
  const heading = T(document.querySelector('h1'));
  const introP = [...document.querySelectorAll('p')].find(x => /Based on your answers/.test(T(x)));
  const intro = T(introP);
  /* the words the sentence sets in the brand's accent ("4 products for you", webapp #1899): drawn so here too */
  const intro_accent = introP && introP.querySelector('strong') ? T(introP.querySelector('strong')) : null;
  const prof = headed(/^Your profile|^Your details|^About you/);
  const profile = prof ? lists(prof.sec).flat() : [];
  const told = headed(/told us matters|^Your priorities|^Your goals|^What you want to work on/);
  const [goals = [], subgoals = []] = told ? lists(told.sec) : [];
  const sg = document.querySelector('[role="group"][aria-label*="score"]');
  const sa = sg ? /:\s*(\d{1,3})\s*,\s*(.+)$/.exec(sg.getAttribute('aria-label') || '') : null;
  const health_score = sa ? Number(sa[1]) : null;
  const health_band = sa ? sa[2].trim() : null;
  /* the band's sentence is the longest paragraph in the box; the bar's colour is the filled layer's background */
  const health_text = sg ? ([...sg.querySelectorAll('p')].map(T).filter(t => t.length > 40).sort((a, b) => b.length - a.length)[0] || null) : null;
  const health_bg = sg ? (([...sg.querySelectorAll('div[style]')].map(d => d.getAttribute('style') || '').find(st => /width:/.test(st)) || '').match(/background(?:-color)?:\s*([^;]+)/) || [])[1] || null : null;

  const isPrice = t => /^(US\$|£|€)\s?\d/.test(t);
  const LABELLED = /^(caution|note|warning|important)\s*:\s*\S/i;
  const readCard = li => {
    const c = li.cloneNode(true);
    c.querySelectorAll('dialog, button').forEach(x => x.remove());
    const nameP = c.querySelector('p');
    const name = T(nameP);
    const tier = [...c.querySelectorAll('span')].map(T).find(t => /^(Essential|Recommended|Optional)$/.test(t)) || '';
    const uls = [...c.querySelectorAll('ul')];
    const tags = uls[0] ? [...uls[0].children].map(T).filter(Boolean) : [];
    const subtags = uls[1] ? [...uls[1].children].map(T).filter(Boolean) : [];
    const ps = [...c.querySelectorAll('p')].filter(p => p !== nameP && !p.hasAttribute('data-match-dots'));
    const useP = ps.find(p => p.querySelector('.sr-only') && /When:|Serving:/.test(T(p)));
    const labelled = {};
    if (useP) for (const sp of useP.querySelectorAll('span')) { const sr = sp.querySelector(':scope > .sr-only'); if (sr) labelled[T(sr).replace(/:$/, '')] = visible(sp); }
    /* The reason is the paragraph the EXPANDED card labels "Why:" for a screen reader, and a product with no such
       paragraph has no reason. The row's first paragraph was taken for it until 2026-11-27, which was right for a
       pick and wrong for a product the engine did not recommend: that card has no reason, its first paragraph is
       the brand's description, and the page drew the description, timing and ingredients run together, in the
       reason's place and colour. */
    const dlg = li.querySelector('dialog');
    /* SINCE THE ENGINE SENDS THE REASON IN PARTS (first met on 2026-12-03, on the day's replay: every pick of a new
       submission read "no why" and all three personas were refused, as they should be). The expanded card no longer
       has one paragraph labelled "Why:". It sets the reason out under headings of its own ("Why it's for you", "What
       it does", "How it fits": [data-why-parts], one [data-why-part] each), and the row keeps one line, labelled
       "Why:" for a screen reader as the expanded card's used to be. So: the parts are read from the expanded card,
       and the row's line is the reason only on a card that has parts. A recommendation made before the change still
       has the one labelled paragraph in its expanded card, and is read as before. A product the engine did not
       recommend has neither, and still has no reason. */
    const partsBox = dlg ? dlg.querySelector('[data-why-parts]') : null;
    const why_parts = partsBox ? [...partsBox.querySelectorAll('[data-why-part]')].map(sec => ({ part: sec.getAttribute('data-why-part') || '', heading: T(sec.querySelector('h3')), text: T(sec.querySelector('p')) })).filter(x => x.heading && x.text) : [];
    /* the parts' own paragraphs are not the description, which is read below as the first long unlabelled paragraph */
    const dps = dlg ? [...dlg.querySelectorAll('p')].filter(p => !partsBox || !partsBox.contains(p)) : [];
    const whyP = dps.find(p => /^Why\s*:/.test(T(p.querySelector('.sr-only'))));
    const rowWhyP = why_parts.length ? ps.find(p => /^Why\s*:/.test(T(p.querySelector('.sr-only')))) : null;
    const why = whyP ? visible(whyP) : rowWhyP ? visible(rowWhyP) : '';
    /* the note's wording, one entry per line the page draws. The row draws it as a <span> (the webapp's CautionNote: an
       icon, then a column of lines, the first opening "Note:" unless the engine's line brings its own label); only the
       expanded card, cut from this clone above, has it as a <p>. Reading <p> alone found none on 2026-11-22, when Sam's
       electrolyte card was the first to carry one; reading one string ran several lines together once the engine began
       joining them (webapp #1715). The colon and the words after it keep a bare "Caution" pill out. */
    const leaf = [...c.querySelectorAll('span')].find(sp => !sp.children.length && LABELLED.test(T(sp)));
    let note = [];
    if (leaf) { const sibs = [...leaf.parentElement.children]; note = (sibs.every(x => x.tagName === 'SPAN' && !x.children.length) ? sibs : [leaf]).map(T).filter(Boolean); }
    else { const one = [...c.querySelectorAll('p, span')].map(T).find(t => /^(Caution|Note):\s*\S/.test(t)); if (one) note = [one]; }
    const price = [...c.querySelectorAll('span, p')].map(T).find(isPrice) || null;
    /* the buy control: the webapp marks an add-to-cart with the product's own id, which is what the nutrient bars are
       keyed by (components/report/cart-plan-bars.tsx). A product the brand's catalogue gives no shop link has none. */
    const addEl = c.querySelector('[data-blend-add-to-cart]');
    const pid = addEl ? addEl.getAttribute('data-blend-pid') || null : null;
    const src = (li.querySelector('img') ? li.querySelector('img').getAttribute('src') || '' : '').split('?')[0];
    const photo = (/\/([a-z]+)(?:_[0-9a-f-]+)?\.(?:jpe?g|png|webp)$/i.exec(src) || [])[1] || null;
    const dots = li.querySelector('[data-match-dots]');
    const ma = dots ? /(\d+)\s*\/\s*(\d+)/.exec(dots.querySelector('[aria-label]')?.getAttribute('aria-label') || '') : null;
    const match = ma ? { score: Number(ma[1]), of: Number(ma[2]) } : (dots ? { score: Number(dots.getAttribute('data-match-dots')), of: 5 } : null);
    /* the full description is on the expanded card; the why there ends in a hidden "Why:" and the use row carries hidden labels, so both are told apart by that */
    const descBlock = dps.filter(p => !p.querySelector('.sr-only') && !p.hasAttribute('data-match-dots')).map(T)
      .find(t => t !== name && t !== why && !isPrice(t) && !/^(Your match|Caution|Note|Warning|Important)\b/.test(t) && t.length > 30) || '';
    /* the brand's description, whole. Until 2026-11-27 only its first sentences were kept (up to "When to take it."),
       so a row here said less than the live row, which runs on into the serving and the ingredients and fades. */
    /* The expanded card has pills of its own: every goal and sub-goal is loaded there, five of each show and a
       "+N" chip stands for the rest (EXPANDED_CHIPS), in an order that is not the row's. Read as drawn. */
    const xuls = dlg ? [...dlg.querySelectorAll('ul')] : [];
    const chips = ul => { const items = ul ? [...ul.children].map(T).filter(Boolean) : []; const more = items.map(t => /^\+(\d+)$/.exec(t)).find(Boolean); return { shown: items.filter(t => !/^\+\d+$/.test(t)), more: more ? Number(more[1]) : 0 }; };
    const xt = chips(xuls[0]), xs = chips(xuls[1]);
    return { name, tier, tags, subtags, why, why_parts, timing: labelled.When || '', form: labelled.Serving || '', price, note, pid, photo, match, description: descBlock,
      expanded: { tags: xt.shown, more_tags: xt.more, subtags: xs.shown, more_subtags: xs.more } };
  };
  const isCard = li => !!li.querySelector('dialog');
  const rec = headed(/^Recommended products|^Your products|^Your plan/);
  /* a card is a list item with its own expanded <dialog>; the pills inside it are list items without one */
  const cards = rec ? [...rec.sec.querySelectorAll('li')].filter(isCard) : [];
  const products = cards.map(readCard);
  /* "More from {brand}" (webapp #1718 to #1746): a plain heading, the brand's top ten, the first row open and the
     rest behind a centred "Show more", which is a <details>. How many are open is read, not assumed: a swiped row
     shows all ten. */
  const more = headed(/^More from /);
  const moreCards = more ? [...more.sec.querySelectorAll('li')].filter(isCard) : [];
  const others = moreCards.map(readCard);
  const othersHeading = more ? T(more.h) : null;
  const othersFirst = moreCards.filter(li => !li.closest('details')).length;
  const moreSum = more ? more.sec.querySelector('details > summary') : null;
  const othersMoreLabel = moreSum ? T(moreSum) : null;

  const style = el => (el ? el.getAttribute('style') || '' : '');
  const bgOf = el => (style(el).match(/background(?:-color)?:\s*([^;]+)/) || [])[1] || (el ? getComputedStyle(el).backgroundColor : '');
  /* What a bar grows by when a product goes in the cart: the webapp writes it on the bar (data-food, data-shares,
     data-over-label) and its own script reads it from there, so this reads the same attributes and no click is made. */
  const cartOf = scope => {
    const b = scope ? scope.querySelector('[data-cart-bar]') : null;
    const raw = b ? b.getAttribute('data-shares') : null;
    if (!raw) return null;
    try { return { food: Number(b.getAttribute('data-food')), shares: JSON.parse(raw), over: b.getAttribute('data-over-label') || null }; }
    catch (e) { return { unread: raw.slice(0, 80) }; }
  };
  const mac = headed(/^Your macros|Daily intake|^Your day at a glance/i);
  const grid = mac ? [...mac.sec.querySelectorAll('div')].find(d => d.children.length >= 4 && [...d.children].every(ch => ch.querySelector('[style*="width"]'))) : null;
  const macros = grid ? [...grid.children].map(tile => {
    /* Since the product's option A (webapp #1939 to #1943) a tile whose reading is outside its band opens with an i:
       a <details data-macro-info> laid over the card, the tile's FIRST child, holding how far out the reading is and,
       where there is one, a tip. The figures and the bar are counted from after it; read as the first two children,
       as before, every such tile came back with no label (2026-12-04, found on the recorded pages, before a replay). */
    const info = tile.querySelector(':scope > details[data-macro-info]');
    const kids = [...tile.children].filter(ch => ch !== info);
    const top = kids[0], bottom = kids[1];
    const ps = top ? [...top.querySelectorAll(':scope > p')] : [];
    const vs = ps[1] ? [...ps[1].querySelectorAll('span')].map(T) : [];
    /* A tile says where its reading sits in one of two ways. A band (BandBar): the grey track is the scale, a green
       tint over part of it is where to be, and a tick is the reading, green inside the tint and amber outside it;
       nothing fills, and there is no word and no percentage. Or, where the engine sends no band (calories and water
       until it does), a bar that fills and a percentage beside it. The band's parts are read where the product
       put them, in percent of the track.
       Since webapp #1949 a band whose tile has products behind it follows the cart, and says so three ways at once:
       a third part between the tint and the tick (data-band-cart-seg), empty until something is added; everything
       its script needs, on the bar (data-band-cart); and a mark on the figure it rewrites (data-band-amount). The
       product's script has run by the time the page is read, so on such a tile the tick's place and colour are as
       the script wrote them (a place to four decimals, a colour as rgb), which is the same reading. */
    const bb = tile.querySelector('[data-band-bar]');
    const tick = bb ? bb.querySelector(':scope > [data-band-tick]') : null;
    const seg = bb ? bb.querySelector(':scope > [data-band-cart-seg]') : null;
    const shade = bb ? [...bb.children].find(ch => ch !== tick && ch !== seg) : null;
    const pos = (el, prop) => { const m = style(el).match(new RegExp('(?:^|;)\\s*' + prop + ':\\s*([\\d.]+)%')); return m ? Number(m[1]) : NaN; };
    const band = bb ? { parts: bb.children.length, low: pos(shade, 'left'), width: pos(shade, 'width'), at: pos(tick, 'left'), tint: bgOf(shade),
      seg: !!seg, segAt: seg ? pos(seg, 'left') : null, segWidth: seg ? pos(seg, 'width') : null, spec: bb.getAttribute('data-band-cart'), amount: !!tile.querySelector('[data-band-amount]') } : null;
    const bar = bb ? tick : (bottom ? bottom.querySelector('[style*="width"]') : null);
    const words = bottom ? [...bottom.querySelectorAll('span')].map(T).filter(Boolean) : [];
    const pctT = words.find(t => /%$/.test(t.replace(/\s/g, ''))) || null;
    /* the i: its name for a screen reader, its colour, and the lines of its panel in order (the tile's name, the
       distance, then a tip when there is one) */
    const sum = info ? info.querySelector(':scope > summary') : null;
    const panel = info ? [...info.children].find(ch => ch !== sum) : null;
    const tip = info ? { label: sum ? sum.getAttribute('aria-label') || '' : '', colour: (style(sum).match(/(?:^|;)\s*color:\s*([^;]+)/) || [])[1] || '', lines: panel ? [...panel.querySelectorAll('p')].map(T) : [] } : null;
    /* a tile's note: the fourth paragraph of its figures since webapp #1768, a block of its own under the bar before */
    const note = ps.slice(3).map(T).filter(Boolean).join(' ') || kids.slice(2).map(T).filter(Boolean).join(' ') || null;
    /* a third word beside the figure: water's "from food and drinks" (webapp #1699, reworded in #1939) */
    return { label: T(ps[0]), value: vs[0] || '', unit: vs[1] || '', suffix: vs[2] || '', target: T(ps[2]), pct: pctT ? parseInt(pctT) : NaN, says: words.length, band, info: tip, w: (style(bar).match(/width:\s*([^;]+)/) || [])[1] || '', bg: bgOf(bar), note, cart: cartOf(tile) };
  }) : [];
  /* Under its tiles the macro section may say one more thing: the engine's own macro notices (data-macro-notices,
     webapp #1938), reviewed safety wording the product never drops. (The lines on what to cut back on,
     data-excess-signposts, sat here until option A moved that advice into each tile's i; the product no longer draws
     the block.) Until 2026-12-03 this reader read nothing under the tiles and nothing said so: Sam's report here was
     two lines short of the demo's. So anything else with words under the tiles is reported as unread, and another
     kind cannot go missing the same way. */
  const linesIn = sel => mac ? [...mac.sec.querySelectorAll(sel)].flatMap(b => [...b.querySelectorAll('p')].map(T).filter(Boolean)) : [];
  const macro_notices = linesIn('[data-macro-notices]');
  const macro_unread = mac && grid ? [...mac.sec.querySelectorAll('p')]
    .filter(p => !grid.contains(p) && !p.closest('[data-macro-notices]') && (grid.compareDocumentPosition(p) & Node.DOCUMENT_POSITION_FOLLOWING) && T(p))
    .map(p => T(p).slice(0, 120)) : [];
  /* how many such blocks the whole page holds: one outside the macro section (the product moves the notices to the
     safety notes when a brand turns the macro cards off) would be read by nothing here. The same count for the i's:
     one that is not the first child of a tile in the grid would be read by nothing either. */
  const macro_blocks_page = document.querySelectorAll('[data-macro-notices]').length;
  const macro_blocks_read = mac ? mac.sec.querySelectorAll('[data-macro-notices]').length : 0;
  const macro_infos_page = document.querySelectorAll('[data-macro-info]').length;
  const macro_infos_read = macros.filter(m => m.info).length;

  /* The breakdown draws the nutrients that need attention. Since webapp #1759 it also carries every nutrient that is
     on track, hidden (a wrapper with `hidden`), so that a cart which takes one over its safe limit can show it; a
     family with nothing to show is hidden whole. Both are read, and which is which. */
  const bd = headed(/^Full breakdown|breakdown|^Nutrients to focus on/i);
  const breakdown = [];
  if (bd) for (const h3 of bd.sec.querySelectorAll('h3')) {
    const rows = [];
    for (const el of h3.nextElementSibling ? [...h3.nextElementSibling.children] : []) {
      const hidden = el.hasAttribute('data-cart-reveal') && el.hasAttribute('hidden');
      const row = el.matches('[data-cart-row]') ? el : (el.querySelector('[data-cart-row]') || el);
      const ps = [...row.querySelectorAll('p')].map(p => T(p).replace(/^•\s*/, '').replace(/\s*•$/, ''));
      const pct = ps.map(t => /^(\d{1,3})\s*%$/.exec(t)).find(Boolean);
      /* where the nutrient is found in food: "Sources: ..." until 2026-12-02, one line opening "Found in" since
         (webapp #1906). A row may say one thing more under it, on a line of its own ("The products that cover this
         do not fit your diet.", #1903): every other paragraph of the row, as drawn. */
      const sources = ps.find(t => /^(Sources:|Found in\b)/.test(t)) || '';
      const notes = ps.filter((t, k) => k > 0 && t && t !== sources && !/^\d{1,3}\s*%$/.test(t));
      const fill = row.querySelector('[style*="width"]');
      rows.push({ name: ps[0] || '', pct: pct ? Number(pct[1]) : NaN, sources, notes, bg: bgOf(fill), w: (style(fill).match(/width:\s*([^;]+)/) || [])[1] || '', hidden, cart: cartOf(row) });
    }
    breakdown.push({ group: T(h3), hidden: !!h3.closest('[data-cart-reveal-group][hidden]'), rows });
  }

  /* The boxed notes after the plan ("Talk to a professional", "Health advisories"): a title and a list. Found by
     their shape, a heading whose box holds a list, never by a list of titles, which missed "Health advisories" the day
     it appeared. A line may open with a lead in its own span and may end in a "Source" disclosure. */
  const notices = [];
  const readLines = new Set();
  for (const h of document.querySelectorAll('h3')) {
    const ul = h.parentElement ? h.parentElement.querySelector('ul') : null;
    if (!ul || (bd && bd.sec.contains(h))) continue;
    for (const li of ul.children) {
      readLines.add(li);
      const c = li.cloneNode(true);
      const d = c.querySelector('details');
      let source = null;
      if (d) { const sm = d.querySelector('summary'); const label = T(sm); if (sm) sm.remove(); source = { label, text: T(d) }; d.remove(); }
      const leadEl = c.querySelector(':scope > span');
      const lead = leadEl ? T(leadEl) : '';
      const text = T(c).replace(lead, '').replace(/^\s*:\s*/, '').trim();
      const n = { title: T(h), lead, text };
      if (source) n.source = source;
      notices.push(n);
    }
  }
  /* The safety flags (SafetyFlagsSection): a box of its own after those notes, for a nutrient over its safe upper
     limit or its daily ceiling, and (webapp #1944) for one whose food alone reaches the upper limit, in the engine's
     reviewed words. Its heading is a pill in an h2, so the loop above, which goes by h3, never sees it: read here, by
     the product's own mark. Each line opens with the nutrient's name in its own span, the colon inside it. */
  const flagBoxes = [...document.querySelectorAll('[data-safety-flags]')];
  const safety_flags = flagBoxes.flatMap(sec => [...sec.querySelectorAll('ul > li')].map(li => {
    readLines.add(li);
    const leadEl = li.querySelector(':scope > span');
    const leadT = T(leadEl);
    return { title: T(sec.querySelector('h2')), lead: leadT.replace(/\s*:$/, ''), text: T(li).slice(leadT.length).trim() };
  }));
  /* Everything the product sets among its safety notes (one wrapper, data-safety-wrap) is one of the kinds read
     above or the macro notices, which move there when a brand turns the macro cards off. A line of any other kind
     (a referral note, a block that does not exist yet) is reported as unread: a safety line is the last thing this
     reader may drop in silence. */
  const safety_unread = [...document.querySelectorAll('[data-safety-wrap] li, [data-safety-wrap] p')]
    .filter(el => T(el) && !readLines.has(el) && !(el.closest('li') && readLines.has(el.closest('li'))) && !el.closest('[data-macro-notices]'))
    .map(el => T(el).slice(0, 120));
  const safety_flag_boxes = flagBoxes.length;
  const disclaimer =T([...document.querySelectorAll('p')].find(x => /effectiveness and suitability/.test(T(x))));
  /* THE BUY CONTROL IS THE SHOP'S, NOT THE REPORT'S. The product draws it only where the brand's catalogue gives the
     product a shop link AND the brand has a store connected (wellness-report.tsx, ProductCta: `href && storeConnected`).
     On 2026-12-08 the demo's store links were removed by hand ("Cards show no Add to cart"), and every card of all three
     recorded pages has been without one since: a card then carries the expand control and nothing else that is
     labelled or links anywhere. That is read as a state, and proved from the cards themselves, never assumed from the
     absence of an attribute: a renamed attribute would leave an anchor with words in it, and this counts those. (The "+N" chip on an expanded card's pills is a button with words in it too, and is not a buy control.) A page
     where some card has a link or a labelled button and no product id is not this state, and is refused as before. */
  const allCards = [...cards, ...moreCards];
  const labelled = allCards.reduce((n, li) => n + [...li.querySelectorAll('a, button, [data-blend-add-to-cart], [data-blend-add-to-bundle]')].filter(x => x.hasAttribute('data-blend-add-to-cart') || x.hasAttribute('data-blend-add-to-bundle') || (T(x) && !/^\+\d+$/.test(T(x)))).length, 0);
  const buy = { cards: allCards.length, controls: labelled, priceSlots: allCards.filter(li => li.querySelector('[data-blend-price-for]')).length };
  /* every kind of mark the product puts on the page, against the ones this reader has met: one it has not is a block
     it is not drawing (the rule since 2026-12-03), and is refused, never skipped */
  const known = new Set(knownData || []);
  const data_unknown = [...new Set([...document.querySelectorAll('*')].flatMap(el => [...el.attributes].map(a => a.name).filter(n => n.startsWith('data-'))))].filter(n => !known.has(n)).sort();
  return { buy, data_unknown, heading, intro, intro_accent, profile, goals, subgoals, products, others, othersHeading, othersFirst, othersMoreLabel, macros, macro_notices, macro_unread, macro_blocks_page, macro_blocks_read, macro_infos_page, macro_infos_read, breakdown, notices, safety_flags, safety_flag_boxes, safety_unread, disclaimer, health_score, health_band, health_text, health_bg };
}

async function extract(browser, sid, who) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  try {
    const url = `${BASE}/quiz/${KEY}/results/${sid}`;
    if (pagesDir) {
      const kept = join(pagesDir, `results-${who}.html`);
      if (!existsSync(kept)) throw new Error(`--pages ${pagesDir} holds no results-${who}.html`);
      const body = read(kept);
      await page.route(url, r => r.fulfill({ status: 200, contentType: 'text/html', body }));
    }
    await page.goto(url, { waitUntil: 'load', timeout: 60000 });
    await page.waitForSelector('[data-match-dots], dialog', { timeout: 30000 }).catch(() => {});
    await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
    const raw = await page.evaluate(readPage, KNOWN_DATA);
    const html = await page.content();
    return { raw, html };
  } finally { await page.close(); }
}

/* ---- the figures, in the files' shape ------------------------------------------- */
/* The bar colours the webapp paints and the classes this page draws them with.
   A colour not here is a colour the page cannot draw, so it is a refusal. */
const COLOUR = [
  [/#6aa84f|rgb\(106,\s*168,\s*79\)/i, 'm-gr'],
  [/#4a72ac|rgb\(74,\s*114,\s*172\)/i, 'm-b'],
  [/#d8614a|rgb\(216,\s*97,\s*74\)/i, 'm-r'],
  [/#c77e2f|rgb\(199,\s*126,\s*47\)/i, 'm-o'],
  [/var\(--quiz-text\)|rgba\(64,\s*59,\s*52,\s*0\.35\)/i, 'm-g'],
];
const colourClass = bg => (COLOUR.find(([re]) => re.test(bg || '')) || [])[1] || null;
/* The webapp sets the labels in capitals with CSS and Chrome's innerText
   honours that; the page draws them in sentence case. */
const LABEL = { CALORIES: 'Calories', PROTEIN: 'Protein', CARBS: 'Carbs', FAT: 'Fat', WATER: 'Water', 'OMEGA-3': 'Omega-3', FIBRE: 'Fibre', 'FREE SUGARS': 'Free sugars', 'SATURATED FAT': 'Saturated fat' };

function shape(raw, old) {
  const problems = [];
  const need = (ok, what) => { if (!ok) problems.push(what); };
  need(raw.products.length, 'no products read');
  need(raw.macros.length, 'no macros read');
  need(raw.disclaimer, 'no disclaimer read');
  need(raw.profile.length, 'no profile chips read');
  need(raw.goals.length, 'no goal chips read');
  /* The number the intro names. Until 2026-12-02 it counted "key areas"; since webapp #1899 the sentence is "we have
     chosen N products for you", and N is the plan. A sentence that names products must name as many as were read. */
  const ka = /in (\d+) (?:key )?areas/.exec(raw.intro || '') || /chosen (\d+) products? for you/.exec(raw.intro || '');
  need(ka, `the intro names no number: ${JSON.stringify(raw.intro)}`);
  if (ka && /products? for you/.test(ka[0])) need(Number(ka[1]) === raw.products.length, `the intro names ${ka[1]} products and ${raw.products.length} were read`);
  const shapeCard = (p, pick) => {
    /* a product the engine did not recommend may carry no tier and no reason (TierBadge draws nothing); a pick carries both, and its dots */
    for (const k of ['name', 'form', 'timing']) need(p[k], `${p.name || 'a product'}: no ${k} read`);
    if (pick) need(p.why, `${p.name || 'a product'}: no why read`);
    if (pick) need(p.tier, `${p.name || 'a product'}: no tier read`);
    if (pick) need(p.match && Number.isFinite(p.match.score), `${p.name || 'a product'}: no match dots read`);
    /* a photograph the page has no file for would ship as a broken picture, so it is a refusal */
    need(p.photo && PHOTO[p.photo], `${p.name || 'a product'}: its photograph is "${p.photo}", and the site has ${Object.keys(PHOTO).join(', ')}`);
    const d = { name: p.name, tier: p.tier, tags: p.tags, subtags: p.subtags, why: p.why, form: p.form, timing: p.timing, description: p.description || '', price: p.price, match: p.match && Number.isFinite(p.match.score) ? p.match : null, photo: p.photo, pid: p.pid || null };
    if (p.note && p.note.length) d.note = p.note;
    /* the reason in parts, as the expanded card sets it out; a part is a known kind with a heading and a sentence */
    if (p.why_parts && p.why_parts.length) {
      for (const w of p.why_parts) need(/^(you|does|fits)$/.test(w.part) && w.heading && w.text, `${p.name || 'a product'}: a part of its reason the reader has not met (${JSON.stringify(w.part)}, ${JSON.stringify(w.heading)})`);
      d.why_parts = p.why_parts;
    }
    /* the expanded card's pills, kept where they say more than the row's own */
    const x = p.expanded;
    if (x && (x.more_tags || x.more_subtags || !same(x.tags, p.tags) || !same(x.subtags, p.subtags))) {
      need(p.tags.every(t => x.tags.includes(t)) || x.more_tags > 0, `${p.name || 'a product'}: its expanded card does not show a goal its row shows`);
      d.expanded = { tags: x.tags, subtags: x.subtags };
      if (x.more_tags) d.expanded.more_tags = x.more_tags;
      if (x.more_subtags) d.expanded.more_subtags = x.more_subtags;
    }
    return d;
  };
  const products = raw.products.map(p => shapeCard(p, true));
  need(products.some(p => p.description), 'no product carries a description: the expanded card was not read');
  /* A buy control carries the product's id. Where none does, the page must show the state of a brand with no store
     connected, proved by `buy`: every card read has its price and no link or labelled button besides the expand
     control. Anything else (a card with a button and no id, a page whose cards were not all read) is the old refusal. */
  const buyless = !products.some(p => p.pid);
  const b = raw.buy || {};
  if (buyless) need(b.cards > 0 && b.cards === products.length + raw.others.length && b.controls === 0 && b.priceSlots === b.cards, `no product carries a buy control with its id, and the page does not show a card without any (${JSON.stringify(b)}): the bars would have nothing to follow`);
  else need(b.controls > 0, 'a product carries a buy control id, and no card holds a link or a labelled button: the page was read wrongly');
  need(!(raw.data_unknown || []).length, `the page carries marks of the product this tool has never met, so a block of it is not drawn: ${(raw.data_unknown || []).join(', ')}`);
  /* the brand's other products under "More from {brand}": every card is read like a pick, and how many show before "Show more" */
  const others = raw.others.map(p => shapeCard(p, false));
  if (others.length) need(raw.othersHeading, 'other products were read under no heading');
  need(raw.othersFirst <= others.length, `the page shows ${raw.othersFirst} other products before its "Show more" and ${others.length} were read`);
  if (others.length > raw.othersFirst) need(raw.othersMoreLabel, `${others.length - raw.othersFirst} other products sit behind a control whose label was not read`);
  /* every id a bar is keyed by belongs to a product the page shows, or the page could never move that share */
  const shown = new Set([...products, ...others].map(p => p.pid).filter(Boolean));
  const shapeCart = (c, what) => {
    if (!c) return null;
    if (c.unread) { need(false, `${what}: its cart shares could not be read (${c.unread})`); return null; }
    const s = c.shares || {};
    const ok = Array.isArray(s.ids) && (s.pcts === null || (Array.isArray(s.pcts) && s.pcts.length === s.ids.length)) && Number.isFinite(s.total) && Number.isFinite(c.food)
      && (s.ul == null || (Array.isArray(s.ul.shares) && s.ul.shares.length === s.ids.length && Number.isFinite(s.ul.food)));
    need(ok, `${what}: its cart shares are not in the shape the webapp's own script reads`);
    if (!ok) return null;
    const out = { food: c.food, shares: { ids: s.ids, pcts: s.pcts, total: s.total, ul: s.ul ? { shares: s.ul.shares, food: s.ul.food } : null } };
    if (c.over) out.over = c.over;
    return out;
  };
  /* What a band needs to follow the cart (webapp #1949, lib/quiz/macro-card-cart.ts, BandCartSpec), as the product
     wrote it on the bar: the shares of the tile's products as a percentage of its target, the food reading and the
     target in the tile's unit, the scale, the band's two ends (null where it is open on that side), how far past
     an end before amber, and the two distance lines with {n} where the amount goes. Kept as read; the limit shares
     are left out, since a band never reads them. */
  const shapeBandCart = (rawSpec, what) => {
    let s = null;
    try { s = JSON.parse(rawSpec); } catch (e) { s = null; }
    const num = v => typeof v === 'number' && Number.isFinite(v);
    const end = v => v === null || num(v);
    const line = v => v === null || (typeof v === 'string' && v.includes('{n}'));
    const sh = s && s.shares;
    const ok = !!sh && Array.isArray(sh.ids) && sh.ids.length > 0 && (sh.pcts === null || (Array.isArray(sh.pcts) && sh.pcts.length === sh.ids.length && sh.pcts.every(num))) && num(sh.total)
      && [s.current, s.target, s.scaleMax, s.mBelow, s.mAbove].every(num) && s.scaleMax > 0 && end(s.low) && end(s.high) && line(s.below) && line(s.above)
      && (s.unit === null || typeof s.unit === 'string');
    need(ok, `${what}: what its band needs to follow the cart is not in the shape the webapp's own script reads (${String(rawSpec).slice(0, 160)})`);
    if (!ok) return null;
    return { shares: { ids: sh.ids, pcts: sh.pcts, total: sh.total }, current: s.current, target: s.target, scaleMax: s.scaleMax, low: s.low, high: s.high,
      mBelow: s.mBelow, mAbove: s.mAbove, below: s.below, above: s.above, unit: s.unit };
  };
  const macros = raw.macros.map(m => {
    const key = String(m.label || '').toUpperCase();
    const cls = colourClass(m.bg);
    need(cls, `${m.label}: bar colour ${JSON.stringify(m.bg)} is none the page draws (m-g, m-gr, m-b, m-r, m-o)`);
    need(LABEL[key], `macro label ${JSON.stringify(m.label)} is new to this tool`);
    /* a tile says where its reading sits in one of two ways: a band with a tick on it (the product's option A,
       webapp #1939 to #1943), or a bar that fills and a percentage. One or the other, read whole. */
    const g = m.band;
    if (g) {
      /* a band of no width is drawn by the product where a stored report's two ends are one figure, so it is read.
         Two parts, a tint and a tick; or three since webapp #1949, where the tile's bar follows the cart. */
      const ok = g.parts === (g.seg ? 3 : 2) && [g.low, g.width, g.at].every(v => Number.isFinite(v) && v >= 0 && v <= 100) && g.low + g.width <= 100.01;
      need(ok, `${m.label}: its band is not the parts this tool knows, a tint, a tick and, where it follows the cart, the cart's part between them (${JSON.stringify(g)})`);
      /* the tint is stronger since webapp #1946 (35% until then) */
      need(/#6aa84f\s+55%/i.test(g.tint || ''), `${m.label}: its band is tinted ${JSON.stringify(g.tint)}, not the green at 55% this page draws`);
      /* a band follows the cart whole or not at all: the specification, the cart's part and the mark on the figure */
      need(!!g.spec === g.seg && g.seg === g.amount, `${m.label}: its band follows the cart by halves (its specification ${!!g.spec}, the cart's part ${g.seg}, the mark on its figure ${g.amount})`);
      if (g.seg) need(g.segWidth === 0 && Math.abs(g.segAt - g.at) < 0.01, `${m.label}: the cart's part of its band is not empty at the tick, though nothing is in the cart (${JSON.stringify(g)})`);
      need(!Number.isFinite(m.pct), `${m.label}: a band and a percentage on one tile`);
      need(cls === 'm-gr' || cls === 'm-o', `${m.label}: the tick on its band is neither the green of inside nor the amber of outside (${JSON.stringify(m.bg)})`);
      /* the product draws the i exactly when the reading is outside the band, which is when the tick is amber */
      need((cls === 'm-o') === !!m.info, cls === 'm-o' ? `${m.label}: its tick is outside the band and no i was read on the tile` : `${m.label}: its tick is inside the band and the tile carries an i`);
    } else {
      /* A bar that fills carries its figure beside it, except water's since webapp #1945 (founder, 2026-12-04:
         "remove percentage from water"): there the bar fills and nothing is printed. A tile with no figure is taken
         as such only when the line holds no words at all and the bar's own width was read; a figure that is there
         and was not understood is still a refusal. */
      const fillW = /^([\d.]+)%$/.exec(String(m.w || '').trim());
      if (!Number.isFinite(m.pct)) need(fillW && m.says === 0, `${m.label}: no percentage read`);
      need(!m.info, `${m.label}: an i on a tile that has no band`);
    }
    need(m.value && m.unit && m.target, `${m.label}: value, unit or target not read`);
    const r2 = v => Math.round(v * 100) / 100;
    const out = { label: LABEL[key] || m.label, value: m.value, unit: m.unit, target: m.target, ...(g ? { band: { low: r2(g.low), high: r2(g.low + g.width), at: r2(g.at) } } : Number.isFinite(m.pct) ? { pct: m.pct } : { fill: r2(parseFloat(m.w)) }), cls };
    if (m.info) {
      /* the i's panel: the tile's own name, how far out the reading is, and a tip where the product has one */
      const [name, distance, tipLine, ...rest] = m.info.lines;
      need(m.info.label, `${m.label}: its i has no name for a screen reader`);
      need(String(name || '').toUpperCase() === key, `${m.label}: its i opens on ${JSON.stringify(name)}, not on the tile's own name`);
      need(distance, `${m.label}: its i says nothing of how far out the reading is`);
      need(!rest.length, `${m.label}: its i holds more lines than this tool reads (${JSON.stringify(rest)})`);
      need(colourClass(m.info.colour) === cls, `${m.label}: its i is in a colour (${JSON.stringify(m.info.colour)}) that is not its tick's`);
      out.info = { label: m.info.label, distance: distance || '' };
      if (tipLine) out.info.tip = tipLine;
    }
    if (m.suffix) out.suffix = m.suffix;
    if (m.note) out.note = m.note;
    const cart = shapeCart(m.cart, m.label);
    if (cart) out.cart = cart;
    const bandCart = g && g.spec ? shapeBandCart(g.spec, m.label) : null;
    if (bandCart) out.band_cart = bandCart;
    return out;
  });
  const breakdown = raw.breakdown.map(g => {
    const grp = { group: g.group, rows: g.rows.map(r => {
      need(r.name, `a breakdown row under ${g.group} has no name`);
      need(Number.isFinite(r.pct), `breakdown ${r.name}: no percentage read`);
      /* a row that is on track is drawn hidden and carries no sources line; one that shows must */
      if (!r.hidden) need(r.sources, `breakdown ${r.name}: no sources line read`);
      const cls = colourClass(r.bg);
      need(cls, `breakdown ${r.name}: bar colour ${JSON.stringify(r.bg)} is none the page draws`);
      const out = { name: r.name, pct: r.pct, sources: r.sources, cls };
      if (r.notes && r.notes.length) out.notes = r.notes;
      if (r.hidden) { out.hidden = true; need(r.cart, `breakdown ${r.name} is hidden and carries no cart shares, so nothing could ever show it`); }
      const cart = shapeCart(r.cart, `breakdown ${r.name}`);
      if (cart) out.cart = cart;
      return out;
    }) };
    need(!g.hidden || grp.rows.every(r => r.hidden), `the ${g.group} family is hidden and one of its rows is not`);
    return grp;
  });
  /* a band that follows the cart is keyed like a bar that does, and counts with them */
  const carts = [...macros, ...breakdown.flatMap(g => g.rows), ...macros.filter(m => m.band_cart).map(m => ({ cart: m.band_cart }))].filter(r => r.cart);
  need(carts.length, 'no bar carries cart shares: the page was read before the report could grow its bars, or the webapp changed how it says so');
  /* The bars and the buttons must speak of the same products: at least one button's id moves a bar. The reverse does
     not hold and is not asked: the engine keys a bar by every product it could show, and the page draws the plan and
     the brand's top ten, so most bars also name products that have no button here (measured 2026-11-27: 11, 5 and 21
     such ids on the three reports). Those can never be added; the drawing leaves them off the page. */
  const keyed = [...new Set(carts.flatMap(r => r.cart.shares.ids))];
  need(buyless || !carts.length || keyed.some(id => shown.has(id)), 'no buy control on the page carries an id that moves a bar');
  const report = {
    heading: raw.heading, intro: raw.intro, intro_accent: raw.intro_accent || null, plan_count: ka ? Number(ka[1]) : null,
    profile: raw.profile.map(c => c.replace(/\*$/, '')), goals: raw.goals, subgoals: raw.subgoals, products, macros,
    breakdown, notices: raw.notices, disclaimer: raw.disclaimer,
    other_products: { heading: raw.othersHeading, first: raw.othersFirst, more_label: raw.othersMoreLabel, count: others.length, items: others },
  };
  /* recorded only where it is so: the page's cards had no buy control at all (see `buy` in readPage) */
  if (buyless) report.no_buy_controls = true;
  /* the lines under the macro tiles, kept only where the page has them */
  need(!(raw.macro_unread || []).length, `the macro section says something under its tiles this tool does not read: ${JSON.stringify(raw.macro_unread)}`);
  need((raw.macro_blocks_page || 0) === (raw.macro_blocks_read || 0), `the page holds ${raw.macro_blocks_page} block(s) of macro lines and ${raw.macro_blocks_read} sit in the macro section: the rest would be drawn nowhere`);
  need((raw.macro_infos_page || 0) === (raw.macro_infos_read || 0), `the page holds ${raw.macro_infos_page} i panel(s) and ${raw.macro_infos_read} were read on the macro tiles: the rest would be drawn nowhere`);
  if ((raw.macro_notices || []).length) report.macro_notices = raw.macro_notices;
  /* the safety flags, kept only where the page has them: one box, under one title, each line a nutrient and a sentence */
  need(!(raw.safety_unread || []).length, `the safety notes hold a line this tool does not read: ${JSON.stringify(raw.safety_unread)}`);
  const flags = raw.safety_flags || [];
  need((raw.safety_flag_boxes || 0) <= 1, `the page holds ${raw.safety_flag_boxes} boxes of safety flags; this tool draws one`);
  need(!raw.safety_flag_boxes || flags.length, 'the page holds a box of safety flags and no line was read in it');
  for (const f of flags) need(f.title && f.lead && f.text, `a safety flag was not read whole (${JSON.stringify(f)})`);
  if (flags.length) report.safety_flags = { title: flags[0].title, items: flags.map(f => ({ lead: f.lead, text: f.text })) };
  if (raw.health_score != null) {
    report.health_score = raw.health_score;
    report.health_band = raw.health_band;
    report.health_text = raw.health_text;
    const hc = colourClass(raw.health_bg);
    need(hc, `the wellness score's bar colour ${JSON.stringify(raw.health_bg)} is none the page draws`);
    report.health_cls = hc;
  }
  return { report, problems };
}

/** What differs between the report on file and a fresh one, as sentences. */
function compare(a, b) {
  const out = [];
  /* a file written before 2026-12-02 calls the intro's number key_areas */
  const count = r => r.plan_count ?? r.key_areas ?? null;
  if (count(a) !== count(b)) out.push(`the number the intro names: ${count(a)} -> ${count(b)}`);
  const sets = (what, x, y) => {
    const gone = x.filter(v => !y.includes(v)), came = y.filter(v => !x.includes(v));
    if (gone.length || came.length) out.push(`${what}: ${gone.map(v => `-${JSON.stringify(v)}`).concat(came.map(v => `+${JSON.stringify(v)}`)).join(' ')}`);
    else if (!same(x, y)) out.push(`${what}: same items, new order`);
  };
  sets('profile', a.profile, b.profile);
  sets('goals', a.goals, b.goals);
  sets('sub-goals', a.subgoals || [], b.subgoals || []);
  /* a file written before 2026-11-27 holds a card's note as one string without its "Note:"; today's holds the lines as drawn */
  const noteOf = p => p.note || (p.caution ? [`Note: ${p.caution}`] : []);
  const A = new Map(a.products.map(p => [p.name, p])), B = new Map(b.products.map(p => [p.name, p]));
  for (const [n, p] of A) if (!B.has(n)) out.push(`product out: ${n} (${p.tier})`);
  for (const [n, p] of B) if (!A.has(n)) out.push(`product in: ${n} (${p.tier})`);
  for (const [n, p] of A) {
    const q = B.get(n);
    if (!q) continue;
    for (const k of ['tier', 'tags', 'subtags', 'why', 'why_parts', 'form', 'timing', 'description', 'price', 'match', 'photo']) if (!same(p[k] ?? null, q[k] ?? null)) out.push(`${n}: ${k} ${JSON.stringify(p[k])} -> ${JSON.stringify(q[k])}`);
    if (!same(noteOf(p), noteOf(q))) out.push(`${n}: note ${JSON.stringify(noteOf(p))} -> ${JSON.stringify(noteOf(q))}`);
  }
  if (A.size === B.size && [...A.keys()].every(n => B.has(n)) && !same([...A.keys()], [...B.keys()])) out.push('products: same picks, new order');
  const MA = new Map(a.macros.map(m => [m.label, m])), MB = new Map(b.macros.map(m => [m.label, m]));
  for (const [l, m] of MA) {
    const n = MB.get(l);
    if (!n) { out.push(`macro gone: ${l}`); continue; }
    const say = v => (v && typeof v === 'object' ? JSON.stringify(v) : v);
    const ch = ['value', 'unit', 'suffix', 'target', 'pct', 'fill', 'band', 'band_cart', 'info', 'cls', 'note'].filter(k => !same(m[k], n[k])).map(k => `${k} ${say(m[k])} -> ${say(n[k])}`);
    if (ch.length) out.push(`${l}: ${ch.join(', ')}`);
  }
  for (const l of MB.keys()) if (!MA.has(l)) out.push(`macro new: ${l}`);
  /* a file written before option A may still hold the lines on what to cut back on; the product draws them no more */
  if ((a.macro_cutbacks || []).length) out.push(`lines under the macros, what to cut back on: ${a.macro_cutbacks.length} on file, and the product no longer draws that block (the advice is in each tile's i)`);
  sets("lines under the macros, the engine's notices", a.macro_notices || [], b.macro_notices || []);
  /* the rows a reader sees; the ones drawn hidden for the cart are counted, not listed */
  const rows = g => new Map(g.flatMap(x => x.rows.filter(r => !r.hidden).map(r => [r.name, { ...r, group: x.group }])));
  const hiddenRows = g => g.reduce((n, x) => n + x.rows.filter(r => r.hidden).length, 0);
  if (hiddenRows(a.breakdown) !== hiddenRows(b.breakdown)) out.push(`breakdown rows on track, drawn hidden for the cart: ${hiddenRows(a.breakdown)} -> ${hiddenRows(b.breakdown)}`);
  const cartBars = r => [...r.macros, ...r.breakdown.flatMap(x => x.rows)].filter(x => x.cart).length;
  if (cartBars(a) !== cartBars(b)) out.push(`bars that follow the cart: ${cartBars(a)} -> ${cartBars(b)}`);
  const RA = rows(a.breakdown), RB = rows(b.breakdown);
  for (const [n, r] of RA) {
    const s = RB.get(n);
    if (!s) { out.push(`breakdown row gone: ${n} (${r.pct}%)`); continue; }
    const ch = ['pct', 'sources', 'group', 'cls'].filter(k => r[k] !== s[k]).map(k => `${k} ${JSON.stringify(r[k])} -> ${JSON.stringify(s[k])}`);
    if (!same(r.notes || [], s.notes || [])) ch.push(`notes ${JSON.stringify(r.notes || [])} -> ${JSON.stringify(s.notes || [])}`);
    if (ch.length) out.push(`${n}: ${ch.join(', ')}`);
  }
  for (const [n, s] of RB) if (!RA.has(n)) out.push(`breakdown row new: ${n} (${s.pct}%)`);
  if (!same(a.notices || [], b.notices || [])) out.push(`notices: ${JSON.stringify(a.notices || [])} -> ${JSON.stringify(b.notices || [])}`);
  if (!same(a.safety_flags || null, b.safety_flags || null)) out.push(`safety flags: ${JSON.stringify(a.safety_flags || null)} -> ${JSON.stringify(b.safety_flags || null)}`);
  if (!!a.no_buy_controls !== !!b.no_buy_controls) out.push(b.no_buy_controls ? 'buy controls: the cards drew one each, and now draw none (no store connected on the demo)' : 'buy controls: the cards drew none, and now draw one each');
  if (a.disclaimer !== b.disclaimer) out.push('disclaimer: the wording changed');
  if ((a.health_score ?? null) !== (b.health_score ?? null)) out.push(`wellness score: ${a.health_score ?? 'none'} -> ${b.health_score ?? 'none'}`);
  const headA = a.other_products?.heading || 'Other products in this range', headB = b.other_products?.heading || 'Other products in this range';
  if (headA !== headB) out.push(`the other products' heading: ${JSON.stringify(headA)} -> ${JSON.stringify(headB)}`);
  if ((a.other_products?.count ?? null) !== (b.other_products?.count ?? null)) out.push(`other products shown: ${a.other_products?.count ?? 'not recorded'} -> ${b.other_products?.count ?? 'none'}`);
  {
    const OA = (a.other_products?.items || []).map(p => p.name), OB = (b.other_products?.items || []).map(p => p.name);
    if (OA.length && OB.length) sets('other products', OA, OB);
  }
  if ((a.health_band ?? null) !== (b.health_band ?? null)) out.push(`wellness band: ${a.health_band ?? 'none'} -> ${b.health_band ?? 'none'}`);
  /* the score's bar took its word's colour on 2026-12-08 (webapp #2026): Sam's 72 was amber and is green */
  if ((a.health_cls ?? null) !== (b.health_cls ?? null)) out.push(`wellness score bar colour: ${a.health_cls ?? 'none'} -> ${b.health_cls ?? 'none'}`);
  if (a.heading !== b.heading) out.push(`the webapp's heading: ${JSON.stringify(a.heading)} -> ${JSON.stringify(b.heading)}`);
  if (a.intro !== b.intro) out.push(`the webapp's intro sentence: ${JSON.stringify(a.intro)} -> ${JSON.stringify(b.intro)}`);
  return out;
}

/* ---- drawing ------------------------------------------------------------------- */
/* The webapp's icon rules (lib/report/usage-icons.ts), and the glyphs this page
   has for them. A name the webapp knows and the page has no glyph for (candy,
   droplet, cookie) is a refusal, not a blank: a card with an empty icon slot
   would ship looking broken. */
const TIMING = [
  [/\b(bed|bedtime|night|nightly|nighttime|evening|sleep|sleeping)\b/, 'moon'],
  [/\b(morning|breakfast|wake|waking|sunrise|am)\b/, 'sun'],
  [/\b(meal|meals|food|eat|eating|lunch|dinner|supper|snack)\b/, 'utensils'],
];
const SERVING = [
  [/\b(tablet|tablets|caplet|caplets)\b/, 'tablets'],
  [/\b(gummy|gummies|pastille|pastilles)\b/, 'candy'],
  [/\b(capsule|capsules|softgel|softgels|soft gel|soft gels|soft-gel)\b/, 'pill'],
  [/\b(powder|powders|scoop|scoops|shake|shakes)\b/, 'soup'],
  [/\b(liquid|drop|drops|dropper|tincture|oil|oils|spray|sprays)\b/, 'droplet'],
  [/\b(drink|sachet|sachets|stick|sticks|effervescent)\b/, 'glass-water'],
  [/\b(bar|bars)\b/, 'cookie'],
];
const iconName = (text, table, fallback) => {
  const words = text.toLowerCase().replace(/[-/]+/g, ' ');
  for (const [re, name] of table) if (re.test(words)) return name;
  return fallback;
};
const G = '<svg viewBox="0 0 24 24" width="1.15em" height="1.15em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
const GLYPH = {
  sun: `${G}<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>`,
  moon: `${G}<path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401"/></svg>`,
  utensils: `${G}<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/></svg>`,
  clock: `${G}<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>`,
  tablets: `${G}<circle cx="7" cy="7" r="5"/><circle cx="17" cy="17" r="5"/><path d="M12 17h10"/><path d="m3.46 10.54 7.08-7.08"/></svg>`,
  pill: `${G}<path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z"/><path d="m8.5 8.5 7 7"/></svg>`,
  soup: `${G}<path d="M11.248 3c.273.1.808.53.747 1.36-.05.83-.938 1.2-.989 2.02-.06.78.333 1.24.727 1.62"/><path d="M16.252 3c.268.1.794.53.745 1.36-.06.83-.923 1.2-.993 2.02-.05.78.338 1.24.725 1.62"/><path d="M19.5 12 22 6"/><path d="M4 12a1 1 0 00-.99 1.133A9 9 0 0012 21a9 9 0 008.99-7.867A1 1 0 0020 12z"/><path d="M6.252 3c.268.1.794.53.745 1.36-.06.83-.923 1.2-.993 2.02-.05.78.338 1.24.725 1.62"/></svg>`,
  'glass-water': `${G}<path d="M5.116 4.104A1 1 0 0 1 6.11 3h11.78a1 1 0 0 1 .994 1.105L17.19 20.21A2 2 0 0 1 15.2 22H8.8a2 2 0 0 1-2-1.79z"/><path d="M6 12a5 5 0 0 1 6 0 5 5 0 0 0 6 0"/></svg>`,
};
const glyph = (name, what) => {
  if (!GLYPH[name]) throw new Error(`no glyph on this page for "${name}" (${what}); the webapp has one and sample-report.html does not yet`);
  return GLYPH[name];
};
/* The webapp's CautionIcon, and the prefix its CautionNote writes before the wording (lib/copy.ts, results.products.warningPrefix). */
const WARN = '<svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 2.5L14.5 13.5h-13L8 2.5z"/><path d="M8 6.8v2.6M8 11.6h.01"/></svg>';
const WARN_PREFIX = 'Note:';
const EXPAND = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>';
const CLOSE = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>';
/* The photographs are the demo store's own, one per form (a canister with tablets, capsules or softgels, a tub with a
   scoop, a pair of sachets). The live report has shown them since the Blend Demo catalogue moved onto a shop; they were
   copied into /images on 2026-11-27 with the founder's word. The live card names its picture <form>_<id>.jpg, every
   file of one form is the same picture, and the form is what a product's file records (photo). */
const PHOTO = { capsule: 'demo-capsule.jpg', tablet: 'demo-tablet.jpg', softgel: 'demo-softgel.jpg', scoop: 'demo-scoop.jpg', sachet: 'demo-sachet.jpg' };
/* The webapp's words for a product in the cart and for a card that carries a note (lib/copy.ts: results.products.cart.added, cautionPill). */
const ADDED_LABEL = 'Added';
const CAUTION_PILL = 'Caution';

/* Match dots: the webapp's five shades (lib/quiz/recommendation-view.ts, MATCH_DOT_SHADES) and the soft green behind an empty one. */
const DOT_SHADES = ['#C0DD97', '#97C459', '#639922', '#3B6D11', '#27500A'];
const DOT_OFF = 'rgb(99 153 34 / 0.18)';
/* "Fits your answers" since 2026-12-02 (lib/copy.ts, results.products.matchLineLabel; "Your match" before). */
const MATCH_LABEL = 'Fits your answers';
const MATCH_ARIA = 'How well this fits your quiz answers';
/* Where the other products are not a swiped row, the first row of three shows and the rest sit behind "Show more" (wellness-report.tsx OPTIONAL_FIRST). */
const MORE_FIRST = 3;

/* A goal pill reads in the brand's accent when it is one of the customer's own goals (BenefitPills, matchesGoal). */
const tags = (ts, goals) => ts && ts.length ? `<div class="rp-tags">${ts.map(t => `<span${(goals || []).includes(t) ? ' class="is-goal"' : ''}>${esc(t)}</span>`).join('')}</div>` : '';
const subtags = ss => ss && ss.length ? `<div class="rp-sub">${ss.map(t => `<span>${esc(t)}</span>`).join('')}</div>` : '';
const chips = xs => `<div class="rp-chips">${xs.map(x => `<span class="rp-chip">${esc(x)}</span>`).join('')}</div>`;
const subchips = xs => xs && xs.length ? `<div class="rp-chips rp-chips-sub">${xs.map(x => `<span class="rp-chip">${esc(x)}</span>`).join('')}</div>` : '';
/* A card's pills: the goals, then the sub-goals, in ONE wrapping line (founder, 2026-11-25: "would be nice to have
   goals and subgoals on same line"; wellness-report.tsx, `pills`). A compact card shows two goals and three
   sub-goals and no "+N" (ProductCardFace: orderedBenefits(..., 2), orderedSubGoals(..., 3)); a row shows three of
   each, which is what a product's file records from the live page, in the same order. The expanded card has its
   own lists, up to five of each and a "+N" for the rest, recorded as the live expanded card drew them. */
const CARD_GOALS = 2, CARD_SUBGOALS = 3;
const pillRow = (p, goals, expanded) => {
  const x = expanded ? (p.expanded || { tags: p.tags, subtags: p.subtags }) : { tags: (p.tags || []).slice(0, CARD_GOALS), subtags: (p.subtags || []).slice(0, CARD_SUBGOALS) };
  const more = n => (n ? `<span class="rp-more-chip">+${n}</span>` : '');
  const t = tags(x.tags, goals), sg = subtags(x.subtags);
  return t || sg ? `<div class="rp-pills">${t}${more(x.more_tags)}${sg}${more(x.more_subtags)}</div>` : '';
};
const matchLine = m => {
  if (!m || !Number.isFinite(m.score)) return '';
  const n = Math.max(0, Math.min(5, m.score));
  const shade = DOT_SHADES[n - 1] || DOT_SHADES[0];
  return `<p class="rp-match" data-match="${n}"><span>${MATCH_LABEL}</span><span class="rp-dots" role="img" aria-label="${MATCH_ARIA}: ${n} / 5">`
    + [1, 2, 3, 4, 5].map(i => `<i style="background:${i <= n ? shade : DOT_OFF}"></i>`).join('') + '</span></p>';
};
const priceLine = p => p.price ? `<p class="rp-price">${esc(p.price)}</p>` : '';
const attr = s => esc(s).replace(/"/g, '&quot;');

/* The buy control (wellness-report.tsx ProductCta). Where the brand's button adds to a cart it is a real button that
   carries the product's id and two labels, the brand's and "Added": pressing it marks the product as in the cart on
   this page and nothing else, and sample-report.js grows the bars from that, as the webapp's cart-plan-bars does.
   Where the brand's button is a link to the product page it stays the label it was. A product the catalogue gives no
   shop link has no control at all, as on the live page. */
const buyControl = (p, add, cta) => {
  if (!p.pid) return '';
  if (cta !== 'cart') return `<span class="rp-add">${add}</span>`;
  return `<button type="button" class="rp-add" data-pid="${attr(p.pid)}" data-added="false" aria-pressed="false"><span>${add}</span><span>${ADDED_LABEL}</span></button>`;
};

/* The pieces every face of a card shares (wellness-report.tsx ProductCardFace, ProductRows). */
function cardParts(p, add, w, goals, cta) {
  const name = esc(p.name);
  if (!PHOTO[p.photo]) throw new Error(`${cap(w)}'s report: ${p.name} records the photograph "${p.photo}", and the site has ${Object.keys(PHOTO).join(', ')}`);
  const img = `<img src="/images/${PHOTO[p.photo]}" alt="" loading="lazy" decoding="async">`;
  const badge = p.tier ? `<span class="${p.tier === 'Recommended' ? 'rp-badge is-rec' : 'rp-badge'}">${esc(p.tier)}</span>` : '';
  const why = p.why ? `<p class="rp-why"><span class="sr-only">Why: </span>${esc(p.why)}</p>` : '';
  /* The reason in parts, on the expanded card only and above the description, where the product sets it out
     (wellness-report.tsx, [data-why-parts]): a small heading and a sentence a part. The row keeps the one line. */
  const parts = p.why_parts && p.why_parts.length ? `<div class="rp-wp">${p.why_parts.map(x => `<section data-part="${esc(x.part)}"><h6>${esc(x.heading)}</h6><p class="rp-why">${esc(x.text)}</p></section>`).join('')}</div>` : '';
  /* The note, every line the engine joined on a line of its own (CautionLines). A row draws it with the sign; a card
     draws a "Caution" pill in its head and the wording plain in its body and on its expanded floor (CautionPill, note). */
  const lines = p.note && p.note.length ? `<span class="sr-warn-l">${p.note.map(l => `<span>${esc(l)}</span>`).join('')}</span>` : '';
  const warn = lines ? `<p class="sr-warn">${WARN}${lines}</p>` : '';
  const warnPlain = lines ? `<p class="sr-warn is-plain">${lines}</p>` : '';
  const pill = lines ? `<span class="rp-caution">${WARN}${CAUTION_PILL}</span>` : '';
  const desc = p.description ? `<p class="rp-desc">${esc(p.description)}</p>` : '';
  const use = `<p class="rp-use"><span>${glyph(iconName(p.timing, TIMING, 'clock'), `${w}: ${p.name}, timing "${p.timing}"`)}<span class="sr-only">When </span>${esc(p.timing)}</span>`
    + `<i aria-hidden="true">&#183;</i><span>${glyph(iconName(p.form, SERVING, 'pill'), `${w}: ${p.name}, serving "${p.form}"`)}<span class="sr-only">Serving </span>${esc(p.form)}</span></p>`;
  const buy = `${matchLine(p.match)}${priceLine(p)}${buyControl(p, add, cta)}`;
  const expand = `<button type="button" class="rp-ex" aria-label="See everything about ${name}">${EXPAND}</button>`;
  /* the expanded face: photograph with the tier on it, the head (name, pill, pills), a scrolling middle, a pinned floor */
  const dialog = `<dialog class="rp-dialog" aria-label="${name}"><div class="rp-x"><button type="button" class="rp-x-close" aria-label="Close ${name}">${CLOSE}</button>`
    + `<div class="rp-x-media">${badge}${img}</div><div class="rp-x-body"><div class="rp-x-head"><p class="rp-x-name">${name}</p>${pill}${pillRow(p, goals, true)}</div>`
    + `<div class="rp-x-main">${parts ? `${parts}${desc}<div class="rp-x-det">${use}</div>` : `${desc}<div class="rp-x-det">${why}${use}</div>`}</div><div class="rp-x-floor">${warnPlain}${buy}</div></div></div></dialog>`;
  return { name, img, badge, why, warn, warnPlain, pill, desc, use, buy, expand, dialog };
}

/* The compact card of the cards presentation: square photograph with the tier on it, a fixed-height body whose
   middle fades, and a floor with the dots, the price and the button. */
function cardCompact(p, add, w, goals, alt, cta) {
  const c = cardParts(p, add, w, goals, cta);
  return `<div class="rp-card${alt ? ' is-alt' : ''}"><div class="rp-ph">${c.badge}${c.expand}${c.img}</div>`
    + `<div class="rp-body"><div class="rp-head"><p class="rp-name">${c.name}</p>${c.pill}</div>`
    + `<div class="rp-main">${pillRow(p, goals, false)}${c.why}${c.desc}${c.use}${c.warnPlain}</div>`
    + `<div class="rp-floor">${c.buy}</div></div>${c.dialog}</div>`;
}

/* A row of the rows presentation: thumbnail, the words held to its height and faded, a side column with the dots,
   the price, the button and the expand. The note sits above the block that fades, never inside it (ProductRows). */
function cardRow(p, add, w, goals, alt, cta) {
  const c = cardParts(p, add, w, goals, cta);
  return `<div class="rp-card rp-row${alt ? ' is-alt' : ''}"><div class="rp-thumb">${c.img}</div>`
    + `<div class="rp-row-body"><div class="rp-row-head"><p class="rp-name">${c.name}</p>${c.badge}${tags(p.tags, goals)}${subtags(p.subtags)}</div>`
    + `<div class="rp-prose">${c.warn}<div class="rp-fadeb">${c.why}${c.desc}${c.use}</div></div></div>`
    + `<div class="rp-row-side"><div class="rp-row-buy">${c.buy}${p.pid ? '' : '<i class="rp-noadd" aria-hidden="true"></i>'}</div>${c.expand}</div>${c.dialog}</div>`;
}

const cardsOf = (ps, add, w, goals, pres, alt, cta) => ps.map(p => (pres === 'rows' ? cardRow : cardCompact)(p, add, w, goals, alt, cta)).join('');

/* A list of cards in a presentation: a swipe row with its dots (the carousel), or rows. */
const list = (cards, pres, label) => pres === 'rows'
  ? `<div class="rp-rows">${cards}</div>`
  : `<div class="sr-car"><div class="sr-row" aria-label="${esc(label)}, scroll sideways">${cards}</div><div class="sr-dots" aria-label="${esc(label)}, pages"></div></div>`;

/* What a bar needs to follow the cart, as the webapp writes it on the bar: the diet's share, each shown product's
   share by its id, and the words for a cart that passes the safe upper limit. Only on a report whose button adds to
   a cart; a brand that links to its product pages has no cart for a bar to follow. */
/* The file keeps a bar's shares as the live page carried them: the engine keys a bar by every product it could show.
   The page draws the shares of the products it draws a button for and no others, since nothing else can ever be
   added here; `total`, the engine's cap, stays whole. Without per-product shares the webapp counts a bar's products
   only once all of them are in, so a bar that names one this page does not draw could never move and is left plain. */
const cartFor = (x, ctx) => {
  if (!x.cart || ctx.cta !== 'cart') return null;
  const s = x.cart.shares;
  const keep = s.ids.map((id, i) => i).filter(i => ctx.pids.has(s.ids[i]));
  if (!keep.length || (!s.pcts && keep.length !== s.ids.length)) return null;
  return { food: x.cart.food, over: x.cart.over || null,
    shares: { ids: keep.map(i => s.ids[i]), pcts: s.pcts ? keep.map(i => s.pcts[i]) : null, total: s.total, ul: s.ul ? { shares: keep.map(i => s.ul.shares[i]), food: s.ul.food } : null } };
};
const cartAttrs = c => c ? ` data-cart data-food="${c.food}" data-shares="${attr(JSON.stringify(c.shares))}"${c.over ? ` data-over="${attr(c.over)}"` : ''}` : '';
/* whether any cart on this page could take the nutrient over its limit: two or more of its products, and with food more than the whole limit */
const canGoOver = c => !!c && !!c.shares.ul && c.shares.ids.length >= 2 && c.shares.ul.food + c.shares.ul.shares.reduce((a, v) => a + (v || 0), 0) > 100;

/* A macro tile, as MacroCard: the label, the figure, the target and any note in a part that scrolls when the tile's
   fixed height runs out, and the bar under it, always in view (the note joined the figures in webapp #1768). */
/* the i's glyph, as the product draws it (its "info" icon: a ring, a stem and a dot) */
const INFO_GLYPH = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>';
/* The i of a tile whose reading is outside its band (MacroCard, option A): a native disclosure laid over the tile,
   which opens on a tap, a click or the keyboard with no script and which the same i closes. Its panel holds the
   tile's name, how far out the reading is, and a tip where the product has one. */
const macroInfo = m => (m.info
  ? `<details class="rp-minf ${m.cls}"><summary aria-label="${attr(m.info.label)}">${INFO_GLYPH}</summary><div><p class="rp-ml">${esc(m.label)}</p><p class="rp-mdist">${esc(m.info.distance)}</p>${m.info.tip ? `<p class="rp-mtip">${esc(m.info.tip)}</p>` : ''}</div></details>`
  : '');
/* What a band needs to follow the cart (webapp #1949), as the product writes it on the bar, with the shares of the
   products this page draws a button for and no others, by the rule cartFor keeps for a bar that fills. Only on a
   report whose button adds to a cart. */
const bandCartFor = (m, ctx) => {
  if (!m.band_cart || ctx.cta !== 'cart') return null;
  const s = m.band_cart.shares;
  const keep = s.ids.map((id, i) => i).filter(i => ctx.pids.has(s.ids[i]));
  if (!keep.length || (!s.pcts && keep.length !== s.ids.length)) return null;
  return { ...m.band_cart, shares: { ids: keep.map(i => s.ids[i]), pcts: s.pcts ? keep.map(i => s.pcts[i]) : null, total: s.total } };
};
const macro = (m, ctx) => { const c = cartFor(m, ctx); const bc = m.band ? bandCartFor(m, ctx) : null;
  /* a file written before option A records a range bar and a word (`bar`, `position`), which this draws no more */
  if (!m.band && !Number.isFinite(m.pct) && !Number.isFinite(m.fill)) throw new Error(`the ${m.label} tile records neither a band nor a percentage; its file was written for an earlier drawing, so write it again from its submission`);
  /* the figure a band's script rewrites is marked, as the product marks it (data-band-amount) */
  return `<div class="rp-mac">${macroInfo(m)}<div class="rp-mi"><p class="rp-ml">${esc(m.label)}</p><p class="rp-mv">${bc ? `<span data-amt>${m.value}</span>` : m.value}<em>${m.unit}</em>${m.suffix ? `<small>${esc(m.suffix)}</small>` : ''}</p>`
  + `<p class="rp-mt">${esc(m.target)}</p>${m.note ? `<p class="rp-mn">${esc(m.note)}</p>` : ''}</div>`
  + (m.band
    /* a reading against a band (BandBar, option A): the track is the scale, the tint is where to be, the tick is the
       reading. Nothing fills. Where the tile has products behind it the band follows the cart (webapp #1949): the
       part between the tint and the tick is what the cart adds, empty until something is added. */
    ? `<div class="rp-mband ${m.cls}"${bc ? ` data-band-cart="${attr(JSON.stringify(bc))}"` : ''}><b><i style="left:${m.band.low}%;width:${Math.round((m.band.high - m.band.low) * 100) / 100}%"></i>${bc ? `<u style="left:${m.band.at}%"></u>` : ''}<s style="left:${m.band.at}%"></s></b></div></div>`
    /* a bar that fills, with its figure beside it; or, for water since webapp #1945, with none */
    : Number.isFinite(m.pct)
      ? `<div class="rp-mb ${m.cls}"${cartAttrs(c)}><b><i style="width:${Math.min(m.pct, 100)}%"></i>${c ? '<u></u>' : ''}</b><span>${m.pct}%</span></div></div>`
      : `<div class="rp-mb rp-nofig ${m.cls}"${cartAttrs(c)}><b><i style="width:${Math.min(m.fill, 100)}%"></i>${c ? '<u></u>' : ''}</b></div></div>`); };

/* A breakdown row. One that is on track is drawn inside a wrapper with `hidden` and without a sources line, as the
   webapp draws it, so that a cart which takes it over its limit can show it. Where no cart on this page could ever
   do that (a report whose button is a link, or a nutrient no two drawn products carry enough of) it is left out:
   a row nothing can show is weight and nothing else. */
const bdRow = (r, ctx, ruled) => {
  const c = cartFor(r, ctx);
  if (r.hidden && !canGoOver(c)) return '';
  const row = `<div class="rp-bd${ruled ? ' is-ruled' : ''}"><span class="rp-bn">${esc(r.name)}</span><i class="rp-bt${r.cls ? ` ${r.cls}` : ''}"${cartAttrs(c)}><b style="width:${Math.min(r.pct, 100)}%"></b>${c ? '<u></u>' : ''}</i>`
    + `<span class="rp-bp${r.cls ? ` ${r.cls}` : ''}">${r.pct}%</span>${r.sources ? `<p><span aria-hidden="true">&#8226;</span> ${esc(r.sources)}</p>` : ''}`
    /* what the row says under its food line, each on a line of its own and in the report's full text colour */
    + `${(r.notes || []).map(n => `<p class="rp-bnote">${esc(n)}</p>`).join('')}</div>`;
  return r.hidden ? `<div hidden data-reveal>${row}</div>` : row;
};
/* A family of rows under its name. One with nothing to show is hidden whole and shows with its first revealed row.
   A row that shows has a hairline under it unless it is the family's last, counting the hidden ones, which is what
   the webapp's `last:border-b-0` comes to: there a row hidden as on track is still a sibling. */
const group = (g, ctx) => {
  const rows = g.rows.map((r, i) => bdRow(r, ctx, !r.hidden && i < g.rows.length - 1)).join('');
  if (!rows) return '';
  return `<div${g.rows.some(r => !r.hidden) ? '' : ' hidden data-reveal-group'}><p class="rp-grp">${esc(g.group)}</p>${rows}</div>`;
};

/* The caution sign of the safety flags' pill, as the product draws it (CautionIcon). */
const FLAG_SIGN = '<svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 2.5L14.5 13.5h-13L8 2.5z"/><path d="M8 6.8v2.6M8 11.6h.01"/></svg>';
/* The safety notes as the webapp sets them after the products, in its order (one wrapper, 40px between its blocks):
   the engine's macro notices, only on a look that draws no macro cards, where the product moves them so that they
   still reach the person; the boxed notes, a title and one line per note, the lead in medium weight, and the
   "Source" a line cites behind a disclosure that opens under it; and the safety flags, a box of their own whose
   heading is a pill. */
function noticeSections(notices, flags, strayNotes) {
  const byTitle = new Map();
  for (const n of notices) { if (!byTitle.has(n.title)) byTitle.set(n.title, []); byTitle.get(n.title).push(n); }
  const notes = strayNotes && strayNotes.length ? `<div class="rp-mnote" role="note">${strayNotes.map(l => `<p>${esc(l)}</p>`).join('')}</div>` : '';
  const brief = byTitle.size ? '<div class="rp-brief">' + [...byTitle].map(([title, ns]) => `<div class="rp-brief-g"><h5>${esc(title)}</h5><ul>`
    + ns.map(n => `<li>${n.lead ? `<b>${esc(n.lead)}</b>: ` : ''}${esc(n.text)}`
      + `${n.source ? `<details class="rp-src"><summary>${esc(n.source.label)}</summary><span>${esc(n.source.text)}</span></details>` : ''}</li>`).join('') + '</ul></div>').join('') + '</div>' : '';
  const flagBox = flags && flags.items && flags.items.length
    ? `<div class="rp-flags"><h5>${FLAG_SIGN}${esc(flags.title)}</h5><ul>${flags.items.map(f => `<li><b>${esc(f.lead)}: </b>${esc(f.text)}</li>`).join('')}</ul></div>` : '';
  if (!notes && !brief && !flagBox) return '';
  return `<div class="rp-s rp-s-notice">${notes}${brief}${flagBox}</div><!--/notice-->`;
}

const scoreBox = rep => `<div class="rp-score"><p><b>${rep.health_score}</b><em>/100</em></p><i class="${rep.health_cls || ''}"><b style="width:${Math.max(0, Math.min(100, rep.health_score))}%"></b></i>`
  + `${rep.health_band ? `<p class="rp-good">${esc(rep.health_band)}</p>` : ''}${rep.health_text ? `<p class="rp-sn">${esc(rep.health_text)}</p>` : ''}</div>`;

/** The data-bearing regions of one report block rewritten; the chrome around them untouched. */
function redrawBlock(blk, rep, w) {
  const once = (s, re, fn, what) => {
    const m = re.exec(s);
    if (!m) throw new Error(`${cap(w)}'s report: cannot find ${what} on the page`);
    return s.slice(0, m.index) + fn(m) + s.slice(m.index + m[0].length);
  };
  const at = (s, needle, from, what) => { const i = s.indexOf(needle, from); if (i < 0) throw new Error(`${cap(w)}'s report: cannot find ${what} on the page`); return i; };
  const open = blk.slice(0, blk.indexOf('>') + 1);
  const pres = /data-presentation="rows"/.test(open) ? 'rows' : 'cards';
  const goals = rep.goals || [];

  /* The intro is the brand's own sentence, and the number in it the engine's: how many products the plan holds
     (written key_areas in a file from before 2026-12-02, when the product's own sentence counted "key areas"). Its
     first number is rewritten; the words set in the accent (<b>) stay the brand's. */
  blk = once(blk, /(<p class="rp-intro">(?:[^<\d]|<b>)*)\d+/, m => `${m[1]}${rep.plan_count ?? rep.key_areas}`, 'the number in the intro');
  blk = once(blk, /(<div class="rp-s rp-s-profile"><h5>[^<]*<\/h5>)<div class="rp-chips">.*?<\/div>/s, m => m[1] + chips(rep.profile), 'the profile chips');
  blk = once(blk, /(<div class="rp-s rp-s-goals"><h5>[^<]*<\/h5>)<div class="rp-chips">.*?<\/div>(?:<div class="rp-chips rp-chips-sub">.*?<\/div>)?/s, m => m[1] + chips(goals) + subchips(rep.subgoals), 'the goal chips');

  /* the picks: between the products section's list marker and its end; the button's label is the brand's, on the marker */
  const ps = at(blk, '<div class="rp-s rp-s-products">', 0, 'the products section');
  const pm = at(blk, '<div class="rp-list"', ps, 'the products list');
  /* data-cta is the brand's choice for its button (the webapp's productCta): "cart" adds to a cart on the page, and
     only then do the bars follow it; anything else is a link to the product page. */
  const pa = /<div class="rp-list" data-add="([^"]*)" data-label="([^"]*)" data-cta="(cart|link)">/.exec(blk.slice(pm));
  if (!pa) throw new Error(`${cap(w)}'s report: the products list names no button label and kind (data-add, data-label, data-cta)`);
  const add = pa[1], label = pa[2], cta = pa[3];
  const pe = at(blk, '<!--/list-->', pm, 'the end of the products list');
  blk = blk.slice(0, pm + pa[0].length) + list(cardsOf(rep.products, add, w, goals, pres, false, cta), pres, label) + blk.slice(pe);

  /* "More from {brand}": the heading the page showed, then as many cards as it showed before its "Show more" and
     the rest behind that. The webapp cuts by layout (a swiped row shows them all, a grid or rows the first three),
     and this page draws the cards presentation as a swipe row, so it applies the webapp's rule to its own layout
     rather than copying the count the demo's layout produced. */
  const op = rep.other_products || {};
  const items = op.items || [];
  const swipe = pres !== 'rows' && /data-layout="swipe"/.test(open);
  const cut = swipe ? items.length : Math.min(items.length, MORE_FIRST);
  const first = items.slice(0, cut), rest = items.slice(cut);
  blk = once(blk, /<div class="rp-s rp-s-others"( data-empty)?><h5 class="rp-wide">[^<]*<\/h5>/, () => `<div class="rp-s rp-s-others"${items.length ? '' : ' data-empty'}><h5 class="rp-wide">${esc(op.heading || '')}</h5>`, 'the heading over the other products');
  const o0 = at(blk, '<div class="rp-others-list">', 0, 'the list of other products') + '<div class="rp-others-list">'.length;
  const o1 = at(blk, '<!--/others-->', o0, 'the end of the list of other products');
  if (rest.length && !op.more_label) throw new Error(`${cap(w)}'s report: ${rest.length} other products sit behind a control and the file records no label for it`);
  const others = (first.length ? list(cardsOf(first, add, w, goals, pres, true, cta), pres, op.heading || 'More products') : '')
    + (rest.length ? `<details class="rp-more"><summary>${esc(op.more_label)}</summary>${list(cardsOf(rest, add, w, goals, pres, true, cta), pres, op.heading || 'More products')}</details>` : '');
  blk = blk.slice(0, o0) + others + blk.slice(o1);

  /* the products this report draws a cart button for: the plan's and the other products', whichever side of "Show more" */
  const ctx = { cta, pids: new Set([...rep.products, ...items].map(p => p.pid).filter(Boolean)) };
  const m0 = at(blk, '<div class="rp-macs">', 0, 'the macros');
  const m1 = at(blk, '<!--/macs-->', m0, 'the end of the macros');
  /* under the tiles, the lines the product sets there: the engine's notices */
  const under = (cls, lines, more) => (lines && lines.length ? `<div class="${cls}"${more}>${lines.map(l => `<p>${esc(l)}</p>`).join('')}</div>` : '');
  if ((rep.macro_cutbacks || []).length) throw new Error(`${cap(w)}'s report: its file still records lines on what to cut back on, a block the product no longer draws; write the file again from its submission`);
  /* A look that draws no macro cards (Essentials, or the detail switched off) hides this whole section, and the
     engine's macro notices are reviewed safety wording that must reach the person: the product moves them to the
     safety notes when a brand turns the macro cards off, so this does the same, and draws them once. */
  const noDetail = /^<div class="rp sr-report"[^>]*(?:data-template="essentials"|data-off="[^"]*\bdetail\b)/.test(blk);
  blk = blk.slice(0, m0) + `<div class="rp-macs">${rep.macros.map(m => macro(m, ctx)).join('')}</div>`
    + (noDetail ? '' : under('rp-mnote', rep.macro_notices, ' role="note"')) + blk.slice(m1);

  /* the breakdown: its families, between its own markers */
  const d0 = at(blk, '<div class="rp-bds">', m0, 'the breakdown');
  const d1 = at(blk, '<!--/bds-->', d0, 'the end of the breakdown');
  blk = blk.slice(0, d0) + `<div class="rp-bds">${rep.breakdown.map(g => group(g, ctx)).join('')}</div>` + blk.slice(d1);

  /* the legal footer is the webapp's own paragraph, the diet statement first (webapp #1716, #1731) */
  blk = once(blk, /(<div class="rp-s rp-s-foot"[^>]*><div class="sr-hr"><\/div><p class="rp-foot">)[^<]*(<\/p>)/, m => m[1] + esc(rep.disclaimer) + m[2], 'the legal footer');

  /* the boxed notes sit straight after the plan, before the brand's other products, as the webapp places them */
  blk = blk.replace(/<div class="rp-s rp-s-notice">.*?<!--\/notice-->/gs, '');
  if (blk.includes('class="rp-s rp-s-notice"')) throw new Error(`${cap(w)}'s report: a section of safety notes on the page does not end in its marker, so it cannot be redrawn`);
  const r0 = at(blk, '<!--/list--></div></div>', 0, 'the end of the products section') + '<!--/list--></div></div>'.length;
  blk = blk.slice(0, r0) + noticeSections(rep.notices || [], rep.safety_flags || null, noDetail ? rep.macro_notices : null) + blk.slice(r0);

  /* a score the engine supplied replaces the stand-in; a block without a score section draws none */
  if (rep.health_score != null && blk.includes('<div class="rp-score"')) {
    blk = once(blk, /<div class="rp-score"[^>]*>.*?<\/div>/s, () => scoreBox(rep), 'the score');
  }
  return blk;
}

/** The three blocks on the page, in the order the page draws them: [start, end). */
function blocksOf(page) {
  const starts = [...page.matchAll(/<div class="rp sr-report"/g)].map(m => m.index);
  if (starts.length !== WHO.length) throw new Error(`the page draws ${starts.length} report(s); ${WHO.length} personas have a file`);
  const tail = page.indexOf('<div class="report-foot">', starts[starts.length - 1]);
  if (tail < 0) throw new Error('the page has no report-foot after the last report');
  return starts.map((s, k) => [s, k + 1 < starts.length ? starts[k + 1] : tail]);
}

function redrawReports(page, reports) {
  const spans = blocksOf(page);
  let out = '', last = 0;
  WHO.forEach((w, k) => {
    const [s, e] = spans[k];
    out += page.slice(last, s);
    out += reports[w] ? redrawBlock(page.slice(s, e), reports[w], w) : page.slice(s, e);
    last = e;
  });
  return out + page.slice(last);
}

function redrawAnswers(page, w, rows) {
  const dl = `<dl class="answers-all" id="answers-grid-${w}" hidden="">` + rows.map(r => `<div><dt>${esc(r.q)}</dt><dd>${esc(r.a)}</dd></div>`).join('') + '</dl>';
  const list = new RegExp(`<dl class="answers-all" id="answers-grid-${w}" hidden="">.*?</dl>`, 's');
  if (!list.test(page)) throw new Error(`${cap(w)}'s answers card has no transcript to redraw`);
  page = page.replace(list, () => dl);
  const btn = new RegExp(`(<button type="button" class="answers-more" aria-controls="answers-grid-${w}" aria-expanded="false">)See all \\d+ answers(</button>)`);
  if (!btn.test(page)) throw new Error(`${cap(w)}'s answers card has no "See all" button to recount`);
  return page.replace(btn, `$1See all ${rows.length} answers$2`);
}

/* ---- the files ----------------------------------------------------------------- */
function how(w, n, run, rep) {
  const score = rep.health_score == null
    ? "The demo's published report configuration keeps the wellness score off, so the results page shows none and this file carries none."
    : `The results page showed a wellness score of ${rep.health_score}, recorded as health_score.`;
  return `POST .../complete on the live demo (app.blend-technologies.com, the Blend Demo tenant, embed ${KEY}, publication ${run.publication_id || 'not recorded'}), ${run.completed.slice(0, 10)}, `
    + `replaying the request below through the public embed API exactly as the quiz runtime does: ${n} answers by their stable ids, one PUT per question, then complete. `
    + `Submission ${run.submission_id}, recommendation ${run.recommendation_id || 'not recorded'}, HTTP 200, ${rep.products.length} products from the demo catalogue. `
    + `The figures below were read from that submission's rendered results page by tools/replay-sample-report.mjs (a headless browser over the live page), and each macro's colour is the bar colour it drew. `
    + `The submission's country is whatever the server read from the request's origin; the embed API does not return it. ${score} `
    + `The brand's description for each product is the whole paragraph its expanded card shows, the serving and the ingredients included, as the live card draws it. `
    + `The page's goal pills, sub-goal pills and "Fits your answers" dots are recorded for each product (tags, subtags, match) and the goal pills under the heading (goals, subgoals), with the lines of its note as drawn (note), the form its photograph shows (photo) and the id its buy control carries (pid; none where the catalogue gives the product no shop link), and drawn as the webapp draws them on 2026-12-02. `
    + `The brand's other products are recorded in full under other_products (the heading the page gave them, the ten it showed, how many it showed before its "Show more") and drawn the same way. `
    + `A breakdown row records the line that says where the nutrient is found in food (sources, "Found in ..." since 2026-12-02) and anything the row says under it (notes). `
    + `Each macro and breakdown row that follows the cart records what the page wrote on its bar (cart: the diet's share, each product's share by id, each one's share of the safe upper limit, the words for a cart over it), and a breakdown row the page drew hidden because it is on track is recorded as hidden. `
    + (rep.no_buy_controls ? `The demo's cards drew no buy control when this was read (its store links were removed on 2026-12-08, and a card draws one only where its product has a shop link and the brand has a store connected), so no product records an id (pid), the file records no_buy_controls, and the report draws no button and no bar that follows a cart. ` : '')
    + `To refresh: node tools/replay-sample-report.mjs --write ${w}.`;
}

function writePersona(w, run, rep, n) {
  const old = files[w];
  const data = {
    _: `The report /sample-report draws for ${cap(w)}, from the engine's own output. tools/check-sample-report.mjs holds that report to this file.`,
    _how: how(w, n, run, rep),
    _display: old._display,
    persona: w,
    request: old.request,
    run,
    report: rep,
  };
  writeFileSync(fileOf(w), JSON.stringify(data, null, 1) + '\n');
  files[w] = data;
}

function writeDemoAnswers(rows, run) {
  const da = JSON.parse(read(DEMO_ANSWERS));
  da.count = rows.length;
  da.answers = rows.map(r => (r.parts && r.parts.length > 1 ? { q: r.q, a: r.a, parts: r.parts } : { q: r.q, a: r.a }));
  da._how = `Alex's ${rows.length} answers as the live demo stored them, read back from GET .../submissions/${run.submission_id} on ${run.completed.slice(0, 10)} after the replay recorded in sample-report-alex.json. Regenerated by tools/replay-sample-report.mjs, not edited by hand.`;
  writeFileSync(DEMO_ANSWERS, JSON.stringify(da, null, 1) + '\n');
}

function stampManifest(runs) {
  const m = JSON.parse(read(MANIFEST));
  for (const [w, run] of Object.entries(runs)) {
    const p = m.pieces.find(x => x.id === `sample-report-${w}`);
    if (!p) throw new Error(`sources.json has no piece sample-report-${w}`);
    p.last_refreshed = { date: run.completed.slice(0, 10), workspace_commit: null, note: `Submission ${run.submission_id}.` };
  }
  writeFileSync(MANIFEST, JSON.stringify(m, null, 2) + '\n');
}

function runCheck() {
  try {
    const out = execFileSync(process.execPath, [join(ROOT, 'tools/check-sample-report.mjs')], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    console.log(out.trim());
    return true;
  } catch (e) {
    console.error((e.stdout || '') + (e.stderr || ''));
    return false;
  }
}

function keepFile(name, text) {
  if (!keep) return;
  mkdirSync(keep, { recursive: true });
  writeFileSync(join(keep, name), text);
}

/* ---- modes --------------------------------------------------------------------- */
function redrawMode() {
  const check = flag('--check');
  const page = read(PAGE);
  const drawn = redrawReports(page, Object.fromEntries(WHO.map(w => [w, files[w].report])));
  if (drawn === page) {
    console.log(`PASSED: sample-report.html is what the three files draw; nothing to ${check ? 'change' : 'write'}.`);
    return;
  }
  if (check) {
    const d = drawn.length - page.length;
    console.error(`FAILED: sample-report.html is not what sample-report-{alex,sam,helen}.json draw (${d > 0 ? '+' : ''}${d} bytes).`);
    console.error('The product cards, chips, macros, breakdown and notices of each report are drawn from its file by tools/replay-sample-report.mjs.');
    console.error('Change the file and run --redraw, or change the drawing in the tool; do not edit those regions of the page by hand.');
    process.exit(1);
  }
  writeFileSync(PAGE, drawn);
  console.log(`sample-report.html redrawn from the three files (${drawn.length - page.length > 0 ? '+' : ''}${drawn.length - page.length} bytes).`);
  if (!runCheck()) process.exit(1);
}

async function main() {
  if (mode === 'redraw') return redrawMode();
  const say = (...a) => console.log(...a);
  const failed = [];      /* personas this run could not measure, with why */
  const results = {};     /* w -> { run, rep, rows, moved } */

  if (mode === 'plan' || mode === 'report' || mode === 'write') {
    const quiz = await liveQuiz();
    const recorded = new Set(WHO.map(w => files[w].run?.publication_id).filter(Boolean));
    say(`Live demo quiz: publication ${quiz.publicationId}, ${quiz.definition.questions.length} questions`
      + (recorded.size === 1 && recorded.has(quiz.publicationId) ? ' (the one the recorded runs answered).' : ` (the recorded runs answered ${[...recorded].join(', ') || 'an unrecorded publication'}: the demo has published since).`));
    const plans = {};
    for (const w of personas) {
      if (GIVEN[w] && mode !== 'plan') { say(`${cap(w)}: submission ${GIVEN[w].submission_id} given; its page is read and nothing is replayed.`); continue; }
      const { steps, issues } = plan(files[w].request, quiz);
      plans[w] = steps;
      const n = files[w].request.choices.length + files[w].request.values.length;
      if (issues.length) {
        say(`${cap(w)}: the recorded ${n} answers no longer fit the live quiz:`);
        for (const i of issues) say(`  ${i}`);
        failed.push(`${w}: the request needs a hand (${issues.length} issue${issues.length > 1 ? 's' : ''} above)`);
      } else say(`${cap(w)}: ${steps.length} answers planned, every one the quiz would ask.`);
    }
    if (mode === 'plan') {
      say('');
      say(failed.length ? `${failed.length} persona(s) cannot be replayed as recorded.` : 'All recorded requests still fit. --report replays them (it creates submissions on the demo).');
      process.exit(failed.length ? 1 : 0);
    }

    say('');
    const toReplay = personas.filter(w => !GIVEN[w] && plans[w] && !failed.some(f => f.startsWith(`${w}:`)));
    if (toReplay.length) say(`${mode === 'write' ? 'Replaying and writing' : 'Replaying, writing nothing'}. Each persona creates one submission on the Blend Demo tenant; it counts in the demo's analytics.`);
    for (const w of personas) {
      if (GIVEN[w]) { results[w] = { run: { ...GIVEN[w], publication_id: null, completed: null }, given: true, n: null }; continue; }
      if (!plans[w] || failed.some(f => f.startsWith(`${w}:`))) continue;
      try {
        const run = await replay(w, plans[w], quiz.publicationId, say);
        say(`${cap(w)}: submission ${run.submission_id}, recommendation ${run.recommendation_id}, ${plans[w].length} answers.`);
        results[w] = { run, n: plans[w].length };
      } catch (e) {
        failed.push(`${w}: ${e.message}`);
        say(`${cap(w)}: FAILED, ${e.message}`);
      }
    }
  } else {
    for (const w of personas) {
      if (GIVEN[w]) { results[w] = { run: { ...GIVEN[w], publication_id: null, completed: null }, given: true, n: null }; continue; }
      const run = files[w].run;
      if (!run?.submission_id) { failed.push(`${w}: the file records no submission to read again`); continue; }
      results[w] = { run, n: files[w].request.choices.length + files[w].request.values.length };
    }
    say(`Reading the ${Object.values(results).some(r => r.given) ? 'given' : 'recorded'} submissions' results pages again; no new submission.`);
  }

  const todo = Object.keys(results);
  if (todo.length) {
    const browser = await openBrowser();
    try {
      for (const w of todo) {
        const r = results[w];
        try {
          const { raw, html } = await extract(browser, r.run.submission_id, w);
          keepFile(`results-${w}.html`, html);
          keepFile(`extract-${w}.json`, JSON.stringify(raw, null, 1));
          const keptSub = pagesDir ? join(pagesDir, `submission-${w}.json`) : null;
          const sub = keptSub && existsSync(keptSub) ? JSON.parse(read(keptSub)) : await submission(r.run.submission_id);
          keepFile(`submission-${w}.json`, JSON.stringify(sub, null, 1));
          if (r.given) {
            /* the submission's own record of when and against which publication: the kept record of the replay that
               made it, where there is one for this very submission; else what the API says; else today and unrecorded */
            let kept = null;
            if (runsDir && existsSync(join(runsDir, `run-${w}.json`))) { try { kept = JSON.parse(read(join(runsDir, `run-${w}.json`))); } catch { kept = null; } }
            if (kept && kept.submission_id !== r.run.submission_id) kept = null;
            r.run.publication_id = (kept && kept.publication_id) ?? sub.publicationId ?? sub.publication_id ?? null;
            r.run.completed = (kept && kept.completed) ?? sub.completedAt ?? sub.completed_at ?? new Date().toISOString().replace(/\.\d+Z$/, 'Z');
            if (kept && kept.recommendation_id && !r.run.recommendation_id) r.run.recommendation_id = kept.recommendation_id;
          }
          keepFile(`run-${w}.json`, JSON.stringify(r.run, null, 1));
          const { report, problems } = shape(raw, files[w]);
          if (problems.length) {
            failed.push(`${w}: PROBE SUSPECT, nothing of it is believed: ${problems.join('; ')}`);
            delete results[w];
            continue;
          }
          r.rep = report;
          r.rows = transcript(sub);
          if (r.n == null) r.n = r.rows.length;
          r.moved = compare(files[w].report, report);
        } catch (e) {
          failed.push(`${w}: ${e.message}`);
          delete results[w];
        }
      }
    } finally { await browser.close(); }
  }

  say('');
  for (const w of personas) {
    const r = results[w];
    if (!r) continue;
    const page = `${BASE}/quiz/${KEY}/results/${r.run.submission_id}`;
    say(`${cap(w).toUpperCase()}  ${r.rep.products.length} products, ${r.rep.macros.length} macros, ${r.rep.breakdown.reduce((a, g) => a + g.rows.length, 0)} breakdown rows, ${r.rep.notices.length} notice(s), score ${r.rep.health_score ?? 'off'}`);
    say(`  ${page}`);
    if (r.moved.length) { say(`  MOVED since the file (${files[w].run?.completed?.slice(0, 10) || files[w].last_refreshed?.date || 'its record'}):`); for (const m of r.moved) say(`    ${m}`); }
    else say('  nothing moved: the page shows what the file records');
    const oldRows = files[w].request.choices.length + files[w].request.values.length;
    if (r.rows.length !== oldRows) say(`  the demo stored ${r.rows.length} answers; the request has ${oldRows}`);
  }

  if (mode === 'write') {
    const written = [];
    let page = read(PAGE);
    const reports = {};
    for (const [w, r] of Object.entries(results)) {
      writePersona(w, r.run, r.rep, r.n);
      reports[w] = r.rep;
      written.push(w);
    }
    if (written.length) {
      page = redrawReports(page, reports);
      for (const [w, r] of Object.entries(results)) page = redrawAnswers(page, w, r.rows);
      writeFileSync(PAGE, page);
      if (results.alex) writeDemoAnswers(results.alex.rows, results.alex.run);
      stampManifest(Object.fromEntries(written.map(w => [w, results[w].run])));
      say('');
      say(`Written: ${written.map(w => `sample-report-${w}.json`).join(', ')}, sample-report.html${results.alex ? ', demo-answers.json' : ''}; sources.json stamped.`);
      if (!runCheck()) failed.push('tools/check-sample-report.mjs refused the result');
    } else say('\nNothing written.');
  } else if (mode === 'report') {
    const moved = Object.values(results).filter(r => r.moved.length).length;
    say('');
    say(moved ? `${moved} report(s) would change. --write replays again and writes; the founder decides on desktop.` : 'Nothing would change on the page; --write would only record today\'s submissions.');
  }

  if (failed.length) {
    console.error('\nNOT MEASURED:\n  ' + failed.join('\n  '));
    console.error('\nA persona that was not measured is reported from its file, not from the demo.');
    process.exit(1);
  }
}

main().catch(e => { console.error('FAILED:', e.message); process.exit(1); });
