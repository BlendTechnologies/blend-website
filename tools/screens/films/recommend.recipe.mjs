// Film 04, the recommend film: the results editor's Wellness plan, for Blend Demo.
//   a  Results, Wellness plan, Style tab: the report as the live demo's customers see it, which is the product's own
//      Demo layout (webapp #1910: every section, the demo's colours, photographs that fill their frame), picked here
//   b  Layout: Essentials picked (the engine's plan as rows, About you, the day at a glance and the nutrients gone)
//   c  Arrangement: Cards, Product cards: Swipe
//   d  Colours: the page background and its text typed over the quiz's own
//   e  the Text tab: Description turned off in "What the card shows", the panel on to "Always included"
// Every state is a real click in the unsaved draft: nothing is saved and the door refuses writes. What the engine
// computed (which products, tier, goal pills, the why, macros, breakdown, notices) is kept. What belongs to the brand
// is put in after each state has drawn (brandify): the development catalogue is plain (no names of its own, no
// pictures), so each product takes the name, the description and the photograph of the demo store's product made of
// the same thing (brand.mjs: RANGE, `dev`).
//   - the picture is built exactly as components/wellness-report.tsx builds it when a product has an image:
//     card: <img alt="" data-main-photo class="h-full w-full" loading="lazy"
//     style="object-fit:var(--report-img-fit, contain); padding:var(--report-img-pad, 0px)">, in the place of the
//     <span data-monogram>; row/table thumbnail ProductThumb: <img alt="" class="h-full w-full"
//     style="object-fit:var(--report-img-fit, contain)">, in the place of the monogram span.
//   - founder: "show case 3 products that's enough": the plan keeps its first three products the demo store also
//     sells, and the others are removed from the DOM (whole list item).
//   - a product the demo store has no equivalent of keeps the development catalogue's name and words, and takes the
//     photograph of its serving form.
import { BRAND, DOMAIN, RANGE, TODAY, LOOK, DEMO_THEME, brandWords, applyTheme, picUrl, demoReportWords, cataloguePages } from '../brand.mjs';

/* The one edit in this film that is not the demo's own: the report can carry colours of its own, and the film shows
   that by setting the page a shade deeper than the quiz and its text to the demo's heading white. Both are typed in
   the unsaved draft like every other edit here. */
const PAGE = { background: '#0E0F10', text: '#FAFAFA' };
/** The development catalogue as its own pages list it (reads only): product name -> its description and serving form. */
let DEV = null;
async function devCatalogue(page, h) {
  const o = {};
  const pages = await cataloguePages(page, h, async () => {
    const got = await page.evaluate(() => [...document.querySelectorAll('main ul.grid > li')].map(li => {
      const d = li.querySelector('p.line-clamp-3');
      /* the serving form is the first words of the card's facts line (CatalogueCardModel.factsLine: "Capsule"), the block under the title row; it was a "Serving form" row until December */
      const facts = li.querySelector('div.flex.items-start.gap-3.pr-9')?.nextElementSibling, fp = facts && facts.querySelector('p');
      return [li.querySelector('p.line-clamp-2')?.textContent || '', ((d && (d.getAttribute('title') || d.textContent)) || '').trim(), fp ? fp.textContent.trim().toLowerCase().split(/[^a-z]/)[0] : ''];
    }));
    for (const [n, text, form] of got) if (n) o[n] = { text, form };
  });
  console.log('  the Catalogue has ' + pages + ' page' + (pages === 1 ? '' : 's'));
  return o;
}
/** The editor's address, reached after the development catalogue has been read (a frame's path may be a function). */
export const editorPath = async (page, h) => {
  DEV = DEV || await devCatalogue(page, h);
  const known = RANGE.filter(r => DEV[r.dev]).length;
  console.log('  development catalogue: ' + Object.keys(DEV).length + ' products read, ' + known + ' of the range\'s ' + RANGE.length + ' found in it');
  if (!known) throw new Error('the development catalogue lists none of the range: nothing could be named');
  return '/dashboard/quiz-builder/editor?tab=content';
};
/** For brandify: every development product, with what it becomes. */
const mapping = () => Object.entries(DEV).map(([dev, d]) => {
  const r = RANGE.find(x => x.dev === dev);
  const code = dev.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return { dev, devText: d.text, name: r ? r.name : dev, text: r ? r.text : null, sold: !!r,
    pic: r ? picUrl(r.slug) : (['capsule', 'tablet', 'softgel', 'scoop', 'sachet'].includes(d.form) ? 'https://' + DOMAIN + '/img/' + d.form + '_' + code + '.jpg' : null) };
});

