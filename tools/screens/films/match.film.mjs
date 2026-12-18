// Film 02 on /how-it-works: Match. The story is the founder's of 2026-10-22, on the product as it is today.
export default {
  demo: 'match', recipe: 'match', frames: ['a', 'b', 'c', 'd', 'g', 'h', 'i', 'k'], rest: 9,
  hidden: ['d:t1', 'd:t2', 'd:t3', 'd:t4', 'd:t5', 'd:t6'],
  note: `02, Match: Blend AI matching the catalogue, from the same dashboard and the same camera as 01 (founder,
2026-10-22: "now do 02 match ... more marketing led ... show case also multi ingredient products"; "same rule as
before. Start by showing entire dashboard, then zoom"), drawn from the product as it runs today, for Blend Demo
with the demo store's own products and photographs (founder, 2026-12-02):
  0  the whole dashboard, 51 products, every one needing review
  1  in to the Catalogue
  2  in to Blend AI's band, and its arrow
  3  the window, over the page dimmed: Scan my catalogue
  4  the scan, 0 to 100%
  5  the matches arrive in two cards, Please check these and These look right, each row to a master reference
  6  down the list, past the products made of more than one ingredient
  7  at its foot they are ticked, the count runs to 51, Apply
  8  51 applied, goals and safety tags filled in
  9  the window closes and each card turns Matched, its goals and what it is not suitable for coming from the engine's
     references
  10 a combined product's Edit page, close enough to read: Peak Electrolyte Complex
  11 down to its ingredients (one shot of the whole form was too far out to read and cut through it)
  12 Sync catalogue, and the engine bar says Catalogue synced (the page's confirmation banner is drawn only when products were held back)
  13 back out to the whole dashboard
Reduced motion holds beat 9.`,
  step: `function(sc, p){
      var pc = sc.querySelector('.fz-fc [data-fz="pc"] span'), bar = sc.querySelector('.fz-fc [data-fz="bar"]'), ap = sc.querySelector('.fz-fd [data-fz="apply"] span'), go = sc._mx = (sc._mx || 0) + 1;
      function setPc(v){ if(pc) pc.textContent = v + '%'; if(bar) bar.style.width = (384 * v / 100) + 'px'; }
      function setN(v){ if(ap) ap.textContent = 'Apply ' + v + ' matches'; }
      function run(from, to, delay, dur, set){
        var t0 = performance.now() + delay;
        requestAnimationFrame(function f(t){
          if(sc._mx !== go) return;
          var k = Math.max(0, Math.min(1, (t - t0) / dur));
          set(Math.round(from + (to - from) * (1 - Math.pow(1 - k, 2))));
          if(k < 1) requestAnimationFrame(f);
        });
      }
      if(p === 4 && !still.matches) run(0, 100, 300, 1900, setPc); else setPc(p < 4 ? 0 : 100);
      if(p === 7 && !still.matches) run(38, 51, 700, 900, setN); else setN(p < 7 ? 38 : 51);
    }`,
  css: S => `
${S} .fz-fd [data-fz="panel"] > .fz-s{transition:transform .9s cubic-bezier(.22,1,.36,1)}
${S} .fz-fd [data-fz^="t"]{transition:opacity .25s ease}`,
  beats: [
    { ms: 1600, frame: 'a', shot: 'full' },
    { ms: 1700, frame: 'a', shot: { on: [500, 104, 1072, 640], s: 1.42 } },
    { ms: 2000, frame: 'a', shot: { on: [500, 300, 1072, 340], s: 1.76 }, press: [['a:ai', 1.3]] },
    { ms: 2200, frame: 'b', swapAt: .1, shot: { on: [616, 380, 768, 420], s: 1.9 }, press: [['b:scan', 1.5]] },
    { ms: 2600, frame: 'c', shot: 'same' },
    { ms: 2200, frame: 'd', shot: { on: [616, 24, 768, 779], s: 1.4 } },
    { ms: 2200, frame: 'd', shot: { on: [616, 24, 768, 732], s: 1.45 }, css: '& .fz-fd [data-fz="panel"] > .fz-s{transform:translateY(-270px)}' },
    { ms: 3000, frame: 'd', shot: { on: [616, 540, 768, 585], s: 1.92 }, press: [['d:all', .2], ['d:apply', 2.0]], show: [['d:t1', .5], ['d:t2', .62], ['d:t3', .74], ['d:t4', .86], ['d:t5', .98], ['d:t6', 1.1]], css: '& .fz-fd [data-fz="panel"] > .fz-s{transform:translateY(-552px)}' },
    { ms: 2200, frame: 'g', swapAt: .1, shot: { on: [616, 380, 768, 420], s: 1.9 } },
    { ms: 3000, frame: 'h', swapAt: .15, shot: { on: [500, 600, 1072, 930], s: 1.2 } },
    { ms: 2200, frame: 'i', swapAt: .15, shot: { on: [748, 100, 576, 460], s: 2.4 } },
    { ms: 2600, frame: 'i', shot: { on: [748, 560, 576, 620], s: 1.78 } },
    { ms: 2800, frame: 'k', swapAt: .9, shot: { on: 'engine', s: 1.76 }, press: [['h:sync', .3]] },
    { ms: 2200, frame: 'k', shot: 'full' },
  ],
};
