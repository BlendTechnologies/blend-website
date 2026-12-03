/* freeze.js: evaluated in a page. window.__fz(opt) draws what the page shows as static, absolutely placed
   markup: one box per painted element, one span per line of text, the page's own SVG, each at the place and in
   the colours the browser reports. Nothing is judged by eye.
     opt.root     element or selector to draw (default body)
     opt.prefix   class name prefix (default "z")
     opt.classes  [[declarations, name], ...] from an earlier frame, so frames of one film share their classes
   Returns { html, fixed, w, h, classes, marks, log }.
     fixed  what the page pins to the viewport (position fixed or sticky), drawn apart so it can stay put
     marks  the boxes of elements carrying data-fz="name", for a film's camera and its presses
   Attributes a recipe may set on the live page first: data-fz (name it, keep it as its own box),
   data-fz-skip (leave it out), data-fz-src (the address to write for an image), data-fz-keep (draw it though
   its opacity is 0). */
window.__fz = function (opt) {
  opt = opt || {};
  const P = opt.prefix || 'z';
  const classMap = new Map(opt.classes || []);
  const log = [], marks = {};
  const note = m => { if (log.length < 300 && !log.includes(m)) log.push(m); };
  const n2 = v => { v = Math.round(v * 100) / 100; return v === 0 ? 0 : v; };
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const escA = s => esc(s).replace(/"/g, '&quot;');
  const pf = v => parseFloat(v) || 0;
  const cls = decl => { if (!decl) return ''; let c = classMap.get(decl); if (!c) { c = P + classMap.size.toString(36); classMap.set(decl, c); } return c; };
  const hex2 = n => n.toString(16).padStart(2, '0').toUpperCase();
  const col = c => {
    const m = /^rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/.exec(c);
    if (!m) return c;
    const a = m[4] === undefined ? 1 : (m[4].endsWith('%') ? parseFloat(m[4]) / 100 : +m[4]);
    if (a === 0) return 'transparent';
    if (a === 1) return '#' + hex2(+m[1]) + hex2(+m[2]) + hex2(+m[3]);
    return 'rgba(' + m[1] + ',' + m[2] + ',' + m[3] + ',' + n2(a) + ')';
  };
  const cols = s => s.replace(/rgba?\([^)]*\)/g, m => col(m));
  const clear = c => col(c) === 'transparent';
  const fam = f => {
    const first = f.split(',')[0].trim().replace(/^["']|["']$/g, '');
    if (/^(Inter|__Inter)/.test(first)) return '';
    if (/mono/i.test(f)) return 'ui-monospace,SFMono-Regular,Menlo,monospace';
    const m = /^__(.+?)_[0-9a-f]{6}$/.exec(first); const name = m ? m[1].replace(/_/g, ' ') : first;
    if (/^(ui-sans-serif|system-ui|-apple-system|sans-serif|Helvetica|Arial)$/.test(name)) return '';
    return '"' + name + '",' + (/(^|,)\s*serif/.test(f) && !/sans-serif/.test(f) ? 'Georgia,serif' : 'system-ui,sans-serif');
  };
  const shadow = s => {
    if (!s || s === 'none') return '';
    return s.split(/,(?![^(]*\))/).map(x => x.trim()).filter(x => { const m = /rgba?\([^)]*\)/.exec(x); return !(m && clear(m[0])); }).map(cols).join(',');
  };
  const boxDecl = cs => {
    const d = [];
    if (!clear(cs.backgroundColor)) d.push('background-color:' + col(cs.backgroundColor));
    if (cs.backgroundImage !== 'none') {
      if (/url\((?!["']?data:)/.test(cs.backgroundImage)) note('background url kept as it is: ' + cs.backgroundImage.slice(0, 90));
      d.push('background-image:' + cols(cs.backgroundImage));
      if (cs.backgroundSize !== 'auto') d.push('background-size:' + cs.backgroundSize);
      if (cs.backgroundPosition !== '0% 0%') d.push('background-position:' + cs.backgroundPosition);
      if (cs.backgroundRepeat !== 'repeat') d.push('background-repeat:' + cs.backgroundRepeat);
    }
    const B = ['Top', 'Right', 'Bottom', 'Left'].map(s => { const w = pf(cs['border' + s + 'Width']), st = cs['border' + s + 'Style']; return w > 0 && st !== 'none' && st !== 'hidden' ? n2(w) + 'px ' + st + ' ' + col(cs['border' + s + 'Color']) : ''; });
    if (B.some(Boolean)) { if (B.every(b => b === B[0])) d.push('border:' + B[0]); else ['top', 'right', 'bottom', 'left'].forEach((s, i) => { if (B[i]) d.push('border-' + s + ':' + B[i]); }); }
    const rad = [cs.borderTopLeftRadius, cs.borderTopRightRadius, cs.borderBottomRightRadius, cs.borderBottomLeftRadius];
    if (rad.some(v => pf(v) > 0)) d.push('border-radius:' + (rad.every(v => v === rad[0]) ? rad[0] : rad.join(' ')));
    const sh = shadow(cs.boxShadow); if (sh) d.push('box-shadow:' + sh);
    if (cs.backdropFilter && cs.backdropFilter !== 'none') d.push('backdrop-filter:' + cs.backdropFilter);
    if (cs.filter && cs.filter !== 'none') d.push('filter:' + cs.filter);
    return d;
  };
  const SKIP = { script: 1, style: 1, noscript: 1, template: 1, head: 1, meta: 1, link: 1, title: 1, br: 1, option: 1, optgroup: 1, datalist: 1, 'nextjs-portal': 1, 'next-route-announcer': 1 };
  const at = (c, x, y, w, h) => 'left:' + n2((x - c.ox) / c.sx) + 'px;top:' + n2((y - c.oy) / c.sx) + 'px' + (w === undefined ? '' : ';width:' + n2(w / c.sx) + 'px;height:' + n2(h / c.sx) + 'px');
  const matrix = t => { const m = /^matrix\(([^)]+)\)$/.exec(t); if (!m) return null; const v = m[1].split(',').map(Number); return { a: v[0], b: v[1], c: v[2], d: v[3] }; };

  const fontDecl = (cs, lh, deco) => {
    const d = ['font-size:' + n2(pf(cs.fontSize)) + 'px'];
    if (cs.fontWeight !== '400') d.push('font-weight:' + cs.fontWeight);
    if (cs.fontStyle !== 'normal') d.push('font-style:' + cs.fontStyle);
    const f = fam(cs.fontFamily); if (f) d.push('font-family:' + f);
    d.push('line-height:' + n2(lh) + 'px');
    d.push('color:' + col(cs.color));
    if (cs.letterSpacing !== 'normal' && pf(cs.letterSpacing) !== 0) d.push('letter-spacing:' + n2(pf(cs.letterSpacing)) + 'px');
    if (cs.textTransform !== 'none') d.push('text-transform:' + cs.textTransform);
    if (cs.fontVariantNumeric && cs.fontVariantNumeric !== 'normal') d.push('font-variant-numeric:' + cs.fontVariantNumeric);
    if (deco) d.push('text-decoration:' + deco);
    return d.join(';');
  };

  const text = (node, c) => {
    const t = node.nodeValue; if (!/\S/.test(t)) return '';
    const p = node.parentElement, doc = p.ownerDocument, win = doc.defaultView, cs = win.getComputedStyle(p);
    if (cs.visibility === 'hidden') return '';
    const range = doc.createRange(), lines = []; let cur = null;
    const add = (a, b) => {
      range.setStart(node, a); range.setEnd(node, b);
      const rs = [...range.getClientRects()].filter(q => q.width > 0 || q.height > 0); if (!rs.length) return;
      if (rs.length > 1 && b - a > 1) { for (let i = a; i < b; i++) add(i, i + 1); return; }
      const q = rs[0];
      if (cur && Math.abs(q.top - cur.top) < 2 && q.left >= cur.right - 1.5) { cur.b = b; cur.right = q.right; cur.bottom = Math.max(cur.bottom, q.bottom); }
      else { cur = { a, b, left: q.left, top: q.top, right: q.right, bottom: q.bottom }; lines.push(cur); }
    };
    const re = /\S+/g; let m; while ((m = re.exec(t))) add(m.index, m.index + m[0].length);
    if (!lines.length) return '';
    let b = p, bcs = cs; while (b.parentElement && (bcs.display === 'inline' || bcs.display === 'contents')) { b = b.parentElement; bcs = win.getComputedStyle(b); }
    const br = b.getBoundingClientRect();
    const cl = br.left + (pf(bcs.borderLeftWidth) + pf(bcs.paddingLeft)) * c.sx, cr = br.right - (pf(bcs.borderRightWidth) + pf(bcs.paddingRight)) * c.sx;
    const dcs = cs.textDecorationLine !== 'none' ? cs : null;
    const deco = dcs ? dcs.textDecorationLine + ' ' + col(dcs.textDecorationColor) + (dcs.textUnderlineOffset && dcs.textUnderlineOffset !== 'auto' ? ';text-underline-offset:' + dcs.textUnderlineOffset : '') + (dcs.textDecorationThickness && !/auto|from-font/.test(dcs.textDecorationThickness) ? ';text-decoration-thickness:' + dcs.textDecorationThickness : '') : c.deco;
    let out = '';
    for (const ln of lines) {
      /* only the spaces a browser collapses: a non-breaking space is drawn at its full width, and \s would have folded it
         into its neighbours (the demo's title is "- " + a non-breaking space + " Sample": three spaces wide, drawn as one until 2026-12-03) */
      const s = /^pre/.test(cs.whiteSpace) ? t.slice(ln.a, ln.b) : t.slice(ln.a, ln.b).replace(/[ \t\n\r\f]+/g, ' ');
      const k = cls(fontDecl(cs, (ln.bottom - ln.top) / c.sx, deco));
      const lg = (ln.left - cl) / c.sx, rg = (cr - ln.right) / c.sx, y = n2((ln.top - c.oy) / c.sx);
      const one = lines.length === 1;
      let extra = '', st;
      if (c.trunc && ln.right > c.trunc.right + 1) { st = 'left:' + n2((ln.left - c.ox) / c.sx) + 'px;top:' + y + 'px;max-width:' + n2((c.trunc.right - ln.left) / c.sx) + 'px'; extra = ' fz-e'; }
      else if ((cs.textAlign === 'center' && Math.abs(lg - rg) <= 2) || (one && Math.abs(lg - rg) <= 1.5 && (lg > 3 || (cr - cl) / c.sx < 400))) { st = 'left:' + n2(((ln.left + ln.right) / 2 - c.ox) / c.sx) + 'px;top:' + y + 'px'; extra = ' fz-c'; }
      else if (((cs.textAlign === 'right' || cs.textAlign === 'end') && rg <= 2) || (one && rg <= 1.5 && lg > 12)) st = 'right:' + n2(c.w - (ln.right - c.ox) / c.sx) + 'px;top:' + y + 'px';
      else st = 'left:' + n2((ln.left - c.ox) / c.sx) + 'px;top:' + y + 'px';
      out += '<span class="' + k + extra + '" style="' + st + '">' + esc(s) + '</span>';
    }
    return out;
  };

  const svg = (el, cs, r, c, win) => {
    if (r.width <= 0 || r.height <= 0) return '';
    const k = el.cloneNode(true);
    const S = [el, ...el.querySelectorAll('*')], D = [k, ...k.querySelectorAll('*')], gone = [];
    S.forEach((s, i) => {
      const d = D[i], q = win.getComputedStyle(s);
      if (i && q.display === 'none') { gone.push(d); return; }
      const inline = []; for (let j = 0; j < s.style.length; j++) { const name = s.style[j]; if (!/^(--|transition|animation|cursor|pointer-events|will-change)/.test(name)) inline.push(name + ':' + cols(q.getPropertyValue(name))); }
      d.removeAttribute('class'); d.removeAttribute('style');
      [...d.attributes].forEach(a => { if (/^(data-|aria-|focusable$|role$|tabindex$|id$)/.test(a.name) && !(a.name === 'id' && /^(linearGradient|radialGradient|clipPath|mask|pattern|filter|marker|symbol)$/.test(s.localName))) d.removeAttribute(a.name); });
      if (/^(path|circle|rect|line|polyline|polygon|ellipse|text|tspan)$/.test(s.localName)) {
        d.setAttribute('fill', q.fill === 'none' ? 'none' : cols(q.fill));
        if (q.stroke !== 'none' && pf(q.strokeWidth) > 0) {
          d.setAttribute('stroke', cols(q.stroke)); d.setAttribute('stroke-width', n2(pf(q.strokeWidth)));
          if (q.strokeLinecap !== 'butt') d.setAttribute('stroke-linecap', q.strokeLinecap); else d.removeAttribute('stroke-linecap');
          if (q.strokeLinejoin !== 'miter') d.setAttribute('stroke-linejoin', q.strokeLinejoin); else d.removeAttribute('stroke-linejoin');
          if (q.strokeDasharray !== 'none') d.setAttribute('stroke-dasharray', q.strokeDasharray);
          if (pf(q.strokeOpacity) < 1) d.setAttribute('stroke-opacity', q.strokeOpacity);
        } else ['stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin'].forEach(a => d.removeAttribute(a));
        if (pf(q.fillOpacity) < 1) d.setAttribute('fill-opacity', q.fillOpacity);
        if (/^(text|tspan)$/.test(s.localName)) { inline.push('font-size:' + q.fontSize); if (q.fontWeight !== '400') inline.push('font-weight:' + q.fontWeight); if (q.textAnchor !== 'start') d.setAttribute('text-anchor', q.textAnchor); if (q.dominantBaseline !== 'auto') d.setAttribute('dominant-baseline', q.dominantBaseline); }
      }
      if (s.localName === 'stop') { d.setAttribute('stop-color', cols(q.stopColor)); if (pf(q.stopOpacity) < 1) d.setAttribute('stop-opacity', q.stopOpacity); }
      if (i && pf(q.opacity) < 1) d.setAttribute('opacity', q.opacity);
      if (i && q.transform !== 'none' && !s.hasAttribute('transform') && !inline.some(x => x.startsWith('transform:'))) inline.push('transform:' + q.transform, 'transform-origin:' + q.transformOrigin, 'transform-box:' + q.transformBox);
      if (i && inline.length) d.setAttribute('style', inline.join(';'));
    });
    gone.forEach(d => d.remove());
    /* nothing executable and nothing fetched from elsewhere survives the copy: no script, style or foreignObject,
       no on* attribute, and no reference that is not to something inside this same svg */
    k.querySelectorAll('script, style, foreignObject').forEach(d => d.remove());
    for (const d of [k, ...k.querySelectorAll('*')]) for (const a of [...d.attributes]) { if (/^on/i.test(a.name)) d.removeAttribute(a.name); else if (/^(xlink:)?href$/i.test(a.name) && !a.value.startsWith('#')) d.removeAttribute(a.name); }
    ['stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'fill'].forEach(a => { if (k.getAttribute(a) && /currentColor/i.test(k.getAttribute(a))) k.setAttribute(a, col(cs.color)); });
    const mt = matrix(cs.transform); let rot = '';
    if (mt && (Math.abs(mt.b) > 0.001 || Math.abs(mt.c) > 0.001)) rot = ';transform:rotate(' + n2(Math.atan2(mt.b, mt.a) * 180 / Math.PI) + 'deg)';
    k.setAttribute('width', n2(r.width / c.sx)); k.setAttribute('height', n2(r.height / c.sx));
    k.setAttribute('style', at(c, r.left, r.top) + rot + (cs.overflow === 'visible' ? ';overflow:visible' : '') + (pf(cs.opacity) < 1 ? ';opacity:' + n2(pf(cs.opacity)) : ''));
    k.removeAttribute('xmlns');
    return k.outerHTML;
  };

  const control = (el, cs, r, c, win) => {
    const tag = el.localName, type = (el.getAttribute('type') || 'text').toLowerCase();
    if (tag === 'input' && type === 'hidden') return '';
    const box = at(c, r.left, r.top, r.width, r.height);
    if (tag === 'input' && (type === 'checkbox' || type === 'radio') && cs.appearance !== 'none') {
      const acc = cs.accentColor && cs.accentColor !== 'auto' ? col(cs.accentColor) : '#0075FF', radio = type === 'radio';
      if (!el.checked) return '<i class="' + cls('background-color:#FFFFFF;border:1px solid #767676;border-radius:' + (radio ? '50%' : '2.5px')) + '" style="' + box + '"></i>';
      if (radio) return '<i class="' + cls('border:1px solid ' + acc + ';border-radius:50%;background-image:radial-gradient(' + acc + ' 0 42%,#FFFFFF 46%)') + '" style="' + box + '"></i>';
      return '<i class="' + cls('background-color:' + acc + ';border-radius:2.5px') + '" style="' + box + '"></i><svg viewBox="0 0 16 16" width="' + n2(r.width / c.sx) + '" height="' + n2(r.height / c.sx) + '" style="' + at(c, r.left, r.top) + '"><path d="M3.6 8.4l2.9 2.9 5.9-6.6" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    }
    let out = '';
    const d = boxDecl(cs); if (d.length) out += '<i class="' + cls(d.join(';')) + '" style="' + box + '"></i>';
    if (tag === 'input' && type === 'color') { out += '<i class="' + cls('border-radius:2px') + '" style="' + at(c, r.left + 4 * c.sx, r.top + 4 * c.sx, r.width - 8 * c.sx, r.height - 8 * c.sx) + ';background-color:' + escA(el.value) + '"></i>'; return out; }
    if (tag === 'input' && type === 'range') {
      const min = pf(el.min), max = el.max === '' ? 100 : pf(el.max), f = max > min ? (pf(el.value) - min) / (max - min) : 0;
      const acc = cs.accentColor && cs.accentColor !== 'auto' ? col(cs.accentColor) : '#0075FF', th = 16 * c.sx, cy = r.top + r.height / 2, x = r.left + f * (r.width - th);
      out += '<i class="' + cls('background-color:#EFEFEF;border:1px solid #B2B2B2;border-radius:99px') + '" style="' + at(c, r.left, cy - 3 * c.sx, r.width, 6 * c.sx) + '"></i>';
      out += '<i class="' + cls('background-color:' + acc + ';border-radius:99px') + '" style="' + at(c, r.left, cy - 3 * c.sx, x - r.left + th / 2, 6 * c.sx) + '"></i>';
      out += '<i class="' + cls('background-color:' + acc + ';border-radius:50%') + '" style="' + at(c, x, cy - th / 2, th, th) + '"></i>';
      note('a native slider is drawn as Chrome draws one: ' + (el.name || el.id || el.className).slice(0, 40));
      return out;
    }
    if (tag === 'input' && type === 'file') {
      /* Chrome draws a button and the chosen file's name; both are read from the control's own styles */
      const q = win.getComputedStyle(el, '::file-selector-button'), fsz = pf(q.fontSize) || pf(cs.fontSize), label = 'Choose File', name = el.files && el.files[0] ? el.files[0].name : 'No file chosen';
      const cv = document.createElement('canvas').getContext('2d'); cv.font = (q.fontWeight || '400') + ' ' + fsz + 'px ' + q.fontFamily; const tw = cv.measureText(label).width;
      const bw = (tw + pf(q.paddingLeft) + pf(q.paddingRight) + pf(q.borderLeftWidth) + pf(q.borderRightWidth)) * c.sx, lhq = pf(q.lineHeight) || Math.round(fsz * 1.2), bh = (lhq + pf(q.paddingTop) + pf(q.paddingBottom) + pf(q.borderTopWidth) + pf(q.borderBottomWidth)) * c.sx;
      const x0 = r.left + (pf(cs.paddingLeft) + pf(cs.borderLeftWidth)) * c.sx, cy = r.top + r.height / 2, bd = boxDecl(q);
      if (bd.length) out += '<i class="' + cls(bd.join(';')) + '" style="' + at(c, x0, cy - bh / 2, bw, bh) + '"></i>';
      const fd = k => 'font-size:' + n2(pf(k.fontSize)) + 'px' + (k.fontWeight !== '400' ? ';font-weight:' + k.fontWeight : '') + (fam(k.fontFamily) ? ';font-family:' + fam(k.fontFamily) : '') + ';line-height:' + n2(lhq) + 'px;color:' + col(k.color);
      out += '<span class="' + cls(fd(q)) + ' fz-c" style="' + at(c, x0 + bw / 2, cy - lhq * c.sx / 2) + '">' + label + '</span>';
      out += '<span class="' + cls(fd(cs)) + ' fz-fn" style="' + at(c, x0 + bw + (pf(q.marginRight) || 4) * c.sx, cy - lhq * c.sx / 2) + '">' + esc(name) + '</span>';
      return out;
    }
    const val = tag === 'select' ? (el.selectedOptions[0] ? el.selectedOptions[0].textContent.trim() : '') : el.value;
    /* data-fz-ph: what the field said before it was filled, drawn under the value so a film can type over it */
    const before = el.getAttribute('data-fz-ph');
    const ph = !val ? (el.getAttribute('placeholder') || '') : '';
    if (!val && !ph) return out;
    const tcs = ph ? win.getComputedStyle(el, '::placeholder') : cs;
    const fs = pf(cs.fontSize); let lh = pf(cs.lineHeight); if (!(lh > 0)) lh = Math.round(fs * 1.2);
    const pl = (pf(cs.paddingLeft) + pf(cs.borderLeftWidth)) * c.sx, pr = (pf(cs.paddingRight) + pf(cs.borderRightWidth)) * c.sx, pt = (pf(cs.paddingTop) + pf(cs.borderTopWidth)) * c.sx;
    const fd = ['font-size:' + n2(fs) + 'px']; if (cs.fontWeight !== '400') fd.push('font-weight:' + cs.fontWeight); const f = fam(cs.fontFamily); if (f) fd.push('font-family:' + f);
    fd.push('line-height:' + n2(lh) + 'px', 'color:' + col(tcs.color)); if (cs.letterSpacing !== 'normal' && pf(cs.letterSpacing) !== 0) fd.push('letter-spacing:' + n2(pf(cs.letterSpacing)) + 'px');
    const w = (r.width - pl - pr) / c.sx;
    if (before !== null && val) {
      const bcol = tag === 'select' ? col(cs.color) : col(win.getComputedStyle(el, '::placeholder').color);
      const bd2 = fd.map(x => x.startsWith('color:') ? 'color:' + bcol : x);
      if (before) out += '<span class="' + cls(bd2.join(';')) + ' fz-e fz-ph" style="' + at(c, r.left + pl, tag === 'textarea' ? r.top + pt : r.top + (r.height - lh * c.sx) / 2) + ';max-width:' + n2(w) + 'px">' + esc(before) + '</span>';
    }
    const tv = before !== null && val ? ' fz-tv' : '';
    if (tag === 'textarea') out += '<span class="' + cls(fd.join(';')) + ' fz-w' + tv + '" style="' + at(c, r.left + pl, r.top + pt) + ';width:' + n2(w) + 'px;max-height:' + n2((r.height - 2 * pt) / c.sx) + 'px">' + esc(val || ph) + '</span>';
    else out += '<span class="' + cls(fd.join(';')) + ' fz-e' + tv + '" style="' + at(c, r.left + pl, r.top + (r.height - lh * c.sx) / 2) + ';max-width:' + n2(w) + 'px">' + esc(val || ph) + '</span>';
    return out;
  };

  /* a closed <details> shows its summary and nothing else; content-visibility:hidden shows the box and no contents */
  const kidsOf = (el, cs) => {
    if (el.localName === 'details' && !el.open) return [...el.children].filter(k => k.localName === 'summary').slice(0, 1);
    if (cs.contentVisibility === 'hidden') return [];
    return el.childNodes;
  };
  const walk = (node, c) => {
    if (node.nodeType === 3) return text(node, c);
    if (node.nodeType !== 1) return '';
    const el = node, tag = el.localName;
    if (SKIP[tag] || el.hasAttribute('data-fz-skip')) return '';
    const win = el.ownerDocument.defaultView, cs = win.getComputedStyle(el);
    if (cs.display === 'none') return '';
    const op = pf(cs.opacity);
    if (cs.opacity !== '' && op === 0 && !el.hasAttribute('data-fz-keep')) return '';
    const r = el.getBoundingClientRect();
    if (cs.position === 'absolute' && r.width <= 1.5 && r.height <= 1.5 && cs.overflowX !== 'visible') return '';
    /* opt.cutY: a film that never looks below a line leaves what is below it out */
    if (opt.cutY && !c.pinned && el.ownerDocument === document && cs.position !== 'fixed' && cs.position !== 'sticky' && r.top - c0.oy > opt.cutY) return '';
    /* data-fz-cut="N" on a frame or a scroller: what starts below N px of its content is left out */
    if (c.cutTop !== undefined && r.top > c.cutTop) return '';
    const shown = cs.visibility !== 'hidden';
    const name = el.getAttribute('data-fz');
    const pinned = (cs.position === 'fixed' || cs.position === 'sticky') && !c.pinned && c.pins;
    if (pinned) { c.pins.push(walk(el, { ox: 0, oy: 0, sx: 1, w: win.innerWidth, pinned: true, pins: null, deco: null, trunc: null, z: cs.zIndex })); return ''; }
    if (name) marks[name] = { x: n2(r.left - c0.ox), y: n2(r.top - c0.oy), w: n2(r.width), h: n2(r.height), fixed: !!c.pinned };
    const mark = name ? ' data-fz="' + escA(name) + '"' : '';
    if (tag === 'svg' || tag === 'img' || tag === 'input' || tag === 'textarea' || tag === 'select' || tag === 'canvas' || tag === 'video') {
      if (!shown) return '';
      let inner; const c1 = name ? { ...c, ox: r.left, oy: r.top, w: r.width / c.sx } : c;
      if (tag === 'svg') inner = svg(el, cs, r, c1, win);
      else if (tag === 'img' || tag === 'canvas' || tag === 'video') {
        let src = el.getAttribute('data-fz-src') || (tag === 'img' ? (el.currentSrc || el.src) : '');
        for (const [re, to] of opt.srcMap || []) src = src.replace(new RegExp(re), to);
        if (tag === 'canvas' && !src) { try { src = el.toDataURL('image/png'); note('a canvas is written as a picture, ' + Math.round(src.length / 1024) + ' KB'); } catch (e) { note('a canvas could not be read'); } }
        if (!src) { note('no picture for a ' + tag); return ''; }
        const d = boxDecl(cs); if (cs.objectFit && cs.objectFit !== 'fill') d.push('object-fit:' + cs.objectFit); if (cs.objectPosition && cs.objectPosition !== '50% 50%') d.push('object-position:' + cs.objectPosition); if (op < 1) d.push('opacity:' + n2(op));
        inner = '<img' + (d.length ? ' class="' + cls(d.join(';')) + '"' : '') + ' src="' + escA(src) + '" alt="" loading="lazy" decoding="async" style="' + at(c1, r.left, r.top, r.width, r.height) + '">';
      } else inner = control(el, cs, r, c1, win);
      return name ? '<div' + mark + ' style="' + at(c, r.left, r.top, r.width, r.height) + '">' + inner + '</div>' : inner;
    }
    const decl = shown ? boxDecl(cs) : [];
    const clip = cs.overflowX !== 'visible' || cs.overflowY !== 'visible';
    const trunc = clip && cs.textOverflow === 'ellipsis';
    const mt = matrix(cs.transform); let sc = 1;
    if (mt) { if (Math.abs(mt.b) > 0.001 || Math.abs(mt.c) > 0.001) note('a rotated element is drawn unrotated: ' + tag + '.' + (el.className + '').slice(0, 50)); else if (Math.abs(mt.a - 1) > 0.001 && Math.abs(mt.a - mt.d) < 0.001) sc = mt.a; }
    const zed = cs.position !== 'static' && cs.zIndex !== 'auto';
    const frame = tag === 'iframe';
    /* a mask fades what the element holds (the report's cards fade text that runs past their box with one since
       webapp #1899, where a gradient laid over the text did it before): the element becomes a box of its own and
       carries the mask, or the drawing shows in full the lines the product fades out */
    const mk = cs.maskImage && cs.maskImage !== 'none' ? cs.maskImage : (cs.webkitMaskImage && cs.webkitMaskImage !== 'none' ? cs.webkitMaskImage : '');
    const mask = mk && !/url\(/.test(mk) ? mk : '';
    if (mk && !mask) note('a mask that is a picture is not drawn on ' + tag + '.' + (el.className + '').slice(0, 40));
    const group = (clip && !trunc) || op < 1 || sc !== 1 || zed || !!name || frame || c.z !== undefined || !!mask;
    if (cs.display === 'list-item' && cs.listStyleType !== 'none') note('a list marker is not drawn: ' + cs.listStyleType + ' on ' + tag + '.' + (el.className + '').slice(0, 40));
    for (const ps of ['::before', '::after']) { const q = win.getComputedStyle(el, ps); if (q.content && q.content !== 'none' && q.content !== 'normal') {
      if (q.position === 'absolute' && pf(q.width) > 0 && pf(q.height) > 0 && q.left !== 'auto' && q.top !== 'auto') c.late = (c.late || '');
      note('a ' + ps + ' is not drawn: content ' + q.content.slice(0, 16) + ' on ' + tag + '.' + (el.className + '').slice(0, 50));
    } }
    if (!group) {
      let out = '';
      if (decl.length) {
        const k = cls(decl.join(';'));
        if (cs.display === 'inline') { for (const q of el.getClientRects()) if (q.width > 0 && q.height > 0) out += '<i class="' + k + '" style="' + at(c, q.left, q.top, q.width, q.height) + '"></i>'; }
        else if (r.width > 0 && r.height > 0) out += '<i class="' + k + '" style="' + at(c, r.left, r.top, r.width, r.height) + '"></i>';
      }
      let c1 = c;
      if (trunc) c1 = { ...c, trunc: { right: r.right - (pf(cs.borderRightWidth) + pf(cs.paddingRight)) * c.sx } };
      if (cs.textDecorationLine !== 'none') c1 = { ...c1, deco: cs.textDecorationLine + ' ' + col(cs.textDecorationColor) + (cs.textUnderlineOffset && cs.textUnderlineOffset !== 'auto' ? ';text-underline-offset:' + cs.textUnderlineOffset : '') };
      for (const ch of kidsOf(el, cs)) out += walk(ch, c1);
      return out;
    }
    if (clip && !trunc) decl.push('overflow:hidden');
    if (op < 1) decl.push('opacity:' + n2(op));
    if (mask) decl.push('-webkit-mask-image:' + mask, 'mask-image:' + mask);
    const zi = c.z !== undefined ? c.z : (zed ? cs.zIndex : undefined);
    if (zi !== undefined && zi !== 'auto') decl.push('z-index:' + zi);
    const s2 = c.sx * sc, bl = pf(cs.borderLeftWidth) * s2, bt = pf(cs.borderTopWidth) * s2, brw = pf(cs.borderRightWidth);
    let st = 0, sl = 0, sh = 0, kids = '', pins2 = null;
    const c2 = { ox: r.left + bl, oy: r.top + bt, sx: s2, w: r.width / s2 - pf(cs.borderLeftWidth) - brw, pinned: c.pinned, pins: c.pins, deco: cs.textDecorationLine !== 'none' ? cs.textDecorationLine + ' ' + col(cs.textDecorationColor) : c.deco, trunc: null, cutTop: c.cutTop };
    const cutN = el.hasAttribute('data-fz-cut') ? pf(el.getAttribute('data-fz-cut')) : 0;
    if (frame) {
      let doc = null; try { doc = el.contentDocument; } catch (e) { doc = null; }
      if (!doc || !doc.body) { note('a frame from another origin is left empty: ' + (el.src || '').slice(0, 80)); }
      else {
        const se = doc.scrollingElement || doc.documentElement; st = se.scrollTop; sh = Math.max(se.scrollHeight, doc.body.scrollHeight);
        pins2 = [];
        if (cutN) sh = Math.min(sh, cutN);
        const ci = { ox: 0, oy: -st, sx: 1, w: se.clientWidth, pinned: false, pins: pins2, deco: null, trunc: null, cutTop: cutN ? cutN - st : undefined };
        const hb = doc.defaultView.getComputedStyle(doc.documentElement).backgroundColor, bb = doc.defaultView.getComputedStyle(doc.body).backgroundColor;
        const bg = !clear(bb) ? bb : (!clear(hb) ? hb : '');
        if (bg) kids += '<i class="' + cls('background-color:' + col(bg)) + '" style="left:0;top:0;width:100%;height:' + n2(sh) + 'px"></i>';
        for (const ch of doc.body.childNodes) kids += walk(ch, ci);
        if (!decl.includes('overflow:hidden')) decl.push('overflow:hidden');
      }
    } else {
      st = el.scrollTop; sl = el.scrollLeft; sh = el.scrollHeight;
      if (st || sl) { c2.oy -= st * s2; c2.ox -= sl * s2; }
      if (cutN) { sh = Math.min(sh, cutN); c2.cutTop = r.top + bt + (cutN - st) * s2; }
      for (const ch of kidsOf(el, cs)) kids += walk(ch, c2);
    }
    const scrolls = frame ? sh > 0 : (clip && !trunc && (st > 0 || sl > 0 || sh > el.clientHeight + 1));
    if (scrolls) kids = '<div class="fz-s" style="' + (sl ? 'left:' + n2(-sl) + 'px;' : '') + 'top:' + n2(-st) + 'px;height:' + n2(sh) + 'px">' + kids + '</div>' + (pins2 && pins2.length ? pins2.join('') : '');
    const k = decl.length ? ' class="' + cls(decl.join(';')) + '"' : '';
    return '<div' + k + mark + ' style="' + at(c, r.left, r.top, r.width / sc, r.height / sc) + (sc !== 1 ? ';transform:scale(' + n2(sc) + ');transform-origin:0 0' : '') + '">' + kids + '</div>';
  };

  const root = typeof opt.root === 'string' ? document.querySelector(opt.root) : (opt.root || document.body);
  if (!root) return { error: 'no root: ' + opt.root };
  const R = root.getBoundingClientRect();
  const pins = [];
  const c0 = { ox: R.left, oy: R.top, sx: 1, w: R.width, pinned: false, pins, deco: null, trunc: null };
  let html = '';
  const rcs = getComputedStyle(root), rd = boxDecl(rcs);
  const H = opt.cutY ? Math.min(opt.cutY, Math.max(R.height, root.scrollHeight)) : Math.max(R.height, root.scrollHeight);
  if (rd.length) html += '<i class="' + cls(rd.join(';')) + '" style="left:0;top:0;width:' + n2(R.width) + 'px;height:' + n2(H) + 'px"></i>';
  for (const ch of root.childNodes) html += walk(ch, c0);
  return { html, fixed: pins.join(''), w: n2(R.width), h: n2(H), classes: [...classMap], marks, log };
};
