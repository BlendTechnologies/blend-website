// Film 04 on /how-it-works: recommend. The story is the founder's of 2026-10-22, on the product as it is today.
export default {
  demo: 'recommend', recipe: 'recommend', frames: ['a', 'b', 'c', 'd', 'e'], rest: 1,
  note: `04, Recommend: the wellness plan a customer receives, built in the results editor (founder's screenshots,
2026-10-22), redrawn 2026-12-01 from the product as it runs today for an invented brand (founder, 2026-11-30), with
three products shown ("show case 3 products that's enough"):
  0  the whole dashboard, on Results: Wellness plan
  1  in to the plan as a customer sees it, the brand's logo and colours
  2  the three recommended products
  3  Retake, and the macros
  4  the full breakdown
  5  the other products in the range, and the disclaimer
  6  Layout: Essentials, so the profile, the macros and the breakdown go and the plan is three rows
  7  Arrangement: Cards, Product cards: Swipe
  8  Colours: the page's own colours over the quiz's
  9  the Text tab: what the report shows
  10 what the card shows: Description is off
  11 what is always included
  12 back out to the whole dashboard
Reduced motion holds 1.`,
  hidden: [],
  css: S => `
${S} .fz-fa [data-fz="pv"] > .fz-s,${S} .fz-fa [data-fz="panel"] > .fz-s,${S} .fz-fe [data-fz="panel"] > .fz-s{transition:transform 1s cubic-bezier(.45,0,.2,1)}`,
  beats: [
    { ms: 1600, frame: 'a', shot: 'full' },
    { ms: 2200, frame: 'a', shot: { on: [329, 231, 1284, 620], s: 1.55 } },
    { ms: 2800, frame: 'a', shot: { on: 'pv', s: 1.28 }, css: '& .fz-fa [data-fz="pv"] > .fz-s{transform:translateY(-250px)}' },
    { ms: 2800, frame: 'a', shot: 'same', css: '& .fz-fa [data-fz="pv"] > .fz-s{transform:translateY(-1040px)}' },
    { ms: 2800, frame: 'a', shot: 'same', css: '& .fz-fa [data-fz="pv"] > .fz-s{transform:translateY(-1570px)}' },
    { ms: 3000, frame: 'a', shot: 'same', css: '& .fz-fa [data-fz="pv"] > .fz-s{transform:translateY(-2192px)}' },
    { ms: 3000, frame: 'b', swapAt: .9, shot: { on: [900, 380, 1100, 620], s: 1.8 }, press: [['a:ess', .45]], css: '& .fz-fa [data-fz="pv"] > .fz-s{transform:translateY(-2192px)}' },
    { ms: 3200, frame: 'c', swapAt: .1, shot: { on: [330, 150, 1670, 880], s: 1.2 }, press: [['c:swipe', 1.2]] },
    { ms: 3000, frame: 'd', swapAt: .1, shot: { on: [330, 150, 1670, 880], s: 1.2 } },
    { ms: 2600, frame: 'e', swapAt: .1, shot: { on: [1050, 140, 950, 590], s: 1.9 } },
    { ms: 2800, frame: 'e', shot: { on: [900, 140, 1100, 720], s: 1.55 }, css: '& .fz-fe [data-fz="panel"] > .fz-s{transform:translateY(-640px)}' },
    { ms: 3000, frame: 'e', shot: { on: [1180, 140, 820, 740], s: 1.5 }, css: '& .fz-fe [data-fz="panel"] > .fz-s{transform:translateY(-2536px)}' },
    { ms: 2200, frame: 'e', shot: 'full', css: '& .fz-fe [data-fz="panel"] > .fz-s{transform:translateY(-2536px)}' },
  ],
};
