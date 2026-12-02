// Film 03, Design: the quiz editor, from the look a new brand starts in to Blend Demo's, which is the live demo
// quiz's own theme (brand.mjs: LOOK). Every editor frame is the editor after a real edit to its UNSAVED draft (a
// picked background, typed hex values, a typed size, a pressed tile); nothing is saved (the door refuses writes and no
// Save is pressed). After the last edit the draft is compared with the demo's theme, value by value.
//   e1  Design, Brand essentials, the default look; the canvas's first screen is grabbed here (the "before" preview)
//   e2  Brand essentials: the background picked, the twelve colours typed in, the logo link pasted, its height set
//   e3  Typography: the heading's size typed, its bold taken off
//   e4  Layout and spacing: the twelve layouts. The demo's is Classic, which a new brand already has, so the film
//       presses nothing here
//   e5  Answers and buttons, on the goals question: the answer style, the corners, the button style, the first button.
//       Before it, the Goals section takes the colour the live demo gives it (brand.mjs: tintSection), so the
//       question is lit as the demo's is. The demo's goals question also sets its own answers in two columns of
//       boxes; that one screen's override is left out, because this beat is about the brand's answer style and a
//       screen that overrides it would not show the press
//   e6  Transitions
//   e7  Content, the goals question, Text
//   s1  Quiz setup over the editor: goals offered (the stale development goals corrected)
//   s2  Quiz setup, question groups, one toggle switched
//   z   throwaway: the canvas back on the quiz's first screen, grabbed in the finished look (the "after" preview)
//   q0  the Quiz page, the default-look screen planted in its live preview
//   q1  the Quiz page, the finished screen planted
import { THEME, TODAY, ANSWER_STYLE, NAV_STYLE, TRANSITION, LAYOUT, WASH, LOOK, LOOK_STEPS, brandWords, draft, lookDiff, grabScreen, plantScreen, quizNotLiveYet, tintSection } from '../brand.mjs';

let s0 = null, s1 = null, bg0 = '#FAF8F2';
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
/* the panel is drawn from its top: filling a field lower down scrolls it, and the film does its own scrolling */
const markPanel = (page) => page.evaluate(() => { const a = [...document.querySelectorAll('aside')].pop(); a.scrollTop = 0; a.setAttribute('data-fz', 'panel'); return 1; });

