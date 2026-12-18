// The brand every drawn screen shows, and the helpers recipes share.
//
// It is Blend Demo, the demo store /try and /sample-report already show (founder, 2026-12-02, of the invented brand
// the screens showed for a day: "It looks mega fake"; and "We have changed what the demos quiz looks like"). Nothing
// about it is invented here:
//   - its look is the live demo quiz's own theme, and the colour each of its sections carries (demo-look.json, read by
//     demo-look.mjs from the quiz's public page and its published definition);
//   - its products are the demo store's (apps/webapp/scripts/demo-catalogue.json in the workspace: names, prices,
//     descriptions, forms), each standing in for the development catalogue's product made of the same thing;
//   - its pictures are the demo store's photographs, one per serving form (images/demo-<form>.jpg, on this site since
//     2026-11-27 for /sample-report).
// The development database's brand is also called Blend Demo, but carries a new brand's look and a plain catalogue
// with no names, prices or pictures of its own, which is why the three above are put in.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PICS as PICS_DIR, SITE, WORKSPACE } from './env.mjs';

export const BRAND = 'Blend Demo';
/** The shop's address wherever a screen shows one: invented, on the reserved .example domain. */
export const DOMAIN = 'blend-demo.example';
export const PICS = PICS_DIR + '/';

/* ---- the look ------------------------------------------------------------------ */
const LOOK_FILE = JSON.parse(readFileSync(join(SITE, 'tools/screens/demo-look.json'), 'utf8'));
/** The live demo quiz's theme, whole, as its page carries it. */
export const DEMO_THEME = LOOK_FILE.theme;
/** The colour the live demo gives each tinted screen, by the screen's stable id (a section's screens share one). */
export const TINTS = LOOK_FILE.tints || {};
/**
 * The one thing the screens do not take from the demo's theme: its accent (founder, 2026-12-08, with three pictures
 * of the live demo's rose, violet and green sections: "in demonstration videos and screenshots, instead of using
 * that lit brown, use any of the three colours attached"). The demo's accent is a brown, and on a Lit ground the
 * accent is also the light: every screen outside a tinted section (the welcome, the editor's Design tab, the whole
 * report) glowed brown. The screens take one of the demo's own section colours as the brand's accent instead: the
 * violet of its Goals section, read from demo-look.json by the goals question's id and never typed. Violet, of his
 * three, because the report says things in green and red (a bar in range, a nutrient short) and an accent of
 * either would blur that. Everything else is the demo's theme, value for value. The live demo is not changed.
 */
