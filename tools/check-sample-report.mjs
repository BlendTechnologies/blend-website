#!/usr/bin/env node
/**
 * Refuses when /sample-report shows a figure the engine did not produce.
 *
 * WHY THIS EXISTS. /sample-report used to embed one live demo result from
 * the webapp. On 2026-10-22 that result had been deleted with the demo
 * account's data, the page showed "Page not found" inside its frame, and the
 * check that guarded it (check-demo-report.mjs) passed, because it read a
 * 404 as "could not reach" rather than as gone. The reports are drawn on the
 * page now, from the engine's output, vendored with the request that
 * produced each. Nothing outside this site can take them down; what can go
 * wrong is the page drifting from the engine's figures, so that is what this
 * holds.
 *
 *   node tools/check-sample-report.mjs
 *
 * THREE REPORTS, THREE FILES (2026-11-11). Each persona has a replay of its
 * own: sample-report-alex.json, sample-report-sam.json, sample-report-helen.json,
 * in the order the page draws them. Each report is held to ITS OWN file, and
 * only to that one: before this the three drew one customer's plan and were
 * all held to one file, which could not have told a figure from Sam's report
 * apart from one of Alex's.
 *
 * To change a figure, re-run that persona's request against the engine,
 * update the file and the page together, and this passes again.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const page = readFileSync(join(ROOT, 'sample-report.html'), 'utf8');
const PERSONAS = ['alex', 'sam', 'helen'];
const files = PERSONAS.map(p => JSON.parse(readFileSync(join(ROOT, `sample-report-${p}.json`), 'utf8')));

/* visible text of a fragment, entities decoded, whitespace folded */
const textOf = s => s
  .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ' ')
  .replace(/<[^>]+>/g, ' ')
  .replace(/&#8217;|&#x27;|&#39;/g, "'").replace(/&amp;/g, '&').replace(/&#183;/g, '·')
  .replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/\s+/g, ' ');

const failures = [];
const waived = [];
const reports = page.split('<div class="rp sr-report"').slice(1);
if (reports.length !== PERSONAS.length) failures.push(`the page draws ${reports.length} report(s); ${PERSONAS.length} personas have a file`);