export default {
  name: 'design', prefix: 'zq', width: 2000, height: 1125,
  frames: [
    { id: 'e1', path: '/dashboard/quiz-builder/editor?tab=design', root: 'body', prepare: async (page, h) => {
        await h.clickText(page, 'Brand essentials');
        await names(page, h); await markPanel(page);
        bg0 = (await draft(page))?.colors?.background || bg0;
        s0 = await grabScreen(page); console.log('  grabbed default screen ' + (s0 ? s0.length : 0) + ', its ground ' + bg0);
      } },
    { id: 'e2', stay: true, root: 'body', prepare: async (page, h) => {
        const p = panel(page);
        /* what each field said before, so the film can show it change */
        const wash = p.locator('select').filter({ has: page.locator('option', { hasText: /^Lit$/ }) }).first();
        const washWas = await wash.evaluate(e => e.options[e.selectedIndex].text).catch(() => '');
        const before = {}; for (const name of Object.keys(THEME)) before[name] = await p.getByLabel(name + ' hex', { exact: true }).inputValue().catch(() => '');
        await LOOK_STEPS.essentials(page, h);
        await page.evaluate(() => document.activeElement && document.activeElement.blur());
        if (washWas === WASH) console.log('  THE BACKGROUND WAS ALREADY ' + WASH + ': the film has nothing to show there');
        await wash.evaluate((e, was) => { e.setAttribute('data-fz', 'wash'); e.setAttribute('data-fz-ph', was); }, washWas);
        /* three colour fields type themselves: Background, Heading, Buttons */
        for (const [name, nm] of [['Background', 'cbg'], ['Heading', 'chead'], ['Buttons', 'cbtn']]) {
          await p.getByLabel(name + ' hex', { exact: true }).evaluate((e, [nm, was]) => { e.setAttribute('data-fz', nm); e.setAttribute('data-fz-ph', was); }, [nm, before[name]]);
        }
        await names(page, h); await markPanel(page);
        console.log('  was: ' + washWas + ' ' + Object.values(before).join(' '));
        console.log('  panel: ' + JSON.stringify(await page.evaluate(() => { const a = [...document.querySelectorAll('aside')].pop(), A = a.getBoundingClientRect(), o = { scrollH: a.scrollHeight, h: Math.round(A.height) }; for (const n of ['wash', 'cbg', 'chead', 'cbtn']) { const e = a.querySelector('[data-fz="' + n + '"]'); o[n] = e ? Math.round(e.getBoundingClientRect().top - A.top + a.scrollTop) : null; } return o; })));
      } },
    { id: 'e3', stay: true, root: 'body', prepare: async (page, h) => {
        await h.clickText(page, 'Typography');
        const size = panel(page).getByLabel('Heading Size', { exact: true }), was = await size.inputValue().catch(() => '');
        const boldWas = (await draft(page))?.typography?.heading?.bold;
        await LOOK_STEPS.typography(page, h);
        await page.evaluate(() => document.activeElement && document.activeElement.blur());
        await size.evaluate((e, was) => { e.setAttribute('data-fz', 'hsize'); e.setAttribute('data-fz-ph', was); }, was);
        await panel(page).locator('button').filter({ hasText: /^\s*B\s*$/ }).first().evaluate(e => e.setAttribute('data-fz', 'hbold'));
        console.log('  heading: size ' + was + ' to ' + LOOK.typography.heading.sizePx + ', bold ' + boldWas + ' to ' + (await draft(page))?.typography?.heading?.bold);
        await names(page, h); await markPanel(page);
      } },
    { id: 'e4', stay: true, root: 'body', prepare: async (page, h) => {
        const was = (await draft(page))?.layout?.layoutId;
        await LOOK_STEPS.layout(page, h);
        await page.evaluate(() => document.activeElement && document.activeElement.blur());
        await names(page, h); await markPanel(page);
        await page.evaluate(t => { const b = [...document.querySelectorAll('aside:last-of-type button')].find(b => b.textContent.trim() === t); if (b) b.setAttribute('data-fz', 'tile'); }, LAYOUT);
        console.log('  layout ' + was + ' to ' + (await draft(page))?.layout?.layoutId);
      } },
    { id: 'e5', stay: true, root: 'body', prepare: async (page, h) => {
        /* pick the goals question on the canvas: Content, Goals, the question; then back to Design */
        await h.clickText(page, 'Content'); await h.clickText(page, 'Goals');
        await page.locator('aside').nth(1).locator('button').filter({ hasText: /Which resonate with you/ }).first().click(); await page.waitForTimeout(1200);
        await tintSection(page, h);
        await h.clickText(page, 'Design');
        const was = await draft(page);
        await LOOK_STEPS.answers(page, h);
        await page.evaluate(() => document.activeElement && document.activeElement.blur());
        const now = await draft(page);
        console.log('  answers ' + was?.controls?.optionStyle + ' to ' + now?.controls?.optionStyle + ', buttons ' + was?.controls?.navStyle + ' to ' + now?.controls?.navStyle + ', corners ' + was?.controls?.cornerRadiusPx + ' to ' + now?.controls?.cornerRadiusPx);
        await names(page, h); await markPanel(page);
        await page.evaluate(([a, b]) => { const bs = [...document.querySelectorAll('aside:last-of-type button')]; const f = t => bs.find(x => x.textContent.trim() === t); f(a)?.setAttribute('data-fz', 'tilea'); f(b)?.setAttribute('data-fz', 'tileb'); }, [ANSWER_STYLE, NAV_STYLE]);
      } },
    { id: 'e6', stay: true, root: 'body', prepare: async (page, h) => {
        await LOOK_STEPS.transitions(page, h);
        await page.evaluate(() => document.activeElement && document.activeElement.blur());
        await names(page, h); await markPanel(page);
        await page.evaluate(t => { const b = [...document.querySelectorAll('aside:last-of-type button')].find(b => b.textContent.trim() === t); if (b) b.setAttribute('data-fz', 'tile'); }, TRANSITION);
        const d = await draft(page), diff = lookDiff(d);
        console.log('  card text: the draft ' + d?.colors?.cardText + ', the demo\'s stored ' + LOOK.colors.cardText + ' (see lookDiff)');
        console.log(diff.length ? '  THE DRAFT IS NOT THE DEMO\'S LOOK:\n    ' + diff.join('\n    ') : '  the draft is the live demo\'s look, value for value');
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
    { id: 'z', stay: true, root: 'body', prepare: async (page, h) => {
        /* the window shut without its Save, then the canvas back on the quiz's first screen: the first slide the
           Content rail lists */
        await page.keyboard.press('Escape'); await h.wait(600);
        if (await page.locator('[role="dialog"]').count()) { await h.clickText(page, 'Cancel'); await h.wait(500); }
        await h.clickText(page, 'Content'); await h.wait(600);
        const rail = page.locator('aside').nth(1);
        const first = await rail.evaluate(a => { const bs = [...a.querySelectorAll('button')].filter(b => b.offsetParent && b.textContent.trim()); return bs.slice(0, 8).map(b => b.textContent.trim().replace(/\s+/g, ' ').slice(0, 40)); });
        console.log('  rail: ' + first.join(' | '));
        await h.clickText(page, 'Intro'); await h.wait(500);
        const slide = await rail.evaluate(a => { const bs = [...a.querySelectorAll('button')].filter(b => b.offsetParent && b.textContent.trim()); const i = bs.findIndex(b => /^\s*Intro\s*$/.test(b.textContent)); const b = bs[i + 1]; if (!b) return null; b.setAttribute('data-first-slide', ''); return b.textContent.trim().replace(/\s+/g, ' ').slice(0, 60); });
        console.log('  first slide: ' + slide);
        if (slide) { await rail.locator('[data-first-slide]').click(); await h.wait(1200); }
        s1 = await grabScreen(page); console.log('  grabbed finished screen ' + (s1 ? s1.length : 0));
      } },
    { id: 'q0', path: '/dashboard/quiz-builder', root: 'body', prepare: async (page, h) => {
        await h.wait(2500); await h.words(page, brandWords); console.log('  row: ' + await quizNotLiveYet(page)); console.log('  planted: ' + await plantScreen(page, withBanner(s0), bg0)); await h.wait(600);
        await h.markText(page, 'a, button', /^Open editor$/, 'open'); await markPreview(page);
      } },
    { id: 'q1', path: '/dashboard/quiz-builder', root: 'body', prepare: async (page, h) => {
        await h.wait(2500); await h.words(page, brandWords); console.log('  row: ' + await quizNotLiveYet(page)); console.log('  planted: ' + await plantScreen(page, withBanner(s1))); await h.wait(600);
        await markPreview(page);
      } },
  ],
};
