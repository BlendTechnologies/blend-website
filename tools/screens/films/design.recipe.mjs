// Film 03, Design: the quiz editor, from the look a new brand starts in to Alder & Vale's. Every editor frame is the
// editor after a real edit to its UNSAVED draft (typed hex values, a picked font, a layout tile, an answer style, a
// button style, a transition); nothing is saved (the door refuses writes and no Save is pressed).
//   e1  Design, Brand essentials, the default look; the canvas's first screen is grabbed here (the "before" preview)
//   e2  Brand essentials: the twelve colours typed in and the logo link pasted
//   e3  Typography: Playfair Display as the heading font
//   e4  Layout and spacing: a layout tile picked; the canvas's first screen is grabbed here (the "after" preview)
//   e5  Answers and buttons, on the goals question: an answer style, a button position and style
//   e6  Transitions: Slide
//   e7  Content, the goals question, Text
//   s1  Quiz setup over the editor: goals offered (the stale development goals corrected)
//   s2  Quiz setup, question groups, one toggle switched
//   q0  the Quiz page, the default-look screen planted in its live preview
//   q1  the Quiz page, the themed screen planted
import { THEME, LOGO_URL, TODAY, BRAND, brandWords, grabScreen, plantScreen, quizNotLiveYet } from '../brand.mjs';

let s0 = null, s1 = null;
/* The live preview is a test run: the runtime puts QUIZ_TEST_RUN_BANNER first in the quiz root, as a sticky strip
   in the brand's own colours (apps/webapp/app/quiz/[embedKey]/quiz-runtime.tsx, the isTestRun block, with its
   classes; the wording is QUIZ_TEST_RUN_BANNER in lib/quiz/unavailable-copy.ts). */
const BANNER = '<div role="status" class="sticky top-0 z-10 w-full bg-quiz-text px-4 py-2 text-center text-xs font-medium text-quiz-bg">Test run. Nothing here counts towards your results or analytics.</div>';
const withBanner = html => html.replace(/^(<div[^>]*>)/, '$1' + BANNER);
const fixWords = { ...brandWords, ...TODAY };
const panel = page => page.locator('aside').last();
const tile = (page, label) => panel(page).locator('button').filter({ hasText: new RegExp('^\\s*' + label + '\\s*$') }).first();
/* The development data is stale in places: Boost Energy is Energy & Tiredness today, and Lung Health is retired
   (the product has 40 goals, development counts 41). Text, input values, the goal rows and the counts are set to
   what the product shows today. */
const names = async (page, h) => {
  await h.words(page, fixWords);
  const r = await page.evaluate(() => {
    const out = [];
    for (const i of document.querySelectorAll('input, textarea')) if (i.value === 'Boost Energy') { i.value = 'Energy & Tiredness'; i.setAttribute('value', 'Energy & Tiredness'); out.push('input'); }
    const leaves = [...document.querySelectorAll('button, li, label, div, span, p')].filter(e => e.children.length === 0 && e.textContent.trim() === 'Lung Health');
    for (let e of leaves) { while (e.parentElement && /^Lung Health\s*(no products|\d+ products?)?$/.test(e.parentElement.textContent.trim())) e = e.parentElement; e.style.display = 'none'; out.push('Lung Health row'); }
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
    const dlg = document.querySelector('[role="dialog"]');
    while ((n = w.nextNode())) {
      const t = n.nodeValue, u = t.replace(/^41 of 41 active/, '40 of 40 active').replace(/Unavailable \(17\)/, 'Unavailable (16)').replace(/^17 active goals have no products/, '16 active goals have no products');
      if (u !== t) { n.nodeValue = u; out.push(t.trim().slice(0, 30)); }
      else if (dlg && dlg.contains(n) && t.trim() === '41') { n.nodeValue = '40'; out.push('badge 41'); }
    }
    return out.join(', ');
  });
  if (r) console.log('  corrected: ' + r);
};
/* what a scroller holds far below its visible part is never seen by the film: drop those rows (the list rows,
   the goal rows) so the drawing stays small. Nothing on screen changes. */
