// Film 05 on /how-it-works: launch. The founder's story of 2026-10-22, on the product as it runs today, for an invented brand.
export default {
  demo: 'launch', recipe: 'launch', frames: ['a', 'b', 'c', 'e', 'g', 'h'], rest: 8,
  note: `05, Launch: putting the quiz where customers shop, on the Quiz page as Design leaves it (founder's
screenshots, 2026-10-22), redrawn 2026-12-01 from the product as it runs today, for an invented brand:
  0  the whole dashboard, the quiz not live yet, Alder & Vale's quiz in the live preview
  1  in to its status: Publish quiz and Embed, Embed pressed
  2  the Embed panel, How it shows on A page
  3  A button + pop up is chosen
  4  the embed code and its Copy button, pressed
  5  Copied, and the direct link
  6  where it can be used: yourbrand.com types itself, Save
  7  the panel is closed and the page says it saved: Publish quiz is pressed
  8  Published, and the quiz is live
  9  back out to the whole dashboard (founder: "entire dashboard to end too")
The code and the link carry an invented quiz id. Reduced motion holds 8.`,
  beats: [
    { ms: 1600, frame: 'a', shot: 'full' },
    { ms: 2000, frame: 'a', shot: { on: [500, 190, 1072, 608], s: 1.85 }, press: [['a:embed', 1.3]] },
    { ms: 2200, frame: 'b', swapAt: .15, shot: { on: [1552, 0, 448, 402], s: 2.8, sy: 0 } },
    { ms: 2400, frame: 'c', swapAt: .9, shot: { on: [1552, 0, 448, 470], s: 2.4, sy: 0 }, press: [['b:rpopup', .35]] },
    { ms: 2200, frame: 'c', shot: { on: [1552, 470, 448, 440], s: 2.3, sy: 0 }, press: [['c:copy', 1.2]] },
    { ms: 2600, frame: 'e', swapAt: .05, shot: 'same' },
    { ms: 3000, frame: 'e', shot: { on: [1552, 700, 448, 425], s: 2.1, sy: 0 }, type: [['e:origins', 13, 1, 1]], press: [['e:save', 2.3]] },
    { ms: 2400, frame: 'g', swapAt: .15, shot: { on: [500, 190, 1072, 608], s: 1.85 }, press: [['g:publish', 1.4]] },
    { ms: 2600, frame: 'h', swapAt: .2, shot: 'same' },
    { ms: 2200, frame: 'h', shot: 'full' },
  ],
};