export const ACCENT_FROM = '021XHERE';
const accent = TINTS[ACCENT_FROM];
if (!/^#[0-9A-Fa-f]{6}$/.test(accent || '')) throw new Error('demo-look.json gives the screen ' + ACCENT_FROM + ' no colour: the screens take their accent from the live demo\'s Goals section (run node tools/screens/demo-look.mjs)');
if (accent.toLowerCase() === String(DEMO_THEME.colors.accent).toLowerCase()) console.log('note: the live demo\'s accent is now its Goals colour; ACCENT_FROM in brand.mjs changes nothing and can go');
/** The look every drawn screen shows: the demo's theme with that accent. */
export const LOOK = { ...DEMO_THEME, colors: { ...DEMO_THEME.colors, accent } };
/** The results page's own words as the live demo's customers see them: the title, the sentence under it and each
 *  section heading, with the brand's emphasis (demo-look.mjs reads them from the demo's rendered results page). */
export const REPORT = LOOK_FILE.report || null;
/** The first name the product's results editor gives its sample customer: the answer its preview person gives to the
 *  name question (apps/webapp/lib/report/persona-answers.ts). The demo's title is "- {name}", so in the editor it
 *  reads "- " and that name. Read from the product, not typed, and for a reason met within the hour: it was "Sample"
 *  in the founder's own screenshot of the demo's editor on the morning of 2026-12-03 and "Alice" by midday (webapp
 *  #1922, "Alice if woman, Marc if man"). The answer is written there as a literal or as a constant of the same file;
 *  both are read. A live customer's page carries their own name, and the films show the editor. */
const PERSONA_SRC = WORKSPACE ? readFileSync(join(WORKSPACE, 'apps/webapp/lib/report/persona-answers.ts'), 'utf8') : '';
const NAME_AT = /question_id:\s*"004XWHAT",\s*type:\s*"text",\s*value:\s*(?:"([^"]+)"|([A-Za-z_$][\w$]*))/.exec(PERSONA_SRC);
const PREVIEW_NAME = NAME_AT ? (NAME_AT[1] || (new RegExp('\\bconst\\s+' + NAME_AT[2] + '\\s*=\\s*"([^"]+)"').exec(PERSONA_SRC) || [])[1] || null) : null;
/**
 * The demo's wording of the top of its report, put on the report the editor is previewing.
 *
 * COMPOSED, and why. A brand words and styles these in the results editor and the product keeps them with the
 * brand (report_config.labels, labelStyles). The development brand has the product's defaults, and giving it the
 * demo's would mean saving to a database, which the door refuses. So, like the demo store's product names, what the
 * live demo's customers see is measured (demo-look.json, `report`) and set on the product's own elements after it has
 * drawn them: the title's markup with the editor's sample customer's first name where the demo has {name} (PREVIEW_NAME),
 * the sentence's with the number of products the plan shows, and each section heading's emphasis, found by its words. Nothing else of the report is
 * touched. The preview redraws on every change to the draft, so this runs after each one (settle).
 */
