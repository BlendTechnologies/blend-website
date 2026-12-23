# blend-website — working notes

The marketing site: static HTML, one file per page, styles and scripts
inlined per page, deployed by Vercel from `main` with `cleanUrls`. There is
no build step and no package.json; what is in the file is what ships.

## Product UI

**The site shows the webapp in ten places, and since 2026-12-01 six of them
are drawn from the product itself.** The home page's tour (`#product`) has
four screens; `/how-it-works` plays a film for each of its six steps. Until
then every one was rebuilt by hand from the founder's screenshots (21 and
22 October), and drifted: on 30 November the founder asked "the editor has
changed, the catalogue edit too. Did you notice?", and nothing here had.

| Where | What | How it is made |
|---|---|---|
| Tour 01 | the quiz builder (`.bx > .ed`) | by hand, from measurements of the product (2026-11-30; in the demo's look 2026-12-02) |
| Tour 02 | the results builder (`.bx.fz`) | **captured** (`results`) |
| Tour 03 | Analytics (`.ax`) | by hand; invented figures that add up |
| Tour 04 | Contacts (`.cx`) | by hand; invented shoppers |
| Films 01 to 05 | Catalogue, Match, Design, Recommend, Launch | **captured** (`catalogue`, `match`, `design`, `recommend`, `launch`) |
| Film 06 | Analyse (`.ax.vx`) | by hand, from the tour's Analytics |

**Captured means `node tools/screens/build.mjs [name ...]`** (its README is
the manual). The webapp is run locally from the workspace against the
development database, signed in as its seeded test account, behind a door
that lets through only reads of that webapp and of the development project
(some of the webapp's GET routes write, so `/api/` is shut too); a recipe
(`tools/screens/films/<name>.recipe.mjs`) brings it to each state a film
shows; `freeze.js` draws the state as static markup, one box per painted
element and one span per line of text, where the browser put them; and the
drawing is compared with the product's own picture (0.03% to 0.6% of pixels
differ, the development server's indicator). A film file says the beats:
which state, where the camera is, what is pressed or typed. The result is
written into `how-it-works.html`, `films.css` and `films.js` (or, for the
tour's screen, `index.html` and `product-screens.css`) between markers.
**Never edit between the markers: change the recipe or the film and run it
again.** `sources.json` calls these pieces `captured`, and `tools/refresh.mjs`
names the command for each whose sources have moved.

Rules a captured screen keeps, each learnt the hard way:

- **Nothing is written but files.** A state that needs a save is reached by
  its address when the page has one (`?notice=...`, `?synced=51`,
  `?published=1`) and otherwise composed from the page's own parts, with the
  classes and wording its source gives that state, the source named in a
  comment. The Quiz page's live preview records a test run when it starts,
  so the editor's canvas, which is the same runtime drawing the same screen,
  stands in for it.
- **The brand is Blend Demo, and nothing about it is invented.** For one
  day (1 to 2 December 2026) the screens showed an invented brand, Alder &
  Vale, with bottles drawn as SVG, because the founder had asked for "fake
  products, pictures, and different name". His verdict on seeing it live:
  "Why did you create Alder & Vale? It looks mega fake". So: the look is the
  live demo quiz's own theme (`tools/screens/demo-look.json`, read from the
  quiz's public page by `demo-look.mjs`; "We have changed what the demos
  quiz looks like", same day); the products are the demo store's
  (`apps/webapp/scripts/demo-catalogue.json` in the workspace: names,
  prices in euros, descriptions); the pictures are the demo store's
  photographs, one per serving form (`images/demo-*.jpg`). Do not draw a
  product picture again: a drawing of a product reads as a mock-up and makes
  the real screens round it look like one too.
- **The look is more than the theme since 2026-12-02** ("Last demo is now
  online, check it out and update"). Each section of the demo's quiz has a
  colour of its own, which is not in the theme but on each screen:
  `demo-look.json` keeps them too (`tints`, by the screen's stable id, read
  from the quiz's published definition), and the Design film gives the Goals
  section its colour the way a brand does for one section (the screen's
  Style tab, Tint, "Apply to this section"). The editor's canvas shows a
  screen's own style on the Content tab and the brand's on the Design tab, so
  the film's goals question is amber under Design and violet under Content,
  as the product has it. The demo's goals question also sets its own answers
  in two columns of boxes; the film leaves that one override out, because its
  Answers beat is about the brand's style. The report is the product's own
  Demo layout (webapp #1910), picked on the Style tab by the Recommend film
  and the tour's results screen: it is the live demo's arrangement, colours
  and photograph fit, so nothing of the report's look is typed either. The
  live demo's theme is that template exactly; `demo-look.mjs` still reads the
  demo, never the template, because the demo is what a visitor sees.
- **And more than the theme and the template since 2026-12-03: the words at
  the top of the report are the brand's too.** Hours after the films were
  captured the demo's results page was reworded in its editor: the title
  became the customer's first name in a light italic beside the logo, the
  section headings regular weight, the sentence grey. The founder sent two
  pictures ("What it shows, what it should show"). That wording is the
  brand's (`report_config.labels` and `labelStyles`), it is in neither the
  theme nor the quiz's definition, and no public payload holds it as data, so
  `demo-look.mjs` reads it as the page renders it: a third GET, of the
  results page of a submission this site already records (nothing is
  submitted), kept in `demo-look.json` as `report`. The development brand has
  the product's default words and the door refuses a save, so the capture
  COMPOSES it, as it does the demo store's product names
  (`brand.mjs`, `demoReportWords`, run whenever a preview settles): the
  title's markup with the name the product's own editor shows for its preview
  person (read from the workspace's `lib/report/persona-answers.ts`, never
  typed: it was "Sample" in the founder's screenshot that morning and "Alice"
  by midday, webapp #1922, and the film was captured twice in one day to
  follow it; a live customer's page carries their own), the sentence with the number of
  products the plan SHOWS (it said four over three cards until then), and
  each heading's emphasis, found by its words. `node tools/screens/demo-look.mjs`
  says when any of the three parts has moved. Run it before believing a film
  is current: the demo's editor is used daily and nothing in a repository
  says so.
- **The accent is the one thing not taken from the demo's theme, since
  2026-12-08.** The founder, with three pictures of the live demo's rose,
  violet and green sections: "in demonstration videos and screenshots,
  instead of using that lit brown, use any of the three colours attached".
  The demo's accent is a brown, and under a Lit ground the accent is also the
  light, so every screen outside a tinted section (the welcome, the editor's
  Design tab, the whole report) glowed brown. The screens take the demo's own
  Goals colour as the brand's accent (`brand.mjs`, `ACCENT_FROM`: read from
  `demo-look.json` by the goals question's id, never typed), and the report's
  Highlights takes the same once the Demo layout is picked (`demoLayout`).
  Violet, of his three, because a report says things in green and red and an
  accent of either would blur that. Tour 01 is typed, so its canvas, its
  Colours panel and the two floating cards were changed by hand from the new
  Design frames. The live demo is untouched: /try and Alex's sample report
  still show its brown, because they show the demo as it is.
- **A title the brand has hidden is hidden** (2026-12-08). The demo switched
  its report's title off; the product keeps the heading for screen readers
  (`sr-only`) and draws nothing. `demo-look.mjs` read the words and not the
  class, and the first capture of that day drew "Your wellness plan" in bold
  beside the logo, which no customer sees. It now records `title.hidden` and
  the capture gives the heading the product's own class for that state.
- **The films show the editor's sample customer, ranges and all, or not.**
  A real customer's report gives calories, carbohydrate and fat a range since
  the first week of December; the product's own sample customer
  (`apps/webapp/lib/report/sample-recommendation.ts`) still carries one
  target for each, so the editor's preview, and the Recommend film drawn from
  it, say "Target 2,200 kcal". Protein, fibre, free sugars and saturated fat
  show their bands. That file is the webapp lane's; when it moves, one run of
  the rig brings the film with it. Do not type a range in.
- **The Catalogue is read the way its pager walks it** (`cataloguePages`).
  The recipes asked for pages 1 to 5 and stopped at an empty one; the product
  now answers a page past the end with a database error, which reloads the
  development server's page and takes the next frames down with it.
- **What the engine computed is kept; only what belongs to a brand is put
  in.** The Recommend film's plan is the product's sample customer: its
  products, tiers, reasons, macros and breakdown stay, and each product
  takes the name, description and photograph of the demo store's product
  made of the same thing. One the demo store has no equivalent of keeps the
  development catalogue's name. Three products, by the founder's rule for
  that film ("show case 3 products that's enough"): the first three of the
  plan that the demo store also sells.
- **Never type a goal, a restriction or a count.** In the Match film every
  reference is one of the product's own, and the cards in view are the real
  matched cards of those references. A product made of more than one
  ingredient is shown where the window recognises it and not as a card,
  because a combined product's tags are all of its ingredients' together.
- **The development database is stale in places.** It still says "Boost
  Energy" and counts a retired goal; a recipe shows what the product shows
  today and says so (`TODAY` in `brand.mjs`).
- **Invented ids and addresses only**: `blend-demo.example`,
  `yourbrand.com`, one invented quiz id (founder: "make sure you add fake
  codes and links"). No development id is written in a recipe; an address
  that holds one is read from the product at run time.
- **Every film opens on the whole dashboard and ends on it** (founder,
  2026-10-22), and keeps the story he directed for it: the beats are listed
  in each film's file and above its rules.
- Recommend comes before Launch since 2026-10-22 ("results should go before
  embed"); the anchors `#recommend` and `#launch` stay with their content, so
  `#step-4` is Launch and `#step-5` Recommend.

What is still drawn by hand, and what keeps it honest:

- **Words** come from `apps/webapp/lib/copy.ts`, and **counts** from the
  webapp's own enums (`lib/schemas/theme.ts`: 12 layouts, 4 answer styles,
  6 button styles, 8 transitions). The `webapp-words` and `webapp-enums`
  pieces in `sources.json` hold the tour's labels and its cards' counts to
  them. Check there before changing a card.
- **Tour 01** is `.ed` inside `.bx`: the editor at the product's own
  1486 x 836, scaled by 2000 / 1486; `data-s` on it tells the tour's script
  the factor, because its cards measure where they detach from with offsets.
  Five right panels, one per rail item, shown by opacity. It could be
  captured like 02; it has not been.
  Its look is typed, unlike the captured screens': when `demo-look.mjs` says
  the demo's look has moved, the canvas rules, the Colours panel's values and
  the cards over it (`.fx-sw`, the font and size on the Typography card, the
  tiles marked on) are changed by hand from a fresh capture's Design frames.
  A picture in it needs `.bx` in its selector: `.tour-media img` makes every
  picture fill the frame, and the logo was invisible for an hour because of it.
- **The hero's plan cards keep their layout** (founder, 2026-12-08: "you
  probably need to update hero product cards", then, of a card redrawn to
  the product's own, "the layout was better before"). An update to a drawn
  piece changes what is stale and nothing else. What the cards gained is
  what the product's card has gained since they were drawn: the demo
  store's photograph in the small frame, by serving form, and one line above
  the button (`.pc-foot`) with the fit dots, in the product's greens and
  darker for a closer fit, and the price. The line takes the card's free
  space, so the button stays at the foot and a card is as tall as before
  from 1280 up (301). Where the words already filled the card it grows: by
  11 at 1200, by 33 on a phone of 390, and by 51 at 360 and below, where the
  price drops under the dots. From 901 up the stage still ends inside its
  frame (closest from 1199 to 1260, 5 short); below that the hero is
  stacked and is simply that much taller. The products,
  reasons, fit and prices are Jane's, invented like the rest of the hero
  (two prices are the demo store's for the same product). The breakdown
  slide is untouched.
- **Analytics shows invented numbers that add up**: 1,284 starts, 912
  completions, 486 who clicked and 231 who added to cart (shares of the 912,
  as the product measures them since 2026-11-29), four products a plan,
  EUR 27 a product. The product has no Purchased row or tile any more and
  neither does the drawing. Never fill in a figure the product cannot
  produce. It is not captured because a capture would show the development
  seed's figures; compare it with the product over a period that has data.
- **Contacts shows invented shoppers** on the reserved example domains,
  never a real list, and the button is **Remove**, never Erase. In the
  product, Remove takes someone off the list and out of the export, and a
  full erasure goes to contact@blend-technologies.com. The site must not
  promise more than that.
- The tour's floating cards are the site's own, not the product's. Each says
  a count; when a capture changes what a panel lists, check the card (on
  2026-12-01 "What the card shows" went from 7 fields to 8).

The films' loop lives in `films.js`, so any page can play one: a
`<figure class="film">` around a film's `.hw-screen` plays while half of it
is on screen. /how-it-works is a film's source; a copy elsewhere is held
equal to it by `node tools/check-screens.mjs`. No page plays a copy since
2026-10-22. The page's inline style comes after `films.css`, so a films rule
that must beat one of the page's own wins on specificity, not on order.

The lesson from before still holds: a copy of the product UI drifts from
the product, and nobody who would notice reads this repository. The fragment
that used to sit on `/sample-report` disagreed with its own breakdown for
months; that page now embeds the live report instead. `/how-it-works` dropped
its six screenshots for drawings, and five of those drawings for captures.
`tools/scope-mockups.mjs` and its exports are deleted; `tools/screens` is the
pipeline, for the screens it covers.

`blend-mockups/` still exists and holds exactly one thing: `science/`, the
engine's own exports that `/science` is written from, produced by
`algorithms/personalization/tools/export_science_facts.py` and
`export_engine_trace.py`. The folder keeps its name because those two
exporters write to it by path and they belong to another lane.

## The design system

`docs/DESIGN_SYSTEM.md` in the workspace is the source, agreed with the founder
on 2026-10-20, for this site and for the webapp after it. `theme.css`'s "THE
SYSTEM" block carries its tokens. The three rules, in short: surfaces are
neutral (white, zinc greys, near-black, glass in those tones, nothing beige);
colour means something (green, yellow, red, on small things only, never alone);
gold is Blend (actions and active state, never status or data). Measure
contrast from rendered pixels, never from tokens, especially on glass. The
hero's quiz and plan are a fictional client's theme and are exempt from the
gold rule on purpose.

**The ground has light on it** (2026-10-22, founder: "add some soft gradients
to white background. holistic and discreet"). `theme.css` paints soft grey
light and a faint grain on `body::before`, fixed to the window, under every
page. Two consequences. A section that paints its own white hides it, so
sections are transparent and cards are white with a hairline (the plans,
the use-case cards); grey boxes are gone. And a page must not take
`body::before` for anything else: /how-it-works and /science did, below
560px, with a wash from an old light hero, and lost the light on phones.
The workspace's surfaces spec reads it at 390 and 1440 on every page.

**A frame round a screen is glass** (same day, "soft, holistic, glass
effect"): a 5px rim of white frost with a hairline either side and the one
soft shadow, from the `--glass-rim` and `--frame-*` tokens. The homepage
tour and the films use the whole recipe; /how-it-works leaves out the
backdrop blur, which over the ground light changes nothing visible and made
the phone capture of that page flaky.

**The engine's window is not a screen and has no frame** (founder,
2026-12-07, of the homepage's terminal: "Remove the weird border of this
engine"). It wore the glass frame from 2026-10-31. Round a screenshot the
frame says "this is a picture of the product"; round a window that is
already a dark card on a white page it was a pale band with a grey line in
it. The homepage's is now the window alone on a 20px corner, as /science's
has always been. The frame stays on the tour, the films and the sample
report.

**The bar is a pill once the page moves** (2026-10-31, founder, from
superpower.com: "stays like it is on page load, and as soon as you scroll,
becomes like this"). `nav.css`: at rest the bar is as it was; with `.scrolled`
the bar's own box goes clear and `.nav-inner` closes into a floating pill,
840 wide, 46 tall, 15 from the top, black at .6 over a blur, white type. On a
phone it is the screen less 12px either side, and it is NOT a pill while the
sheet is open (`:not(.open)`): a translate or a backdrop-filter on the inner
would make it the sheet's containing block and the sheet would come out the
pill's width. The bar's box keeps `--nav-h`, so nothing under it moves.

**The footer is the page** (same day: "in white as a continuation of the
page"). `<footer class="footer">`, ink on the page's white, on every page.
Where a page has a closing call to action it is a dark card of its own
(`.closer`, `.sc-reveal` with four corners) with the footer under it; where
it has none (the legal pages, the three use-case articles) the footer opens
on a hairline at the content's width. Each page still carries its own
`.footer*` rules inline; they were mapped from white alphas to the ink
tokens in one pass, and a new page copies a current one.

**The trust card** (same day, from superpower's "We value your trust"): a
dark card on the homepage between the prices and the questions, three
badges and one sentence. Only what `/privacy` and `/sub-processors` already
say: the ICO registration, UK GDPR, the EU processing region. No SOC 2 and
no EU AI Act until there is a report or an assessment on file; a badge is a
claim. The sentence's four claims are the policy's.

**Larger screens** (same day: "a version that fits in larger screens"). The
homepage's `--content` and the bar's `--nav-w` widen in steps from 1680
(1480, 1600 at 1920, 1760 at 2300), and the display type and the captions
under the six tiles and the engine's three steps go up with them, at the
end of the homepage sheet so they beat the base sizes. Body copy stays at
its reading size. A real CSS `zoom` was tried first and rejected: the
page's scroll holds mix `offsetHeight` with `innerHeight`, and 21 viewport
units would all need dividing by it. The inner pages followed the same
day ("do the same for the inner pages"): the same steps from each page's
own base (a 1200 page goes 1340, 1460, 1620), the hero's `.ph .h1` and
inner column with them, and How it works' step headings and leads. The
documents (the legal pages, the three articles) keep their measured
reading column, which legal.css caps on purpose, so there the widening
reaches the hero and the footer.

**The FAQ rows carry no fill**: `theme.css` leaves `.faq-item` out of the
glass list, because white glass on the lit ground read as white slabs.

## The use-case articles

`/use-cases/shopify`, `/use-cases/supplement-brands` and `/use-cases/compare`
are documents, not landing pages (founder, 2026-10-22: "more like use
cases/blogs not pages with heroes, animations, etc. More academic/papers
like", superpower.com/biomarkers as the reference). A plain title and
standfirst, a summary, numbered sections with rows between hairlines, a table
where something is compared, the questions, further reading, and a quiet
card to try it. They sit on the legal pages' frame (`legal.css`, `legal.js`:
the contents beside the text, marking the section in view) with
`article.css` on top. No hero card, no films, no closing card. Keep it that
way: a film or a hero added back to one of these is the thing the founder
asked to remove.

## Prices

One price and no plan. The founder, 18 December 2026, asked whether a plan
exists: "No plan. But can build a custom thing." On 19 December: "a good
starting point is 2.9% per success". So a brand pays 2.9% of the recommended
products its shoppers buy, and nothing else: no fee per quiz, no free
allowance, no cap. It is a starting point that he may change. The pricing
section is one statement: free to install and set up, the share, and one link
for a custom arrangement. The three tiers, the toggle, the currency switch,
the plan card and the 15-day trial are gone.

- `pricing.json` holds the rate under `rates`, once. `node
  tools/check-prices.mjs` compares it with the `data-rate-*` attribute and the
  figure in `#pricing`, and with every answer that begins "Blend is free to
  start.", and refuses a percentage that differs, or an amount in cents or an
  allowance that `pricing.json` does not publish. A rate changes in
  `pricing.json` first, on the founder's word, and only once the figure is in
  the workspace's product facts.
- A sale is an order after a click on a recommended product, and the share is
  taken on the recommended products only, before tax and delivery, less
  refunds: his answer of 18 December. He also wants purchases by shoppers who
  come back later to count, so do not describe how a sale is counted more
  closely on the site than "recommended products your shoppers buy". The
  Terms' section 9 carries the definition: a purchase of recommended products
  that Blend's records tie to the shopper's quiz, within the period shown in
  the brand's account. It names no click and no number of days, so it holds
  when the ways of tying a purchase to a quiz widen.
- What a customer that does not sell pays is not decided. The site says only
  "Something custom? Talk to us".
- The headline and the wording are his. Change them only on his word, and
  carry a change through every page that repeats it: the hero strip, the
  `/how-it-works` hero line, the FAQ answer on pricing, `/try`, the use-case
  pages, the compare page and the structured data.

Run `check-prices.mjs` before merging anything that touches a price or the
pricing section.

## The Science page

`/science` states what the engine does, so none of those figures are typed
here. `blend-mockups/science/science-facts.json` is generated from the
engine by `algorithms/personalization/tools/export_science_facts.py` and
arrives with the mockup export;
`node tools/sync-science-facts.mjs` writes everything between the
`science:body` markers from it, the goals and their sub-goals included. To change one
of those numbers, change the engine and regenerate — editing the page by
hand will be overwritten, and `--check` refuses a stale page.

Before this existed the strip claimed 30+ scored product attributes where
the scorer reads 25, and the rails showed 37 of the engine's 41 goals under
a heading promising every goal a customer can pick.

## The sample report

`/sample-report` is drawn here, not embedded (2026-10-22). It embedded one
live demo result from the webapp until that result was deleted with the
demo account's data, and the page showed "Page not found" inside its frame
while the check guarding it passed: it read the 404 as "could not reach".
An embedded result can be taken down by anything that touches the demo
account, and nothing in this repository can see it go.

- **Every figure is the engine's.** Three reports, three files (2026-11-11):
  `sample-report-{alex,sam,helen}.json` each vendor a persona's request (the
  answers by their stable ids; Alex's are also `demo-answers.json`), the run
  that answered it (`run`: submission, recommendation, publication, when) and
  what the demo's results page showed for it: the picks with their tiers,
  reasons, forms, timings and cautions, nine macros, the gaps, the notices,
  the report's own words. `node tools/check-sample-report.mjs` refuses when a
  report shows anything its file does not.
- **The reports are replayed and drawn by `tools/replay-sample-report.mjs`**
  (2026-11-15; until then the replay lived in a session scratchpad and the
  figures could be checked but not re-run). `--plan` is read-only and says
  whether each recorded request still fits the live quiz, with the webapp's
  own visibility rules. `--extract` reads the recorded submissions' pages
  again. `--report` replays each persona through the public embed API, reads
  the rendered results page in the workspace's Playwright, and says what moved
  against the file; `--write` does that and writes the file, redraws the
  report and the answer transcript, and stamps `sources.json`. **A replay is a
  real submission on the Blend Demo tenant** and counts in its analytics, so
  nothing replays without a reason. `--redraw` draws the page from the files
  with no network, and `--redraw --check` runs in CI: the cards, chips,
  macros, breakdown and notices of each report are what its file draws, so a
  change to that markup is made in the tool, never on the page by hand. The
  chrome around them (hero, headings, retake, the score stand-in) is the
  page's. A page that reads no products, a bar in a colour the page has no
  class for, a macro label the tool has never met: "not measured", and nothing
  of that persona is written.
- **The reader follows the results page as redesigned on 2026-11-19 and 20**
  (webapp #1583 to #1605; tool mended 2026-11-20). A product is a list item
  under "Recommended products": name, tier badge, goal pills, sub-goal pills,
  the why, a When/Serving row with hidden labels, "Your match" dots, price;
  its dialog repeats that with the full description. The cards under "Other
  products in this range" are alternatives, listed by name in the file
  (`other_products`) and never read as picks. Each product now records its
  sub-goal pills (`subtags`) and dots (`match`), the heading its sub-goals
  (`subgoals`), the score its band, sentence and colour, a breakdown row its
  bar colour, a macro its note, and the products under "Other products in
  this range" in full (`other_products.items`). The first reader keyed on every dialog
  and a "Why:" prefix; on 2026-11-20 it read 29 alternatives as picks and no
  why at all, and the guard refused all three personas, as it should. When
  that happens again, mend the reader and read the day's submissions back
  without making new ones: `--extract alex=<submission id>[:<recommendation
  id>]`, and `--write` with the same form writes them.
- **The drawing is today's webapp** (founder, 2026-11-20: "the drawing needs
  to be today's version of the webapp"; webapp `components/wellness-report.tsx`
  as on main that day). Each block keeps its template as the product defines
  it: Storefront and Classic draw the cards presentation (a square photograph
  with the tier on it, the name, goal pills in the brand's accent when they
  are the customer's own goals, sub-goal pills, the reason and description
  faded at a fixed height, and a floor with "Your match" dots, the price and
  the button); Essentials draws rows (a 160px thumbnail, the words held to its
  height, a side column with the same three things and the expand). After the
  plan, "Other products in this range" open, nine then "Show N more", in the
  same presentation; the safety briefing boxed; the score with its band and
  sentence; a note under a macro tile; breakdown bars in the row's colour;
  the bars in the webapp's own colours. All of it is in `sample-report.css`
  under `.sr-report`, so the homepage's drawing of the plan does not move. The
  page's chrome holds each brand's wording (headings, the button's label on
  `data-add`, the retake and the footer) and empty list markers
  (`<!--/list-->`, `<!--/others-->`) the tool fills; the page is about 600 KB
  with the alternatives drawn in full, most of it repeated markup that
  compresses well.
- **And as renamed on 2026-12-02** (webapp #1899 to #1908; reader mended the
  same day against the recorded submissions' pages, no new submission). The
  sections are "About you", "What you want to work on", "Your plan", "Your day
  at a glance" and "Nutrients to focus on"; the intro counts products ("we
  have chosen 4 products for you", the count in the brand's accent) where it
  counted key areas, so the file's `key_areas` is `plan_count`; the dots are
  "Fits your answers"; a nutrient's food line opens "Found in" and a row may
  say one thing more under it (`notes`). A block that uses the product's own
  wording takes the new words by hand, in the page's chrome; a block whose
  brand worded a heading its own way ("Your stack", "Your priorities") keeps
  it. The three looks are the page's three example brands and did not move:
  none of them is the demo's look, which is why Alex's dark report still has
  gold buttons while the live demo's are white.
- **And a reason in parts since 2026-12-03** (met on that day's replay, the
  first after the engine began sending it so). The expanded card of a new
  recommendation no longer has one paragraph labelled "Why:": it sets the
  reason out under "Why it's for you", "What it does" and "How it fits", and
  the row keeps one line. The reader refused every pick of all three
  personas ("no why read"), as it should, AFTER the three submissions had
  been made, because `--report` replays before it reads. It was mended
  against those submissions and they were written with
  `--write alex=<submission>:<recommendation> ... --runs <dir>`: no fourth
  submission. **Before a replay, run `--extract` first** (a read of the
  recorded pages): it catches a page whose words or layout moved, though not
  this, which only a new recommendation shows. A product records its parts
  (`why_parts`), the expanded card draws them above the description as the
  product does, and the check holds each heading and sentence to the file.
- **A macro tile reads against a band since 2026-12-04** (the product's
  option A, webapp #1939 to #1944; the range bar and its word of #1936 lasted
  one evening). Where the engine sends a band, the tile has no percentage and
  no word: the grey track is the scale, a green tint over part of it is where
  to be, and a tick is the reading, green inside and amber outside. A tile
  outside its band opens with an i, a native disclosure laid over the tile,
  which says how far out the reading is and, where there is one, a tip (the
  engine's `{prefix}_tip`, or the reviewed notice for protein above its upper
  figure). A tile turns amber only past the engine's tip margin, so a tick can
  sit just outside the tint and stay green: the reader takes the colour the
  product painted, never the geometry. Such a tile records `band` (low, high
  and the tick, in percent of the track) in place of `pct`, and `info` when it
  has an i; the drawing is `.rp-mband` and `.rp-minf`; the check holds both to
  the file, tile by tile. The tiles are 160px and their bars 8px since then
  (the breakdown's stayed 5px until #1946, below). Water's bar fills and prints no figure since
  webapp #1945 (founder, 2026-12-04: "remove percentage from water"): such a
  tile records `fill`, the width the product gave the bar, in place of `pct`,
  and is taken as having no figure only when the line beside the bar holds no
  words at all. **The reader broke on the recorded pages, with
  no engine change at all**: the i is the tile's first child, and the figures
  were read as the first two. `--extract` found it before a replay, which is
  what it is for; run it again on the day, and again just before the replay:
  the product's cards changed six times in a day and a half, twice inside one
  hour while this was being written.
- **One bar everywhere, the i in the tile's own flow, and a band that follows
  the cart, since 2026-12-04 as well** (webapp #1946 to #1949, drawn here on
  2026-12-07). Every bar on a report is 8px and round at both ends, and its
  track is the text colour of what it sits on at 15%: the card's
  (`--rp-strong`) on a tile, the page's (`--rp-text`) on a row of the
  breakdown. What the cart adds to a bar that fills sits BEHIND the diet's
  part, from the start of the bar to the new total, so the script sets it to
  food plus cart, not to the growth. The band's tint is 55% (35% before) and
  the tick has no ring. The open i is no longer laid over the tile: it takes
  the tile's place in the flow on the card's own surface, the figures and the
  bar step aside, its lines are the size of the tile's target line, and the
  row is a floor (`minmax(160px,auto)`) that grows if it must. And a band
  whose tile has products behind it follows the cart: the product writes
  everything its script needs on the bar (`data-band-cart`), puts a third
  part between the tint and the tick, and marks the figure it rewrites. The
  reader keeps it as `band_cart`; the drawing writes it on a report whose
  button adds to a cart, for the products that report draws a button for
  (`data-band-cart`, a `<u>` between the tint and the tick, `data-amt` on
  the figure); `sample-report.js` moves the tick, shows the cart's part,
  rewrites the figure and the i's distance, and hides the i once the reading
  is inside the band, with the webapp's own arithmetic
  (`lib/quiz/macro-card-cart.ts`); the check holds all three to the file.
  Today only protein carries shares, so only Alex's protein tile moves.
  Measured beside the product in a browser, tile for tile: track, tint, tick,
  the open panel's lines and where the i sits.
- **Those four changes landed the same morning as #1945 and went unseen for
  three days.** The drawing was matched to #1945 at 10:36 on 4 December and
  the product moved four more times by 11:55. On 2026-12-07 this session
  asked "has the product moved since?" with a hand-written `git log --since`
  on six paths and a noon cut-off, answered no, told the founder so, and was
  wrong: `--extract` refused all three recorded pages minutes later, before
  any submission, which is what it is for. **To ask whether the product has
  moved under a report, run `--extract`; for anything else in
  `sources.json`, `node tools/refresh.mjs`. Never a log written by hand**:
  it checks the paths and the dates somebody thought of.
- **Replayed a third time on 2026-12-07** (founder, shown the tiles:
  "calories should show a range too"; the engine's batch of 4 December sends
  it). Calories and protein read against a band on all three, every i
  carries a tip, Sam's report has the protein notice and a zinc line in the
  safety flags, and his protein products left the plan. These were the first
  real pages to carry a calorie band, a macro notice or the safety flags box,
  all three written here from the product's source beforehand, and the
  reader read all three pages whole at the first attempt. The demo tenant is
  now named Blend Wellness, so the heading over the other products is "More
  from Blend Wellness": it is the file's, as read.
- **Check a class name is free before drawing with it.** The band was first
  drawn as `.rp-bd`, which is a row of the breakdown, then as `.rp-band`,
  which is the header's band; both times the check passed, because it holds
  the page to the files and says nothing of what a stylesheet does to a
  borrowed name. Measuring the drawing against the product in a browser showed
  it (a track 200px wide where the product's is 254). `git grep` the name in
  the stylesheets, the scripts and the page first, and measure after.
- **The lines under the macro tiles are read since 2026-12-03, and were
  silently dropped before it.** The engine's own macro notices sit there
  (`data-macro-notices`, webapp #1938, the file's `macro_notices`); no page
  has carried one yet, so that half is written from the product's source and
  proved only on lines put into a file for the purpose. (The lines on what to
  cut back on, `data-excess-signposts`, sat there too until option A moved
  that advice into each tile's i; a file that still records `macro_cutbacks`
  is refused.) Sam's file was two lines short of the demo's page and nothing
  said so, because the reader only read what it knew to look for; nobody saw
  it, because his look hides its detail section. Anything else with words
  under the tiles is refused as unread, and a block outside the macro section
  too. **On a look that draws no macro cards (Sam's), the notices are drawn
  among the safety notes instead**, as the product does when a brand turns the
  macro cards off: they are reviewed safety wording and must reach the person.
  **When a reader is mended for one new thing, look at what else sits beside
  it on the page**: `data-*` attributes name the product's blocks, and one the
  tool has never heard of is a block it is not drawing.
- **The safety flags are read since 2026-12-04, before any page carried
  them.** A nutrient over its safe upper limit, or (webapp #1944) one whose
  food alone reaches it, in the engine's reviewed words, is set in a box of
  its own after the boxed notes (`data-safety-flags`). Its heading is a pill
  in an `h2`, and the reader found the boxed notes by `h3`, so the box would
  have been dropped in silence the first time a report had one. It is read by
  the product's mark, recorded as `safety_flags`, drawn as `.rp-flags` and
  held to the file; and any line among the safety notes (`data-safety-wrap`)
  that is none of the kinds the reader knows is refused as unread. It too has
  met no real page: look at the first one beside the product's.
- **No logo on any of the three reports, and Alex's title is not bold**
  (founder, 2026-12-03: "you gave the blend logo. Remove everywhere." and
  "Your wellness plan -No bold please"). Alex's report had a square "B." until
  that day. Asked to "change logos", this session put the Blend wordmark
  beside all three titles, and it was the wrong reading: he wanted them gone.
  A report here opens on its title alone. **Do not give these reports a
  logo, Blend's or an invented one, without his word.** Alex's title is set
  regular (`--rp-head-weight:400` on her frame), which a brand does in the
  product by unbolding the title's words; her section headings are as they
  were, because he named the title.
- **The ground behind a report is the product's own, drawn by the product's
  code** (2026-12-03; founder: "Make sure the designs are up to date and are
  sick. Use some of the new effects on background"). Since webapp #1879 to
  #1899 a brand picks the ground behind its results page (Plain, Lit, Gradient,
  Soft, Glass, with an optional tint). Each frame names one (`data-ground`,
  `data-ground-tint`): Lit behind Alex's dark report, Gradient with a tint
  behind Sam's, Glass behind Helen's. `node tools/sample-report-grounds.mjs
  --write` imports the workspace's `apps/webapp/lib/theme/background-wash.ts`,
  calls it with the three colours on the frame (`--rp-paper`, `--rp-text`,
  `--rp-accent`) and writes the layers, their geometry, the card's opacity and
  its edge between the grounds markers in `sample-report.css`. **Never type a
  ground, and never change one of those three colours without running the
  tool**: `--check` refuses a rule drawn for other colours, in CI too. The
  report element is now the surface (full width of its scroller, the 1280px
  column kept by its gutter), a card on a ground is translucent as the
  product's is, and a report on a ground fills its frame. The same day the
  top of the report took the product's sizes of 2 December: the title is the
  brand's heading size and a quarter (`--rp-head-size`, 32 unless the brand
  set another), a section heading three quarters of it, the sentence 18px;
  four tiles across where the detail runs full width; the expand control has
  no border; the card's fade is a mask.
- **Melatonin shows on Alex's report since the replay of 18 December
  2026.** The engine's legality gate removes it for a submission read as
  coming from the UK (prescription-only there). That replay was read as
  coming from France, where the gate lets it through, so Calm Night Complex
  sits under Optional with its caution line. The founder, shown it the same
  day: "its fine". The country is the hosting platform's reading of the
  connection the replay ran from, so the next replay may differ again.
- **The reports draw no buy button since 18 December 2026**, because the
  demo's results page has none: its store links were removed on 8 December.
  The reader records that as `no_buy_controls`, the check holds such a file
  to drawing no button and no product id, and no bar follows a cart. A
  replay after the demo's links come back brings the buttons and the moving
  bars back with no change here.
- **Two spellings are the site's, not the engine's**: the em dash in the
  algae oil's name is a comma, and "Healthy Aging" is "Healthy Ageing". The
  demo catalogue has had prices and photographs since it moved onto a shop
  (2026-11-27): the cards show its euro prices, and its photographs by
  serving form, copied into `images/demo-*.jpg`.
- **It is a one-pager, and stays one** (founder, the evening of 2026-10-22,
  after a rebuild with a hero, a guide and a closing card that morning: "It
  was better before. Quick one pager for clients to open as before. No
  hero."). The notice strip, the pitch card, the three customers, then the
  report across the page's whole measure, scrolling inside its frame, with a
  fullscreen button for reading it. It is the page sent in cold outreach:
  one screen, no tour.
- **The report leads and the answers fold under it** (founder, 2026-12-08:
  "Sample report has too much text", "maybe expand answers"). Each
  customer's answers are one closed line under the report ("What Alex
  answered", a native `details.answers-fold`) that opens the same card.
  From 1001px the report is laid out at 1280 and drawn at 0.725 (`--rs`),
  so its reasons, cautions and notes can be read in place; below that it
  stays at a half. Do not add a sentence to this page to say what a plan
  contains: the report is there to show it.
- **"In-house nutritionist" is a comparison, never a claim** (founder,
  2026-12-08). The site may say the engine explains a plan like an in-house
  nutritionist would: the reason for each pick, its cautions and how to
  take it, generated automatically. It sits inside a sentence that says it
  is automatic (`/how-it-works`, the Recommend step), never as a label
  alone, and the site never says a nutritionist or a dietitian reviews a
  plan.
- **The pitch card is the founder's copy of 2026-10-19, as written.** It
  carries outcome claims CONTENT_STATE.md forbids ("Convert more visitors",
  "Increase average order value"); that was raised then and the founder
  specified it anyway.

## The demo page

`/try` is the embed, and nothing above it but the index that chooses which
demo it shows (founder, 2026-10-17: no intro; 2026-12-07: "add a selector
that looks good where users can chose what kind of quiz they want to take
depending on their brand").

- **Four demos, one per kind of business the product knows.** Each is a
  demo brand's live quiz on production. Its address lives in `try.html`
  and nowhere else on the site (`data-src` on each entry of `#demoSwitch`).
  They came from the webapp lane, which opened each one that day: ask it
  before changing or adding one. A finished run is a real submission in
  that brand's analytics.
- **The names are the demos' own words.** Each demo opens "This is Blend,
  live for ..."; the index names the same audience in the same words
  (Wellness brands, Gyms and studios, Dietitians and nutritionists,
  Wellness retail). If a demo's opening line changes, its name follows.
- **The index is `.ph-ix`**, the hero's bottom strip from `page-hero.css`,
  standing on the page's own ground. A pill switch like pricing's was
  built first; shown it, the founder sent a picture of the six steps:
  "This is more the vibe we used before no?" Offered it on the page or in
  a dark strip, he chose the page.
- **From 860 down the index folds into one field that opens.** Four names
  do not fit four columns there. They stood two by two for an hour; shown
  that, he said: "more like a dropdown, otherwise looks weird". The field
  is drawn in the page and a real `<select>` lies over it, clear, so a
  phone opens its own picker. The index and the field are one state: use
  either and the other follows.
- **`?demo=gym`, `nutrition` or `retail` opens on that demo;** the bare
  `/try` is the first. Link to those from elsewhere, never to the app.
- **The frame's address is changed with `location.replace`, never `src`:**
  Back has to leave the page, not walk through every demo looked at.
- **The loader is square and nothing is drawn under it.** It runs on every
  change of demo, over a dark demo that is being left. With a corner of
  its own (`border-radius:inherit`, 24px inside a border where the clip
  turns on 23) a dark sliver showed at each corner (founder, 2026-12-07:
  "there's weird corners appearing"). The frame's clip rounds it, and the
  frame it covers is `visibility:hidden` until the next demo has loaded.
- **The closing card here is silver.** Every demo opens on gold and fills
  the screen above it (founder, the same day: "make sure the footer is not
  the same colour as the demo page"; offered silver or a light card, he
  chose silver).
- **Promise nothing the four do not all do.** Gym and Nutrition have no
  product pictures and no buy links, by the founder's decision. The page
  says nothing about shopping and nothing about review by a dietitian.

## Klaviyo

The site says Blend works with Klaviyo in five places (founder, 2026-12-07:
"a little logo showing we work with klaviyo", then "keep the pill, add the
compare sentence"): the pill under the Contacts step of the homepage tour
(`.tour-works`), the answer to "Can I export my contacts?", the integrations
answer on `use-cases/compare.html`, its row in the integrations block on
`/how-it-works` (next section), and the banner under the homepage opener.
The fifth used to be the Pro plan's list, which went with the plans on
18 December 2026.

- **The pill is text, and stays text: the founder has not asked for it to
  change.** As read on 7 December 2026, Klaviyo's API terms allow its brand
  only as its newsroom sets out, and nothing that suggests Klaviyo is
  associated with an integration without its written consent. On 18
  December the founder asked for the tools' logos in the homepage banner
  and the integrations block, was told which companies ask for written
  consent (Shopify, Klaviyo, Kit and HubSpot, by their own terms as read
  that day) and answered "Keep them". That word covers those two places:
  see "Integrations" and "The integrations banner" below.
- **What the words may promise is what the connection does**, and the
  webapp lane is the one to ask before changing them. As it told this lane
  on 18 December 2026 (its reading of the code, not measured here), for
  all eleven tools:
  - only shoppers who tick the marketing opt-in, and of those only adults
    with an email: under 18, an unknown age and test entries are skipped;
  - a profile (email, first name, the opt-in record) and one event named
    "Completed Blend quiz", sent by a job every two minutes. The homepage
    quotes that name;
  - no phone number goes to any tool, so nothing covers SMS;
  - products, goals, diet, age group, sex and activity go only for a
    shopper who chose personalised emails, so the site promises the
    contact and no more;
  - whether a brand needs a plan to connect was not settled that day, so
    the site names no plan beside a tool.
- **Say "new contacts", never "every contact" or "your contacts".** A send
  is best effort. Do not write "no backfill" either: the webapp lane asked
  for that on 18 December.
- **The pill's height is set**, so the tour keeps its height and the
  step's questions stay where they are from 1024 wide up. A taller pill,
  or a fourth line in that step's description, pushes the step past the
  screen's foot at 1440.

## Integrations

`/how-it-works#integrations` is the one place the site lists what Blend
connects to (founder, 2026-12-07: "Somewhere we will continously add
integrations", "Maybe in the how it works?", then "build the integrations
block"). It sits after the six steps and before the closing card, on the
steps' own grid: the words where a step's words are, a white hairline card
where its screen is.

- **A new integration is one more name in its row; a new kind is one more
  row.** Since 18 December 2026 (founder: "Add those integrations to how it
  works too") "Your contacts, out" has one row for each kind in the
  product's own directory (`apps/webapp/lib/connections/directory.ts` in
  the workspace): email marketing, CRM, automation, then the CSV export. A
  row is the kind, the tools of that kind and one sentence. The email row
  is not called "Email and SMS" as the product's is, because no phone
  number is sent. No row names a plan.
- **Each tool wears its mark in a small white tile beside its name**, as in
  the product's directory, on the founder's word of 18 December ("Keep
  them", see "Klaviyo" above). The files are in `images/integrations/`: the
  company's own file, unaltered, never a redrawing. Webhook is not a
  company and has a glyph drawn here.
- **A row says only what is true in the product today**, in words another
  page already uses where it can. Ask the webapp lane before adding or
  rewording one.
- **"Next" is for what the site already says is coming** (WooCommerce and
  BigCommerce, from the catalogue answer in the homepage FAQ). It is not a
  date and not a roadmap: nothing goes in as "Next" because it is being
  built.
- **Below 1180 wide a row stacks**: name and plan on one line, the
  sentence under them. Three columns at 1024 left the sentence 120px.

## The integrations banner

Under the opener's two lines on the homepage a strip of the eleven tools
runs slowly from right to left (founder, 2026-12-18: "Add a banner under
Build with AI. Recommend with an engine.", "with logos of all
integrations"). It is `.connects` in `index.html`.

- **The same eleven as the integrations block, in the same order.** A tool
  added to one is added to the other.
- **Two copies of the row, the second hidden from a screen reader**, each
  sliding its own width, which is what makes the loop seamless. Under
  reduced motion the second copy is gone and the first wraps, centred.
- **The marks load with the page, not lazily.** The strip clips its row, and
  a lazily loaded mark stayed blank until it had already slid into view.
- **It arrives with the opener**, after the sub-line, and pauses under the
  pointer.
- **The Shopify mark is a drawing made for the strip, not Shopify's own
  file.** Asked on 18 December 2026 whether to fetch the official one, the
  founder said "it's fine how it is now". Leave it unless he asks.

## Agreement between pages

The visual-diff suite compares each page against its own baseline, so
anything that is wrong the same way in every capture of a page is
invisible to it. The wordmark under /use-cases was missing its full stop
on four pages, in the bar and the footer, for months.

`node tools/check-wordmark.mjs` compares the wordmark drawing across
every page and refuses when they disagree. Anything else that is supposed
to be identical everywhere wants a check of the same shape rather than a
baseline.

`node tools/check-css-shape.mjs` guards a different invariant: not "do the
copies agree" but "does this file mean what it says". It carries two rules.
The second: an element the page hides with `hidden` may not be the subject
of an author `display` rule, because `hidden` is `display:none` in the UA
sheet and any author `display` beats it. /sample-report's transcript shipped
open on 2026-10-19 for exactly that — `.answers-all{display:grid}` under a
button offering to show it. The first: /try's embed opened
flush against the nav on 2026-10-18 because the nav consolidation had left
`.footer` behind with no block, and a selector with no `{}` joins the next
prelude — `.try-embed-section` had quietly become `.footer .try-embed-section`
and matched nothing. Valid CSS, no warning, and invisible to a per-page
baseline, which only knows what the page has looked like since.

`node tools/check-checkout.mjs` is the one that protects revenue. On
2026-10-19 every YEARLY checkout on the pricing page was broken and had
been for as long as anyone could tell: the toggle emits `cycle=yearly`,
the app validates against `["monthly", "annual"]`, and the rejection 307s
to `/pricing?error=unknown_plan`, which vercel.json rewrites to `/`. A
customer choosing annual billing was returned to the top of the homepage
with no card taken and nothing said. Every check passed through all of it,
because the link is in the HTML, it looks right, and the end of the
redirect chain is a 200. The check FOLLOWS each link the page can emit and
passes only when it lands on Stripe. Since 18 December 2026 the pricing
section sells no plan and has no checkout link; the check then requires the
sign-up link inside `#pricing` and follows it once, and it still follows
every checkout link the day one comes back. `check-prices.mjs` grew the same
instinct: it read only the homepage's tier attributes, so `$299` in a
sentence on /use-cases/compare was invisible to it.

`node tools/check-dashes.mjs` is the same shape again, for punctuation.
The founder's note on 2026-10-19 was "NO HYPHENS NEVER", and a count
settled what it meant: the whole site carried exactly ONE em dash in
visible copy, on the page written that day, and every other page carried
zero. Twelve of thirteen already obeyed a rule nothing enforced. It reads
entities too, which is how it found the two the raw count missed, both
written `&#8212;` in the engine terminal's header on /index and /science
(the second lives in `sync-science-facts.mjs`, since that block is
generated). The en dash stays legal: it is the range character, and the
demo's own quiz answers arrive carrying it.

`node tools/check-nav.mjs` is that check for the bar, and it was needed:
on 2026-10-17 there were **seven distinct nav markups across thirteen
pages** — the logo pointed at four different places, the demo link was
`/try` on six pages and `try.html` on five, and the button said "Try the
demo" on two and "Try it yourself" on ten. Reported by the founder as
"nav is different in every page".

Two differences are sanctioned and normalised away by the check: the
active-page marker, and `#pricing` on the homepage (an anchor already on
the page) against `/#pricing` elsewhere. `/try` is the one whole-page
exception — its nav carries "Book a call", because a demo button there
would point at the page you are on.

`node tools/check-cookie-consent.mjs` is that check for the cookie banner,
and it was needed: five of thirteen pages carried no consent system at all —
`/sample-report`, the page sent in cold outreach, and all four under
`/use-cases`. The eight that had it had had it since they were written, so no
capture of the other five ever showed a banner and no baseline was ever wrong.

It checks THREE parts, not two. Beyond the stylesheet and the script there is
the `#blend-cookie-banner` markup, inline in every page, and
`cookie-consent.js` does not build it — `showBanner()` looks the element up
and returns if it is not there. So a page carrying only the stylesheet and the
script renders no banner on first visit and leaves `window.blendBookDemo()` a
button that silently does nothing, with the two ways round it that the prompt
offers (Calendly in a new tab, and email) inside the message that never
appears.

It resolves the hrefs rather than comparing them, because four of the thirteen
pages are one directory down, where the relative form the root pages use
resolves to `/use-cases/cookie-consent.css` and 404s — silently, since a
missing stylesheet and a missing script complain to nobody. Both path forms
are legal wherever they actually work. One difference is sanctioned and
normalised away: the privacy-policy href, relative on the root pages and
root-relative below them.

It strips HTML comments first. `/sample-report` and `/try` both carry a note
quoting `<script src="cookie-consent.js">` while explaining that a script
element with a src ignores its inline content, and the first version of the
check counted that prose as the include.

There is a fourth part it does **not** check: the `Cookie settings` link in
`.footer-bottom` that calls `blendOpenCookieSettings()`, which the eight
original pages carry and the five do not. It is the only way to change a
choice once made, so it is worth more than tidiness — but the four
`/use-cases` pages carry a different footer and `sample-report.html` has no
`<footer>` at all, and a check cannot demand it of a page with nowhere to put
it. Consent is stored per origin, so the link on any other page still governs
the whole site. When all thirteen footers can carry it, require it here too.

## Class names the chrome already uses

The bar toggles `open` on `.nav` to show its menu, and the stylesheets on a
page are one namespace. On 2026-10-21 the homepage's opener section was
`class="open"`, so every `.open{...}` rule written for that section also
landed on the bar the moment a phone opened its menu: 72px of padding and a
tall minimum height pushed the logo and the close button down behind the
sheet. It was live for a day and the founder found it on a phone. Name a
section for what it is (`.opener`), never with a word the chrome uses as a
state (`open`, `active`, `scrolled`, `is-*`). `nav-sheet.spec.mjs` in the
workspace now asserts the bar does not move when its menu opens.

## Ratios are measured, not divided in CSS

On 2026-10-22 the homepage hero's pair was scaled to its column with
`transform:scale(tan(atan2(100cqw, 538px)))`, the trick that divides a length
by a length. Chromium and Playwright's WebKit drew it right; the founder's
browser drew the pair four times too big at one width and upside down at
another. A scale that depends on a box's size is set from script (a
ResizeObserver writing a plain number into a custom property), with stepped
media-query values as the no-script fallback. Check anything width-driven in
both engines, and across a sweep of widths, not at three.

## Scaled drawings are looked at in WebKit too

On 2026-12-08 the founder sent a picture of the Design film with a grid of
small squares across its ground ("careful it shows small squares"). A Lit
ground's grain is an SVG tile, 160 by 160, in the product. Every drawing of
the product here is scaled (a film by its camera, a tour screen by its frame,
a sample report by 0.725 or a half), so a tile comes out 145.44 pixels wide,
and Safari, which draws each repeat of an SVG tile as its own picture, leaves
a dark line where two repeats do not meet. Chromium does not, and every
capture, comparison and baseline this site has is Chromium's: it had been
live since the films were first captured and nothing here could see it.

- The grain goes out as a bitmap (`images/grain-lit.webp`, 320 square for a
  tile of 160), which WebKit repeats without joins. `tools/grain.mjs` holds
  the product's tile, the swap (`seamless`) and the measurement; the screens
  rig and `tools/sample-report-grounds.mjs` call it as they write, and
  `node tools/check-grain.mjs` refuses a sheet where the tile came back.
- If the product changes its grain the swap refuses: `node tools/grain.mjs
  --draw`, then bring `SVG` in that file up to date.
- **Anything drawn under a `transform: scale` is looked at in Playwright's
  WebKit before it is shown**, across a few widths, not only in Chromium.
  WebKit is installed beside the workspace's Chromium
  (`require('playwright').webkit`). This is the second time an engine the
  founder uses drew what Chromium did not (the hero's pair, 2026-10-22,
  below).

## What search engines and AI tools read

The founder, 23 December 2026: AI tools should recommend Blend when a brand
asks about personalised quizzes and quiz builders. They answer from what
search indexes hold, and on that day one index still returned "Starter from
$49/month", the old engine figures, and two addresses that had been gone for
months, while the site itself was correct. Four things keep the two in step.

- **`sitemap.xml` carries each page's real date.** `node
  tools/check-sitemap.mjs` refuses a `<lastmod>` more than a week behind the
  last commit that touched the page; `--write` writes the dates from git.
  Commit the pages, then run `--write`, then commit the sitemap.
- **`llms.txt` says what Blend is, for whom and at what price,** in sentences
  the pages already publish. Nothing goes in it that a page does not say.
  `check-prices.mjs` and `check-product-facts.mjs` read it with the pages, so a
  price or an engine figure in it cannot drift. Whether any AI tool reads the
  file is not confirmed by any of them; it costs nothing to keep true.
- **An address that leaves gets a redirect in `vercel.json`,** so the index
  entry is replaced, not left pointing at a 404.
- **`node tools/indexnow.mjs` asks Bing and the other IndexNow engines to fetch
  the pages again.** By hand, after a deploy that changes what a page says.
  Google does not take IndexNow: it reads the sitemap's dates, or is asked from
  Search Console. The 32-character `.txt` file at the root is the key and is
  public by design; do not delete it.

The price is also in the home page's structured data, as an offer on the
`SoftwareApplication`, in the FAQ's sentence. `check-prices.mjs` reads it there.

## Before merging

- `node tools/check-prices.mjs`
- `node tools/check-checkout.mjs`
- `node tools/sync-science-facts.mjs --check`
- `node tools/check-wordmark.mjs`
- `node tools/check-nav.mjs`
- `node tools/check-screens.mjs`
- `node tools/check-grain.mjs`
- `node tools/check-cookie-consent.mjs`
- `node tools/check-sample-report.mjs`
- `node tools/replay-sample-report.mjs --redraw --check`
- `node tools/sample-report-grounds.mjs --check`
- `node tools/check-css-shape.mjs`
- `node tools/check-dashes.mjs`
- `node tools/check-product-facts.mjs`
- `node tools/check-sitemap.mjs`
- `node tools/refresh.mjs --check`
- `python3 ../../tools/check_british_english.py`
- or all of the above in one go, plus a fresh regeneration: `node tools/update.mjs` (see "One command")
- the visual-diff suite in the workspace: `cd ../../tools/visual-diff && npm run check`

All but the last now also run in CI on every PR (`.github/workflows/checks.yml`).
They used to be this list alone, and the site drifted anyway: it claimed "30+
product attributes" about *scoring* while `/science` said 25, and an outside
reviewer found it before we did. A list of commands is not a gate.

## One command: tools/update.mjs

Founder, 2026-11-15: "What I asked is for you to be able to update everything
with one command." This is it:

```
node tools/update.mjs
```

From any website checkout, with the workspace above it (or `BLEND_OS`). It
fetches and makes a fresh website branch `chore/site-update-<date>` at
`origin/main` under the workspace's `.claude/worktrees/`; makes a detached
workspace checkout at `origin/main` beside it and copies the demo tenant's
gitignored catalogue in; runs `tools/refresh.mjs` against it (the science
exports and page, the product facts, written and stamped; the stated facts
checked; the commits under every drawn piece listed); runs
`tools/replay-sample-report.mjs --write` (three real submissions on the demo,
the three reports and transcripts redrawn, stamped); runs every check in the
before-merging list and the British English check on what changed; prints
what changed, what needs a hand, what was not measured, and where the branch
is; removes the workspace checkout. `--report` measures and writes nothing
(no submission either: the replay plans and re-reads the recorded pages).
`--no-replay` leaves the reports alone; `--here` runs in the current checkout;
`--keep-workspace` keeps the workspace checkout for a look.

What it cannot do, and says so each time. Five films and one of the tour's
screens are captured (Product UI, above): `node tools/screens/build.mjs`
redraws them from the webapp run locally, which this command does not start,
so it is a second command, named in the report for each captured piece whose
sources have moved. The other tour screens, the Analytics film, the step
tiles, the hero and the terminals are drawn by hand: for those it lists the
commits under the components they mirror since they were drawn, and the call
is a person's: leave, redraw what the diff names, or capture. Two sources of
truth, named in its output: the science page reads the engine at main, the
sample reports read the live demo.

Nothing it writes ships by itself. The branch is shown to the founder on
desktop at 1440 first; the PR comes after.

## The borrowed pieces: sources.json and tools/refresh.mjs

About two dozen pieces of this site are somebody else's: figures the engine
computes, screens of the webapp rebuilt in code, reports the engine returned,
and sample data invented to look like either. `sources.json` names every one
of them, with where it sits (an anchor in the markup), where its truth lives
(paths in the workspace), how it is refreshed, and when it last was. Until
2026-11-15 no such list existed, so nobody could say what was stale: the trace
export had grown for a month and the only check compared the page with the
page's own copy of it.

- `node tools/refresh.mjs --check` holds the manifest to the pages and runs in
  CI: every anchor must exist, and every film, tour screen and drawn report on
  the pages must be named. A piece removed from a page comes out of the
  manifest in the same PR.
- `node tools/refresh.mjs --report` needs the workspace (walked up to, or
  `BLEND_OS`, or `--workspace`). It regenerates the exports into a staged copy,
  compares them with the copies here, asks git what moved under every other
  piece's sources since it was refreshed, checks the facts the site states
  (enum counts, strings, values in the exports, an address answering) and
  prints four parts: changed automatically, needs a hand, not measured, nothing
  moved. Commits under a piece's sources are informational when every fact it
  states still holds or its regenerated output is identical.
- `node tools/refresh.mjs` does the same and writes: the fresh exports, the
  regenerated page, the vendored facts, and stamps `last_refreshed` on what it
  rewrote. It refuses a workspace checkout that is behind or dirty under the
  sources, because the exporters read files and the shared checkout is usually
  on a feature branch (2026-11-15: 197 commits behind under the engine and the
  webapp). Run it from a worktree at `origin/main`.
- `node tools/refresh.mjs --stamp <id,id>` records a refresh done by hand (a
  redraw, a re-typed figure) at today's date and the workspace's HEAD. Never
  edit the dates by hand.

**A probe that reports nothing is a broken probe until proven otherwise.** Each
generated piece lists `sanity` paths; a fresh export that is empty or less than
half the site's copy at one of them is reported as not measured and nothing of
it is written. On the first run against main the trace exporter read a
catalogue of 7 products where the site's run has 51 and recommended none; that
was the catalogue it was handed, not the engine. The engine's tenant store
reads `data/clients/tenants/<tenant>/catalog.json`, which is gitignored, so a
worktree needs a copy of it; `data/tenants/<tenant>/` is a seven-entry test
fixture and the wrong one.

The three sample reports are `replayed` data: `refresh.mjs` does not re-run
them, because a replay is a real submission on the demo; it names the command
(`tools/replay-sample-report.mjs`, above) and leaves the run to a person.

Nothing here decides what the site should say. The report says what moved; the
founder decides on desktop, as always. A captured screen is redrawn with
`tools/screens/build.mjs`; a drawn one cannot be regenerated, and for it the
report names the commits under the components it mirrors: leave it, redraw
what the diff names, or capture it.

## Figures the engine owns

`PRODUCT_FACTS.md` in the workspace is canonical, and CLAUDE.md there says no
lane publishes a figure externally unless it appears in it. This repository is
its own git repository and cannot see that file, so the governed figures are
vendored in `product-facts.json` exactly the way `pricing.json` vendors prices.

- `node tools/sync-product-facts.mjs` regenerates the vendored copy from a full
  workspace checkout.
- `node tools/check-product-facts.mjs` compares the site's prose AND its JSON-LD
  against it, and — whenever the markdown is reachable — checks the vendored
  copy has not gone stale.

It binds a *claim* to a figure rather than matching numbers. 31 and 21 are real
(columns in `supplements_db.json`, `apply_*` functions in `safety.py`); they are
answers to a different question than "what does the engine score". A sentence
about scoring takes the scorer's number.
