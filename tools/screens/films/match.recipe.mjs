// Film 02, Match: the states of Blend AI's "Match my catalogue" the film moves through, for Blend Demo and its own
// products (brand.mjs).
//   a  the Catalogue: store connected by its address, 51 products, every one needing review, Blend AI's band
//   b  Blend AI's window opened with a real click over the dimmed page: the Scan button
//   c  the scan running (composed)
//   d  the matches arrived, the ready ones ticked (composed)
//      (everything ticked, Apply 51: the same frame as d, the film reveals the ticks and runs the count)
//   g  the applied summary (composed)
//   h  the Catalogue again: the cards turned Matched, taken from real matched cards and renamed
//   i  a combined product's Edit page: "A compound", a second ingredient added with real clicks (nothing saved)
//   k  the Catalogue with the engine bar as the page draws it once synced (composed)
//
// The scan and Apply are server actions, which the door refuses, so c to g are composed from
// apps/webapp/components/dashboard/catalogue/match-assistant.tsx and components/dashboard/ai-generating.tsx, inside
// the real open window, with the classes and wording those files give each state. Source lines are quoted where used.
import { DOMAIN, TODAY, brandWords, picUrl, picFile, product, cataloguePages } from '../brand.mjs';

const R = product;
const cap = s => s[0].toUpperCase() + s.slice(1);
/* the six cards the film shows, in the order the Catalogue lists them: products matched to ONE reference (or the real
   compound), each turning into the real matched card of that same reference (brand.mjs: `dev`), so its goals, sub-goals
   and "Not suitable for" tags are the engine's own. The other combined products are in the window's list only. */
const SIX = ['core-pure-vitamin-d3', 'core-vitamin-b-complex', 'peak-instant-bcaa', 'flora-coenzyme-q10', 'peak-whey-protein-isolate', 'peak-electrolyte-complex']
  .map(R).map(p => ({ ...p, real: p.dev, form: cap(p.form), pic: picUrl(p.slug), file: picFile(p.slug) }));
/** The edit address of the development catalogue's Electrolyte Complex product, which is already a compound: read from
 *  its card's menu at run time, so no development id is written down here. */
const editPath = async (page, h) => {
  await page.goto(h.base + '/dashboard/catalogue?q=Electrolyte', { waitUntil: 'networkidle' }); await h.wait(800);
  await page.locator('main ul.grid li button[aria-label^="Actions for"]').first().click(); await h.wait(500);
  const href = await page.evaluate(() => { const a = [...document.querySelectorAll('main ul.grid li a')].find(a => /\/dashboard\/catalogue\/[0-9a-f-]{36}\/edit$/.test(a.getAttribute('href') || '')); return a ? a.getAttribute('href') : null; });
  if (!href) throw new Error('the Electrolyte Complex card has no Edit address');
  return href;
};

/* The scan's results, as the product lays them out since 14 December (webapp #2148): components/dashboard/catalogue/match-review.tsx
   and lib/catalogue/match-review.ts. Two of its four sections, "Please check these" (doubtful, first) and "These look right",
   each a card (CollapsiblePanel collapsible={false}: title, note, one "Accept all" box) over rows of one line each; a doubtful
   row also says how sure and why, a right one keeps everything else behind "Details". Nothing is said about how the scan worked.
   The names, ingredients and forms are the demo store's (demo-catalogue.json); the references are the product's own. The
   counts in the two headings are the story's (38 ready, 13 to check, 51 in all); only the rows the film reaches are drawn. */
