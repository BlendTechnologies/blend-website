// Film 04, the recommend film: the results editor's Wellness plan, for the invented brand Alder & Vale.
//   a  Results, Wellness plan, Style tab: the report as a customer sees it (Classic layout, cards)
//   b  Layout: Essentials picked (the engine's plan as rows, profile, macros and breakdown gone)
//   c  Arrangement: Cards, Product cards: Swipe
//   d  Colours: the page background and its text typed over the quiz's own
//   e  the Text tab: Description turned off in "What the card shows", the panel on to "Always included"
// Every state is a real click in the unsaved draft: nothing is saved and the door refuses writes. What the engine
// computed (which products, tier, goal pills, the why, macros, breakdown, notices) is kept. What belongs to the brand
// is replaced after each state has drawn (brandify): the products' names, descriptions and pictures, from RANGE.
//   - the picture is built exactly as components/wellness-report.tsx builds it when a product has an image:
//     card (about line 3909): <img alt="" data-main-photo class="h-full w-full" loading="lazy"
//     style="object-fit:var(--report-img-fit, contain); padding:var(--report-img-pad, 0px)">, in the place of the
//     <span data-monogram>; row/table thumbnail ProductThumb (about line 2965): <img alt="" class="h-full w-full"
//     style="object-fit:var(--report-img-fit, contain)">, in the place of the monogram span.
//   - founder: "show case 3 products that's enough": the fourth plan product is removed from the DOM (whole list item).
import { RANGE, TODAY, brandWords, applyTheme, picUrl } from '../brand.mjs';

const R = Object.fromEntries(RANGE.map(r => [r.slug, r]));
// Packshots exist in the site's images/alder for two products RANGE (shared, not edited here) does not list yet.
const EXTRA = {
  'birch-and-biotin': { slug: 'birch-and-biotin', name: 'Birch & Biotin', text: 'Biotin with zinc, selenium and silica in vegan capsules. Sixty to a bottle.' },
  'chalk-down': { slug: 'chalk-down', name: 'Chalk Down', text: 'Calcium citrate, 400 mg a tablet. One hundred and twenty to a bottle.' },
};
const P = { ...R, ...EXTRA };
// the development catalogue's product -> the invented one made of the same thing; desc = how its description starts
export const MAP = [
  { dev: 'Vitamin D3', slug: 'first-light', mono: 'D3', desc: 'Regulates calcium and bone health' },
  { dev: 'Magnesium Glycinate', slug: 'slow-river', mono: 'MA', desc: 'Highly bioavailable chelated magnesium' },
  { dev: 'Ashwagandha', slug: 'still-evening', mono: 'AS', desc: 'Gold-standard KSM-66' },
  { dev: 'B-Complex', slug: 'morning-alder', mono: 'BC', desc: 'Complete B-vitamin complex' },
  { dev: 'BCAA 2:1:1', slug: 'trailhead-aminos', mono: 'BC', desc: 'Supplementation reduces creatine kinase' },
  { dev: 'Biotin Complex', slug: 'birch-and-biotin', mono: 'BI', desc: 'High-dose biotin complex' },
  { dev: 'Calcium 400mg', slug: 'chalk-down', mono: 'CA', desc: 'Needed for the maintenance of normal bones' },
].map(m => ({ ...m, name: P[m.slug].name, text: P[m.slug].text, pic: picUrl(m.slug) }));

