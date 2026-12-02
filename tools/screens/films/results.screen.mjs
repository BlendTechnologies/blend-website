// The home tour's second screen, the results builder: one state, put into index.html as a still screen.
export default {
  name: 'results', recipe: 'results', frame: 's', page: 'index.html', within: '<div class="tour-media" data-step="2">', sheet: 'product-screens.css',
  note: `02, the results builder, drawn 2026-12-01 from the product as it runs today (founder: "update it all"): the
editor on Results, Wellness plan, its Text tab, for the invented brand. The report is the product's sample customer
as the engine computed it, with the brand's three products and their pictures. The tour's script scrolls the report
inside its frame (--y on the frame's .fz-s) and grows its cards out of the parts named with data-fz.`,
  css: `.tour-media [data-fz="pv"] > .fz-s{transform:translateY(calc(var(--y,0px) * -1));transition:transform .9s cubic-bezier(.22,1,.36,1)}`,
};
