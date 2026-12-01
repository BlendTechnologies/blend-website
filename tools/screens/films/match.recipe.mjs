// Film 02, Match: the states of Blend AI's "Match my catalogue" the film moves through, for the invented brand.
//   a  the Catalogue: store connected by its address, 51 products, every one needing review, Blend AI's band
//   b  Blend AI's window opened with a real click over the dimmed page: the Scan button
//   c  the scan running (composed)
//   d  the matches arrived, the ready ones ticked (composed)
//      (everything ticked, Apply 51: the same frame as d, the film reveals the ticks and runs the count)
//   g  the applied summary (composed)
//   h  the Catalogue again: the cards turned Matched, taken from real matched cards and renamed
//   i  a combined product's Edit page: "A compound", a second ingredient added with real clicks (nothing saved)
//   k  /dashboard/catalogue?synced=51: the real confirmation, the engine card as the page draws it once synced
//
// The scan and Apply are server actions, which the door refuses, so c to g are composed from
// apps/webapp/components/dashboard/catalogue/match-assistant.tsx and components/dashboard/ai-generating.tsx, inside
// the real open window, with the classes and wording those files give each state. Source lines are quoted where used.
import { BRAND, DOMAIN, RANGE, TODAY, brandWords, picUrl, picFile } from '../brand.mjs';

const R = s => RANGE.find(r => r.slug === s);
/* the six cards the film shows, in the order the Catalogue lists them: products matched to ONE reference (or the real
   compound), each turning into the real matched card of that same reference, so its goals, sub-goals and "Not suitable
   for" tags are the engine's own. The combined products (Clear Canopy and the others) are in the window's list only. */
const SIX = [
  { ...R('still-evening'), real: 'Ashwagandha', form: 'Capsule' },
  { ...R('morning-alder'), real: 'B-Complex', form: 'Tablet' },
  { ...R('trailhead-aminos'), real: 'BCAA 2:1:1', form: 'Scoop' },
  { ...R('ember-q10'), real: 'Coenzyme Q10', form: 'Softgel' },
  { ...R('night-shift'), real: 'Casein Protein' },
  { ...R('riverbed'), real: 'Electrolyte Complex' },
].map(p => ({ ...p, pic: picUrl(p.slug), file: picFile(p.slug) }));
/* who proposed each card's match in the window below (ROWS), which is what its card says afterwards */
const PROPOSER = { 'Ember Q10': 'det', 'Morning Alder': 'ai', 'Night Shift Protein': 'ai', 'Still Evening': 'ai', 'Trailhead Aminos': 'ai', 'Riverbed Electrolytes': 'ai' };
SIX.forEach(p => { p.src = PROPOSER[p.name]; });
/** The edit address of the development catalogue's Electrolyte Complex product, which is already a compound: read from
 *  its card's menu at run time, so no development id is written down here. */
const editPath = async (page, h) => {
  await page.goto(h.base + '/dashboard/catalogue?q=Electrolyte', { waitUntil: 'networkidle' }); await h.wait(800);
  await page.locator('main ul.grid li button[aria-label^="Actions for"]').first().click(); await h.wait(500);
  const href = await page.evaluate(() => { const a = [...document.querySelectorAll('main ul.grid li a')].find(a => /\/dashboard\/catalogue\/[0-9a-f-]{36}\/edit$/.test(a.getAttribute('href') || '')); return a ? a.getAttribute('href') : null; });
  if (!href) throw new Error('the Electrolyte Complex card has no Edit address');
  return href;
};

