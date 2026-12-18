// Film 05, launch: the states of the product's Quiz page the film moves through, for Blend Demo.
//   t  throwaway: the editor, themed in its unsaved draft, so its canvas can be grabbed (the Quiz page's own preview
//      cannot load with writes refused: starting it records a test run)
//   a  the Quiz page, never published (composed, see NEVER below), the themed screen planted in the preview
//   b  Embed opened by a real click: How it shows on "A page"
//   c  "A button + pop up" chosen by a real click (the Button text field arrives with it)
//   e  Copy pressed by a real click ("Copied.", the button's own client state) and, at once, yourbrand.com typed into "Where it can be used"
//   g  the page after the panel's Save: /dashboard/quiz-builder?embedOriginsSaved=1 (page.tsx line 105-111, 281-287)
//   h  the page after Publish: /dashboard/quiz-builder?published=1 (page.tsx line 96, 272), the row composed as LIVE
// What needs a write is composed from the page's own parts, never invented:
//  NEVER  quiz-console.tsx describeState(): `state === "never" || lastPublishedAt === null` returns
//         { label: copy.barNeverPublished, tone: "neutral", hint: copy.barNeverPublishedHint } and
//         publishLabel = publishState === "never" ? copy.publish.buttonFirst : copy.publish.buttonChanges (lines 192, 604-606).
//         lib/copy.ts barNeverPublished "Draft"; hint "Publish to make your quiz available.";
//         buttonFirst "Publish quiz". StatusDot TONE_DOT (components/ui/status.tsx): neutral = bg-app-muted.
//         improvedWordingReady only renders when publishState === "changes" (quiz-console.tsx line 227), so it is removed.
//  LIVE   describeState(): { copy.barLive "Your quiz is live", tone "success", copy.barLiveHint(date) } (lib/copy.ts 4872-4874:
//         `Published ${date}. Nothing waiting.`); tone success = bg-ok; nothingToPublish = publishState === "live" renders
//         NO Publish control (quiz-console.tsx line 196-232). The date is formatSyncedAt: `${day} ${Mon} ${hh}:${mm}`.
//  SAVED  the banner with an address saved says copy.embed.savedBanner (lib/copy.ts 5379), not the Unrestricted one the
//         development database (no addresses) would print.
import { DOMAIN, brandWords, applyTheme, grabScreen, plantScreen, withTestRun } from '../brand.mjs';

const DEV_ID = /[0-9a-f]{32}/g;               // whatever the development brand's embed key is
const FILM_ID = '3f9a1c7e2b8d4e60a5c1f7b9d2e8a4c6';
const SITE = 'https://app.blend-technologies.com';
let screen = null;

/** The development quiz id and localhost become the film's invented ones, in text nodes AND in field values. */
const invent = (page, h) => page.evaluate(([id, site, local]) => {
  const fix = s => s.split(local).join(site).replace(/https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/g, site).replace(/[0-9a-f]{32}/g, id);
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { const v = fix(n.nodeValue); if (v !== n.nodeValue) n.nodeValue = v; }
  document.querySelectorAll('input, textarea').forEach(e => { if (e.type === 'hidden' || e.type === 'radio') return; const v = fix(e.value || ''); if (v !== e.value) e.value = v; });
  return document.body.textContent.includes('localhost');
}, [FILM_ID, SITE, h.base]);

/** The Quiz page's first section: state NEVER or LIVE, composed from its own parts (describeQuizStatus, lib/quiz/quiz-status.ts:
 *  "never" is "Draft" with the hint "Publish to make your quiz available." and the button "Publish quiz"; "live" is "Published",
 *  "Live since <when>" in the product's LocalTimestamp form (here the machine's clock), tone success, and no Publish control). */
const row = (page, state) => page.evaluate(([state]) => {
  const part = o => new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', hour12: false, ...o }).format(new Date());
  const at = part({ day: 'numeric' }) + ' ' + part({ month: 'short' }) + ', ' + part({ hour: '2-digit', minute: '2-digit' });
  const sec = document.querySelector('main section'); if (!sec || !/Unpublished changes|Changes not live yet|Not live yet|Published|Draft/.test(sec.textContent)) return 'no status row';
  const dot = sec.querySelector('span.rounded-full'), label = dot.nextElementSibling, hint = sec.querySelector('p.text-app-body.text-app-muted:not([data-testid])');
  sec.querySelector('[data-testid="improved-wording-notice"]')?.remove();
  dot.className = dot.className.replace(/bg-(attn|ok|app-muted)/, state === 'live' ? 'bg-ok' : 'bg-app-muted');
  label.textContent = state === 'live' ? 'Published' : 'Draft';
  hint.textContent = state === 'live' ? 'Live since ' + at : 'Publish to make your quiz available.';
  /* the development brand has not accepted the Publishing Agreement yet, so its Publish is a type=button opening the modal
     (quiz-console.tsx line 200); in a form or not it is the same button.primary, and in LIVE it is absent (line 220) */
  const pub = [...sec.querySelectorAll('button')].find(b => /^Publish/.test(b.textContent.trim()));
  if (state === 'live') (pub.closest('form') || pub).remove(); else { pub.textContent = 'Publish quiz'; pub.setAttribute('data-fz', 'publish'); }
  /* Embed is on the page's title row now (quiz-header-actions.tsx), not in the status bar */
  const emb = [...document.querySelectorAll('main button')].find(b => b.textContent.trim() === 'Embed'); emb.setAttribute('data-fz', 'embed');
  sec.setAttribute('data-fz', 'row');
  return 'ok';
}, [state]);