reports.forEach((r, i) => {
  const who = PERSONAS[i]; const R = files[i].report; const text = textOf(r);
  const need = (what, s) => { if (!text.includes(s)) failures.push(`${who}'s report: ${what} "${s}" is not drawn`); };

  /* the brand may word the intro its own way; the number in it is the engine's: how many products the plan holds
     (the product's own sentence said "N key areas" until 2026-12-02 and says "N products for you" since) */
  const count = R.plan_count ?? R.key_areas;
  const intro = textOf((/<p class="rp-intro">([\s\S]*?)<\/p>/.exec(r) || [])[1] || '');
  if (!new RegExp(`\\b${count} ((key )?areas|products? for you)\\b`).test(intro)) failures.push(`${who}'s report: the intro does not name the engine's ${count}`);
  if (count !== R.products.length) failures.push(`${who}'s report: the intro's number is ${count} and the plan holds ${R.products.length} products`);
  R.profile.forEach(p => need('profile chip', p));
  R.goals.forEach(g => need('goal', g));

  (R.subgoals || []).forEach(g => need('sub-goal', g));

  const cart = /<div class="rp-list"[^>]* data-cta="cart">/.test(r);
  const rowsLayout = /^[^>]*data-presentation="rows"/.test(r);
  const cards = (r.match(/<div class="rp-card(?: rp-row)?">/g) || []).length;
  if (cards !== R.products.length) failures.push(`${who}'s report: the page draws ${cards} cards, the engine returned ${R.products.length}`);
  /* A file that records no buy controls (the demo's cards drew none) holds no product id, and a report drawn from it
     draws no button: a button or an id on one is a figure the product never showed. */
  const noBuy = !!R.no_buy_controls;
  if (noBuy && [...R.products, ...((R.other_products || {}).items || [])].some(p => p.pid)) failures.push(`${who}'s file records that no card drew a buy control, and a product in it carries an id`);
  if (noBuy && (/class="rp-add"/.test(r) || /data-pid="/.test(r))) failures.push(`${who}'s report: its file records that no card drew a buy control, and the page draws one`);
  const card = (p, what) => {
    need(what, p.name);
    need(`${p.name}'s reason`, p.why);
    /* the reason in parts, where the engine sent it so (2026-12-03): each heading and each sentence is on the page */
    (p.why_parts || []).forEach(x => { need(`${p.name}'s "${x.heading}"`, x.heading); need(`${p.name}'s "${x.heading}" sentence`, x.text); });
    need(`${p.name}'s form`, p.form);
    need(`${p.name}'s timing`, p.timing);
    if (p.description) need(`${p.name}'s description`, p.description);
    (p.note || []).forEach(l => need(`${p.name}'s note`, l));
    if (p.price) need(`${p.name}'s price`, p.price);
    if (p.photo && !r.includes(`/images/demo-${p.photo}.jpg`)) failures.push(`${who}'s report: ${p.name}'s photograph (${p.photo}) is not drawn`);
    /* a report whose button adds to a cart draws a button carrying the product's own id, which is what its bars are keyed by */
    if (cart && p.pid && !r.includes(`data-pid="${p.pid}"`)) failures.push(`${who}'s report: ${p.name} has no cart button carrying its id`);
    /* a row shows the three goals and three sub-goals the live row showed; a compact card the first two and three,
       and the expanded card its own lists (wellness-report.tsx: orderedBenefits, orderedSubGoals, EXPANDED_CHIPS) */
    const x = p.expanded || { tags: p.tags, subtags: p.subtags || [] };
    [...(rowsLayout ? p.tags : p.tags.slice(0, 2)), ...x.tags].forEach(t => need(`${p.name}'s tag`, t));
    [...(rowsLayout ? (p.subtags || []) : (p.subtags || []).slice(0, 3)), ...x.subtags].forEach(t => need(`${p.name}'s sub-goal`, t));
    if (p.match && !r.includes(`data-match="${p.match.score}"`)) failures.push(`${who}'s report: ${p.name}'s match dots (${p.match.score}) are not drawn`);
  };
  R.products.forEach(p => card(p, 'product'));

  /* the brand's other products under "More from {brand}", drawn the same way, under the heading the live page gave them */
  const others = R.other_products?.items || [];
  const alts = (r.match(/<div class="rp-card(?: rp-row)? is-alt">/g) || []).length;
  if (alts !== others.length) failures.push(`${who}'s report: the page draws ${alts} other products, the engine returned ${others.length}`);
  others.forEach(p => card(p, 'other product'));
  if (others.length) need("the other products' heading", R.other_products.heading);
  if (others.length && !R.other_products.heading) failures.push(`${who}'s report: sample-report-${who}.json records other products and no heading for them`);

  /* THE CART. Every button's id is a product of this report, and every share a bar carries belongs to a product
     this report draws a button for: a share nothing on the page can add is a figure the page could never show. */
  const known = new Set([...R.products, ...others].map(p => p.pid).filter(Boolean));
  const drawn = new Set([...r.matchAll(/data-pid="([^"]+)"/g)].map(m => m[1]));
  for (const id of drawn) if (!known.has(id)) failures.push(`${who}'s report: a cart button carries the id ${id}, which is no product of this report`);
  for (const m of r.matchAll(/data-shares="([^"]*)"/g)) {
    let s = null;
    try { s = JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&')); } catch { s = null; }
    if (!s || !Array.isArray(s.ids)) { failures.push(`${who}'s report: a bar carries cart shares that do not parse`); continue; }
    for (const id of s.ids) if (!drawn.has(id)) failures.push(`${who}'s report: a bar carries a share for ${id}, and no button on the report can add it`);
  }
  /* a band that follows the cart (webapp #1949) carries its shares in data-band-cart: the same rule */
  for (const m of r.matchAll(/data-band-cart="([^"]*)"/g)) {
    let s = null;
    try { s = JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&')); } catch { s = null; }
    if (!s || !s.shares || !Array.isArray(s.shares.ids)) { failures.push(`${who}'s report: a band carries a cart specification that does not parse`); continue; }
    for (const id of s.shares.ids) if (!drawn.has(id)) failures.push(`${who}'s report: a band carries a share for ${id}, and no button on the report can add it`);
  }
  if (!cart && (drawn.size || /data-shares=/.test(r) || /data-band-cart=/.test(r))) failures.push(`${who}'s report: its button is a link, and it draws cart buttons or cart shares`);
  if (cart && known.size && !/data-shares=/.test(r)) failures.push(`${who}'s report: its button adds to a cart and no bar follows it`);
  /* each tile's own markup, by the label it draws: two tiles can hold the same band, so a tile is checked in itself */
  const macs = (/<div class="rp-macs">([\s\S]*?)<!--\/macs-->/.exec(r) || [])[1] || '';
  const tiles = new Map(macs.split('<div class="rp-mac">').slice(1).map(t => [textOf((/<div class="rp-mi"><p class="rp-ml">([\s\S]*?)<\/p>/.exec(t) || [])[1] || '').trim(), t]));
  if (tiles.size !== R.macros.length) failures.push(`${who}'s report: ${tiles.size} macro tile(s) drawn and sample-report-${who}.json records ${R.macros.length}`);
  R.macros.forEach(m => {
    need(m.label, `${m.value}${m.unit}`.replace(/(\d)([a-z])/, '$1 $2'));
    need(`${m.label}'s target`, m.target);
    /* a tile says where its reading sits as a band with a tick on it (the product's option A, webapp #1939 to
       #1943) or as a bar that fills and a percentage: whichever the file records is what is drawn. The tile is
       found by its own label, since two tiles can hold the same band. */
    const tile = tiles.get(m.label) || '';
    if (!tile) failures.push(`${who}'s report: no tile is drawn for ${m.label}`);
    if (m.band) {
      const width = Math.round((m.band.high - m.band.low) * 100) / 100;
      /* A band whose file records what it needs to follow the cart (band_cart, webapp #1949) is drawn with it on a
         report whose button adds to a cart, for the products that report draws a button for: the specification on
         the bar, the cart's part between the tint and the tick, and the figure marked for the script. Anywhere else
         it is the plain band, and a plain band carries none of the three. */
      const bc = m.band_cart || null;
      const keep = bc && cart ? bc.shares.ids.map((id, i) => i).filter(i => drawn.has(bc.shares.ids[i])) : [];
      const follows = !!bc && cart && keep.length > 0 && (!!bc.shares.pcts || keep.length === bc.shares.ids.length);
      const spec = follows ? { ...bc, shares: { ids: keep.map(i => bc.shares.ids[i]), pcts: bc.shares.pcts ? keep.map(i => bc.shares.pcts[i]) : null, total: bc.shares.total } } : null;
      const on = /data-band-cart="([^"]*)"/.exec(tile);
      const drawnBand = `<b><i style="left:${m.band.low}%;width:${width}%"></i>${follows ? `<u style="left:${m.band.at}%"></u>` : ''}<s style="left:${m.band.at}%"></s></b></div>`;
      if (!tile.includes(`<div class="rp-mband ${m.cls}"`) || !tile.includes(drawnBand)) failures.push(`${who}'s report: ${m.label}'s band is not drawn where its file puts it (band ${m.band.low}% to ${m.band.high}%, tick at ${m.band.at}%, ${m.cls}${follows ? ', following the cart' : ''})`);
      if (follows) {
        let got = null;
        try { got = on ? JSON.parse(on[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&')) : null; } catch { got = null; }
        if (JSON.stringify(got) !== JSON.stringify(spec)) failures.push(`${who}'s report: ${m.label}'s band does not carry what its file records for the cart`);
        if (!tile.includes(`<span data-amt>${m.value}</span>`)) failures.push(`${who}'s report: ${m.label}'s band follows the cart and its figure is not marked for it`);
      } else if (on || /data-amt/.test(tile) || /<u /.test(tile)) failures.push(`${who}'s report: ${m.label}'s band is drawn as following the cart and ${bc ? 'no button on this report can add its products' : 'its file records nothing for it'}`);
      if ('pct' in m) failures.push(`${who}'s report: ${m.label} records a band and a percentage`);
      if (m.cls !== 'm-gr' && m.cls !== 'm-o') failures.push(`${who}'s report: ${m.label}'s tick is ${m.cls}, neither inside (m-gr) nor outside (m-o) its band`);
      if ((m.cls === 'm-o') !== !!m.info) failures.push(`${who}'s report: ${m.label} is ${m.cls === 'm-o' ? 'outside its band and records no i' : 'inside its band and records an i'}`);
    } else if ('fill' in m) {
      /* a bar that fills with no figure beside it (water, since webapp #1945): the width is the file's, and no figure is drawn */
      if (!tile.includes(`<div class="rp-mb rp-nofig ${m.cls}"`) || !tile.includes(`<b><i style="width:${Math.min(m.fill, 100)}%"></i>`)) failures.push(`${who}'s report: ${m.label}'s bar is not drawn as its file records it (filled to ${m.fill}%, ${m.cls}, no figure)`);
      if (/<span>[^<]*%<\/span>/.test(tile)) failures.push(`${who}'s report: ${m.label} draws a percentage and its file records none`);
      if ('pct' in m) failures.push(`${who}'s report: ${m.label} records a bar with no figure and a percentage`);
      if (m.info) failures.push(`${who}'s report: ${m.label} records an i and no band`);
    } else {
      need(`${m.label}'s share`, `${m.pct}%`);
      if (!tile.includes(`<div class="rp-mb ${m.cls}"`) || !tile.includes(`<span>${m.pct}%</span>`)) failures.push(`${who}'s report: ${m.label} has no bar in its colour (${m.cls}) with its figure (${m.pct}%)`);
      if (m.info) failures.push(`${who}'s report: ${m.label} records an i and no band`);
    }
    /* the i of a tile outside its band: its name, how far out the reading is, the tip; and no i the file lacks */
    const inf = /<details class="rp-minf ([a-z-]+)"><summary aria-label="([^"]*)">[\s\S]*?<\/summary><div>([\s\S]*?)<\/div><\/details>/.exec(tile);
    if (m.info) {
      const lines = inf ? [...inf[3].matchAll(/<p class="[^"]*">([\s\S]*?)<\/p>/g)].map(x => textOf(x[1]).trim()) : [];
      const want = [m.label, m.info.distance, ...(m.info.tip ? [m.info.tip] : [])];
      if (!inf) failures.push(`${who}'s report: ${m.label} records an i ("${m.info.distance}") and its tile draws none`);
      else if (inf[1] !== m.cls || textOf(inf[2]).trim() !== m.info.label || lines.join('\n') !== want.join('\n')) failures.push(`${who}'s report: ${m.label}'s i is not drawn as its file records it (${JSON.stringify(m.info)})`);
    } else if (inf) failures.push(`${who}'s report: ${m.label}'s tile draws an i its file does not record`);
  });
  if ((r.match(/<details class="rp-minf/g) || []).length !== R.macros.filter(m => m.info).length) failures.push(`${who}'s report: ${(r.match(/<details class="rp-minf/g) || []).length} i panel(s) drawn and sample-report-${who}.json records ${R.macros.filter(m => m.info).length}`);
  /* the lines under the macro tiles, the engine's notices; none drawn that the file lacks. The lines on what to cut
     back on were drawn here until the product moved that advice into each tile's i: a file that still holds them
     was written for the earlier drawing. */
  if ((R.macro_cutbacks || []).length) failures.push(`${who}'s report: sample-report-${who}.json still records lines on what to cut back on, a block the product no longer draws`);
  if (/class="rp-mcut"/.test(r)) failures.push(`${who}'s report: lines on what to cut back on are drawn under the macros, a block the product no longer draws`);
  (R.macro_notices || []).forEach(l => need("engine's macro notice", l));
  {
    /* drawn once, and where a reader of this look will see them: under the macro tiles, or, on a look that draws no
       macro cards (Essentials, or the detail switched off), among the safety notes, where the product moves them */
    const blocks = [...r.matchAll(/<div class="rp-mnote"[^>]*>([\s\S]*?)<\/div>/g)];
    const n = blocks.reduce((a, b) => a + (b[1].match(/<p>/g) || []).length, 0);
    const want = (R.macro_notices || []).length;
    if (n !== want) failures.push(`${who}'s report: ${n} macro notice(s) drawn and sample-report-${who}.json records ${want}`);
    if (blocks.length > 1) failures.push(`${who}'s report: the macro notices are drawn in ${blocks.length} places`);
    const noDetail = /^[^>]*(?:data-template="essentials"|data-off="[^"]*\bdetail\b)/.test(r);
    const noticeEnd = r.indexOf('<!--/notice-->');
    if (blocks.length === 1 && noDetail !== (noticeEnd >= 0 && blocks[0].index < noticeEnd)) failures.push(`${who}'s report: its macro notices are drawn ${noDetail ? 'under macro tiles this look does not show' : 'among the safety notes, and this look shows its macro tiles'}`);
  }
  /* the safety flags: the box, its title, each nutrient and its sentence; none drawn that the file lacks */
  {
    const box = /<div class="rp-flags"><h5>(?:<svg[\s\S]*?<\/svg>)?([\s\S]*?)<\/h5><ul>([\s\S]*?)<\/ul><\/div>/.exec(r);
    const lines = box ? [...box[2].matchAll(/<li><b>([\s\S]*?): <\/b>([\s\S]*?)<\/li>/g)].map(x => [textOf(x[1]).trim(), textOf(x[2]).trim()].join('\n')) : [];
    const want = R.safety_flags ? R.safety_flags.items.map(f => [f.lead, f.text].join('\n')) : [];
    if (!!box !== !!R.safety_flags) failures.push(`${who}'s report: ${box ? 'a box of safety flags is drawn and its file records none' : 'its file records safety flags and no box is drawn'}`);
    else if (box && (textOf(box[1]).trim() !== R.safety_flags.title || lines.join('\n\n') !== want.join('\n\n'))) failures.push(`${who}'s report: its safety flags are not drawn as sample-report-${who}.json records them`);
    if ((r.match(/class="rp-flags"/g) || []).length > 1) failures.push(`${who}'s report: more than one box of safety flags is drawn`);
  }
  /* the rows that need attention; one the live page drew hidden, as on track, is drawn only where a cart could show it */
  R.breakdown.forEach(g => g.rows.filter(b => !b.hidden).forEach(b => { need(b.name, `${b.pct}%`); need(`${b.name}'s sources`, b.sources); (b.notes || []).forEach(n => need(`${b.name}'s note`, n)); }));
  (R.notices || []).forEach(n => { need('notice', n.title); need(`${n.title}'s text`, n.text); if (n.source) need(`${n.title}'s source`, n.source.text); });
  need('disclaimer', R.disclaimer);

  /* A drawn score is a figure like any other. While a report draws one and the
     engine's output here carries none, the page is showing a number the engine
     did not produce, and that is exactly what this check exists to refuse. */
  const m = /<div class="rp-score"([^>]*)>/.exec(r);
  if (!m) return;
  if (R.health_score !== undefined && R.health_score !== null) {
    need(`${who}'s score`, String(R.health_score));
    if (R.health_band) need(`${who}'s score band`, R.health_band);
    if (R.health_text) need(`${who}'s score sentence`, R.health_text);
    return;
  }
  /* A stand-in is allowed only when the element names who waived it and
     when, and every run says so, so it cannot quietly become permanent. */
  const w = /data-standin="([^"]+)"/.exec(m[1]);
  if (w) waived.push(`${who}'s report draws a wellness score the engine has not supplied (waived: ${w[1]})`);
  else failures.push(`${who}'s report draws a wellness score; sample-report-${who}.json carries none. Turn the score on in the demo's report settings, read it off the results page, record it, and draw that.`);
});
if (/<iframe/i.test(page)) failures.push('the page embeds an iframe again: the report is drawn here, not loaded from the webapp');

if (failures.length) {
  console.error('FAILED:\n  ' + failures.join('\n  '));
  console.error('\nEach sample-report-<persona>.json is the engine\'s output for that persona. Change the page to match it, or re-run the engine and change both.');
  process.exit(1);
}
waived.forEach(w => console.warn('WAIVED: ' + w));
const n = files.reduce((a, f) => a + f.report.products.length, 0);
console.log(`PASSED: /sample-report draws ${reports.length} reports, each with its persona's own picks (${n} in all), macros and gaps exactly as its file records them.`);
