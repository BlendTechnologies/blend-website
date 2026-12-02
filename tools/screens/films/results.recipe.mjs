// Tour screen 02 on the home page: the results builder. One state of the product's editor, Results, Wellness plan,
// on its Text tab, for Blend Demo: the same sample customer's plan the Recommend film shows, in the same Demo layout
// (recommend.recipe.mjs: demoLayout) and with the same three products (brandify). The tour scrolls the report inside its frame and its floating cards
// grow out of named parts of this screen:
//   row-sections  the "About you" row of "What the report shows"          (card: Report sections)
//   row-card      the "Why we recommend it" row of "What the card shows"  (card: What the card shows)
//   addbtn        the first product's button in the report                (card: Product button)
//   styletab      the panel's Style tab                                   (card: Colours)
//   rptop         the top of the report                                   (card: Layout)
// and the report stops at rptop, products, addbtn, macros, breakdown as the cards come in (macros is "Your day at a
// glance" and breakdown "Nutrients to focus on": the Demo layout sets the two side by side, so they are one stop).
import { brandWords, applyTheme } from '../brand.mjs';
import { settle, editorPath, demoLayout } from './recommend.recipe.mjs';

export default {
  name: 'results', prefix: 'zr', width: 2000, height: 1125,
  frames: [
    { id: 's', path: editorPath, root: 'body', prepare: async (page, h) => {
        await h.words(page, brandWords);
        console.log('  themed: ' + await applyTheme(page, h));
        await h.words(page, brandWords);
        await h.clickText(page, 'Content'); await h.wait(500);
        await h.clickText(page, 'Results'); await h.wait(400); await h.clickText(page, 'Wellness plan'); await h.wait(8000);
        await h.clickText(page, 'Style'); await h.wait(1200);
        console.log('  layout: ' + await demoLayout(page, h));
        await h.clickText(page, 'Text'); await h.wait(900);
        await settle(page, h);
        const r = await page.evaluate(() => {
          document.activeElement && document.activeElement.blur();
          const f = document.querySelector('iframe'), d = f && f.contentDocument; if (!d) return 'no report frame';
          const leaf = (root, t) => [...root.querySelectorAll('*')].filter(e => e.children.length === 0 && e.textContent.trim() === t).pop();
          const a = [...document.querySelectorAll('aside')].pop(); a.scrollTop = 0; a.setAttribute('data-fz', 'panel'); a.setAttribute('data-fz-cut', '1080');
          const row = t => { let el = leaf(a, t); if (!el) return null; while (el.parentElement && el.parentElement !== a && el.getBoundingClientRect().width < 260) el = el.parentElement; return el; };
          const miss = [];
          const set = (el, name) => { if (el) el.setAttribute('data-fz', name); else miss.push(name); };
          set(row('About you'), 'row-sections'); set(row('Why we recommend it'), 'row-card');
          set([...a.querySelectorAll('button, [role="tab"]')].find(b => b.textContent.trim() === 'Style'), 'styletab');
          f.setAttribute('data-fz', 'pv');
          const h1 = d.querySelector('h1'); set(h1 && (h1.closest('section') || h1.parentElement), 'rptop');
          set(leaf(d, 'Your plan'), 'products');
          set([...d.querySelectorAll('button, a')].find(b => b.textContent.trim() === 'Add to cart'), 'addbtn');
          set(leaf(d, 'Your day at a glance'), 'macros');
          const bd = leaf(d, 'Nutrients to focus on'); set(bd, 'breakdown');
          const se = d.scrollingElement || d.documentElement; se.scrollTop = 0;
          if (bd) f.setAttribute('data-fz-cut', String(Math.round(bd.getBoundingClientRect().top + se.scrollTop + 980)));
          return miss.length ? 'MISSING: ' + miss.join(', ') : 'ok, report ' + se.scrollHeight + 'px, cut at ' + f.getAttribute('data-fz-cut');
        });
        console.log('  marks: ' + r);
      } },
  ],
};