const trim = (page, slack = 420, within = 'body') => page.evaluate(([slack, within]) => {
  const sc = [...document.querySelector(within).querySelectorAll('*')].filter(e => e.scrollHeight > e.clientHeight + 40 && /auto|scroll/.test(getComputedStyle(e).overflowY) && e.clientHeight > 100);
  let n = 0;
  for (const S of sc) {
    const lim = S.getBoundingClientRect().bottom + slack;
    const walk = el => { for (const k of [...el.children]) { const r = k.getBoundingClientRect(); if (r.top > lim) { k.style.display = 'none'; n++; } else if (r.bottom > lim) walk(k); } };
    walk(S);
  }
  return n;
}, [slack, within]);
const markList = page => page.evaluate(() => { const d = document.querySelector('[role="dialog"]'); const sc = [...d.querySelectorAll('*')].filter(e => e.scrollHeight > e.clientHeight + 40 && /auto|scroll/.test(getComputedStyle(e).overflowY) && e.clientHeight > 100); sc.forEach(e => e.setAttribute('data-fz', 'list')); return sc.length; }).then(n => console.log('  list scrollers: ' + n));
const markPreview = page => page.evaluate(() => { let e = [...document.querySelectorAll('*')].find(x => x.children.length === 0 && x.textContent.trim() === 'Live preview of your draft'); while (e && e.getBoundingClientRect().height < 400) e = e.parentElement; if (e) e.setAttribute('data-fz', 'preview'); return !!e; }).then(ok => { if (!ok) console.log('  MARK NOT FOUND: preview'); });
const markPanel = (page) => page.evaluate(() => { const a = [...document.querySelectorAll('aside')].pop(); a.setAttribute('data-fz', 'panel'); return 1; });