/** Runs in the report's frame: the fourth product out, the brand's names, descriptions and pictures in. Idempotent. */
export async function brandify(page, h) {
  /* the product's own Essentials sentence carries an em dash; house style has none, so a comma stands in */
  await h.words(page, { ...TODAY, ...brandWords, 'Plan and products only. No macro cards, no breakdown table — the shortest useful report.': 'Plan and products only. No macro cards, no breakdown table, the shortest useful report.' });
  const r = await page.evaluate(MAPJ => {
    const f = document.querySelector('iframe'), d = f && f.contentDocument; if (!d) return 'no report frame';
    const out = [];
    const cards = [...d.querySelectorAll('li')].filter(li => /(sm:w-auto)/.test(li.className));
    // 1) the extra plan product: a plan card that carries the tier badge and the dev name B-Complex
    const bc = [...d.querySelectorAll('li')].filter(li => /B-Complex|Morning Alder/.test(li.textContent) && /Add to cart/.test(li.textContent) && !(li.parentElement && li.parentElement.closest('li') && /Add to cart/.test(li.parentElement.closest('li').textContent) && /B-Complex|Morning Alder/.test(li.parentElement.closest('li').textContent))); bc.forEach(li => li.remove()); out.push('removed ' + bc.length);
    // 2) names, descriptions
    const w = d.createTreeWalker(d.body, NodeFilter.SHOW_TEXT); let n, k = 0, kd = 0;
    while ((n = w.nextNode())) { const t = n.nodeValue.trim(); if (!t) continue;
      for (const m of MAPJ) { if (t === m.dev) { n.nodeValue = n.nodeValue.replace(t, m.name); k++; break; } if (t.startsWith(m.desc)) { n.nodeValue = n.nodeValue.replace(t, m.text); kd++; break; } } }
    out.push('names ' + k + ' descriptions ' + kd);
    // 3) pictures: the monogram becomes the product's image, the way the component builds it
    let pics = 0;
    for (const li of d.querySelectorAll('li')) {
      const m = MAPJ.find(m => li.textContent.includes(m.name)); if (!m) continue;
      const card = li.querySelector('[data-monogram]');
      const thumb = [...li.querySelectorAll('span')].find(s => s.children.length === 0 && /text-quiz-accent\/70/.test(s.className) && s.textContent.trim() === m.mono);
      const img = d.createElement('img'); img.alt = ''; img.src = m.pic; img.className = 'h-full w-full';
      if (card) { img.setAttribute('data-main-photo', ''); img.loading = 'lazy'; img.style.objectFit = 'var(--report-img-fit, contain)'; img.style.padding = 'var(--report-img-pad, 0px)'; card.replaceWith(img); pics++; }
      else if (thumb) { img.style.objectFit = 'var(--report-img-fit, contain)'; thumb.replaceWith(img); pics++; }
    }
    out.push('pictures ' + pics);
    return out.join(', ');
  }, MAP);
  console.log('  brandify: ' + r);
}
const mainGone = ['Vitamin D3', 'Magnesium Glycinate', 'Ashwagandha'];
export const settle = async (page, h) => { await h.wait(4500); await brandify(page, h); await h.wait(1200); await brandify(page, h); };
const markEditor = (cutPanel, cutPv) => async (page, h) => {
  await page.evaluate(([cut, cutPv]) => { document.activeElement && document.activeElement.blur();
    const f = document.querySelector('iframe'); f.setAttribute('data-fz', 'pv'); if (cutPv) f.setAttribute('data-fz-cut', String(cutPv)); else f.removeAttribute('data-fz-cut');
    const a = [...document.querySelectorAll('aside')].pop(); a.scrollTop = Math.round(a.scrollTop); a.setAttribute('data-fz', 'panel'); if (cut) a.setAttribute('data-fz-cut', String(cut)); else a.removeAttribute('data-fz-cut'); }, [cutPanel || 0, cutPv || 0]);
};
const markOpt = (page, text, name) => page.evaluate(([t, n]) => { const a = [...document.querySelectorAll('aside')].pop(); const el = [...a.querySelectorAll('*')].filter(e => e.children.length === 0 && e.textContent.trim().startsWith(t)).pop(); if (!el) return false; const box = el.closest('label, button, [role="radio"]') || el.parentElement.parentElement; box.setAttribute('data-fz', n); return true; }, [text, name]).then(ok => { if (!ok) console.log('  MARK NOT FOUND ' + name); });
const radio = (page, re) => page.locator('label').filter({ hasText: re }).first();