/* One row of the proposals list. match-assistant.tsx 1233-1457. `multi` rows carry the "Recorded as N ingredients" box. */
const ROWS = [
  { name: 'Ember Q10', master: 'Coenzyme Q10', tier: 'ok', pct: 100, src: 'det', tick: true },
  { name: 'Deep Water Omega', master: 'Omega-3 (Algae Oil, Vegan)', tier: 'ok', pct: 95, src: 'ai', tick: true, why: 'Algae oil with DHA and EPA, no fish, matches the vegan algae reference.' },
  { name: 'Morning Alder', master: 'B-Complex', tier: 'ok', pct: 95, src: 'ai', tick: true, why: 'All eight B vitamins in one tablet match the B-Complex reference as a single compound.' },
  { name: 'Night Shift Protein', master: 'Casein Protein', tier: 'ok', pct: 95, src: 'ai', tick: true, why: 'Micellar casein matches the Casein Protein reference exactly.' },
  { name: 'Still Evening', master: 'Ashwagandha KSM-66', tier: 'ok', pct: 95, src: 'ai', tick: true, why: 'Explicitly KSM-66 standardised ashwagandha root extract, the most specific reference.' },
  { name: 'Trailhead Aminos', master: 'BCAA 2:1:1', tier: 'ok', pct: 95, src: 'ai', tick: true, why: 'Leucine, isoleucine and valine in a 2:1:1 ratio match the reference.' },
  { name: 'Clear Canopy', parts: ['L-Theanine', 'Caffeine'], tier: 'look', pct: 80, src: 'ai', why: 'L-theanine is the headline active; the label also states caffeine from green tea.' },
  { name: 'First Light D3', parts: ['Vitamin D3', 'Vitamin K2'], tier: 'look', pct: 80, src: 'ai', why: 'Cholecalciferol with vitamin K2 as MK-7, both stated on the label.' },
  { name: 'Heartwood Collagen', parts: ['Marine Collagen', 'Vitamin C'], tier: 'look', pct: 80, src: 'ai', why: 'Hydrolysed marine collagen, with vitamin C stated as included.' },
  { name: 'Riverbed Electrolytes', master: 'Electrolyte Complex', parts: ['Electrolyte Complex', 'Sodium', 'Potassium', 'Magnesium'], found: ['Sodium', 'Potassium', 'Magnesium'], tier: 'look', pct: 80, src: 'ai', why: 'A sodium, potassium and magnesium drink mix, each named on the label.' },
  { name: 'Slow River Magnesium', parts: ['Magnesium', 'L-Theanine'], tier: 'look', pct: 80, src: 'ai', why: 'Chelated magnesium is the headline active, with L-theanine alongside.' },
];
const sentence = n => n.length === 1 ? n[0] : n.slice(0, -1).join(', ') + ' and ' + n[n.length - 1]; // namesSentence, lib/catalogue/assistant-multi-match.ts 158
const rowHtml = (r, ticked) => {
  const composed = r.parts || [];
  const tier = r.tier === 'ok' ? ['text-app-success', 'bg-app-success', 'Strong'] : ['text-app-warning', 'bg-app-warning', 'Worth a look'];
  const head = composed.length > 1 ? (composed.length <= 3 ? composed.join(' + ') : 'Recorded as ' + composed.length + ' ingredients') : r.master;
  const extra = composed.length - 1;
  const box = composed.length > 1
    ? '<span class="flex flex-col gap-0.5 rounded-sm border p-2 text-app-small border-app-line bg-app-panel"><span class="font-semibold text-app-ink">Recorded as ' + composed.length + ' ingredients</span><span class="text-app-muted">We recognised ' + sentence(r.found || composed) + ' in this product. ' + (extra === 1 ? 'Accepting this records both, as one product made of two ingredients.' : 'Accepting this records all ' + composed.length + ', as one product made of ' + composed.length + ' ingredients.') + '</span></span>'
    : '';
  return '<li class="flex items-start gap-3 p-3"><input type="checkbox" class="mt-1 h-4 w-4 shrink-0" aria-label="' + r.name + '"' + (ticked ? ' checked' : '') + '><span class="flex min-w-0 flex-1 flex-col gap-0.5">'
    + '<span class="flex flex-wrap items-baseline gap-x-2 text-app-body text-app-ink"><span class="font-medium">' + r.name + '</span><span class="text-app-muted">→</span><span>' + head + '</span></span>'
    + '<span class="flex flex-wrap items-center gap-2 text-app-small"><span class="flex items-center gap-1.5 ' + tier[0] + '"><span aria-hidden="true" class="h-2 w-2 rounded-full ' + tier[1] + '"></span>' + tier[2] + ' · ' + r.pct + '%</span><span class="text-app-muted">' + (r.src === 'ai' ? 'Blend AI chose this' : 'Exact scorer') + '</span></span>'
    + (r.why ? '<span class="text-app-small italic text-app-muted">' + r.why + '</span>' : '') + box + '</span></li>';
};