export async function demoReportWords(page, say = console.log) {
  if (!REPORT) { say('  demo-look.json holds no results wording: the report keeps the product\'s own'); return null; }
  if (!PREVIEW_NAME) throw new Error('the product no longer names its preview customer where this reads it (lib/report/persona-answers.ts, the answer to 004XWHAT): the demo\'s title could not be filled');
  const r = await page.evaluate(([R, NAME]) => {
    const f = document.querySelector('iframe'), d = f && f.contentDocument; if (!d) return 'NO REPORT FRAME';
    const out = [], add = (el, css) => { if (css) el.style.cssText += ';' + css; };
    const h1 = d.querySelector('h1');
    if (!h1) return 'NO TITLE in the report';
    h1.innerHTML = R.title.html.split('{name}').join(NAME);
    /* a title the brand has hidden: the product's own class for that state, and nothing else on the heading
       (components/wellness-report.tsx: hideTitle ? "sr-only" : the heading's classes) */
    if (R.title.hidden) { h1.className = 'sr-only'; h1.removeAttribute('style'); out.push('title hidden, as the demo has it ("' + h1.textContent.trim() + '" for screen readers)'); }
    else { add(h1, R.title.style); out.push('title "' + h1.textContent.trim() + '"'); }
    const lead = [...d.querySelectorAll('p')].find(p => /\d+ products? for you/.test(p.textContent));
    if (lead) {
      /* the sentence counts the products the plan SHOWS. The films keep three of the development plan's four (the
         demo store sells no Ashwagandha), and until 2026-12-03 the sentence above them still said four. */
      const said = /(\d+) products? for you/.exec(lead.textContent)[1];
      const plan = [...d.querySelectorAll('h2')].find(h => /^Your plan$/.test(h.textContent.trim()));
      const sec = plan && plan.closest('section');
      const shown = sec ? [...sec.querySelectorAll('li')].filter(li => /Add to cart|View product/.test(li.textContent) && !li.parentElement.closest('li')).length : 0;
      const n = shown || Number(said);
      lead.innerHTML = R.intro.html.split('{count}').join(String(n)).replace(/\b1 products\b/, '1 product'); add(lead, R.intro.style);
      out.push('the sentence, counting ' + n + (shown && String(shown) !== said ? ' (the plan shows ' + shown + '; the product\'s sentence said ' + said + ')' : ''));
    }
    else out.push('NO SENTENCE with a count');
    let k = 0; const missed = [];
    for (const h2 of d.querySelectorAll('h2')) { const t = h2.textContent.trim(); if (!t || h2.closest('.sr-only') || /sr-only/.test(h2.className)) continue; if (t in R.headings) { add(h2, R.headings[t]); k++; } else missed.push(t); }
    out.push(k + ' section headings' + (missed.length ? ' (not on the live demo\'s page, left as the product draws them: ' + missed.join(', ') + ')' : ''));
    return out.join(', ');
  }, [REPORT, PREVIEW_NAME]);
  say('  the demo\'s results wording: ' + r);
  return r;
}
/** The twelve colours, by the editor's own field names and in its order. */
export const THEME = {
  Background: LOOK.colors.background, 'Card background': LOOK.colors.cardBackground, Heading: LOOK.colors.heading,
  'Secondary text': LOOK.colors.text, 'Sub-text': LOOK.colors.subText, 'Input background': LOOK.colors.inputBackground,
  'Input text': LOOK.colors.inputText, 'Input border': LOOK.colors.inputBorder, Buttons: LOOK.colors.buttons,
  'Buttons text': LOOK.colors.buttonsText, Accent: LOOK.colors.accent, Warning: LOOK.colors.warning,
};
/** The editor's words for the theme's values (components/theme/theme-editor.tsx and its option lists). */
const cap = s => s[0].toUpperCase() + s.slice(1);
export const WASH = cap(LOOK.layout.backgroundWash);                                     // Plain | Lit | Gradient | Soft | Glass
export const ANSWER_STYLE = { card: 'Card', radio: 'Radio and label', chips: 'Chips', soft: 'Soft fill' }[LOOK.controls.optionStyle];
export const NAV_STYLE = { arrows: 'Arrows', label: 'Text', both: 'Both', circled: 'Circled', minimal: 'Minimal', square: 'Square' }[LOOK.controls.navStyle];
export const TRANSITION = cap(LOOK.controls.transition);
export const LAYOUT = cap(LOOK.layout.layoutId || 'classic');                              // one of the twelve layout tiles
/** The demo's logo is the site's own white wordmark; the rig answers its address from the file in this repository. */
export const LOGO_URL = LOOK.logoUrl;
const LOGO_FILE = LOGO_URL.split('/').pop();

/* ---- the range ----------------------------------------------------------------- */
const CATALOGUE = WORKSPACE ? JSON.parse(readFileSync(join(WORKSPACE, 'apps/webapp/scripts/demo-catalogue.json'), 'utf8')) : [];
const FORMS = ['capsule', 'tablet', 'softgel', 'scoop', 'sachet'];
/** One of the demo store's products: `dev` is the development catalogue's product made of the same thing (whose
 *  match, goals and tags the screens keep), `category` the category the product's reference carries there. */