export default {
  name: 'recommend', prefix: 'zw', width: 2000, height: 1125,
  frames: [
    { id: 'a', path: '/dashboard/quiz-builder/editor?tab=content', root: 'body', prepare: async (page, h) => {
        await h.words(page, brandWords);
        console.log('  themed: ' + await applyTheme(page, h));
        await h.words(page, brandWords);
        await h.clickText(page, 'Content'); await h.wait(500);
        await h.clickText(page, 'Results'); await h.wait(400); await h.clickText(page, 'Wellness plan'); await h.wait(8000);
        await h.clickText(page, 'Style'); await h.wait(1200);
        await settle(page, h); await markEditor(1000)(page, h); await markOpt(page, 'Essentials', 'ess');
        console.log('  report: ' + JSON.stringify(await page.evaluate(() => { const d = document.querySelector('iframe').contentDocument, o = { h: d.documentElement.scrollHeight };
          for (const t of ['Your profile', 'Recommended products', 'Retake the quiz', 'Your macros', 'Full breakdown', 'Other products in this range', 'More from this brand', 'Request human review']) { const el = [...d.querySelectorAll('*')].filter(e => e.children.length === 0 && e.textContent.trim() === t).pop(); o[t] = el ? Math.round(el.getBoundingClientRect().top + d.defaultView.scrollY) : null; }
          const dis = [...d.querySelectorAll('*')].filter(e => e.children.length === 0 && /^This is the brand's selection/.test(e.textContent.trim())).pop(); o.disclaimer = dis ? Math.round(dis.getBoundingClientRect().top) : null;
          const li = [...d.querySelectorAll('li')].filter(l => /Add to cart/.test(l.textContent) && !l.querySelector('li')); o.cards = li.map(l => [l.textContent.slice(0, 20), Math.round(l.getBoundingClientRect().top), Math.round(l.getBoundingClientRect().height)]);
          o.sections = [...d.querySelectorAll('h2,h3')].map(e => e.textContent.trim().slice(0, 30) + '@' + Math.round(e.getBoundingClientRect().top)); return o; })));
      } },
    { id: 'b', stay: true, root: 'body', prepare: async (page, h) => {
        await radio(page, /^\s*Essentials/).click().catch(async () => { await h.clickText(page, 'Essentials'); }); await h.wait(1500);
        await settle(page, h); await markEditor(1250)(page, h);
      } },
    { id: 'c', stay: true, root: 'body', prepare: async (page, h) => {
        await page.getByText('A photograph, the reason and a button, in a grid.').first().click(); await h.wait(1500);
        await page.getByText('One row the customer swipes along', { exact: false }).first().click(); await h.wait(1500);
        await settle(page, h); await markEditor(2200, 960)(page, h); await markOpt(page, 'One row the customer swipes', 'swipe');
        console.log('  panel scrollTop ' + await page.evaluate(() => [...document.querySelectorAll('aside')].pop().scrollTop));
      } },
    { id: 'd', stay: true, root: 'body', prepare: async (page, h) => {
        /* Colours: the page's own colours typed over the quiz's (Page background, Background text) */
        const bg = page.getByLabel('Page background hex'), tx = page.getByLabel('Background text hex');
        await bg.fill('#D9E4D5'); await bg.press('Tab'); await h.wait(900);
        await tx.fill('#1E3A2F'); await tx.press('Tab'); await h.wait(900);
        await settle(page, h); await markEditor(2760, 960)(page, h);
        console.log('  panel scrollTop ' + await page.evaluate(() => [...document.querySelectorAll('aside')].pop().scrollTop));
      } },
    { id: 'e', stay: true, root: 'body', prepare: async (page, h) => {
        await h.clickText(page, 'Text'); await h.wait(1500);
        const sw = page.getByRole('switch', { name: 'Description' }); console.log('  description switch: ' + await sw.count());
        await sw.first().click(); await h.wait(1200);
        await settle(page, h);
        await page.evaluate(() => { const a = [...document.querySelectorAll('aside')].pop(); a.scrollTop = 0; });
        await markEditor(0, 960)(page, h);
        console.log('  panel: ' + JSON.stringify(await page.evaluate(() => { const a = [...document.querySelectorAll('aside')].pop(), A = a.getBoundingClientRect(); const o = { scrollH: a.scrollHeight, top: A.top };
          for (const t of ['What the card shows', 'Header', 'Always included', 'Legal disclaimer', 'Description']) { const el = [...a.querySelectorAll('*')].filter(e => e.children.length === 0 && e.textContent.trim() === t).pop(); o[t] = el ? Math.round(el.getBoundingClientRect().top - A.top) : null; } return o; })));
      } },
  ],
};