/* the catalogue page as an import leaves it (or, matched, as Apply leaves it); r-catalogue.mjs frame b is the pattern */
async function compose(page, mode, real) {
  const ok = await page.evaluate(([mode, shop, six, real, today]) => {
    const main = document.querySelector('main'), body = main.children[1], [store, engine] = body.children;
    /* the store, connected by its address: tone success, c.shopify.publicConnect.connectedHeading */
    const dot = store.querySelector('span.rounded-full'); dot.className = dot.className.replace('bg-app-muted', 'bg-ok');
    store.querySelector('span.truncate').textContent = 'Connected by store address';
    store.querySelector('p').textContent = shop + ' · imported 1 Dec 11:13';
    const act = store.querySelector('form').parentElement; store.querySelector('form').remove();
    const imp = engine.querySelector('form').cloneNode(true); imp.querySelector('button').textContent = 'Import products'; act.appendChild(imp);
    act.appendChild(engine.querySelector('div.relative.shrink-0').cloneNode(true));
    const ai = [...main.querySelectorAll('section')].find(s => /Match my catalogue/.test(s.textContent));
    const count = main.querySelector('p.tabular-nums'); count.textContent = '51 products';
    const ul = main.querySelector('ul.grid'), lis = [...ul.children];
    const tpl = lis.find(li => /Needs review/.test(li.textContent) && /Mark as other/.test(li.textContent));
    const real0 = lis.find(li => /Product URL/.test(li.textContent) && /Description:/.test(li.textContent));
    if (!tpl || !real0) return 'no card to build from';
    const th = (li, p) => { const t = li.querySelector('span.rounded-lg'), img = document.createElement('img'); img.className = 'shrink-0 rounded-lg border border-app-line object-cover h-12 w-12'; img.src = p.pic; img.alt = ''; img.setAttribute('data-fz-src', p.file); t.replaceWith(img); };
    const nm = (li, p) => { const name = li.querySelector('p.line-clamp-2'); name.textContent = p.name; name.removeAttribute('title'); const price = document.createElement('span'); price.className = 'shrink-0 text-app-small tabular-nums text-app-muted'; price.textContent = p.price; name.after(price); };
    let made;
    if (mode === 'unmatched') {
      /* six products as an import leaves them: not matched yet, so no tags */
      const chip = real0.querySelector('div.mt-1 > span'), desc = [...real0.querySelectorAll('div.flex.flex-col.gap-1')].find(d => /^Description:/.test(d.textContent.trim())), link = [...real0.querySelectorAll('a')].find(a => a.textContent.trim() === 'Product URL');
      made = six.map((p, i) => {
        const li = tpl.cloneNode(true); th(li, p); nm(li, p);
        const c2 = chip.cloneNode(true); c2.textContent = p.category; li.querySelector('div.mt-1').appendChild(c2);
        const inner = li.querySelector('div.overflow-y-auto');
        const d2 = desc.cloneNode(true); const dp = d2.querySelector('p'); dp.textContent = p.text; dp.removeAttribute('title'); inner.appendChild(d2);
        const l2 = link.cloneNode(true); l2.setAttribute('href', '#'); inner.appendChild(l2);
        li.setAttribute('data-fz', 'card' + (i + 1)); return li;
      });
    } else {
      /* the real matched cards of the masters each product was matched to, renamed: goals, sub-goals and
         "Not suitable for" stay the engine's own; the stale development names are put right */
      made = six.map((p, i) => {
        const t = document.createElement('template'); t.innerHTML = real[p.real]; const li = t.content.firstElementChild;
        th(li, p); nm(li, p);
        li.querySelector('button[aria-label^="Actions for"]').setAttribute('aria-label', 'Actions for ' + p.name);
        const chip = li.querySelector('div.mt-1 > span'); chip.textContent = p.category;
        const dp = [...li.querySelectorAll('p.line-clamp-3')][0]; dp.textContent = p.text; dp.removeAttribute('title');
        for (const dt of li.querySelectorAll('dt')) { const dd = dt.nextElementSibling; if (/^Serving form/.test(dt.textContent) && p.form) dd.textContent = p.form; if (/^Best taken/.test(dt.textContent) && p.taken) dd.textContent = p.taken; }
        /* what Apply writes is who proposed the match (assistant-actions.ts: matched_by = proposedBy; lib/catalogue/match-provenance.ts;
           lib/copy.ts provenance): a row the window marked "Blend AI chose this" reads "Matched by Blend AI", an "Exact scorer" row "Matched automatically" */
        li.querySelectorAll('span').forEach(x => { if (/^Matched (manually|automatically|by Blend AI)$/.test(x.textContent)) x.textContent = p.src === 'ai' ? 'Matched by Blend AI' : 'Matched automatically'; });
        li.querySelectorAll('a[href]').forEach(a => a.setAttribute('href', '#'));
        const w = document.createTreeWalker(li, NodeFilter.SHOW_TEXT); let n; const gone = [];
        while ((n = w.nextNode())) { const s = n.nodeValue.trim(); if (s in today) n.nodeValue = n.nodeValue.replace(s, today[s]); if (s === 'Lung Health') gone.push(n.parentElement); }
        gone.forEach(e => e.remove());
        li.setAttribute('data-fz', 'card' + (i + 1)); return li;
      });
    }
    ul.replaceChildren(...made);
    main.querySelector('nav.flex.flex-wrap')?.remove();
    const out = [];
    if (mode === 'unmatched') { [...ai.querySelectorAll('span')].find(s => /^Check \d+ products$/.test(s.textContent.trim())).textContent = 'Check 51 products'; }
    else { /* showMatchAssistant(0, 0) is false: nothing left to match, so the band is gone (catalogue-actions-visible.ts 20) */ ai.remove(); }
    if (mode === 'synced') {
      /* the engine, synced: tone success, c.storeConnection.syncedPrefix + the time; the button goes (showSyncNow, catalogue-actions-visible.ts 41) */
      const ed = engine.querySelector('span.rounded-full'); ed.className = ed.className.replace(/bg-(app-muted|attn)/, 'bg-ok');
      engine.querySelector('p').textContent = 'synced 1 Dec 12:05';
      const f = engine.querySelector('form'); if (f) f.remove();
    } else {
      const ed = engine.querySelector('span.rounded-full'); ed.className = ed.className.replace('bg-attn', 'bg-app-muted');
      engine.querySelector('p').textContent = 'Your products have not reached the engine yet.';
    }
    store.setAttribute('data-fz', 'store'); engine.setAttribute('data-fz', 'engine'); count.setAttribute('data-fz', 'count'); ul.setAttribute('data-fz', 'grid');
    if (mode === 'unmatched') ai.setAttribute('data-fz', 'ai');
    const sync = [...engine.querySelectorAll('button')].find(b => b.textContent.trim() === 'Sync now'); if (sync) sync.setAttribute('data-fz', 'sync');
    return 'ok';
  }, [mode, DOMAIN, SIX, real, TODAY]);
  if (ok !== 'ok') console.log('  compose ' + mode + ': ' + ok);
}

