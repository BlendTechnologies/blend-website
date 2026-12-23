// pricing.json is the source /how-it-works reads. index.html still carries
// the same numbers in data- attributes on its tiers, because the homepage
// was out of scope for the rebuild. Two copies drift, so this refuses when
// they do. Run it before merging anything that touches either.
import { readFile, readdir } from 'node:fs/promises';

const root = new URL('../', import.meta.url).pathname;
const data = JSON.parse(await readFile(root + 'pricing.json', 'utf8'));
const html = await readFile(root + 'index.html', 'utf8');

const problems = [];
for (const plan of data.plans) {
  const re = new RegExp(`data-tier="${plan.id}"[\\s\\S]{0,800}?class="tier-price"([^>]*)>`);
  const m = html.match(re);
  if (!m) { problems.push(`${plan.id}: no tier found on the homepage`); continue; }
  const attrs = m[1];
  for (const [cycle, key] of [['monthly', 'monthly'], ['yearly', 'yearly']]) {
    for (const cur of data.currencies) {
      const want = plan[key][cur];
      const got = attrs.match(new RegExp(`data-price-${cycle}-${cur}="(\\d+)"`));
      if (!got) { problems.push(`${plan.id} ${cycle} ${cur}: missing on the homepage`); continue; }
      if (Number(got[1]) !== want) {
        problems.push(`${plan.id} ${cycle} ${cur}: pricing.json ${want}, homepage ${got[1]}`);
      }
    }
  }
}

/* ---- AND EVERY PRICE TYPED INTO PROSE, ANYWHERE ------------------------
   The check above only ever read index.html's tier attributes, because that
   is where the cards are. Prices written into a SENTENCE on another page
   were invisible to it, and on 2026-10-19 /use-cases/compare was found
   saying "Pro from $299/month, Enterprise from $599/month" while
   pricing.json said 189 and publishes no Enterprise price at all. It had
   been wrong long enough that nobody knew when it started.

   So: every `$<number>` in visible copy across the site has to be a figure
   pricing.json actually contains. Monthly and yearly, every currency, which
   is what makes 490 legal and 299 not. The point is not to parse the
   sentence, it is that a number nobody can source does not get to sit on a
   pricing page. */
/* llms.txt is read with the pages. It states the price to the tools that
   answer questions about Blend, in the FAQ's own sentence, and a file no
   reader opens is the first to go stale: on 2026-12-23 a search index was
   still returning "Starter from $49/month", plans the site had dropped. */
const LLMS = 'llms.txt';
const pages = (await readdir(root, { recursive: true }))
  .filter(f => (f.endsWith('.html') || f === LLMS) && !f.startsWith('node_modules') && !f.startsWith('blend-mockups'));

const legal = new Set();
for (const plan of data.plans) {
  for (const cycle of ['monthly', 'yearly']) {
    for (const cur of data.currencies) legal.add(String(plan[cycle][cur]));
  }
}