/** Runs in the report's frame: the plan cut to three, the demo store's names, descriptions and photographs in. Idempotent. */
export async function brandify(page, h) {
  /* the product's own Essentials sentence carries an em dash; house style has none, so a comma stands in */
  /* "More from {brand}" is filled with the brand's display name (lib/report/report-labels.ts); the development brand
     has none, so its report says "this brand" where the live demo's says its name */
  await h.words(page, { ...TODAY, ...brandWords, 'More from this brand': 'More from ' + BRAND, 'Plan and products only. No macro cards, no breakdown table — the shortest useful report.': 'Plan and products only. No macro cards, no breakdown table, the shortest useful report.' });
  const r = await page.evaluate(MAPJ => {
    const f = document.querySelector('iframe'), d = f && f.contentDocument; if (!d) return 'no report frame';
    const out = [];
    const byName = new Map(); for (const m of MAPJ) { byName.set(m.dev, m); byName.set(m.name, m); }
    const leaf = t => [...d.querySelectorAll('h2, h3, p, span, div')].filter(e => e.children.length === 0 && e.textContent.trim() === t).pop();
    /* a product is a list item with a button that sits in no other list item (its pills are list items of their own,
       and its expanded view, a dialog, is inside it) */
    const items = [...d.querySelectorAll('li')].filter(li => /Add to cart|View product/.test(li.textContent) && !li.parentElement.closest('li'));
    const who = li => { const w = d.createTreeWalker(li, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { const m = byName.get(n.nodeValue.trim()); if (m) return m; } return null; };
    // 1) the plan keeps three: the first three the demo store also sells
    const others = [...d.querySelectorAll('h2, h3')].filter(e => /^More from /.test(e.textContent.trim())).pop() || leaf('Other products in this range');
    const plan = items.filter(li => !others || (li.compareDocumentPosition(others) & Node.DOCUMENT_POSITION_FOLLOWING));
    let kept = 0, gone = [];
    for (const li of plan) { const m = who(li); if (m && m.sold && kept < 3) kept++; else { gone.push(m ? m.dev : '?'); li.remove(); } }
    out.push('plan ' + plan.length + ', kept ' + kept + (gone.length ? ', removed ' + gone.join(' + ') : ''));
    // 2) names and descriptions, inside the products' own list items and nowhere else: a nutrient in the breakdown
    //    can carry the very name a development product has ("Iron", "Vitamin C"), and it is not a product. Until
    //    2026-12-02 the whole report was walked, and the breakdown's Iron row read "Core Iron" for half a day.
    let k = 0, kd = 0;
    for (const li of [...d.querySelectorAll('li')].filter(li => /Add to cart|View product/.test(li.textContent) && !li.parentElement.closest('li'))) {
      const w = d.createTreeWalker(li, NodeFilter.SHOW_TEXT); let n;
      while ((n = w.nextNode())) { const t = n.nodeValue.trim(); if (!t) continue;
        const m = MAPJ.find(m => m.dev === t && m.name !== t); if (m) { n.nodeValue = n.nodeValue.replace(t, m.name); k++; continue; }
        const md = MAPJ.find(m => m.text && m.devText && (t === m.devText || (t.length > 24 && m.devText.startsWith(t.replace(/…$/, ''))))); if (md) { n.nodeValue = n.nodeValue.replace(t, md.text); kd++; } }
    }
    out.push('names ' + k + ', descriptions ' + kd);
    // 3) pictures: the monogram becomes the product's photograph, the way the component builds it
    let pics = 0; const plain = [];
    for (const li of [...d.querySelectorAll('li')].filter(li => /Add to cart|View product/.test(li.textContent) && !li.parentElement.closest('li'))) {
      const m = who(li); if (!m) continue;
      if (!m.sold && !plain.includes(m.dev)) plain.push(m.dev);
      if (!m.pic) continue;
      const mk = () => { const img = d.createElement('img'); img.alt = ''; img.src = m.pic; img.className = 'h-full w-full'; return img; };
      /* the card's picture and the one in its expanded view */
      for (const card of li.querySelectorAll('[data-monogram]')) { const img = mk(); img.setAttribute('data-main-photo', ''); img.loading = 'lazy'; img.style.objectFit = 'var(--report-img-fit, contain)'; img.style.padding = 'var(--report-img-pad, 0px)'; card.replaceWith(img); pics++; }
      for (const thumb of [...li.querySelectorAll('span')].filter(s => s.children.length === 0 && /text-quiz-accent\/70/.test(s.className) && /^[A-Z0-9]{1,3}$/.test(s.textContent.trim()))) { const img = mk(); img.style.objectFit = 'var(--report-img-fit, contain)'; thumb.replaceWith(img); pics++; }
    }
    out.push('pictures ' + pics + (plain.length ? ', not in the demo store (development name kept): ' + plain.join(', ') : ''));
    return out.join('; ');
  }, mapping());
  console.log('  brandify: ' + r);
}
/* the last thing done to a preview before it is drawn: the demo store's products, then the demo's own wording of the
   top of its report (brand.mjs, demoReportWords), because the preview redraws whenever the draft changes */
export const settle = async (page, h) => { await h.wait(4500); await brandify(page, h); await h.wait(1200); await brandify(page, h); await demoReportWords(page); };
/**
 * The Demo layout, picked on the Style tab: the arrangement, colours and photograph fit of the live demo's report
 * (webapp lib/report/report-templates.ts, id "demo"; lib/theme/demo-look.ts, DEMO_REPORT_LOOK). One press in the
 * unsaved draft. Says what the tile was and whether it took.
 */
export async function demoLayout(page, h) {
  const tile = page.locator('aside').last().locator('button').filter({ hasText: /^\s*Demo\s*$/ }).first();
  if (!(await tile.count())) return 'NO DEMO LAYOUT TILE';
  const was = await tile.getAttribute('aria-pressed').catch(() => null);
  await tile.click(); await h.wait(1800);
  let said = 'Demo pressed (aria-pressed ' + was + ' to ' + await tile.getAttribute('aria-pressed').catch(() => null) + ')';
  /* The Demo layout brings the demo's own highlight with it, the brown the screens no longer show (brand.mjs,
     ACCENT_FROM; founder, 2026-12-08). The report's Highlights, and its ground's Tint where the layout set one, take
     the accent the quiz has here, typed in the unsaved draft like every other edit. */
  const panel = page.locator('aside').last(), top = await panel.evaluate(a => a.scrollTop);
  for (const name of ['Highlights', 'Tint']) {
    const f = page.locator('aside').last().getByLabel(name + ' hex', { exact: true });
    if (!(await f.count())) { said += '; no ' + name + ' field'; continue; }
    const before = (await f.first().inputValue()).trim();
    if (name === 'Tint' && before.toLowerCase() !== DEMO_THEME.colors.accent.toLowerCase()) { said += '; Tint left at ' + (before || 'none'); continue; }
    await f.first().fill(LOOK.colors.accent); await f.first().press('Tab'); await h.wait(900);
    said += '; ' + name + ' ' + (before || 'none') + ' to ' + (await f.first().inputValue());
  }
  /* typing in a field brings it into view: the panel goes back to where the layouts are */
  await panel.evaluate((a, y) => { a.scrollTop = y; }, top); await h.wait(300);
  return said;
}
/* The panel is cut just below what it shows (a film that never scrolls a panel leaves the rest of it out); `whole`
   keeps all of it, for the frame the film scrolls through. The cut is measured, because the panel grows whenever
   the product gives it a control: a number typed here on 1 December cut the Colours frame's lower swatches off the
   day the Background group and the Demo layout arrived above them. */
const markEditor = (whole, cutPv) => async (page, h) => {
  await page.evaluate(([whole, cutPv]) => { document.activeElement && document.activeElement.blur();
    const f = document.querySelector('iframe'); f.setAttribute('data-fz', 'pv'); if (cutPv) f.setAttribute('data-fz-cut', String(cutPv)); else f.removeAttribute('data-fz-cut');
    const a = [...document.querySelectorAll('aside')].pop(); a.scrollTop = Math.round(a.scrollTop); a.setAttribute('data-fz', 'panel');
    if (whole) a.removeAttribute('data-fz-cut'); else a.setAttribute('data-fz-cut', String(Math.ceil(a.scrollTop + a.clientHeight) + 20)); }, [!!whole, cutPv || 0]);
};
const markOpt = (page, text, name) => page.evaluate(([t, n]) => { const a = [...document.querySelectorAll('aside')].pop(); const el = [...a.querySelectorAll('*')].filter(e => e.children.length === 0 && e.textContent.trim().startsWith(t)).pop(); if (!el) return false; const box = el.closest('label, button, [role="radio"]') || el.parentElement.parentElement; box.setAttribute('data-fz', n); return true; }, [text, name]).then(ok => { if (!ok) console.log('  MARK NOT FOUND ' + name); });
const radio = (page, re) => page.locator('label').filter({ hasText: re }).first();

export default {
  name: 'recommend', prefix: 'zw', width: 2000, height: 1125,
  frames: [
    { id: 'a', path: editorPath, root: 'body', prepare: async (page, h) => {
        await h.words(page, brandWords);
        console.log('  themed: ' + await applyTheme(page, h));
        await h.words(page, brandWords);
        await h.clickText(page, 'Content'); await h.wait(500);
        await h.clickText(page, 'Results'); await h.wait(400); await h.clickText(page, 'Wellness plan'); await h.wait(8000);
        await h.clickText(page, 'Style'); await h.wait(1200);
        console.log('  layout: ' + await demoLayout(page, h));
        await settle(page, h); await markEditor()(page, h); await markOpt(page, 'Essentials', 'ess');
        console.log('  report: ' + JSON.stringify(await page.evaluate(() => { const d = document.querySelector('iframe').contentDocument, o = { h: d.documentElement.scrollHeight };
          for (const t of ['About you', 'What you want to work on', 'Your wellness score', 'Your plan', 'Retake the quiz', 'Your day at a glance', 'Nutrients to focus on', 'More from Blend Demo', 'Request human review']) { const el = [...d.querySelectorAll('*')].filter(e => e.children.length === 0 && e.textContent.trim() === t).pop(); o[t] = el ? Math.round(el.getBoundingClientRect().top + d.defaultView.scrollY) : null; }
          const dis = [...d.querySelectorAll('*')].filter(e => e.children.length === 0 && /^This is the brand's selection/.test(e.textContent.trim())).pop(); o.disclaimer = dis ? Math.round(dis.getBoundingClientRect().top) : null;
          const li = [...d.querySelectorAll('li')].filter(l => /Add to cart/.test(l.textContent) && !l.querySelector('li')); o.cards = li.map(l => [l.textContent.slice(0, 20), Math.round(l.getBoundingClientRect().top), Math.round(l.getBoundingClientRect().height)]);
          o.sections = [...d.querySelectorAll('h2,h3')].map(e => e.textContent.trim().slice(0, 30) + '@' + Math.round(e.getBoundingClientRect().top)); return o; })));
      } },
    { id: 'b', stay: true, root: 'body', prepare: async (page, h) => {
        await radio(page, /^\s*Essentials/).click().catch(async () => { await h.clickText(page, 'Essentials'); }); await h.wait(1500);
        await settle(page, h); await markEditor()(page, h);
      } },
    { id: 'c', stay: true, root: 'body', prepare: async (page, h) => {
        await page.getByText('A photograph, the reason and a button, in a grid.').first().click(); await h.wait(1500);
        await page.getByText('One row the customer swipes along', { exact: false }).first().click(); await h.wait(1500);
        await settle(page, h); await markEditor(false, 960)(page, h); await markOpt(page, 'One row the customer swipes', 'swipe');
        console.log('  panel scrollTop ' + await page.evaluate(() => [...document.querySelectorAll('aside')].pop().scrollTop));
      } },
    { id: 'd', stay: true, root: 'body', prepare: async (page, h) => {
        /* Colours: the page's own colours typed over the quiz's (Page background, Background text) */
        const bg = page.getByLabel('Page background hex'), tx = page.getByLabel('Background text hex');
        console.log('  the report\'s page colours were: ' + await bg.inputValue() + ' and ' + await tx.inputValue());
        await bg.fill(PAGE.background); await bg.press('Tab'); await h.wait(900);
        await tx.fill(PAGE.text); await tx.press('Tab'); await h.wait(900);
        await settle(page, h); await markEditor(false, 960)(page, h);
        console.log('  panel scrollTop ' + await page.evaluate(() => [...document.querySelectorAll('aside')].pop().scrollTop));
      } },
    { id: 'e', stay: true, root: 'body', prepare: async (page, h) => {
        await h.clickText(page, 'Text'); await h.wait(1500);
        const sw = page.getByRole('switch', { name: 'Description' }); console.log('  description switch: ' + await sw.count());
        await sw.first().click(); await h.wait(1200);
        await settle(page, h);
        await page.evaluate(() => { const a = [...document.querySelectorAll('aside')].pop(); a.scrollTop = 0; });
        await markEditor(true, 960)(page, h);
        console.log('  panel: ' + JSON.stringify(await page.evaluate(() => { const a = [...document.querySelectorAll('aside')].pop(), A = a.getBoundingClientRect(); const o = { scrollH: a.scrollHeight, top: A.top };
          for (const t of ['What the card shows', 'Header', 'Always included', 'Legal disclaimer', 'Description']) { const el = [...a.querySelectorAll('*')].filter(e => e.children.length === 0 && e.textContent.trim() === t).pop(); o[t] = el ? Math.round(el.getBoundingClientRect().top - A.top) : null; } return o; })));
      } },
  ],
};