/* the real matched cards the film turns into the six, read from the Catalogue's own pages (GET only) */
async function harvest(page, h) {
  const want = SIX.map(p => p.real), got = {};
  for (const pg of [1, 2, 3]) {
    await page.goto(h.base + '/dashboard/catalogue?page=' + pg, { waitUntil: 'networkidle' });
    const found = await page.evaluate(want => { const o = {}; for (const li of document.querySelectorAll('main ul.grid > li')) { const n = li.querySelector('p.line-clamp-2')?.textContent; if (want.includes(n) && /Matched/.test(li.textContent)) o[n] = li.outerHTML; } return o; }, want);
    Object.assign(got, found);
  }
  const missing = want.filter(w => !got[w]); if (missing.length) console.log('  NO REAL MATCHED CARD FOR: ' + missing.join(', '));
  return got;
}

const openWindow = async (page, h) => {
  await page.locator('main section button').first().click(); await h.wait(1100);
  return page.evaluate(() => {
    const dlg = document.querySelector('[role="dialog"]'); if (!dlg) return 'no dialog';
    const scrim = dlg.parentElement; scrim.setAttribute('data-fz', 'panel');
    const slot = dlg.querySelector('#match-assistant-heading').closest('.flex-1').children[1]; slot.setAttribute('data-fz', 'slot');
    const scan = slot.querySelector('button'); scan.setAttribute('data-fz', 'scan');
    return 'ok';
  });
};