const ROWS = [
  { name: 'Flora Coenzyme Q10', master: 'Coenzyme Q10', pct: 100, src: 'det', tick: true },
  { name: 'Peak Whey Protein Isolate', master: 'Whey Protein Isolate', pct: 100, src: 'det', tick: true },
  { name: 'Core Daily Omega 3', master: 'Omega-3 (Fish Oil)', pct: 95, src: 'ai', tick: true },
  { name: 'Core Pure Vitamin D3', master: 'Vitamin D3', pct: 95, src: 'ai', tick: true },
  { name: 'Core Vitamin B Complex', master: 'B-Complex', pct: 95, src: 'ai', tick: true },
  { name: 'Peak Instant BCAA', master: 'BCAA 2:1:1', pct: 95, src: 'ai', tick: true },
  { name: 'Core Vitamin D3 & K2 Complex', parts: ['Vitamin D3', 'Vitamin K2', 'Calcium'], pct: 80, src: 'ai', why: 'Vitamin D3 with K2 as MK-7 and calcium, each stated on the label.' },
  { name: 'Core Zinc & Magnesium', parts: ['Zinc', 'Magnesium'], pct: 80, src: 'ai', why: 'Zinc and magnesium, the two minerals the name gives, both on the label.' },
  { name: 'Peak Creatine Complex', parts: ['Creatine Monohydrate', 'Magnesium'], pct: 80, src: 'ai', why: 'Creatine monohydrate is the headline active, with magnesium alongside.' },
  { name: 'Peak Electrolyte Complex', parts: ['Electrolyte Complex', 'Sodium', 'Potassium', 'Calcium', 'Magnesium'], pct: 80, src: 'ai', why: 'A drink mix of sodium, potassium, calcium and magnesium, each named on the label.' },
  { name: 'Renew Marine Collagen & Vitamin C', parts: ['Marine Collagen', 'Vitamin C'], pct: 80, src: 'ai', why: 'Marine collagen with vitamin C, both stated on the label.' },
];
/* who proposed each card's match in the window (ROWS), which is what its card says afterwards */
SIX.forEach(p => { const r = ROWS.find(r => r.name === p.name); if (!r) throw new Error('the window lists no ' + p.name); p.src = r.src; });
/* the rig does not draw a closed disclosure's own marker (freeze.js says so), so the triangle the browser draws before "Details" is drawn at its measured size */
const rowHtml = r => {
  const doubtful = !r.tick;
  const contains = r.parts ? r.parts.join(', ') : r.master;
  return '<li class="flex items-start gap-3 py-3 first:pt-0 last:pb-0"><label class="flex min-h-11 items-center gap-2 text-app-small text-app-ink"><input type="checkbox" aria-label="' + r.name + '" class="h-4 w-4 shrink-0 rounded border-app-line text-accent accent-accent"' + (r.tick ? ' checked' : '') + '></label>'
    + '<span class="flex min-w-0 flex-1 flex-col gap-1 pt-2.5"><span class="text-app-body font-medium text-app-ink">' + r.name + '</span><span class="text-app-small text-app-muted">' + contains + '</span>'
    + (doubtful ? '<span class="flex items-center gap-1.5 text-app-small text-app-warning"><span aria-hidden="true" class="h-2 w-2 rounded-full bg-app-warning"></span>' + r.pct + '% sure</span><span class="text-app-small text-app-ink">' + r.why + '</span>'
      : '<details class="text-app-small text-app-muted"><summary class="w-fit cursor-pointer underline" style="list-style:none"><span aria-hidden="true" style="display:inline-block;width:0;height:0;margin-right:6px;border-left:7px solid currentColor;border-top:4.5px solid transparent;border-bottom:4.5px solid transparent;text-decoration:none"></span>Details</summary></details>')
    + '</span></li>';
};
/** One section's card: copy.groups[section] (heading, note), the count, "Accept all", then its rows. */
const sectionHtml = (heading, count, note, ticked, rows, more) =>
  '<div><section class="rounded-md border border-app-line bg-app-surface shadow-app p-5 transition duration-150 motion-reduce:transition-none"><div class="flex items-start justify-between gap-4 mb-4"><div class="flex min-w-0 flex-col gap-1"><h2 class="text-app-card-title text-app-ink">' + heading + ' (' + count + ')</h2><p class="text-app-label text-app-muted">' + note + '</p></div>'
  + '<span class="shrink-0"><label class="flex min-h-11 items-center gap-2 text-app-small text-app-ink"><input type="checkbox" aria-label="Accept all: ' + heading + ' (' + count + ')" class="h-4 w-4 shrink-0 rounded border-app-line text-accent accent-accent"' + (ticked ? ' checked' : '') + '>Accept all</label></span></div>'
  + '<div class=""><ul class="flex flex-col divide-y divide-app-line">' + rows.join('') + '</ul>' + (more || '') + '</div></section></div>';

