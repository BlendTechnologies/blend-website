// Film 01 on /how-it-works: the catalogue. The story is the founder's of 2026-10-22, on the product as it is today.
import { DOMAIN, product } from '../brand.mjs';
export default {
  demo: 'catalogue', recipe: 'catalogue', frames: ['a', 'b', 'c', 'e'], rest: 5,
  note: `01, the catalogue: a short film of the dashboard rather than a walk round it (founder, 2026-10-22: "more
than just someone strolling around the webapp"; "start with full view of dash board, then zoom to catalogue";
"click on add product and add through CSV"), drawn from the product as it runs today, for Blend Demo with the demo
store's own products and photographs (founder, 2026-12-02, of the invented brand it showed for a day: "mega fake"):
  0  the whole dashboard, the Catalogue empty
  1  in to the Catalogue
  2  the store card: the shop's address types itself
  3  Connect, and the card says so
  4  back out a little: the two confirmations drop in
  5  down to the products, which rise in as the count runs to 51
  6  back up to Add product
  7  its form: the product's name types itself
  8  a match is picked, what it fills in arrives, Save wakes and is pressed
  9  back on the Catalogue, now 52: the ... menu, Import from a file
 10  the CSV: a file is chosen, Upload and preview
 11  back out to the whole dashboard (founder: "entire dashboard to end too")
Reduced motion holds beat 5. The ... menu leaves out Delete all, as it always has here.`,
  step: `function(sc, p){
      var n = sc.querySelector('.fz-fb [data-fz="count"] span'), go = sc._kx = (sc._kx || 0) + 1;
      if(!n) return;
      if(p !== 5 || still.matches){ n.textContent = (p < 9 ? '51' : '52') + ' products'; return; }
      var t0 = performance.now() + 700;
      requestAnimationFrame(function run(t){
        if(sc._kx !== go) return;
        var f = Math.max(0, Math.min(1, (t - t0) / 1000));
        n.textContent = Math.round(51 * (1 - Math.pow(1 - f, 3))) + ' products';
        if(f < 1) requestAnimationFrame(run);
      });
    }`,
  hidden: ['b:ban1', 'b:ban2', 'b:count', 'b:card1', 'b:card2', 'b:card3', 'b:card4', 'b:card5', 'b:card6', 'b:menu', 'c:filled', 'c:more'],
  css: S => `
${S} .fz-fb [data-fz^="card"]{transform:translateY(18px);transition:opacity .45s ease,transform .5s cubic-bezier(.22,1,.36,1)}
${S} .fz-fc [data-fz="save"]{opacity:.5;transition:opacity .3s ease}
${S} .fz-fe [data-fz="file"] .fz-fn{opacity:0;transition:opacity .25s ease}
${S} .fz-fb [data-fz="menu"]{transform:translateY(-6px);transition:opacity .2s ease,transform .2s ease}
${S} .fz-fb [data-fz="below"]{transform:translateY(-140px);transition:transform .55s cubic-bezier(.22,1,.36,1)}`,
  beats: [
    { ms: 1600, frame: 'a', shot: 'full' },
    { ms: 2000, frame: 'a', shot: { on: [500, 104, 1072, 600], s: 1.28 } },
    { ms: 2600, frame: 'a', shot: { on: 'store', s: 1.6 }, type: [['a:shop', DOMAIN.length, 1, 1]] },
    { ms: 2200, frame: 'b', swapAt: .6, shot: 'same', press: [['a:connect', .15]] },
    { ms: 3000, frame: 'b', shot: { on: [500, 104, 1072, 640], s: 1.42 }, show: [['b:ban1', .8], ['b:ban2', 1.05]], css: '& .fz-fb [data-fz="below"]{transform:none;transition-delay:.6s}' },
    { ms: 3000, frame: 'b', shot: { on: [500, 712, 1072, 639], s: 1.76 }, show: [['b:count', .5], ['b:card1', .7], ['b:card2', .82], ['b:card3', .94], ['b:card4', 1.06], ['b:card5', 1.18], ['b:card6', 1.3]], css: '& .fz-fb [data-fz^="card"]{transform:none}' },
    { ms: 1800, frame: 'b', shot: { on: [1130, 104, 442, 300], s: 1.9 }, press: [['b:add', 1.25]] },
    { ms: 2400, frame: 'c', swapAt: .1, shot: { on: 'basics', s: 1.8 }, type: [['c:name', product('calm-magnesium-glycinate').name.length, 1, 1]], hide: [['b:ban1', .5], ['b:ban2', .5]], css: '& .fz-fb [data-fz="below"]{transform:translateY(-140px);transition-delay:.5s}' },
    { ms: 2800, frame: 'c', shot: { on: [748, 590, 576, 625], s: 1.8, sy: 100 }, flip: [['c:match', .9]], show: [['c:filled', 1.15], ['c:more', 1.15]], press: [['c:save', 2.05]], css: '& .fz-fc [data-fz="save"]{opacity:1;transition-delay:1.15s}' },
    { ms: 2600, frame: 'b', swapAt: .15, shot: { on: [1130, 104, 442, 300], s: 1.9 }, press: [['b:more', .75]], show: [['b:menu', .95]], css: '& .fz-fb [data-fz="menu"]{transform:none}\n& .fz-fb [data-fz="menu-import"]{animation:kx-pick .5s ease 1.7s forwards}' },
    { ms: 3000, frame: 'e', swapAt: .15, shot: { on: [748, 228, 576, 300], s: 1.9 }, press: [['e:upload', 2.0]], hide: [['b:menu', .5]], css: '& .fz-fe [data-fz="file"] .fz-fn{opacity:1;transition-delay:1s}' },
    { ms: 2200, frame: 'b', swapAt: .15, shot: 'full' },
  ],
};
