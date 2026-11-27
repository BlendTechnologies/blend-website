/* /sample-report (sample-report.css). One row of products a persona.
   THE DOTS, as the product draws them (apps/webapp components/report/
   card-carousel.tsx): one a page the row can actually scroll to, measured
   from its travel rather than counted from its cards, each a button that
   scrolls there, the active one found by the same division. Nothing when
   the row does not scroll (a grid, or a wide window). */
(function(){
  var activeDot = function(left, travel, pages){ return (travel <= 0 || pages <= 1) ? 0 : Math.round((left / travel) * (pages - 1)); };
  var dotTarget = function(i, travel, pages){ return (i / Math.max(1, pages - 1)) * Math.max(0, travel); };
  [].slice.call(document.querySelectorAll('.sr-row')).forEach(function(row){
    var next = row.nextElementSibling;
    var box = next && next.classList.contains('sr-dots') ? next : null;
    if(!box) return;
    var pages = 0, dots = [];
    /* Smooth travel when a dot is pressed, set on the row's style so the
       scroll call needs no option. */
    row.style.scrollBehavior = 'smooth';
    var paint = function(){
      var travel = row.scrollWidth - row.clientWidth, k = activeDot(row.scrollLeft, travel, pages);
      dots.forEach(function(d, i){ if (i === k) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
    };
    var measure = function(){
      var travel = row.scrollWidth - row.clientWidth;
      var n = (travel > 2 && row.clientWidth > 0) ? Math.min(Math.max(1, Math.ceil(row.scrollWidth / row.clientWidth - 0.02)), Math.max(1, row.children.length)) : 0;
      if (n === pages) { paint(); return; }
      pages = n; box.textContent = ''; dots = [];
      for (var i = 0; i < pages; i++) (function(i){
        var b = document.createElement('button'); b.type = 'button'; b.className = 'sr-dot';
        b.setAttribute('aria-label', 'Products, page ' + (i + 1) + ' of ' + pages);
        b.appendChild(document.createElement('i'));
        b.addEventListener('click', function(){ row.scrollTo(dotTarget(i, row.scrollWidth - row.clientWidth, pages), 0); });
        box.appendChild(b); dots.push(b);
      })(i);
      paint();
    };
    measure();
    row.addEventListener('scroll', paint, { passive: true });
    if (window.ResizeObserver) { var ro = new ResizeObserver(measure); ro.observe(row); [].slice.call(row.children).forEach(function(c){ ro.observe(c); }); }
    else window.addEventListener('resize', measure);
  });
})();

/* THE EXPAND, as the product's (components/report/product-card-expand.tsx):
   the corner button opens a <dialog> holding the larger card. showModal
   gives the top layer, focus trapping, Escape and the backdrop for free;
   a click on the backdrop closes too. */
(function(){
  [].slice.call(document.querySelectorAll('.rp-card')).forEach(function(card){
    var btn = card.querySelector('.rp-ex'), dlg = card.querySelector('dialog.rp-dialog');
    if (!btn || !dlg) return;
    btn.addEventListener('click', function(e){
      e.preventDefault();
      if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
      var x = dlg.querySelector('.rp-x-close'); if (x) x.focus();
    });
    var close = dlg.querySelector('.rp-x-close');
    if (close) close.addEventListener('click', function(){ dlg.close ? dlg.close() : dlg.removeAttribute('open'); });
    dlg.addEventListener('click', function(e){ if (e.target === dlg) { dlg.close ? dlg.close() : dlg.removeAttribute('open'); } });
  });
})();

/* THE CART AND THE BARS, as the product's (apps/webapp components/report/
   cart-plan-bars.tsx and lib/quiz/plan-coverage.ts, 2026-11-27). A report
   whose button adds to a cart marks the product as added and nothing else:
   there is no cart behind this page and nothing is sent anywhere. Each bar
   carries what the live report's bar carries (the diet's share, every shown
   product's share by its id, and its share of the safe upper limit), and
   the arithmetic below is the webapp's own, line for line:
   the bar grows by what the cart adds, in a lighter shade of the colour the
   new total earns, and stops at 100; the figure shows the new total, capped
   at 100; and when two or more products in the cart, with food, pass a
   nutrient's safe upper limit, the bar turns red, the figure says so, and a
   nutrient that was hidden as on track shows while it is over. One product
   alone never warns. A second press takes the product back out. */
(function(){
  var GOOD = '#6AA84F', SHORT = '#C77E2F', BAD = '#D8614A';
  var earned = function(total){ return total >= 100 ? GOOD : total >= 70 ? SHORT : BAD; };
  [].slice.call(document.querySelectorAll('.sr-report')).forEach(function(report){
    var buttons = [].slice.call(report.querySelectorAll('button.rp-add[data-pid]'));
    if (!buttons.length) return;
    var bars = [].slice.call(report.querySelectorAll('[data-cart]')).map(function(bar){
      var shares = null;
      try { shares = JSON.parse(bar.getAttribute('data-shares')); } catch (e) { shares = null; }
      var row = bar.closest('.rp-bd');
      var label = row ? row.querySelector('.rp-bp') : bar.querySelector('span');
      return { bar: bar, shares: shares, food: Number(bar.getAttribute('data-food') || 0), over: bar.getAttribute('data-over') || '',
        fill: bar.querySelector(row ? 'b' : 'i'), grow: bar.querySelector('u'), label: label, text: label ? label.textContent : '',
        reveal: bar.closest('[data-reveal]') };
    }).filter(function(x){ return x.shares && x.fill && x.grow; });
    var added = {};
    var update = function(){
      bars.forEach(function(x){
        var s = x.shares, sum = 0, inCart = 0, limit = s.ul ? s.ul.food : 0;
        s.ids.forEach(function(id, i){
          if (!added[id]) return;
          inCart++;
          if (s.pcts) sum += s.pcts[i] || 0;
          if (s.ul) limit += s.ul.shares[i] || 0;
        });
        if (!s.pcts) sum = (s.ids.length > 0 && inCart === s.ids.length) ? s.total : 0;
        var room = Math.max(0, 100 - Math.max(0, Math.min(100, x.food)));
        var grow = Math.round(Math.max(0, Math.min(sum, s.total, room)));
        var total = Math.min(100, Math.round(x.food + Math.max(0, Math.min(sum, s.total))));
        var over = !!s.ul && inCart >= 2 && limit > 100;
        if (x.reveal) {
          x.reveal.hidden = !over;
          var group = x.reveal.closest('[data-reveal-group]');
          if (group) group.hidden = !group.querySelector('[data-reveal]:not([hidden])');
        }
        var colour = over ? BAD : grow > 0 ? earned(total) : '';
        x.grow.style.width = grow + '%';
        x.grow.style.background = colour ? 'color-mix(in srgb, ' + colour + ' 45%, transparent)' : '';
        x.fill.style.background = colour;
        if (x.label) {
          x.label.textContent = over ? x.over : grow > 0 ? total + '%' : x.text;
          x.label.style.color = colour;
        }
      });
    };
    report.addEventListener('click', function(e){
      var btn = e.target.closest ? e.target.closest('button.rp-add[data-pid]') : null;
      if (!btn || !report.contains(btn)) return;
      var pid = btn.getAttribute('data-pid');
      added[pid] = !added[pid];
      buttons.forEach(function(b){
        if (b.getAttribute('data-pid') !== pid) return;
        b.setAttribute('data-added', added[pid] ? 'true' : 'false');
        b.setAttribute('aria-pressed', added[pid] ? 'true' : 'false');
      });
      update();
    });
  });
})();
