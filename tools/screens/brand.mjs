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
export const LOOK = LOOK_FILE.theme;
/** The colour the live demo gives each tinted screen, by the screen's stable id (a section's screens share one). */
export const TINTS = LOOK_FILE.tints || {};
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
  const sec = document.querySelector('main section'); if (!sec || !/Changes not live yet|Not live yet/.test(sec.textContent)) return 'no status row';
  const dot = sec.querySelector('span.rounded-full'), label = dot.nextElementSibling, hint = sec.querySelector('p.text-app-body.text-app-muted:not([data-testid])');
  sec.querySelector('[data-testid="improved-wording-notice"]')?.remove();
  dot.className = dot.className.replace(/bg-(attn|ok|app-muted)/, 'bg-app-muted');
  label.textContent = 'Not live yet'; hint.textContent = "Publish when you're ready and your quiz goes live.";
  const pub = [...sec.querySelectorAll('button')].find(b => /^Publish/.test(b.textContent.trim())); if (pub) pub.textContent = 'Publish quiz';
  return 'ok';
});
