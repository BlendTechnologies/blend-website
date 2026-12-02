// The invented brand every drawn screen shows, and the helpers recipes share.
export const BRAND = 'Alder & Vale';
export const DOMAIN = 'alderandvale.example';
export const THEME = { Background: '#F3EFE6', 'Card background': '#FFFFFF', Heading: '#1E3A2F', 'Secondary text': '#33483F', 'Sub-text': '#6B7A72', 'Input background': '#FBF9F4', 'Input text': '#1E3A2F', 'Input border': '#C9CFC4', Buttons: '#1E5A43', 'Buttons text': '#FFFFFF', Accent: '#D9764A', Warning: '#B13C2E' };
import { PICS as PICS_DIR } from './env.mjs';
export const PICS = PICS_DIR + '/';
/** The range: slug (its picture is images/alder/<slug>.svg), name, price, category, a description with no health claim. */
export const RANGE = [
  { slug: 'still-evening', name: 'Still Evening', price: '£18.95', category: 'Adaptogen', text: 'KSM-66 ashwagandha root extract, 600 mg a serving, in vegan capsules. Sixty to a bottle.' },
  { slug: 'morning-alder', name: 'Morning Alder', price: '£16.95', category: 'Compound', text: 'All eight B vitamins, B1, B2, B3, B5, B6, B7, B9 and B12, in one tablet a day.' },
  { slug: 'trailhead-aminos', name: 'Trailhead Aminos', price: '£20.95', category: 'Amino Acid', text: 'Leucine, isoleucine and valine in a 2:1:1 ratio. Unflavoured powder, 30 servings.' },
  { slug: 'heartwood-collagen', name: 'Heartwood Collagen', price: '£24.00', category: 'Collagen', text: 'Hydrolysed marine collagen with vitamin C. Stirs into coffee, 30 servings a tub.' },
  { slug: 'first-light', name: 'First Light D3', price: '£12.50', category: 'Vitamin', text: 'Vitamin D3 with K2 as MK-7 in olive oil softgels. Ninety to a bottle.' },
  { slug: 'slow-river', name: 'Slow River Magnesium', price: '£15.95', category: 'Mineral', text: 'Chelated magnesium glycinate with L-theanine, two capsules in the evening.' },
  { slug: 'deep-water', name: 'Deep Water Omega', price: '£21.50', category: 'Essential Fatty Acids', text: 'Algae oil with DHA and EPA, in softgels with no fish. Sixty to a bottle.' },
  { slug: 'clear-canopy', name: 'Clear Canopy', price: '£19.95', category: 'Compound', text: 'L-theanine with natural caffeine from green tea, two capsules in the morning.' },
  { slug: 'riverbed', name: 'Riverbed Electrolytes', price: '£14.50', category: 'Compound', text: 'Sodium, potassium and magnesium drink mix with a little citrus. Thirty servings.' },
  { slug: 'night-shift', name: 'Night Shift Protein', price: '£27.00', category: 'Protein', text: 'Micellar casein, unflavoured, 25 g of protein a scoop. Twenty servings a tub.' },
  { slug: 'daily-grove', name: 'Daily Grove Multi', price: '£13.95', category: 'Vitamin', text: 'Twenty-three vitamins and minerals in one tablet a day. Sixty to a bottle.' },
  { slug: 'ember-q10', name: 'Ember Q10', price: '£22.50', category: 'Antioxidant', text: 'Coenzyme Q10 as ubiquinone, 100 mg a softgel, in sunflower oil.' },
];
/** Every screen says whose dashboard it is at the top right, and in a few sentences. */
export const brandWords = { 'Blend Demo': BRAND };
/** Answers every picture address under the invented shop from the site's own files, so nothing is fetched. */
export function servePictures(h) { /* fz.mjs answers these addresses itself now; kept so older recipes still run */ }
/** A product picture's address in the invented shop. fz.mjs answers it from images/alder/ and writes it as that file. */
export const picUrl = slug => 'https://' + DOMAIN + '/img/' + slug + '.svg';
export const picFile = slug => 'images/alder/' + slug + '.svg';
export const LOGO_URL = 'https://' + DOMAIN + '/logo.svg';
/** Stale names the development database still carries, and what the product says today (apps/webapp, engine at main). */
export const TODAY = { 'Boost Energy': 'Energy & Tiredness', 'Healthy Aging': 'Healthy Ageing' };
/**
 * Puts the invented brand's theme into the editor's UNSAVED draft: twelve colours, the logo by its address, a
 * Playfair Display heading. The editor must be open (any screen); it ends on Design, Brand essentials. Nothing is
 * saved: the draft lives in the page until Save draft, which nothing here presses, and the door refuses writes anyway.
 */
export async function applyTheme(page, h, say = console.log) {
  await h.clickText(page, 'Design');
  await h.clickText(page, 'Brand essentials');
  const panel = page.locator('aside').last();
  const hex = panel.locator('input:not([type="number"]):not([type="url"]):not([type="file"]):not([type="range"]):not([type="checkbox"])');
  const n = await hex.count(), idx = [];
  for (let i = 0; i < n; i++) if (/^#[0-9A-Fa-f]{6}$/.test(await hex.nth(i).inputValue())) idx.push(i);
  const want = Object.values(THEME);
  if (idx.length !== want.length) { say('  NOT THEMED: expected ' + want.length + ' colour fields, found ' + idx.length); return false; }
  for (let k = 0; k < want.length; k++) { const f = hex.nth(idx[k]); await f.fill(want[k]); await f.press('Tab'); await page.waitForTimeout(100); }
  await h.clickText(page, 'Or paste a link instead');
  const url = panel.locator('input[type="url"]').first();
  if (await url.count()) { await url.fill(LOGO_URL); await url.press('Tab'); await page.waitForTimeout(900); } else say('  NO LOGO LINK FIELD');
  await h.clickText(page, 'Typography');
  const sels = panel.locator('select');
  if (await sels.count() >= 2) await sels.nth(1).selectOption({ label: 'Playfair Display' }).catch(e => say('  heading font: ' + e.message.split('\n')[0])); else say('  NO HEADING FONT FIELD');
  await page.waitForTimeout(900);
  await h.clickText(page, 'Brand essentials');
  await page.evaluate(() => document.activeElement && document.activeElement.blur());
  return true;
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
  const t = d.createElement('template'); t.innerHTML = html; old.replaceWith(t.content.firstElementChild);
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