const markRest = page => page.evaluate(() => {
  const main = document.querySelector('main');
  const ai = [...main.querySelectorAll('section')].find(s => /Build my quiz/.test(s.textContent)); ai?.setAttribute('data-fz', 'ai');
  const ed = [...main.querySelectorAll('section')].find(s => /Open editor/.test(s.textContent)); ed?.setAttribute('data-fz', 'edit');
  const fr = document.querySelector('iframe'); fr?.parentElement?.setAttribute('data-fz', 'preview');
  const ban = main.querySelector('.bg-app-success-surface'); ban?.setAttribute('data-fz', 'ban');
});

async function quizPage(page, h, state, saidWords = {}) {
  await h.wait(2500);
  await h.words(page, { ...brandWords, ...saidWords });
  const r = await row(page, state); if (r !== 'ok') console.log('  ROW: ' + r);
  console.log('  planted: ' + await plantScreen(page, withTestRun(screen)));
  await markRest(page); await h.wait(500);
}

export default {
  name: 'launch', prefix: 'zl', width: 2000, height: 1125,
  frames: [
    { id: 't', path: '/dashboard/quiz-builder/editor?tab=design', root: 'body', prepare: async (page, h) => { await applyTheme(page, h); screen = await grabScreen(page); console.log('  grabbed ' + (screen ? screen.length : 0) + ' characters'); } },
    { id: 'a', cutY: 1130, path: '/dashboard/quiz-builder', root: 'body', prepare: (page, h) => quizPage(page, h, 'never') },
    { id: 'b', cutY: 1130, stay: true, root: 'body', prepare: async (page, h) => {
        await page.locator('main button', { hasText: /^Embed$/ }).first().click(); await h.wait(1000);
        await page.evaluate(() => {
          const panel = [...document.querySelectorAll('div.max-w-md')].find(d => /Embed your quiz/.test(d.textContent)); panel.setAttribute('data-fz', 'panel');
          const lab = t => [...panel.querySelectorAll('label')].find(l => l.textContent.trim() === t);
          lab('A page').setAttribute('data-fz', 'rpage'); lab('A button + pop up').setAttribute('data-fz', 'rpopup');
          const q = (tag, t) => [...panel.querySelectorAll(tag)].find(e => e.textContent.trim() === t);
          q('h3', 'How it shows').setAttribute('data-fz', 'how');
          panel.querySelector('textarea[readonly]').setAttribute('data-fz', 'code');
          panel.querySelector('input[readonly]').setAttribute('data-fz', 'link');
          q('button', 'Copy').setAttribute('data-fz', 'copy');
          q('h3', 'Where it can be used').setAttribute('data-fz', 'where');
          panel.querySelector('textarea[name="origins"]').setAttribute('data-fz', 'origins');
          q('button', 'Save').setAttribute('data-fz', 'save');
        });
        console.log('  localhost left: ' + await invent(page, h));
      } },
    { id: 'c', cutY: 1130, stay: true, root: 'body', prepare: async (page, h) => {
        await page.locator('label', { hasText: /^A button \+ pop up$/ }).click(); await h.wait(700);
        await page.evaluate(() => { const i = document.querySelector('input[name="buttonLabel"]'); if (i) i.setAttribute('data-fz', 'btntext'); });
        console.log('  localhost left: ' + await invent(page, h));
      } },
    { id: 'e', cutY: 1130, stay: true, root: 'body', prepare: async (page, h) => {
        /* Copy, pressed: the button's label is all that changes (components/ui/copy-button.tsx: {copied ? copiedLabel : label}).
           Composed rather than clicked, because a real click writes to this machine's clipboard. */
        await page.evaluate(() => { const b = [...document.querySelectorAll('div.max-w-md button')].find(e => e.textContent.trim() === 'Copy'); if (b) b.textContent = 'Copied.'; });
        const ta = page.locator('textarea[name="origins"]'); await ta.fill('yourbrand.com');
        await page.evaluate(() => { const t = document.querySelector('textarea[name="origins"]'); t.setAttribute('data-fz-ph', t.getAttribute('placeholder') || ''); document.activeElement && document.activeElement.blur(); const p = [...document.querySelectorAll('div.max-w-md')].find(d => /Embed your quiz/.test(d.textContent)); if (p) p.scrollTop = p.scrollHeight; });
        await h.wait(500);
        console.log('  localhost left: ' + await invent(page, h));
      } },
    { id: 'g', cutY: 1130, path: '/dashboard/quiz-builder?embedOriginsSaved=1', root: 'body', prepare: (page, h) => quizPage(page, h, 'never', { 'Saved. Your quiz works on any website.': 'Saved. Your quiz now only works on the addresses above.' }) },
    { id: 'h', cutY: 1130, path: '/dashboard/quiz-builder?published=1', root: 'body', prepare: (page, h) => quizPage(page, h, 'live') },
  ],
};