/* the catalogue page as an import leaves it (or, matched, as Apply leaves it); r-catalogue.mjs frame b is the pattern */
async function compose(page, mode, real) {
  const ok = await page.evaluate(([mode, shop, six, real, today]) => {
    const main = document.querySelector('main'), body = main.children[1], [store, engine] = body.children;
    /* the store, connected by its address (page.tsx, first bar): ConnectionName tone ok, c.shopify.publicConnect.connectedHeading,
       "Synced <when> . <shop>", then the button that imports again and the bar's menu; the time is the machine's clock in the
       product's own LocalTimestamp form */
    const dot = store.querySelector('span.rounded-full'); dot.className = dot.className.replace('bg-app-muted', 'bg-app-success');
    store.querySelector('span.text-base.font-semibold').textContent = 'Shopify connected';
    const stampOf = d => { const part = o => new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', hour12: false, ...o }).format(d); return part({ day: 'numeric' }) + ' ' + part({ month: 'short' }) + ', ' + part({ hour: '2-digit', minute: '2-digit' }); };
    const timeEl = text => { const t = engine.querySelector('time').cloneNode(true); t.textContent = text; t.removeAttribute('datetime'); return t; };
    store.querySelector('p').replaceChildren('Synced ', timeEl(stampOf(new Date())), ' \u00b7 ' + shop);
    const act = store.querySelector('form').parentElement; store.querySelector('form').remove();
    const engineForm = engine.querySelector('form'), engineMenu = engine.querySelector('div.relative.shrink-0');
    const imp = engineForm.cloneNode(true); imp.querySelector('button').textContent = 'Update from Shopify'; act.appendChild(imp);
    const menu2 = engineMenu.cloneNode(true); menu2.querySelector('button').setAttribute('aria-label', 'Shopify options'); act.appendChild(menu2);
    const ai = [...main.querySelectorAll('section')].find(s => /Match my catalogue/.test(s.textContent));
    const count = main.querySelector('p.tabular-nums'); count.textContent = '51 products';
    /* the "missing information" line under the count is about products the import has not read yet: left out */
    [...main.querySelectorAll('p')].filter(p => /^\d+ products? (have|has) no /.test(p.textContent.trim())).forEach(p => p.remove());
    const ul = main.querySelector('ul.grid'), lis = [...ul.children];
    const tpl = lis.find(li => /Needs review/.test(li.textContent) && /Mark as other/.test(li.textContent));
    const real0 = lis.find(li => /Product URL/.test(li.textContent) && /Description/.test(li.textContent));
    if (!tpl || !real0) return 'no card to build from';
    const th = (li, p) => { const t = li.querySelector('div.flex.min-w-0.flex-1.items-start.gap-3 > span'), img = document.createElement('img'); /* ProductThumbnail with a picture: the tile's own shape */ img.className = 'shrink-0 border text-app-body border-app-line object-cover'; img.setAttribute('style', t.getAttribute('style')); img.src = p.pic; img.alt = ''; img.setAttribute('data-fz-src', p.file); t.replaceWith(img); };
    const nm = (li, p) => { const name = li.querySelector('p.line-clamp-2'); name.textContent = p.name; name.removeAttribute('title'); li.setAttribute('aria-label', 'View details for ' + p.name); li.querySelector('button[aria-label^="Actions for"]')?.setAttribute('aria-label', 'Actions for ' + p.name); const price = document.createElement('span'); price.className = 'shrink-0 text-app-small tabular-nums leading-5 text-app-muted'; price.textContent = p.price; name.after(price); };
    let made;
    if (mode === 'unmatched') {
      /* six products as an import leaves them: not matched yet, so no tags */
      const chip = real0.querySelector('div.mt-1 > span'), desc = [...real0.querySelectorAll('div.flex.flex-col.gap-1')].find(d => /^Description/.test(d.textContent.trim()) && d.querySelector('p')), link = [...real0.querySelectorAll('a')].find(a => a.textContent.trim() === 'Product URL');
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
        /* the facts line under the title (CatalogueCardModel.factsLine) names the serving form: the demo store's, not the reference's */
        const facts = li.querySelector('div.flex.items-start.gap-3.pr-9')?.nextElementSibling; const fp = facts && facts.querySelector('p'); if (fp && p.form) fp.textContent = p.form;
        for (const dt of li.querySelectorAll('dt')) { const dd = dt.nextElementSibling; if (/^Serving form/.test(dt.textContent) && p.form) dd.textContent = p.form; if (/^Best taken/.test(dt.textContent) && p.taken) dd.textContent = p.taken; }
        /* what Apply writes is who proposed the match (assistant-actions.ts: matched_by = proposedBy; lib/catalogue/match-provenance.ts;
           lib/copy.ts provenance): a row Blend AI proposed reads "Blend AI" after the master's name, an exact-scorer row "Automatic" (lib/copy.ts provenance) */
        li.querySelectorAll('span').forEach(x => { if (/^(Manual|Automatic|Blend AI)$/.test(x.textContent.trim())) x.textContent = p.src === 'ai' ? 'Blend AI' : 'Automatic'; });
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
      /* the engine, synced: engineTone success, c.storeConnection.engineUpToDate, "Synced <time>" (engine-bar.tsx); the
         Sync button goes (showSyncNow: not behind, ever synced) and the menu stays */
      const ed = engine.querySelector('span.rounded-full'); ed.className = ed.className.replace(/bg-(app-muted|attn)/, 'bg-ok');
      engine.querySelector('span.truncate').textContent = 'Catalogue synced';
      engine.querySelector('p').replaceChildren('Synced ', timeEl(stampOf(new Date())));
      const f = engine.querySelector('form'); if (f) f.remove();
    } else {
      /* never synced, products waiting: engineNeverStatus / engineNeverSyncedHint, the button publishCatalogue */
      const ed = engine.querySelector('span.rounded-full'); ed.className = ed.className.replace('bg-attn', 'bg-app-muted');
      engine.querySelector('span.truncate').textContent = 'Not synced';
      engine.querySelector('p').textContent = 'Sync to enable recommendations';
      engine.querySelector('form button').textContent = 'Sync catalogue';
    }
    store.setAttribute('data-fz', 'store'); engine.setAttribute('data-fz', 'engine'); count.setAttribute('data-fz', 'count'); ul.setAttribute('data-fz', 'grid');
    if (mode === 'unmatched') ai.setAttribute('data-fz', 'ai');
    const sync = [...engine.querySelectorAll('button')].find(b => /^Sync (now|catalogue)$/.test(b.textContent.trim())); if (sync) sync.setAttribute('data-fz', 'sync');
    return 'ok';
  }, [mode, DOMAIN, SIX, real, TODAY]);
  if (ok !== 'ok') console.log('  compose ' + mode + ': ' + ok);
}

/* the real matched cards the film turns into the six, read from the Catalogue's own pages (GET only) */
async function harvest(page, h) {
  const want = SIX.map(p => p.real), got = {};
  await cataloguePages(page, h, async () => {
    const found = await page.evaluate(want => { const o = {}; for (const li of document.querySelectorAll('main ul.grid > li')) { const n = li.querySelector('p.line-clamp-2')?.textContent; if (want.includes(n) && /Matched/.test(li.textContent)) o[n] = li.outerHTML; } return o; }, want);
    Object.assign(got, found);
  });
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
  const right = ROWS.filter(r => r.tick), look = ROWS.filter(r => !r.tick);
  const rows = [
    sectionHtml('Please check these', 13, 'Blend AI is less sure. Tick the ones that are right.', false, look.map(rowHtml)),
    sectionHtml('These look right', 38, 'Accept them all at once, or open the list to check any.', true, right.map(rowHtml), '<button type="button" class="mt-3 min-h-11 text-app-small font-medium text-app-ink underline underline-offset-2">Show all 38</button>'),
  ];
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
      /* the result, match-assistant.tsx 1046-1062 (copy.applied, copy.tagsFilled); every row has left the list, so copy.nothingToDo */
      slot.replaceChildren(mk('<p class="rounded-sm border border-app-line bg-app-panel px-3 py-2 text-app-body text-app-ink">51 applied.<span class="block text-app-muted">Goals and safety tags filled in from our database.</span></p>'), mk('<p class="text-app-body text-app-ink">Every active product is already matched. Nothing to do.</p>'));
      return 'ok';
    }
    const dis = '';

    const apply = 'Apply 38 matches';
    /* match-assistant.tsx 1163-1187 (Select all, Clear), the two cards (match-review.tsx), 1342-1358 (Apply, Scan again) */
    const html = '<div class="flex flex-col gap-4"><div class="flex items-center gap-3 text-app-small"><button type="button" class="underline" data-fz="all">Select all</button><button type="button" class="underline text-app-muted">Clear</button></div>'
      + rows.join('') + '</div>'
      + '<div class="flex flex-wrap items-center gap-3"><button type="button" class="inline-flex min-h-11 items-center justify-center gap-2 rounded-sm text-app-body font-medium transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none bg-accentStrong px-4 py-2 text-onAccent px-4" data-fz="apply"' + dis + '>' + apply + '</button><button type="button" class="min-h-11 rounded-sm px-3 text-app-body text-app-muted underline disabled:opacity-50"' + dis + '>Scan again</button></div>';
    const w = document.createElement('div'); w.innerHTML = html; slot.replaceChildren(...w.children);
    slot.querySelectorAll('input[type="checkbox"]').forEach(c => { c.checked = c.hasAttribute('checked'); c.removeAttribute('checked'); });
    /* Select all ticks the rest: a ticked box is drawn over each unticked one (the look card's "Accept all" first, then its
       rows), named so the film can reveal it. The pre-tick is isPreTicked (ready-to-apply.ts); Select all is match-assistant.tsx 1163 */
    let k = 0;
    slot.querySelectorAll('input[type="checkbox"]').forEach(c => {
      if (c.checked) return;
      const lab = c.parentElement; lab.style.position = 'relative';
      const t = c.cloneNode(true); t.checked = true; t.setAttribute('aria-hidden', 'true'); t.tabIndex = -1;
      t.style.cssText = 'position:absolute;left:0;top:50%;transform:translateY(-50%);margin:0'; t.setAttribute('data-fz', 't' + (++k)); lab.appendChild(t);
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
        const P = R('peak-electrolyte-complex');
        await h.words(page, brandWords);
        await page.locator('input[name="displayName"]').fill(P.name);
        await page.locator('input[name="productUrl"]').fill('https://' + DOMAIN + '/products/' + P.slug);
        await page.locator('input[name="imageUrl"]').fill(picUrl(P.slug));
        await page.locator('textarea[name="description"]').fill(P.text);
        /* the form's sections are plain open cards now (FoldSection draws a CollapsiblePanel collapsible={false}), so there is nothing to unfold */
        /* the product is already "A compound" (Electrolyte Complex); the real clicks add its ingredients */
        let n = 2;
        for (const ing of ['Sodium (Mineral)', 'Potassium (Mineral)', 'Calcium (Mineral)', 'Magnesium (Mineral)']) {
          await page.locator('button').filter({ hasText: '+ Add ingredient' }).first().click(); await h.wait(500);
          await page.locator('label').filter({ hasText: new RegExp('^Ingredient ' + n + '(?!\\d)') }).locator('select').selectOption({ label: ing }); await h.wait(500); n++;
        }
        await page.evaluate(() => { document.activeElement && document.activeElement.blur(); window.scrollTo(0, 0); });
      } },
    { id: 'k', path: '/dashboard/catalogue', root: 'body', cutY: 1250, prepare: async (page, h) => {
        REAL = REAL || await harvest(page, h);
        await page.goto(h.base + '/dashboard/catalogue', { waitUntil: 'networkidle' }); await h.wait(1200);
        await h.words(page, brandWords);
        await compose(page, 'synced', REAL);
        /* no confirmation banner: since the sync's banner is drawn only when products were held back (page.tsx, params.synced with skipped > 0), a clean sync shows in the engine bar alone */
      } },
  ],
};