const item = (handle, dev, category) => {
  if (!CATALOGUE.length) throw new Error('no Blend-OS workspace above this checkout (or set BLEND_OS): the demo store\'s products are read from its apps/webapp/scripts/demo-catalogue.json');
  const p = CATALOGUE.find(x => x.handle === handle);
  if (!p) throw new Error('the demo catalogue (apps/webapp/scripts/demo-catalogue.json) has no "' + handle + '"');
  if (!FORMS.includes(p.servingForm)) throw new Error(handle + ': no photograph for the form "' + p.servingForm + '"');
  return { slug: p.handle, name: p.title, price: '€' + p.priceEur, category, text: p.description, form: p.servingForm, taken: p.whenToTake, sku: p.sku, dev };
};
export const RANGE = [
  item('core-pure-vitamin-d3', 'Vitamin D3', 'Vitamin'),
  item('core-vitamin-b-complex', 'B-Complex', 'Compound'),
  item('peak-instant-bcaa', 'BCAA 2:1:1', 'Amino Acid'),
  item('flora-coenzyme-q10', 'Coenzyme Q10', 'Antioxidant'),
  item('peak-whey-protein-isolate', 'Whey Protein Isolate', 'Protein'),
  item('peak-electrolyte-complex', 'Electrolyte Complex', 'Compound'),
  item('calm-magnesium-glycinate', 'Magnesium Glycinate', 'Mineral'),
  item('renew-daily-marine-collagen', 'Marine Collagen', 'Collagen'),
  item('calm-l-theanine', 'L-Theanine', 'Amino Acid'),
  item('core-daily-omega-3', 'Omega-3 (Fish Oil)', 'Essential Fatty Acids'),
  item('renew-biotin-complex', 'Biotin Complex', 'Vitamin'),
  item('peak-creatine-monohydrate', 'Creatine Monohydrate', 'Performance Enhancer'),
  item('core-daily-vitamin-c', 'Vitamin C', 'Vitamin'),
  item('core-iron', 'Iron', 'Mineral'),
  item('core-daily-zinc', 'Zinc 15mg', 'Mineral'),
  item('core-vitamin-b12', 'Vitamin B12 1000mcg', 'Vitamin'),
  item('flora-daily-probiotic', 'Probiotics', 'Digestive Support'),
  item('flora-cranberry-extract', 'Cranberry Extract', 'Herbal'),
  item('peak-glutamine', 'L-Glutamine', 'Amino Acid'),
  item('peak-whey-protein-concentrate', 'Whey Protein Concentrate', 'Protein'),
  item('peak-plant-based-protein', 'Plant-Based Protein', 'Protein'),
  item('core-daily-multivitamin', 'Multivitamin (Standard)', 'Compound'),
  item('renew-daily-collagen', 'Collagen Peptides (Type I & III)', 'Collagen'),
  item('core-vegan-vitamin-d3', 'Vitamin D3 25mcg (Vegan, Lichen)', 'Vitamin'),
  item('core-vitamin-k2', 'Vitamin K2 (MK-7) 90mcg', 'Vitamin'),
  item('core-vitamin-e', 'Vitamin E 100mg', 'Vitamin'),
  item('core-vitamin-a', 'Vitamin A 800mcg', 'Vitamin'),
  item('core-daily-iodine', 'Iodine 150mcg', 'Mineral'),
  item('flora-digestive-enzymes-complex', 'Digestive Enzyme Complex', 'Compound'),
];
export const product = slug => { const p = RANGE.find(r => r.slug === slug); if (!p) throw new Error('RANGE has no ' + slug); return p; };

/* ---- the pictures -------------------------------------------------------------- */
/** A product picture's address in the shop: the form and the product's code, which is how the demo store names its
 *  own. The rig answers it from images/demo-<form>.jpg and writes that file in the drawing; nothing is fetched. */
