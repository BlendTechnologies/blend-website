// Film 01, the catalogue: the states of the product's Catalogue the film moves through, for Blend Demo and its
// own products (brand.mjs).
//   a  the Catalogue with nothing in it and no store connected
//   b  the store connected by its address, 51 products imported, six of them in view, the page menu open
//   c  Add product, filled in for one product and matched
//   e  Import from a file, with a CSV chosen
// States that would need a write are composed from the page's own parts, with the classes the source gives them
// (apps/webapp/app/dashboard/catalogue/page.tsx, components/ui/status.tsx, empty-state.tsx, product-thumbnail.tsx).
import { DOMAIN, TODAY, brandWords, picUrl, picFile, product } from '../brand.mjs';

const SIX = ['core-pure-vitamin-d3', 'core-vitamin-b-complex', 'peak-instant-bcaa', 'renew-daily-marine-collagen', 'calm-l-theanine', 'core-daily-omega-3'].map(product);
const ONE = product('calm-magnesium-glycinate');

export default {
  name: 'catalogue', prefix: 'zc', width: 2000, height: 1125,
  frames: [
    { id: 'a', path: '/dashboard/catalogue?q=zzzzqq', root: 'body', prepare: async (page, h) => {
        await h.words(page, brandWords);
        const ok = await page.evaluate(([shop]) => {
          const main = document.querySelector('main'), body = main.children[1], [store, engine] = body.children;
          main.querySelector('input[name="q"]').value = '';
          main.querySelector('p.tabular-nums')?.remove();
          [...main.querySelectorAll('section')].forEach(s => { if (/Match my catalogue/.test(s.textContent)) s.remove(); });
          /* EmptyState message={c.empty} action={{ label: c.generic.heading }} */
          const es = [...main.querySelectorAll('div')].find(d => /border-dashed/.test(d.className)); if (!es) return 'no empty state';
          es.querySelector('p').textContent = 'No products yet. Add one manually, or connect and sync your store above.';
          const add = main.querySelector('header a[href="/dashboard/catalogue/new"]').cloneNode(true); add.textContent = "Add from Blend's catalogue"; es.appendChild(add);
          /* the engine has had nothing yet: engineTone neutral, c.storeConnection.engineNeverStatus and
             engineNeverSyncedHint (components/dashboard/catalogue/engine-bar.tsx), no Sync now button (showSyncNow:
             nothing to sync), the menu stays */
          const dot = engine.querySelector('span.rounded-full'); dot.className = dot.className.replace('bg-attn', 'bg-app-muted');
          engine.querySelector('span.truncate').textContent = 'Not synced';
          engine.querySelector('p').textContent = 'Sync to enable recommendations';
          engine.querySelector('form')?.remove();
          /* an empty catalogue has no count and no "missing information" lines (CatalogueCountLines) */
          [...main.querySelectorAll('p')].filter(p => /^\d+ products? (have|has) no /.test(p.textContent.trim())).forEach(p => p.remove());
          const inp = main.querySelector('#shopify-public-shop'); inp.value = shop; inp.setAttribute('data-fz-ph', inp.getAttribute('placeholder') || '');
          store.setAttribute('data-fz', 'store'); inp.setAttribute('data-fz', 'shop');
          [...store.querySelectorAll('button')].find(b => b.textContent.trim() === 'Connect').setAttribute('data-fz', 'connect');
          return 'ok';
        }, [DOMAIN]);
        if (ok !== 'ok') console.log('  FRAME a: ' + ok);
      } },
    { id: 'b', path: '/dashboard/catalogue?notice=shopify_public_connected&imported=1&added=51&updated=0', root: 'body', prepare: async (page, h) => {
        await h.words(page, brandWords);
        const ok = await page.evaluate(([shop, six]) => {
          const main = document.querySelector('main'), body = main.children[1], [store, engine] = body.children;
          /* the store, connected by its address (page.tsx, the first bar): ConnectionName tone ok,
             c.shopify.publicConnect.connectedHeading, "Synced <when> · <shop>" as the hint, then the button that
             imports again (c.shopify.importProducts) and the bar's menu. The time is the machine's clock in the
             product's own LocalTimestamp form, as the import would have stamped it. */
          const dot = store.querySelector('span.rounded-full'); dot.className = dot.className.replace('bg-app-muted', 'bg-app-success');
          store.querySelector('span.text-base.font-semibold').textContent = 'Shopify connected';
          const when = new Date(), part = o => new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', hour12: false, ...o }).format(when);
          const stamp = part({ day: 'numeric' }) + ' ' + part({ month: 'short' }) + ', ' + part({ hour: '2-digit', minute: '2-digit' });
          const hint = store.querySelector('p'), tm = engine.querySelector('time').cloneNode(true); tm.textContent = stamp; tm.removeAttribute('datetime');
          hint.replaceChildren('Synced ', tm, ' \u00b7 ' + shop);
          const act = store.querySelector('form').parentElement; store.querySelector('form').remove();
          /* what the engine bar does with an import it has not sent yet (showSyncNow: never synced, products waiting): the
             title and hint of engineNeverStatus / engineNeverSyncedHint, the button publishCatalogue ("Sync catalogue") */
          const edot = engine.querySelector('span.rounded-full'); edot.className = edot.className.replace('bg-attn', 'bg-app-muted');
          engine.querySelector('span.truncate').textContent = 'Not synced';
          engine.querySelector('p').textContent = 'Sync to enable recommendations';
          engine.querySelector('form button').textContent = 'Sync catalogue';
          const imp = engine.querySelector('form').cloneNode(true); imp.querySelector('button').textContent = 'Update from Shopify'; act.appendChild(imp);
          const menu2 = engine.querySelector('div.relative.shrink-0').cloneNode(true); menu2.querySelector('button').setAttribute('aria-label', 'Shopify options'); act.appendChild(menu2);
          const ai = [...main.querySelectorAll('section')].find(s => /Match my catalogue/.test(s.textContent));
          [...ai.querySelectorAll('span')].find(s => /^Check \d+ products$/.test(s.textContent.trim())).textContent = 'Check 51 products';
          const count = main.querySelector('p.tabular-nums'); count.textContent = '51 products';
          /* the line under the count is about the products the import has not read yet: nothing of it is known here, so it is left out */
          [...main.querySelectorAll('p')].filter(p => /^\d+ products? (have|has) no /.test(p.textContent.trim())).forEach(p => p.remove());
          /* six products as an import leaves them: not matched yet, so no tags */
          const ul = main.querySelector('ul.grid'), lis = [...ul.children];
          const tpl = lis.find(li => /Needs review/.test(li.textContent) && /Mark as other/.test(li.textContent)), real = lis.find(li => /Product URL/.test(li.textContent) && /Description/.test(li.textContent));
          if (!tpl || !real) return 'no card to build from';
          const chip = real.querySelector('div.mt-1 > span'), desc = [...real.querySelectorAll('div.flex.flex-col.gap-1')].find(d => /^Description/.test(d.textContent.trim()) && d.querySelector('p')), link = [...real.querySelectorAll('a')].find(a => a.textContent.trim() === 'Product URL');
          if (!chip || !desc || !link) return 'a real card lacks a part: ' + [!!chip, !!desc, !!link];
          const made = six.map((p, i) => {
            const li = tpl.cloneNode(true);
            const th = li.querySelector('div.flex.min-w-0.flex-1.items-start.gap-3 > span'), img = document.createElement('img');
            /* ProductThumbnail with a picture: the tile's own shape, border-app-line, object-cover */
            img.className = 'shrink-0 border text-app-body border-app-line object-cover'; img.setAttribute('style', th.getAttribute('style')); img.src = p.pic; img.alt = ''; img.setAttribute('data-fz-src', p.file); th.replaceWith(img);
            const name = li.querySelector('p.line-clamp-2'); name.textContent = p.name; name.removeAttribute('title'); li.setAttribute('aria-label', 'View details for ' + p.name); li.querySelector('button[aria-label^="Actions for"]')?.setAttribute('aria-label', 'Actions for ' + p.name);
            const price = document.createElement('span'); price.className = 'shrink-0 text-app-small tabular-nums leading-5 text-app-muted'; price.textContent = p.price; name.after(price);
            const c2 = chip.cloneNode(true); c2.textContent = p.category; li.querySelector('div.mt-1').appendChild(c2);
            const inner = li.querySelector('div.overflow-y-auto');
            const d2 = desc.cloneNode(true); const dp = d2.querySelector('p'); dp.textContent = p.text; dp.removeAttribute('title'); inner.appendChild(d2);
            const l2 = link.cloneNode(true); l2.setAttribute('href', '#'); inner.appendChild(l2);
            li.setAttribute('data-fz', 'card' + (i + 1));
            return li;
          });
          ul.replaceChildren(...made);
          main.querySelector('nav.flex.flex-wrap')?.remove();
          store.setAttribute('data-fz', 'store'); engine.setAttribute('data-fz', 'engine'); ai.setAttribute('data-fz', 'ai'); count.setAttribute('data-fz', 'count'); ul.setAttribute('data-fz', 'grid');
          const bans = [...body.children].filter(d => /bg-app-success-surface/.test(d.className)); bans.forEach((b, i) => b.setAttribute('data-fz', 'ban' + (i + 1)));
          /* everything under the two confirmations moves as one, so the film can close the gap they leave */
          const below = document.createElement('div'); below.style.display = 'contents'; below.setAttribute('data-fz', 'below');
          const rest = []; for (let e = bans[bans.length - 1].nextElementSibling; e; e = e.nextElementSibling) rest.push(e);
          bans[bans.length - 1].after(below); rest.forEach(e => below.appendChild(e));
          main.querySelector('header a[href="/dashboard/catalogue/new"]').setAttribute('data-fz', 'add');
          main.querySelector('header button').setAttribute('data-fz', 'more');
          return bans.length === 2 ? 'ok' : 'banners: ' + bans.length;
        }, [DOMAIN, SIX.map(p => ({ ...p, pic: picUrl(p.slug), file: picFile(p.slug) }))]);
        if (ok !== 'ok') console.log('  FRAME b: ' + ok);
        await page.waitForLoadState('networkidle').catch(() => {});
        /* the page menu, open; the film leaves Delete all out of it, as it always has */
        await page.locator('main header button[data-fz="more"]').click(); await h.wait(500);
        const menu = await page.evaluate(() => {
          const btn = document.querySelector('main header button[data-fz="more"]'), wrap = btn.parentElement;
          const list = [...wrap.children].find(e => e !== btn); if (!list) return 'the menu did not open';
          [...list.querySelectorAll('button, a')].forEach(i => { if (/^Delete all$/.test(i.textContent.trim())) (i.closest('form') || i).remove(); if (/^Import from a file$/.test(i.textContent.trim())) i.setAttribute('data-fz', 'menu-import'); });
          list.setAttribute('data-fz', 'menu'); return 'ok ' + list.textContent.trim().replace(/\s+/g, ' ');
        });
        console.log('  page menu: ' + menu);
      } },
    { id: 'c', path: '/dashboard/catalogue/new', root: 'body', cutY: 1500, prepare: async (page, h) => {
        await h.words(page, brandWords);
        await page.locator('input[name="displayName"]').fill(ONE.name);
        await page.locator('input[name="productUrl"]').fill('https://' + DOMAIN + '/products/' + ONE.slug);
        await page.locator('input[name="imageUrl"]').fill(picUrl(ONE.slug));
        await page.locator('textarea[name="description"]').fill(ONE.text);
        const sel = page.locator('select[name="productMatch"]'); const opts = await sel.locator('option').allTextContents();
        const pick = opts.find(o => /^Magnesium Glycinate/.test(o)) || opts.find(o => /^Magnesium/.test(o));
        console.log('  matched to: ' + pick);
        await sel.selectOption({ label: pick }); await h.wait(1500);
        /* the note a match leaves names a goal inside a sentence, so h.words (whole text nodes) cannot reach it: the
           development database's stale goal names, as the product says them today (TODAY in brand.mjs) */
        await page.evaluate(map => { const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) for (const [k, v] of Object.entries(map)) if (n.nodeValue.includes(k)) n.nodeValue = n.nodeValue.split(k).join(v); }, TODAY);
        await page.evaluate(file => { document.activeElement && document.activeElement.blur(); window.scrollTo(0, 0);
          const q = s => document.querySelector(s);
          q('input[name="displayName"]').setAttribute('data-fz', 'name'); q('input[name="displayName"]').setAttribute('data-fz-ph', '');
          q('select[name="productMatch"]').setAttribute('data-fz', 'match'); q('select[name="productMatch"]').setAttribute('data-fz-ph', 'No match');
          const save = [...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Save'); save.setAttribute('data-fz', 'save');
          const img = document.querySelector('main img'); if (img) img.setAttribute('data-fz-src', file);
          /* what a match fills in arrives when the match is picked: named so the film can hold it back until then */
          const leaf = [...document.querySelectorAll('main p, main div, main span')].filter(e => /^Filled in from/.test(e.textContent.trim())).pop();
          let note = leaf; while (note && note.parentElement && note.parentElement.children.length === 1) note = note.parentElement;
          if (!note) return 'no filled-in note';
          const wrap = document.createElement('div'); wrap.style.display = 'contents'; wrap.setAttribute('data-fz', 'filled');
          const sibs = []; for (let e = note; e; e = e.nextElementSibling) sibs.push(e);
          note.before(wrap); sibs.forEach(e => wrap.appendChild(e));
          const more = [...document.querySelectorAll('main button')].find(b => /Add ingredient/.test(b.textContent)); if (more) more.setAttribute('data-fz', 'more');
          const h2 = t => [...document.querySelectorAll('main h2, main summary')].find(e => e.textContent.trim().startsWith(t));
          const card = e => e && e.closest('.rounded-md, details');
          card(h2('Basics'))?.setAttribute('data-fz', 'basics'); card(h2('Matching'))?.setAttribute('data-fz', 'matching');
          return 'ok ' + sibs.length + ' filled-in blocks';
        }, picFile(ONE.slug)).then(r => console.log('  frame c: ' + r));
      } },
    { id: 'e', path: '/dashboard/catalogue/import', root: 'body', prepare: async (page, h) => {
        await h.words(page, brandWords);
        await page.locator('input[type="file"]').setInputFiles({ name: 'blend-demo-products.csv', mimeType: 'text/csv', buffer: Buffer.from('Product name\n' + ONE.name + '\n') });
        await page.evaluate(() => { document.querySelector('input[type="file"]').setAttribute('data-fz', 'file'); [...document.querySelectorAll('button')].find(b => /Upload and preview/.test(b.textContent)).setAttribute('data-fz', 'upload'); });
      } },
  ],
};