export default {
  name: 'design', prefix: 'zq', width: 2000, height: 1125,
  frames: [
    { id: 'e1', path: '/dashboard/quiz-builder/editor?tab=design', root: 'body', prepare: async (page, h) => {
        await h.clickText(page, 'Brand essentials');
        await names(page, h); await markPanel(page);
        s0 = await grabScreen(page); console.log('  grabbed default screen ' + (s0 ? s0.length : 0));
      } },
    { id: 'e2', stay: true, root: 'body', prepare: async (page, h) => {
        const p = panel(page);
        const hex = p.locator('input:not([type="number"]):not([type="url"]):not([type="file"]):not([type="range"]):not([type="checkbox"])');
        const n = await hex.count(), idx = [];
        for (let i = 0; i < n; i++) if (/^#[0-9A-Fa-f]{6}$/.test(await hex.nth(i).inputValue())) idx.push(i);
        const want = Object.entries(THEME);
        if (idx.length !== want.length) console.log('  EXPECTED 12 colour fields, found ' + idx.length);
        const before = [];
        for (let k = 0; k < want.length; k++) { const f = hex.nth(idx[k]); before.push(await f.inputValue()); await f.fill(want[k][1]); await f.press('Tab'); await page.waitForTimeout(100); }
        await h.clickText(page, 'Or paste a link instead');
        const url = p.locator('input[type="url"]').first();
        if (await url.count()) { await url.fill(LOGO_URL); await url.press('Tab'); await page.waitForTimeout(1000); } else console.log('  NO LOGO LINK FIELD');
        await page.evaluate(() => document.activeElement && document.activeElement.blur());
        /* three colour fields type themselves: Background, Heading, Buttons */
        for (const [k, nm] of [[0, 'cbg'], [2, 'chead'], [8, 'cbtn']]) {
          const el = await hex.nth(idx[k]).elementHandle();
          await el.evaluate((e, [nm, was]) => { e.setAttribute('data-fz', nm); e.setAttribute('data-fz-ph', was); }, [nm, before[k]]);
        }
        await names(page, h); await markPanel(page);
        console.log('  was: ' + before.join(' '));
      } },
    { id: 'e3', stay: true, root: 'body', prepare: async (page, h) => {
        await h.clickText(page, 'Typography');
        const sels = panel(page).locator('select');
        console.log('  selects: ' + await sels.count());
        const hf = await sels.nth(1).elementHandle(); const was = await sels.nth(1).evaluate(e => e.options[e.selectedIndex].text);
        await sels.nth(1).selectOption({ label: 'Playfair Display' }).catch(e => console.log('  heading font: ' + e.message.split('\n')[0]));
        await page.waitForTimeout(1000);
        await page.evaluate(() => document.activeElement && document.activeElement.blur());
        await hf.evaluate((e, was) => { e.setAttribute('data-fz', 'hfont'); e.setAttribute('data-fz-ph', was); }, was);
        await names(page, h); await markPanel(page);
      } },
    { id: 'e4', stay: true, root: 'body', prepare: async (page, h) => {
        await h.clickText(page, 'Layout & spacing');
        await tile(page, 'Focus').click(); await page.waitForTimeout(1000);
        await page.evaluate(() => document.activeElement && document.activeElement.blur());
        await names(page, h); await markPanel(page);
        await page.evaluate(() => { const b = [...document.querySelectorAll('aside:last-of-type button')].find(b => b.textContent.trim() === 'Focus'); if (b) b.setAttribute('data-fz', 'tile'); });
        s1 = await grabScreen(page); console.log('  grabbed themed screen ' + (s1 ? s1.length : 0));
      } },
    { id: 'e5', stay: true, root: 'body', prepare: async (page, h) => {
        /* pick the goals question on the canvas: Content, Goals, the question; then back to Design */
        await h.clickText(page, 'Content'); await h.clickText(page, 'Goals');
        await page.locator('aside').nth(1).locator('button').filter({ hasText: /Which resonate with you/ }).first().click(); await page.waitForTimeout(1200);
        await h.clickText(page, 'Design'); await h.clickText(page, 'Answers & buttons');
        await tile(page, 'Soft fill').click(); await page.waitForTimeout(500);
        await panel(page).locator('select').first().selectOption({ label: 'Two columns' }).catch(e => console.log('  arrangement: ' + e.message.split('\n')[0]));
        await panel(page).locator('select').nth(1).selectOption({ label: 'Bottom, back left and next right' }).catch(e => console.log('  position: ' + e.message.split('\n')[0]));
        await tile(page, 'Both').click(); await page.waitForTimeout(800);
        await page.evaluate(() => document.activeElement && document.activeElement.blur());
        await names(page, h); await markPanel(page);
        await page.evaluate(() => { const b = [...document.querySelectorAll('aside:last-of-type button')]; const f = t => b.find(x => x.textContent.trim() === t); f('Soft fill')?.setAttribute('data-fz', 'tilea'); f('Both')?.setAttribute('data-fz', 'tileb'); });
      } },
    { id: 'e6', stay: true, root: 'body', prepare: async (page, h) => {
        await h.clickText(page, 'Transitions');
        await tile(page, 'Slide').click(); await page.waitForTimeout(800);
        await page.evaluate(() => document.activeElement && document.activeElement.blur());
        await names(page, h); await markPanel(page);
        await page.evaluate(() => { const b = [...document.querySelectorAll('aside:last-of-type button')].find(b => b.textContent.trim() === 'Slide'); if (b) b.setAttribute('data-fz', 'tile'); });
      } },
    { id: 'e7', stay: true, root: 'body', prepare: async (page, h) => {
        await h.clickText(page, 'Content'); await h.wait(800);
        await names(page, h); await markPanel(page);
        await h.markText(page, 'button', /^Save draft$/, 'save'); console.log('  trimmed ' + await trim(page));
      } },
    { id: 's1', stay: true, root: 'body', prepare: async (page, h) => {
        await h.clickText(page, 'Design'); await h.clickText(page, 'Quiz setup'); await h.wait(1500);
        await names(page, h); console.log('  trimmed ' + await trim(page, 1100, '[role="dialog"]'));
        await markList(page);
      } },
    { id: 's2', stay: true, root: 'body', prepare: async (page, h) => {
        await page.locator('[role="dialog"] button').filter({ hasText: /^\s*Question groups/ }).first().click(); await h.wait(900);
        /* one real switch in the window's own draft: the intro slides off (the window's Save is never pressed) */
        const sw = page.locator('[role="dialog"] [role="switch"]').first();
        if (await sw.count()) { await sw.click(); await h.wait(500); const el = await sw.elementHandle(); await el.evaluate(e => e.setAttribute('data-fz', 'tog')); } else console.log('  NO SWITCH');
        await names(page, h); console.log('  trimmed ' + await trim(page, 1100, '[role="dialog"]'));
        await h.markText(page, '[role="dialog"] button', /^Save$/, 'msave');
        await markList(page);
      } },
    { id: 'q0', path: '/dashboard/quiz-builder', root: 'body', prepare: async (page, h) => {
        await h.wait(2500); await h.words(page, brandWords); console.log('  row: ' + await quizNotLiveYet(page)); console.log('  planted: ' + await plantScreen(page, withBanner(s0), '#FAF8F2')); await h.wait(600);
        await h.markText(page, 'a, button', /^Open editor$/, 'open'); await markPreview(page);
      } },
    { id: 'q1', path: '/dashboard/quiz-builder', root: 'body', prepare: async (page, h) => {
        await h.wait(2500); await h.words(page, brandWords); console.log('  row: ' + await quizNotLiveYet(page)); console.log('  planted: ' + await plantScreen(page, withBanner(s1))); await h.wait(600);
        await markPreview(page);
      } },
  ],
};