export const picUrl = slug => { const p = product(slug); return 'https://' + DOMAIN + '/img/' + p.form + '_' + p.sku.toLowerCase() + '.jpg'; };
export const picFile = slug => 'images/demo-' + product(slug).form + '.jpg';
/** The site's photograph for a serving form as a card names it ("Softgel"), or null when there is none. */
export const formFile = form => { const f = String(form || '').trim().toLowerCase(); return FORMS.includes(f) ? 'images/demo-' + f + '.jpg' : null; };
const F = FORMS.join('|');
/** What the door answers from this repository's own files, and how each address is written in a drawing. */
export const PICTURES = {
  served: [
    [new RegExp(DOMAIN.replace(/\./g, '\\.') + '/img/(' + F + ')_[a-z0-9-]+\\.jpg'), m => PICS + 'demo-' + m[1] + '.jpg'],
    [new RegExp(':\\d+/images/(demo-(?:' + F + ')\\.jpg)'), m => PICS + m[1]],
    [new RegExp(LOGO_URL.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')), () => join(SITE, LOGO_FILE)],
    [new RegExp(':\\d+/' + LOGO_FILE.replace(/\./g, '\\.')), () => join(SITE, LOGO_FILE)],
  ],
  srcMap: [
    ['^https://' + DOMAIN.replace(/\./g, '\\.') + '/img/(' + F + ')_[^/]*$', 'images/demo-$1.jpg'],
    ['^' + LOGO_URL.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$', LOGO_FILE],
  ],
};

/** The development brand already carries the demo's name, so no word on a screen is replaced for it. Kept so a
 *  recipe says where a brand's words would go. */
export const brandWords = {};
/** Stale names the development database still carries, and what the product says today (apps/webapp, engine at main). */
export const TODAY = { 'Boost Energy': 'Energy & Tiredness', 'Healthy Aging': 'Healthy Ageing' };

/* ---- the development catalogue's pages --------------------------------------------- */
/**
 * Every page of the Catalogue, in order, each handed to `read` once it has settled; reads only. It stops where the
 * product's own pager stops: a page is asked for only when the page before links to it. Until 2026-12-08 the recipes
 * asked for pages 1 to 5 and stopped at an empty one, and the product has since stopped drawing an empty page: one
 * past the end is now an error from the database ("An offset of 60 was requested, but there are only 54 rows"),
 * which reloads the development server's page and takes the next three frames down with it.
 */
export async function cataloguePages(page, h, read) {
  for (let pg = 1; pg <= 40; pg++) {
    await page.goto(h.base + '/dashboard/catalogue?page=' + pg, { waitUntil: 'networkidle' });
    await read(pg);
    const next = await page.evaluate(pg => [...document.querySelectorAll('main a[href*="page="]')].some(a => { const m = /[?&]page=(\d+)/.exec(a.getAttribute('href') || ''); return m && +m[1] === pg + 1; }), pg);
    if (!next) return pg;
  }
  throw new Error('the Catalogue has more than 40 pages, or its pager links to itself: cataloguePages stopped');
}

/* ---- the look, put into the editor's unsaved draft -------------------------------- */
export const panelOf = page => page.locator('aside').last();
const tile = (page, label) => panelOf(page).locator('button').filter({ hasText: new RegExp('^\\s*' + label + '\\s*$') }).first();
const field = (page, re) => panelOf(page).locator('label').filter({ hasText: re }).locator('input').first();
/** The steps, one per panel, so the Design film can take them one frame at a time and the others all at once.
 *  Each is a real edit; none is saved. */
export const LOOK_STEPS = {
  /** Brand essentials: the background, the twelve colours, the logo by its address, its height. */
  async essentials(page, h, say = console.log) {
    await h.clickText(page, 'Brand essentials');
    const p = panelOf(page);
    const wash = p.locator('select').filter({ has: page.locator('option', { hasText: /^Lit$/ }) }).first();
    if (await wash.count()) await wash.selectOption({ label: WASH }); else say('  NO BACKGROUND SELECT');
    /* Secondary text goes in first. When the card turns dark the editor lifts a card text that can no longer be read
       there to the body text's colour (lib/theme/derive-palette.ts, withLegibleCardText), so the body text has to be
       the demo's by then or the cards keep a grey made from the old one. */
    const order = ['Secondary text', ...Object.keys(THEME).filter(n => n !== 'Secondary text')];
    for (const name of order) {
      const value = THEME[name];
      const f = p.getByLabel(name + ' hex', { exact: true });
      if (!(await f.count())) { say('  NO COLOUR FIELD: ' + name); continue; }
      await f.fill(value); await f.press('Tab'); await page.waitForTimeout(100);
    }
    await h.clickText(page, 'Or paste a link instead');
    const url = p.locator('input[type="url"]').first();
    if (await url.count()) { await url.fill(LOGO_URL); await url.press('Tab'); await page.waitForTimeout(900); } else say('  NO LOGO LINK FIELD');
    const lh = field(page, /^Logo height/);
    if (await lh.count()) { await lh.fill(String(LOOK.layout.logoHeightPx)); await lh.press('Tab'); } else say('  NO LOGO HEIGHT FIELD');
    await page.waitForTimeout(300);
  },
  /** Typography: the heading's size and weight (the demo keeps the theme's face). */
  async typography(page, h, say = console.log) {
    await h.clickText(page, 'Typography');
    const size = panelOf(page).getByLabel('Heading Size', { exact: true });
    if (await size.count()) { await size.fill(String(LOOK.typography.heading.sizePx)); await size.press('Tab'); } else say('  NO HEADING SIZE FIELD');
    if ((await draft(page))?.typography?.heading?.bold !== LOOK.typography.heading.bold) { await panelOf(page).locator('button').filter({ hasText: /^\s*B\s*$/ }).first().click(); await page.waitForTimeout(300); }
  },
  /** Layout and spacing: the layout's tile (a press on the tile that is already the layout changes nothing). */
  async layout(page, h) { await h.clickText(page, 'Layout & spacing'); await tile(page, LAYOUT).click(); await page.waitForTimeout(700); },
  /** Answers and buttons: the answer style, the corners, the button style, the first button's words. */
  async answers(page, h, say = console.log) {
    await h.clickText(page, 'Answers & buttons');
    await tile(page, ANSWER_STYLE).click(); await page.waitForTimeout(400);
    const r = field(page, /^Corner roundness/);
    if (await r.count()) { await r.fill(String(LOOK.controls.cornerRadiusPx)); await r.press('Tab'); } else say('  NO CORNER FIELD');
    await tile(page, NAV_STYLE).click(); await page.waitForTimeout(400);
    const first = field(page, /^First button text/);
    if (LOOK.controls.startLabel) { if (await first.count()) { await first.fill(LOOK.controls.startLabel); await first.press('Tab'); } else say('  NO FIRST BUTTON FIELD'); }
    await page.waitForTimeout(300);
  },
  /** Transitions. */
  async transitions(page, h) { await h.clickText(page, 'Transitions'); await tile(page, TRANSITION).click(); await page.waitForTimeout(500); },
};
/** The editor's draft theme, as the page holds it (the hidden themeJson field every Design panel carries). */
export const draft = page => page.evaluate(() => { const i = document.querySelector('input[name="themeJson"]'); try { return i ? JSON.parse(i.value) : null; } catch (e) { return null; } });
/** The editor's draft of the screens, as the page holds it (the hidden `changes` field of the editor's own form):
 *  every screen that has been changed and not saved. */
export const screenDraft = page => page.evaluate(() => { const i = document.querySelector('form input[name="changes"]'); try { return i ? JSON.parse(i.value) : null; } catch (e) { return null; } });
/**
 * The selected screen's section takes the colour the live demo gives that screen. Since 2026-12-02 a section of the
 * demo's quiz has a colour of its own (webapp #1884; the Demo template sets one per section, #1910), which is not in
 * the theme but on each screen. Done the way a brand does it for one section: the screen's own Style tab, Tint, then
 * "Apply to this section". A real edit to the unsaved draft, like every other here; the panel is left on Text, where
 * it was. A screen the live demo gives no colour is left alone, and said.
 */
export async function tintSection(page, h, say = console.log) {
  const id = await page.evaluate(() => { const i = document.querySelector('form input[name="screen"]'); return i ? i.value : ''; });
  const tint = TINTS[id];
  if (!tint) { say('  the live demo gives the screen ' + JSON.stringify(id) + ' no colour of its own: its section keeps the brand\'s accent'); return null; }
  const p = panelOf(page), tab = t => p.locator('button').filter({ hasText: new RegExp('^\\s*' + t + '\\s*$') }).first();
  await tab('Style').click(); await page.waitForTimeout(600);
  const f = p.getByLabel('Tint hex', { exact: true });
  if (!(await f.count())) { say('  NO TINT FIELD on the screen\'s Style tab'); return null; }
  await f.fill(tint); await f.press('Tab'); await page.waitForTimeout(300);
  const all = tab('Apply to this section');
  if (await all.count()) { await all.click(); await page.waitForTimeout(500); } else say('  NO "Apply to this section"');
  await tab('Text').click(); await page.waitForTimeout(400);
  const d = (await screenDraft(page)) || [];
  const n = d.filter(s => s && s.screenStyle && s.screenStyle.backgroundTint === tint).length;
  say('  the section of ' + id + ' takes the live demo\'s ' + tint + ': ' + n + ' screens of the draft carry it');
  return tint;
}
/** Where the draft and the live demo's theme differ, leaf by leaf. Two things are left out. The loader: no screen
 *  shows it. The card text: the demo's theme still stores the default black, which cannot be read on its dark card,
 *  and the editor lifts exactly that when the card is darkened (withLegibleCardText), so a draft made in the editor
 *  today rightly differs there. */
export function lookDiff(d) {
  const out = [];
  const walk = (a, b, path) => {
    for (const k of new Set([...Object.keys(a || {}), ...Object.keys(b || {})])) {
      const x = a ? a[k] : undefined, y = b ? b[k] : undefined, p = path + k;
      if (x && typeof x === 'object' && !Array.isArray(x)) walk(x, y && typeof y === 'object' ? y : {}, p + '.');
      else if (y && typeof y === 'object' && !Array.isArray(y)) walk({}, y, p + '.');
      else if (JSON.stringify(x) !== JSON.stringify(y)) out.push(p + ': the demo ' + JSON.stringify(x) + ', the draft ' + JSON.stringify(y));
    }
  };
  const { loader, ...want } = LOOK; const { loader: l2, ...have } = d || {};
  /* a theme from before the twelve layouts carries no layoutId and resolves by its template: centred is Classic
     (lib/theme/layouts.ts, LAYOUT_MIGRATION). Pressing the tile that is already the layout writes nothing. */
  if (have.layout && !have.layout.layoutId && have.layout.template === 'centred') have.layout = { ...have.layout, layoutId: 'classic' };
  walk(want, have, '');
  return out.filter(l => !l.startsWith('colors.cardText:'));
}
/**
 * Puts the live demo's look into the editor's UNSAVED draft, panel by panel, and says how the draft then compares
 * with the demo's theme. The editor must be open (any screen); it ends on Design, Brand essentials. Nothing is saved:
 * the draft lives in the page until Save draft, which nothing here presses, and the door refuses writes anyway.
 */
export async function applyTheme(page, h, say = console.log) {
  await h.clickText(page, 'Design');
  await LOOK_STEPS.essentials(page, h, say);
  await LOOK_STEPS.typography(page, h, say);
  await LOOK_STEPS.layout(page, h, say);
  await LOOK_STEPS.answers(page, h, say);
  await LOOK_STEPS.transitions(page, h, say);
  await h.clickText(page, 'Brand essentials');
  await page.evaluate(() => document.activeElement && document.activeElement.blur());
  const diff = lookDiff(await draft(page));
  if (diff.length) say('  the draft is NOT the demo\'s look:\n    ' + diff.join('\n    '));
  return !diff.length;
}
/**
 * The Quiz page's "Live preview of your draft" cannot load here: starting it records a test run, which is a write,
 * and the door refuses writes. The editor's canvas is the same quiz runtime drawing the same screen from the same
 * draft, so its screen stands in: grab it in the editor (after applyTheme), plant it in the preview frame.
 */
export const grabScreen = page => page.evaluate(() => { const r = document.querySelector('section div.bg-quiz-bg.font-quiz'); return r ? r.outerHTML : null; });
export const plantScreen = (page, html, bg = THEME.Background) => page.evaluate(async ([html, bg]) => {
  const f = document.querySelector('iframe'), d = f && f.contentDocument; if (!d) return 'no preview frame';
  const old = d.querySelector('div.bg-quiz-bg.font-quiz'); if (!old) return 'no quiz root in the preview';
  const t = d.createElement('template'); t.innerHTML = html; const fresh = t.content.firstElementChild; old.replaceWith(fresh);
  /* the editor's canvas is shorter than the preview's frame, and a quiz fills its document (QuizThemeSurface,
     paintsDocument: min-h-full on a full-height document): without this a lit ground would stop part of the way down */
  fresh.style.minHeight = d.documentElement.clientHeight + 'px';
  const st = d.querySelector('body style'); if (st) st.textContent = 'html{background-color:' + bg + ';height:100%;}:root body{background-color:' + bg + ';height:100%;}';
  /* the brand's heading face is fetched when the planted screen first asks for it: measure only once it has arrived,
     or the heading is measured in the fallback it was drawn in for a moment */
  const faces = new Set([...d.querySelectorAll('h1, h2, p, button')].map(e => d.defaultView.getComputedStyle(e).font));
  await Promise.all([...faces].map(font => d.fonts.load(font).catch(() => null)));
  await d.fonts.ready; await new Promise(r => setTimeout(r, 300));
  return 'ok';
}, [html, bg]);
/**
 * The live preview is a test run: the quiz runtime puts a strip first in the quiz root, in the brand's own colours
 * (apps/webapp/app/quiz/[embedKey]/quiz-runtime.tsx, the isTestRun block, with its classes; the wording is
 * QUIZ_TEST_RUN_BANNER in lib/quiz/unavailable-copy.ts). A planted screen carries it too.
 */
export const TEST_RUN = '<div role="status" class="sticky top-0 z-10 w-full bg-quiz-text px-4 py-2 text-center text-xs font-medium text-quiz-bg">Test run. Nothing here counts towards your results or analytics.</div>';
export const withTestRun = html => html.replace(/^(<div[^>]*>)/, '$1' + TEST_RUN);
/**
 * The Quiz page's status row as a brand that has not published yet sees it. The development brand has published, so
 * its row says "Changes not live yet"; the films are about a brand setting up. Composed from the row's own parts:
 * quiz-console.tsx describeState() returns { label: copy.barNeverPublished, tone: "neutral", hint:
 * copy.barNeverPublishedHint } for the never-published state and the button reads copy.publish.buttonFirst
 * (lib/copy.ts: "Not live yet", "Publish when you're ready and your quiz goes live.", "Publish quiz"); the neutral
 * dot is bg-app-muted (components/ui/status.tsx); the improved-wording line only renders once changes wait.
 */
export const quizNotLiveYet = page => page.evaluate(() => {
  const sec = document.querySelector('main section'); if (!sec || !/Unpublished changes|Changes not live yet|Not live yet/.test(sec.textContent)) return 'no status row';
  const dot = sec.querySelector('span.rounded-full'), label = dot.nextElementSibling, hint = sec.querySelector('p.text-app-body.text-app-muted:not([data-testid])');
  sec.querySelector('[data-testid="improved-wording-notice"]')?.remove();
  dot.className = dot.className.replace(/bg-(attn|ok|app-muted)/, 'bg-app-muted');
  /* describeQuizStatus(state "never"): copy.barNeverPublished "Draft", its hint, tone neutral; quizPublishLabel: "Publish quiz" (lib/quiz/quiz-status.ts) */
  label.textContent = 'Draft'; hint.textContent = 'Publish to make your quiz available.';
  const pub = [...sec.querySelectorAll('button')].find(b => /^Publish/.test(b.textContent.trim())); if (pub) pub.textContent = 'Publish quiz';
  return 'ok';
});