const strays = [];
for (const file of pages) {
  const text = (await readFile(root + file, 'utf8'))
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(script|style)(?![^>]*application\/ld\+json)[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ');
  for (const m of text.matchAll(/\$(\d[\d,]*)/g)) {
    const n = m[1].replace(/,/g, '');
    if (legal.has(n)) continue;
    strays.push({ file, n, context: text.slice(Math.max(0, m.index - 60), m.index + 50).replace(/\s+/g, ' ').trim() });
  }
}

if (strays.length) {
  console.error(`REFUSED: ${strays.length} price(s) in copy that pricing.json does not contain.\n`);
  for (const s of strays) {
    console.error(`  ${s.file}: $${s.n}`);
    console.error(`    ...${s.context}...`);
  }
  console.error('\npricing.json is the source of truth. Either the copy is stale, or the');
  console.error('price moved and pricing.json needs updating first.');
  process.exit(1);
}

if (problems.length) {
  console.error('REFUSED: pricing.json and the homepage disagree.\n  ' + problems.join('\n  '));
  process.exit(1);
}
/* ---- NO PLAN PUBLISHED: THEN NO PLAN PRICE ON THE HOMEPAGE EITHER --------
   Since 18 December 2026 pricing.json lists no plan (the founder: "Free, but
   paid on submissions (or plan for certain types of brands)", and no rate
   yet). The loop above then has nothing to compare, and would pass a
   homepage that still carried the old tiers' figures in its attributes. */
/* ---- THE RATES: ONE SOURCE, AND EVERY PLACE THAT WORDS THEM ---------------
   Since the plans went, the price is whatever pricing.json lists under
   "rates": today one share of sales, and no fee per quiz or free allowance.
   Each rate is written once, there, and the homepage carries it twice: as
   data-rate-* attributes on the list in #pricing, and as the figures a reader
   sees. Both are compared here. Then every place the price is worded (the
   pricing section, and each answer that begins "Blend is free to start.") is
   read for a percentage or an amount in cents, and one that pricing.json does
   not publish is refused. */
const rates = data.rates;
const pricingSection = (html.match(/<section[^>]*id="pricing"[\s\S]*?<\/section>/) || [''])[0];
if (rates) {
  const rateProblems = [];
  const attr = n => (pricingSection.match(new RegExp(`data-rate-${n}="([^"]+)"`)) || [])[1];
  const pairs = [['quiz', rates.quiz_fee_us_cents], ['free', rates.free_quizzes_a_month], ['share', rates.share_of_sales_percent]];
  for (const [name, value] of pairs) {
    const want = value === undefined ? undefined : String(value);
    if (attr(name) !== want) rateProblems.push(`#pricing data-rate-${name} is ${attr(name) ?? 'missing'}, pricing.json ${want === undefined ? 'publishes none' : 'says ' + want}`);
  }
  const allowed = { percent: rates.share_of_sales_percent, cents: rates.quiz_fee_us_cents, free: rates.free_quizzes_a_month };
  const unit = { percent: '%', cents: ' cents', free: ' free a month' };
  const worded = [];
  for (const file of pages) {
    const raw = await readFile(root + file, 'utf8');
    const parts = [];
    if (file === 'index.html') parts.push(pricingSection);
    if (file === LLMS) {
      /* Read whole, so a figure anywhere in it is compared, and it has to
         word the price: a facts file with no price leaves the old one standing. */
      parts.push(raw);
      if (!raw.includes('Blend is free to start.')) rateProblems.push(`${LLMS}: no sentence that begins "Blend is free to start.", so it does not state the price`);
    }
    for (const m of raw.matchAll(/Blend is free to start\.[^<"]*/g)) parts.push(m[0]);
    for (const part of parts) {
      const text = part.replace(/<!--[\s\S]*?-->/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&cent;/g, '¢');
      worded.push({ file, text });
    }
  }
  const seen = { percent: 0, cents: 0, free: 0 };
  const finders = {
    percent: /(\d+(?:\.\d+)?)\s*%/g,
    cents: /(\d+(?:\.\d+)?)\s*(?:¢|cents?\b)/g,
    free: /first\s+(\d[\d,]*)/gi,
  };
  for (const { file, text } of worded) {
    for (const [kind, re] of Object.entries(finders)) {
      for (const m of text.matchAll(re)) {
        seen[kind]++;
        const got = m[1].replace(/,/g, '');
        if (allowed[kind] === undefined) rateProblems.push(`${file}: "${m[0].trim()}" is worded, and pricing.json publishes no such rate`);
        else if (got !== String(allowed[kind])) rateProblems.push(`${file}: "${m[0].trim()}" is worded, pricing.json says ${allowed[kind]}${unit[kind]}`);
      }
    }
  }
  for (const k of Object.keys(seen)) if (allowed[k] !== undefined && !seen[k]) rateProblems.push(`pricing.json publishes a rate (${k}) that no page words: the reader would not find it`);
  if (rateProblems.length) {
    console.error('REFUSED: the rates on the site and pricing.json disagree.\n  ' + rateProblems.join('\n  '));
    process.exit(1);
  }
  console.log(`PASSED: the rates in #pricing and in ${worded.length} place(s) that word the price are the ones pricing.json publishes.`);
} else if (/data-rate-[a-z]+="/.test(pricingSection)) {
  console.error('REFUSED: the homepage carries a rate and pricing.json publishes none.');
  process.exit(1);
}
if (!data.plans.length) {
  const left = [...html.matchAll(/data-price-(?:monthly|yearly)-[a-z]+="\d+"/g)].length;
  if (left) {
    console.error(`REFUSED: pricing.json publishes no plan, and the homepage still carries ${left} plan price attribute(s).`);
    process.exit(1);
  }
  console.log(`PASSED: pricing.json publishes no plan price, the homepage carries none, `
    + `and no price is typed into copy across ${pages.length} page(s).`);
} else {
  console.log(`PASSED: ${data.plans.length} plan(s) match the homepage across ${data.currencies.join(', ')}, `
    + `and every price in copy across ${pages.length} page(s) is one pricing.json publishes.`);
}
