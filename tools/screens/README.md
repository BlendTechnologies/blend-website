# The screens rig: the product's screens, drawn from the product

The films on `/how-it-works` and the screens in the home page tour show the webapp. Until 2026-12-01 they were
drawn by hand from screenshots and drifted: nobody who would notice reads this repository. This rig draws them
from the product itself, by measurement, so "the product changed" is answered by running a command rather than
by a redraw.

```
node tools/screens/build.mjs                 every film that has a recipe
node tools/screens/build.mjs catalogue       one film
```

## The rule that matters most

**Nothing is written anywhere but files.** The webapp runs locally from the workspace (`apps/webapp`,
`npm run dev`, port 3000) against the **development** database, and `capture.mjs` checks that three ways: the
environment files a `next dev` there loads name the development project; before the test account's password is
typed, the sign-in page's own scripts name no other project; and the session the server gives is the development
project's. It refuses a webapp that is not on this machine.

**The door is shut before the first page loads.** A read (GET, HEAD) passes only to this machine's webapp, and
there not to `/api/` or `/auth/` (some of the webapp's GET routes write: a product click is recorded by one), and
to the development project. The one write let through is the sign-in form's own post, while signing in. Every
other request is refused and counted, service workers are blocked, and a request to any other Supabase project
stops the run. A state that can only be reached by saving is composed instead (below). The door guards against
what the product does when it is driven; a recipe is node code, so do not write one that opens a browser of its
own.

**The session file is a credential.** `--signin` signs in as the webapp's seeded test account and keeps the
session beside the frames (`.auth.json`, readable by you alone). It holds no password, but it is the account's
tokens: the frames folder must be outside this repository (the tool refuses otherwise, and `.gitignore` names the
file), and it is worth deleting when the work is done.

## What is here

| File | What it does |
|---|---|
| `build.mjs` | The one command: capture, compare, assemble, for each film. |
| `capture.mjs` | Runs a recipe against the local webapp. A frame that fails, or a session that has run out, fails the run and leaves no frame behind. Writes `<name>-<id>.json` per frame, `.live.png` (the product), `.frozen.png` (the drawing rendered alone, with the product's fonts) and `.diff.png`, and says how many pixels differ. Expect 0.03% to 0.4%: the remainder is the Next dev indicator at the bottom left and, on the Quiz page, the live preview. Anything else that differs is a bug to look at. |
| `freeze.js` | Runs in the page. One `<i>` per painted box, one `<span>` per line of text (placed where the browser put it, anchored by its centre or its right edge when that is how it was aligned, so a fallback font does not move it), the page's own `<svg>` with its computed colours, images, native controls drawn as Chrome draws them, same-origin frames drawn too. A scrolling container gets an inner `.fz-s` whose `top` is minus its scroll. What the page pins (`position: fixed` or `sticky`) comes back apart, so it can stay put while the page scrolls.  An element with a gradient mask (the report's cards fade text that runs past their box with one) is a box of its own that carries the mask.|
| `assemble.mjs` | Puts a film together: markup into `how-it-works.html`, rules into `films.css` between `/* film:NAME:start */` and `/* film:NAME:end */`, the film's entry in `films.js`. `--dry` prints the camera per beat and writes nothing. |
| `brand.mjs` | The brand every screen shows: Blend Demo. Its look (`LOOK` and `TINTS`, from `demo-look.json`; `tintSection` gives the selected screen's section the demo's colour for it), its products (`RANGE`, read from the workspace's `apps/webapp/scripts/demo-catalogue.json`), their photographs, `applyTheme` and `LOOK_STEPS` (the look into the editor's unsaved draft, panel by panel, then compared with the demo's theme value by value), `grabScreen` / `plantScreen` (see "The live preview"). |
| `demo-look.json`, `demo-look.mjs` | The live demo quiz's theme, the colour each of its tinted screens carries and (since 2026-12-03) the wording of the top of its results page as the brand saved it, and the tool that reads them again: one GET of the quiz's public page, one of its published definition and one of a recorded submission's results page, nothing started, nothing recorded. `node tools/screens/demo-look.mjs` says whether the look has moved; `--write` takes it. |
| `films/<name>.recipe.mjs` | The states of the product a film moves through. |
| `films/<name>.film.mjs` | The film: which state shows on each beat, where the camera is, what is pressed, typed or revealed. |
| `filmcap.mjs`, `sheet.mjs`, `crop.mjs`, `shot.mjs` | For reading the result: every beat of a film held still, pictures laid out on one sheet, a part of a picture, one element of a page. |
| `env.mjs` | Where the workspace, its Playwright and the local webapp are. |

## A recipe

```js
export default { name, prefix, width: 2000, height: 1125, frames: [{ id, path, root: 'body', stay, cutY, prepare(page, h) }] };
```

- One frame is one state of one page. `stay: true` keeps the page from the frame before (needed inside the editor,
  whose unsaved draft lives in the page). `cutY` leaves out everything below that line; `data-fz-cut="N"` on a
  frame or a scroller does the same inside it.
- `prefix` is unique per film and starts with `z` (`zc` catalogue, `zm` match, `zq` design, `zw` recommend, `zl` launch).
- `prepare` brings the page to the state with real clicks and typing first: the page's own client code runs and
  nothing is saved. `h.words(page, map)` replaces whole text nodes, `h.mark` / `h.markText` name an element
  (`data-fz`), `h.clickText(page, 'Label')`, `h.wait(ms)`.
- **Many states are reachable by address.** `/dashboard/catalogue?notice=shopify_public_connected&imported=1&added=51&updated=0`
  shows the real confirmations. Read the page's `searchParams` before composing anything.
- **Composing a state that would need a write:** only from the page's own parts, with the classes the source gives
  that state (clone a sibling button, give a dot the tone class `status.tsx` names, use the wording `lib/copy.ts`
  has for it), and say in a comment which source it follows. Never invent a look.
- A field that types itself: fill it, then set `data-fz-ph` to what it said before. The drawing then has `.fz-ph`
  under `.fz-tv`.
- Pictures: use `picUrl(slug)` wherever an image address goes. The rig answers it from the demo store's photograph
  for that product's serving form (`images/demo-<form>.jpg`) and writes that path in the drawing.

## A film

```js
export default { demo, recipe, frames: ['a', 'b'], rest, note, step, hidden: ['b:menu'], css: S => `...`, beats: [ ... ] };
```

- A beat: `{ ms, frame, swapAt, shot, press: [['f:mark', at]], type: [['f:mark', chars, at, dur]], flip, show, hide, css }`.
  `shot` is `'full'`, `'same'`, or `{ on: 'mark' | [x, y, w, h], s, vy, sy }` in the frame's own pixels (2000 wide).
  A mark is written `frame:name`. In a beat's `css`, `&` is the beat's selector.
- **Every film opens on the whole dashboard and ends on it** (founder, 2026-10-22). `films.js` allows 18 beats.

## The live preview

The Quiz page's "Live preview of your draft" records a test run when it starts, which is a write, so it cannot
load here. The editor's canvas is the same quiz runtime drawing the same screen from the same draft: `grabScreen`
takes it in the editor, `plantScreen` stands it in the preview frame.

## What the screens must and must not show

- The brand is **Blend Demo** everywhere: the demo store /try and /sample-report already show, in the look its live
  quiz has. An invented brand (Alder & Vale, with drawn bottles) stood here for one day and the founder's verdict
  on 2026-12-02 was "It looks mega fake". **Nothing about the brand is typed here**: a product's name, price and
  description come from the demo catalogue file, its picture is the demo store's photograph, and the look is read
  from the live quiz. The development catalogue is plain (no names of its own, no pictures), so each of its
  products shows as the demo store's product made of the same thing (`dev` in `RANGE`); one the demo store has
  no equivalent of keeps its development name. Prices are the demo's, in euros; never a dollar price
  (`tools/check-prices.mjs` holds every `$` on the site to `pricing.json`).
- Goal and tag names are the engine's, as the product shows them today. The development database is stale in
  places (`TODAY` in `brand.mjs`); fix those and say so. Never type a goal, a restriction or a count the product
  did not show.
- Addresses, ids and codes are invented and reserved: `blend-demo.example`, `yourbrand.com`, an invented quiz
  id; people on `example.com`, `example.org`, `example.net` only. Never a development id, never `localhost`.
- British English, no dash used as punctuation, no emoji.

## The grain

A Lit ground's grain is an SVG tile in the product. `assemble.mjs` and `screen.mjs` write it as a bitmap
(`tools/grain.mjs`, `images/grain-lit.webp`): scaled, the tile shows a dark line between its repeats in Safari,
small squares across the whole ground, which no comparison here can see because every one of them is Chromium's.
The frames keep the product's own tile, so the comparison with the product's picture still compares like with like.

## After a run

1. Read every frame's "differs from the product" line; look at `.diff.png` when it is above 0.4%.
2. `node tools/screens/filmcap.mjs . <out dir> <film>:<beats>`, lay the beats on a sheet, and read it: each beat
   framed on its subject, nothing cut through, no blank gap, no development id, no development product name where
   the demo store has one.
3. The checks in CLAUDE.md's before-merging list.
4. The founder sees it on desktop at 1440 before anything ships.