/* the window's content, composed (state `st`), inside the real open window; each frame stays on the page */
async function compose2(page, st) {
  const rows = ROWS.map(r => rowHtml(r, !!r.tick));
  const r = await page.evaluate(([st, rows]) => {
    const slot = document.querySelector('[data-fz="slot"]'); if (!slot) return 'no slot';
    const mk = h => { const t = document.createElement('template'); t.innerHTML = h; return t.content.firstElementChild; };
    const dlg = document.querySelector('[role="dialog"]');
    if (st === 'scanning') {
      /* ai-generating.tsx: flex flex-col items-center gap-5 py-10 text-center; AiMark animated h-14 w-14 (blend-ai-dot);
         the bar h-1 max-w-sm bg-app-line with a bg-accentStrong fill; the percentage text-app-body tabular-nums
         (role=status); the time left text-app-small, copy.scanTimeLeft */
      const markSvg = dlg.querySelector('svg.h-4.w-4:not(.fill-none)').cloneNode(true);
      markSvg.setAttribute('class', 'h-14 w-14'); markSvg.querySelectorAll('circle').forEach(c => c.classList.add('blend-ai-dot'));
      const d = mk('<div class="flex flex-col items-center gap-5 py-10 text-center"><div class="h-1 w-full max-w-sm overflow-hidden rounded-full bg-app-line" aria-hidden="true"><div class="h-full rounded-full bg-accentStrong transition-[width] duration-1000 ease-linear motion-reduce:transition-none" style="width:62%" data-fz="bar"></div></div><p class="text-app-body tabular-nums text-app-muted" role="status" aria-live="polite" data-fz="pc">62%</p><p class="max-w-sm text-app-small tabular-nums text-app-muted">About a minute left.</p></div>');
      d.prepend(markSvg); slot.replaceChildren(d); return 'ok';
    }
    if (st === 'applied') {
      /* the result, match-assistant.tsx 1046-1062 (copy.applied, copy.tagsFilled); every row has left the list, so copy.nothingToDo (1180) */
      slot.replaceChildren(mk('<p class="rounded-sm border border-app-line bg-app-panel px-3 py-2 text-app-body text-app-ink">51 applied.<span class="block text-app-muted">Goals and safety tags filled in from the master database.</span></p>'), mk('<p class="text-app-body text-app-ink">Every active product is already matched. Nothing to do.</p>'));
      return 'ok';
    }
    const dis = '';

    const apply = 'Apply 38 matches';
    /* match-assistant.tsx 1184-1222 (Select all / Clear, selectAllNote(9), readySplit(38, 13)), 1613-1634 (Apply, Scan again) */
    const html = '<div class="flex flex-col gap-2"><div class="flex items-center gap-3 text-app-small"><button type="button" class="underline" data-fz="all">Select all</button><button type="button" class="underline text-app-muted">Clear</button></div>'
      + '<p class="text-app-small text-app-muted">9 of these contain more than one ingredient. Accepting records all of their ingredients.</p>'
      + '<p class="text-app-small text-app-muted">38 of these are ready and already ticked. The other 13 are worth a read.</p>'
      + '<ul class="flex flex-col divide-y divide-app-line rounded-sm border border-app-line" data-fz="list">' + rows.join('') + '</ul></div>'
      + '<div class="flex flex-wrap items-center gap-3"><button type="button" class="inline-flex min-h-11 items-center justify-center gap-2 rounded-sm text-app-body font-medium transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none bg-accentStrong px-4 py-2 text-onAccent px-4" data-fz="apply"' + dis + '>' + apply + '</button><button type="button" class="min-h-11 rounded-sm px-3 text-app-body text-app-muted underline disabled:opacity-50"' + dis + '>Scan again</button></div>';
    const w = document.createElement('div'); w.innerHTML = html; slot.replaceChildren(...w.children);
    slot.querySelectorAll('input[type="checkbox"]').forEach(c => { c.checked = c.hasAttribute('checked'); c.removeAttribute('checked'); });
    /* Select all ticks the rest: a ticked box is drawn over each unticked one, named so the film can reveal it (the
       list's pre-tick is match-assistant.tsx 745-757; Select all, 1198-1204) */
    let k = 0;
    slot.querySelectorAll('ul > li').forEach(li => {
      const c = li.querySelector('input[type="checkbox"]'); if (c.checked) return;
      li.style.position = 'relative';
      const t = c.cloneNode(true); t.checked = true; t.setAttribute('aria-hidden', 'true'); t.tabIndex = -1;
      t.style.cssText = 'position:absolute;left:12px;top:16px;margin:0'; t.setAttribute('data-fz', 't' + (++k)); li.appendChild(t);
    });
    return 'ok';
  }, [st, rows]);
  if (r !== 'ok') console.log('  window ' + st + ': ' + r);
}

