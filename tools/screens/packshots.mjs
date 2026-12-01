// node tools/screens/packshots.mjs <out dir> (images/alder) : the invented brand's product pictures, drawn as SVG (no photograph exists of a
// product that does not). One file per product: a bottle or a tub in Alder & Vale's colours, its name on the label.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const out = process.argv[2]; mkdirSync(out, { recursive: true });

const GREEN = ['#12261E', '#1E3A2F', '#2F5A47', '#1E3A2F', '#0E1F18'], AMBER = ['#4A2A12', '#7A4A21', '#A9713A', '#7A4A21', '#3D220E'];
const TINT = { oat: '#EFE9DC', sage: '#DDE5D6', clay: '#F1DFD0', stone: '#E6E3DC', mist: '#DCE4E3' };
export const RANGE = [
  ['still-evening', ['Still', 'Evening'], '60 capsules', 'bottle', AMBER, 'oat'],
  ['morning-alder', ['Morning', 'Alder'], '90 tablets', 'bottle', GREEN, 'sage'],
  ['trailhead-aminos', ['Trailhead', 'Aminos'], '30 servings', 'tub', GREEN, 'clay'],
  ['birch-and-biotin', ['Birch &', 'Biotin'], '60 capsules', 'bottle', AMBER, 'stone'],
  ['chalk-down', ['Chalk', 'Down'], '120 tablets', 'bottle', GREEN, 'oat'],
  ['night-shift', ['Night Shift', 'Protein'], '20 servings', 'tub', AMBER, 'sage'],
  ['ember-q10', ['Ember', 'Q10'], '60 softgels', 'bottle', AMBER, 'clay'],
  ['heartwood-collagen', ['Heartwood', 'Collagen'], '30 servings', 'tub', GREEN, 'stone'],
  ['high-pasture', ['High', 'Pasture'], '60 capsules', 'bottle', GREEN, 'mist'],
  ['first-light', ['First', 'Light D3'], '90 softgels', 'bottle', AMBER, 'sage'],
  ['deep-water', ['Deep Water', 'Omega'], '60 softgels', 'bottle', AMBER, 'mist'],
  ['slow-river', ['Slow River', 'Magnesium'], '90 capsules', 'bottle', GREEN, 'clay'],
  ['clear-canopy', ['Clear', 'Canopy'], '60 capsules', 'bottle', GREEN, 'stone'],
  ['riverbed', ['Riverbed', 'Electrolytes'], '30 servings', 'tub', AMBER, 'mist'],
  ['daily-grove', ['Daily Grove', 'Multi'], '60 tablets', 'bottle', GREEN, 'oat'],
];

const leaf = (x, y, k) => '<g transform="translate(' + x + ' ' + y + ') scale(' + k + ')" fill="none" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M0 26V-10" stroke="#1E5A43"/><path d="M0 4c-11-1-18-8-19-20 12 1 19 8 19 20Z" fill="#1E5A43" stroke="#1E5A43"/><path d="M0-6c1-11 8-18 19-19-1 12-8 19-19 19Z" fill="#D9764A" stroke="#D9764A"/></g>';
const grad = (id, c) => '<linearGradient id="' + id + '" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="' + c[0] + '"/><stop offset=".2" stop-color="' + c[1] + '"/><stop offset=".46" stop-color="' + c[2] + '"/><stop offset=".74" stop-color="' + c[3] + '"/><stop offset="1" stop-color="' + c[4] + '"/></linearGradient>';
const paper = '<linearGradient id="p" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#E4DFD2"/><stop offset=".14" stop-color="#FBF9F4"/><stop offset=".55" stop-color="#FFFFFF"/><stop offset=".86" stop-color="#F6F2E9"/><stop offset="1" stop-color="#DDD7C8"/></linearGradient>';
const label = (x, y, w, h, name, sub) => {
  const cx = x + w / 2;
  return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="url(#p)"/>' +
    leaf(cx, y + 40, .62) +
    '<text x="' + cx + '" y="' + (y + 76) + '" text-anchor="middle" font-family="Helvetica Neue,Helvetica,Arial,sans-serif" font-size="9.5" letter-spacing="2.6" font-weight="600" fill="#33483F">ALDER &amp; VALE</text>' +
    '<rect x="' + (cx - 16) + '" y="' + (y + 86) + '" width="32" height="2" fill="#D9764A"/>' +
    name.map((l, i) => '<text x="' + cx + '" y="' + (y + 116 + i * 27) + '" text-anchor="middle" font-family="Playfair Display,Georgia,Times New Roman,serif" font-size="' + (w > 200 ? 26 : 23) + '" font-weight="700" fill="#1E3A2F">' + l.replace(/&/g, '&amp;') + '</text>').join('') +
    '<text x="' + cx + '" y="' + (y + h - 16) + '" text-anchor="middle" font-family="Helvetica Neue,Helvetica,Arial,sans-serif" font-size="10" letter-spacing=".6" fill="#6B7A72">' + sub + '</text>';
};
const bottle = (name, sub, c) =>
  '<ellipse cx="300" cy="512" rx="150" ry="16" fill="#000" opacity=".1"/>' +
  '<rect x="252" y="150" width="96" height="52" fill="url(#g)"/>' +
  '<rect x="200" y="186" width="200" height="324" rx="30" fill="url(#g)"/>' +
  '<rect x="236" y="92" width="128" height="66" rx="10" fill="url(#c)"/>' +
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => '<rect x="' + (243 + i * 12.4) + '" y="98" width="3" height="54" rx="1.5" fill="#000" opacity=".14"/>').join('') +
  '<rect x="236" y="150" width="128" height="8" rx="3" fill="#000" opacity=".18"/>' +
  label(200, 262, 200, 190, name, sub) +
  '<rect x="222" y="200" width="12" height="296" rx="6" fill="#fff" opacity=".16"/>' +
  '<rect x="372" y="206" width="6" height="284" rx="3" fill="#fff" opacity=".07"/>';
const tub = (name, sub, c) =>
  '<ellipse cx="300" cy="512" rx="186" ry="18" fill="#000" opacity=".1"/>' +
  '<rect x="158" y="214" width="284" height="296" rx="26" fill="url(#g)"/>' +
  '<rect x="148" y="150" width="304" height="76" rx="14" fill="url(#c)"/>' +
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22].map(i => '<rect x="' + (158 + i * 12.6) + '" y="158" width="3" height="60" rx="1.5" fill="#000" opacity=".13"/>').join('') +
  '<rect x="148" y="216" width="304" height="10" rx="4" fill="#000" opacity=".18"/>' +
  label(158, 268, 284, 186, name, sub) +
  '<rect x="180" y="232" width="13" height="262" rx="6.5" fill="#fff" opacity=".15"/>';

for (const [slug, name, sub, kind, c, tint] of RANGE) {
  const cap = c === GREEN ? ['#2A2520', '#4A4239', '#6B6154', '#4A4239', '#231F1A'] : ['#12261E', '#1E3A2F', '#35634E', '#1E3A2F', '#0E1F18'];
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="600" height="600"><defs>' + grad('g', c) + grad('c', cap) + paper +
    '<radialGradient id="b" cx=".5" cy=".42" r=".75"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>' +
    '<rect width="600" height="600" fill="' + TINT[tint] + '"/><rect width="600" height="600" fill="url(#b)"/>' +
    (kind === 'tub' ? tub(name, sub, c) : bottle(name, sub, c)) + '</svg>\n';
  writeFileSync(join(out, slug + '.svg'), svg);
}
console.log(RANGE.length + ' pictures written to ' + out);