let REAL = null;
export default {
  name: 'match', prefix: 'zm', width: 2000, height: 1125,
  frames: [
    { id: 'a', path: '/dashboard/catalogue', root: 'body', cutY: 1400, prepare: async (page, h) => {
        await h.words(page, brandWords);
        await compose(page, 'unmatched', null);
        await page.waitForLoadState('networkidle').catch(() => {});
        await page.evaluate(() => document.querySelector('header a[href="/dashboard/catalogue/new"]')?.setAttribute('data-fz', 'add'));
      } },
    { id: 'b', stay: true, root: 'body', cutY: 1125, prepare: async (page, h) => {
        const r = await openWindow(page, h); if (r !== 'ok') console.log('  window: ' + r);
        await page.evaluate(() => document.activeElement && document.activeElement.blur());
      } },
    { id: 'c', stay: true, root: 'body', cutY: 1125, prepare: async (page, h) => { await compose2(page, 'scanning'); } },
    { id: 'd', stay: true, root: 'body', cutY: 1125, prepare: async (page, h) => { await compose2(page, 'rows'); } },
    { id: 'g', stay: true, root: 'body', cutY: 1125, prepare: async (page, h) => { await compose2(page, 'applied'); } },
    { id: 'h', path: '/dashboard/catalogue', root: 'body', cutY: 1750, prepare: async (page, h) => {
        REAL = REAL || await harvest(page, h);
        await page.goto(h.base + '/dashboard/catalogue', { waitUntil: 'networkidle' }); await h.wait(1200);
        await h.words(page, brandWords);
        await compose(page, 'matched', REAL);
        await page.waitForLoadState('networkidle').catch(() => {});
      } },
    { id: 'i', path: editPath, root: 'body', cutY: 1450, viewport: { width: 2000, height: 1500 }, prepare: async (page, h) => {
        const P = R('riverbed');
        await h.words(page, brandWords);
        await page.locator('input[name="displayName"]').fill(P.name);
        await page.locator('input[name="productUrl"]').fill('https://' + DOMAIN + '/products/' + P.slug);
        await page.locator('input[name="imageUrl"]').fill(picUrl(P.slug));
        await page.locator('textarea[name="description"]').fill(P.text);
        await page.locator('summary').filter({ hasText: 'Matching and recommendation' }).first().click(); await h.wait(500);
        /* the product is already "A compound" (Electrolyte Complex); the real clicks add its ingredients */
        let n = 2;
        for (const ing of ['Sodium (Mineral)', 'Potassium (Mineral)', 'Magnesium (Mineral)']) {
          await page.locator('button').filter({ hasText: '+ Add ingredient' }).first().click(); await h.wait(500);
          await page.locator('label').filter({ hasText: new RegExp('^Ingredient ' + n + '(?!\\d)') }).locator('select').selectOption({ label: ing }); await h.wait(500); n++;
        }
        await page.evaluate(() => { document.activeElement && document.activeElement.blur(); window.scrollTo(0, 0); });
      } },
    { id: 'k', path: '/dashboard/catalogue?synced=51', root: 'body', cutY: 1250, prepare: async (page, h) => {
        REAL = REAL || await harvest(page, h);
        await page.goto(h.base + '/dashboard/catalogue?synced=51', { waitUntil: 'networkidle' }); await h.wait(1200);
        await h.words(page, brandWords);
        await compose(page, 'synced', REAL);
        await page.evaluate(() => { const b = [...document.querySelectorAll('main div')].find(d => /bg-app-success-surface/.test(d.className) && /^Synced 51 products/.test(d.textContent.trim())); if (b) b.setAttribute('data-fz', 'ban'); else console.log('no banner'); });
      } },
  ],
};
