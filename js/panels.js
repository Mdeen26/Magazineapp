// Left library (pages, layouts, text, photos, shapes) and the settings for whatever is selected.
{
const { $, h, icon, ib, toast } = UI, panel = $('panel'), insp = $('insp'), rail = $('rail');
const TABS = [['pages', 'Pages'], ['layouts', 'Layouts'], ['text', 'Text'], ['photos', 'Photos'], ['shapes', 'Shapes']];
let tab = null, replace = false;
const closeX = () => ib('x', 'Close', () => Panels.show(null), { class: 'sheetx' });
const seg = (opts, val, fn, label) => h('div', { class: 'seg', role: 'group', 'aria-label': label || '' }, opts.map(([v, l]) => h('button', { 'aria-pressed': String(v === val), onclick: () => fn(v), 'aria-label': typeof l === 'string' ? l : v }, l)));

const Panels = window.Panels = {
  show(t) {
    const n = Ed.narrow(); if (t && t === tab) t = null; tab = t; $('editor').classList.toggle('nopanel', !t);
    $('editor').dataset.sheet = t ? 'panel' : n && Ed.sel.length ? 'insp' : '';
    for (const b of rail.children) b.setAttribute('aria-pressed', String(b.dataset.tab === t)); fill();
  },
  inspect() { if (Ed.narrow()) { if (Ed.sel.length) { tab = null; $('editor').dataset.sheet = 'insp'; for (const b of rail.children) b.setAttribute('aria-pressed', 'false'); } else if ($('editor').dataset.sheet === 'insp') $('editor').dataset.sheet = ''; } inspect(); },
  refreshPages(light) { if (tab !== 'pages') return; if (light) { panel.querySelectorAll('[data-i]').forEach(b => b.setAttribute('aria-current', String(+b.dataset.i === Ed.page))); return; } clearTimeout(this.t); this.t = setTimeout(() => tab === 'pages' && Ed.doc && fill(), 60); },
  refreshPhotos() { if (tab === 'photos') fill(); },
  pick(el) { if (el) Ed.sel = [el.id]; $('photoFile').click(); },
};
rail.append(...TABS.map(([k, l]) => h('button', { 'data-tab': k, 'aria-pressed': 'false', onclick: () => Panels.show(k) }, icon(k), l)));

function fill() { if (!tab || !Ed.doc) return panel.replaceChildren(); const y = panel.scrollTop, same = panel.dataset.tab === tab; panel.replaceChildren(closeX(), ...[make[tab]()].flat()); panel.dataset.tab = tab; panel.scrollTop = same ? y : 0; }
const make = {
  pages() {
    const s = Ed.doc.size, w = 92;
    return [h('h3', {}, 'Pages'), h('div', { class: 'tools' }, ib('plus', 'Add blank page', () => Ed.pagesOp('blank')), ib('copy', 'Duplicate page', () => Ed.pagesOp('dup')), ib('up', 'Move page earlier', () => Ed.pagesOp('move', -1)), ib('down', 'Move page later', () => Ed.pagesOp('move', 1)), ib('trash', 'Delete page', () => Ed.pagesOp('del'))),
      h('div', { class: 'spreads' }, Pages.spreads(Ed.doc).map(g => h('div', {}, h('div', { class: 'sp' }, g.map(i => h('button', { 'data-i': i, 'aria-label': `Page ${i + 1}`, 'aria-current': String(i === Ed.page), onclick: () => { Ed.go(i); } }, Render.thumb(Ed.doc.pages[i], s, w, i + 1)))), h('div', { class: 'no' }, g[0] === 0 ? 'Cover' : g.map(i => i + 1).join('–')))))];
  },
  layouts() {
    const s = Ed.doc.size, groups = [...new Set(Tpl.LAYOUTS.map(l => l.group))];
    return [h('h3', {}, 'Style'), seg(Object.entries(Tpl.STYLES).slice(0, 2).map(([k, v]) => [k, v.label]), Ed.doc.style, setStyle, 'Style'), seg(Object.entries(Tpl.STYLES).slice(2).map(([k, v]) => [k, v.label]), Ed.doc.style, setStyle, 'Style'),
      h('h3', {}, 'Tap a layout to'), seg([[false, 'Add a page'], [true, 'Replace page']], replace, v => { replace = v; fill(); }),
      ...groups.flatMap(g => [h('h3', {}, g), h('div', { class: 'grid2' }, Tpl.LAYOUTS.filter(l => l.group === g).map(l => {
        const p = Tpl.build(l.id, Ed.doc.style, s); return h('button', { class: 'tile' + (l.spread ? ' two' : ''), onclick: () => Ed.pagesOp('layout', { id: l.id, replace }) }, h('div', { class: 'pair' }, p.map(x => Render.thumb(x, s, l.spread ? 106 : 101))), l.name);
      }))])];
  },
  text() {
    const t = Tpl.STYLES[Ed.doc.style], { w, h: H } = Ed.doc.size, W = w - 72, d = { font: t.disp, weight: t.dw, lh: t.dlh, ls: t.dls, upper: !!t.up }, y = H * .35;
    const P = [['Headline', 26, { ...d, size: 72 }], ['Subhead', 21, { ...d, size: 32 }], ['Introduction', 16, { font: t.text, size: 17, lh: 1.32, text: 'A sentence or two that makes the reader stay.' }], ['Body text', 14, { font: t.text, size: 11.5, lh: 1.42, h: 240, text: Tpl.BODY, w: W }], ['Body in two columns', 14, { font: t.text, size: 11.5, lh: 1.42, h: 260, cols: 2, drop: true, text: Tpl.BODY, w: W }],
      ['Pull quote', 20, { ...d, size: 40, color: t.accent, text: 'Say the best line\nagain, louder' }], ['Caption', 13, { font: t.ui, size: 9, lh: 1.35, text: 'Caption: who, what, where' }], ['Credit line', 13, { font: t.ui, size: 9, weight: 500, text: 'Photographs Your Photographer   Styling Your Stylist' }], ['Signature', 24, { font: 'Pinyon Script', size: 40, lh: 1.2, text: 'Your name' }], ['Page number', 13, { font: t.ui, size: 9, weight: 500, text: '#', folio: true, y: H - 30 }]];
    return [h('h3', {}, 'Add text'), h('p', { class: 'hint' }, 'Tap to place it, then tap it again on the page to type.'), ...P.map(([n, s, o]) => h('button', { class: 'pre', style: { fontFamily: `"${o.font}"`, fontWeight: o.weight || 400, fontSize: s + 'px' }, onclick: () => {
      const e = Tpl.T(o.text || n, 36, o.y ?? y, o.w || W, { color: t.paper === '#ffffff' ? '#111111' : t.ink, ...o }); if (e.text === Tpl.BODY) e.text = Render.trimToFit({ rot: 0, opacity: 1, blend: 'normal', id: 'x', ...e }); Ed.add(e); } }, n))];
  },
  photos() {
    const tile = (src, name, mine) => h('div', { class: 'phw' }, h('button', { class: 'tile', 'aria-label': 'Place ' + name, onclick: () => Ed.placePhoto(src) }, h('img', { class: 'pic', src: Store.pic(src).url, alt: name, draggable: true, loading: 'lazy', ondragstart: e => e.dataTransfer.setData('text/masthead', src) })), mine && ib('x', 'Remove from library', () => dropPhoto(src), { class: 'x' }));
    const mine = [...Store.photos.entries()].reverse();
    return [h('h3', {}, 'Photos'), h('button', { class: 'solid wide', onclick: () => Panels.pick() }, icon('plus'), 'Add your photos'), h('p', { class: 'hint' }, 'Select a photo on the page first to swap it. Transparent PNGs keep their cut-out.'),
      mine.length > 0 && h('div', { class: 'grid2' }, mine.map(([id, p]) => tile(id, p.name, true))), h('h3', {}, 'Sample art'), h('div', { class: 'grid2' }, Object.keys(ART).map(k => tile('art:' + k, k)))].filter(Boolean);
  },
  shapes() {
    const t = Tpl.STYLES[Ed.doc.style], { w, h: H } = Ed.doc.size, at = (a, b) => [(w - a) / 2, (H - b) / 2, a, b], K = [['rect', 'Rectangle'], ['round', 'Rounded'], ['ellipse', 'Circle'], ['arch', 'Arch']];
    return [h('h3', {}, 'Shapes'), h('div', { class: 'tools' }, K.map(([k, n]) => ib(k, n, () => Ed.add(Tpl.S(t.accent, ...at(180, k === 'arch' ? 260 : 180), { kind: k })))), ib('line', 'Line', () => Ed.add(Tpl.S(t.paper === '#ffffff' ? '#111111' : t.ink, 36, H / 2, w - 72, 1)))),
      h('h3', {}, 'Photo frames'), h('p', { class: 'hint' }, 'Empty frames to plan a page. Double tap one to fill it.'), h('div', { class: 'tools' }, K.map(([k, n]) => ib(k, n + ' frame', () => Ed.add(Tpl.P('', ...at(240, k === 'ellipse' ? 240 : 320), { mask: k === 'rect' ? 'none' : k })))))];
  },
};
const setStyle = v => { Ed.doc.style = v; Ed.commit(); fill(); };
async function dropPhoto(id) {
  const docs = await Store.docs(); if (JSON.stringify(Ed.doc).includes(id) || docs.some(d => JSON.stringify(d).includes(id))) return toast('That photo is used in an issue, so it stays in your library.');
  UI.ask('Remove photo?', 'It will be removed from your library in this browser.', 'Remove', async () => { await Store.removeAsset(id); fill(); });
}

/* ---------- settings ---------- */
const slider = (label, val, min, max, stepv, fmt, set) => { const o = h('output', {}, fmt(val)); return h('label', { class: 'f' }, label, h('input', { type: 'range', min, max, step: stepv, value: val, oninput: e => { o.textContent = fmt(+e.target.value); set(+e.target.value); }, onchange: () => Ed.commit() }), o); };
const pct = v => Math.round(v * 100) + '%';
function colours(label, val, set, none) {
  const used = {}; for (const p of Ed.doc.pages) { used[p.bg] = 1; for (const e of p.els) for (const c of [e.color, e.fill, e.stroke, e.tint]) if (c) used[c.toLowerCase()] = 1; }
  const t = Tpl.STYLES[Ed.doc.style], list = [...new Set(['#ffffff', '#111111', t.accent, t.soft, ...Object.keys(used)])].slice(0, 14);
  const go = c => { set(c); Ed.commit(); inspect(); };
  return h('div', {}, h('h3', {}, label), h('div', { class: 'sw' }, none && h('button', { class: 'no', 'aria-label': 'None', 'aria-pressed': String(!val), onclick: () => go('') }), list.map(c => h('button', { style: { background: c }, 'aria-label': c, title: c, 'aria-pressed': String((val || '').toLowerCase() === c), onclick: () => go(c) })),
    h('label', { title: 'Any colour' }, h('input', { type: 'color', value: val || '#888888', 'aria-label': label + ': any colour', oninput: e => set(e.target.value), onchange: e => go(e.target.value) }))));
}
const FX = { Original: [1, 1, 1, ''], 'Black and white': [1.02, 1.12, 0, ''], 'High contrast': [1.05, 1.6, 0, ''], Faded: [1.12, .8, .7, ''], Vivid: [1.02, 1.12, 1.45, ''], 'Red ink': [1.25, 1.25, 0, '#ff3d2e'], 'Blue ink': [1.3, 1.25, 0, '#3f6bff'], 'Pink ink': [1.25, 1.2, 0, '#ff8fb8'], Sepia: [1.1, 1, .15, '#f3dcb8'] };
const NAMES = { image: 'Photo', shape: 'Shape', text: 'Text' };

function inspect() {
  if (!Ed.doc) return; const s = Ed.selected(), y = insp.scrollTop, key = Ed.sel.join() + Ed.crop, same = insp.dataset.key === key; insp.dataset.key = key;
  const set = p => Ed.apply(p, s), now = p => { set(p); Ed.commit(); inspect(); };
  insp.replaceChildren(...(s.length ? selection(s, set, now) : pageSettings())); insp.scrollTop = same ? y : 0;
}
function pageSettings() {
  const p = Ed.active(), i = Ed.page, s = Tpl.SIZES[Ed.doc.size.key];
  return [h('h3', {}, i ? `Page ${i + 1}` : 'Cover'), h('p', { class: 'hint' }, s ? `${s.name}, ${s.note}` : `${Math.round(Ed.doc.size.w)} × ${Math.round(Ed.doc.size.h)} pt`),
    colours('Background', p.bg, c => { p.bg = c; Ed.draw(); }), h('h3', {}, 'On this page'), !p.els.length && h('p', { class: 'hint' }, 'Nothing yet. Add a layout, text or a photo.'),
    ...[...p.els].reverse().map(e => h('button', { class: 'item', onclick: () => Ed.select([e.id]) }, icon(e.type === 'text' ? 'text' : e.type === 'image' ? 'photos' : 'shapes'), h('span', {}, e.type === 'text' ? e.text.replace(/\s+/g, ' ').slice(0, 40) : NAMES[e.type]), e.lock && icon('lock')))].filter(Boolean);
}
function selection(s, set, now) {
  const e = s[0], one = s.length === 1, all = t => s.every(x => x.type === t), sec = (...k) => h('div', {}, k), locked = s.every(x => x.lock);
  const head = [closeX(), h('h3', {}, one ? NAMES[e.type] : `${s.length} items`), h('div', { class: 'tools' }, ib('copy', 'Duplicate', Ed.duplicate), ib('lock', locked ? 'Unlock' : 'Lock', () => now({ lock: !locked }), { 'aria-pressed': String(locked), style: locked ? { background: 'var(--ink)', color: 'var(--bg)' } : {} }), ib('trash', 'Delete', Ed.remove),
    h('button', { 'aria-pressed': String(Ed.multi), title: 'Tap several items to select them together', style: { padding: '0 8px', fontSize: '13px', ...(Ed.multi ? { background: 'var(--ink)', color: 'var(--bg)' } : {}) }, onclick: () => { Ed.multi = !Ed.multi; inspect(); } }, 'Select more'))];
  const b = [];
  if (all('text')) {
    const w = Tpl.FONTS[e.font] || [400], WN = { 300: 'Light', 400: 'Regular', 500: 'Medium', 700: 'Bold', 800: 'Heavy', 900: 'Black' };
    b.push(sec(one && h('button', { class: 'solid wide', onclick: () => Ed.edit(e) }, 'Edit words'), one && Ed.nodeOf(e) && !e.auto && Render.overset(Ed.nodeOf(e)) && h('p', { class: 'hint warn' }, 'There is more text than fits. Make the box bigger or the type smaller.'),
      h('label', { class: 'f w' }, 'Typeface', h('select', { id: 'fFont', onchange: v => { const f = v.target.value, W = Tpl.FONTS[f]; now(x => ({ font: f, weight: W.includes(x.weight) ? x.weight : W.reduce((a, c) => Math.abs(c - x.weight) < Math.abs(a - x.weight) ? c : a) })); } }, Object.keys(Tpl.FONTS).map(f => h('option', { value: f, selected: f === e.font, style: { fontFamily: `"${f}"` } }, f)))),
      w.length > 1 && h('label', { class: 'f w' }, 'Weight', h('select', { id: 'fWeight', onchange: v => now({ weight: +v.target.value }) }, w.map(x => h('option', { value: x, selected: x === e.weight }, WN[x])))),
      h('label', { class: 'f w' }, 'Size', h('input', { id: 'fSize', class: 'txt', type: 'number', inputMode: 'decimal', min: 3, max: 900, step: .5, value: e.size, onchange: v => { const n = Ed.clamp(+v.target.value || e.size, 3, 900); now({ size: n }); } })),
      slider('Scale', Math.log2(e.size), 2, 8.6, .02, v => Math.round(2 ** v) + ' pt', v => { set({ size: +(2 ** v).toFixed(1) }); const f = $('fSize'); if (f) f.value = e.size; })),
      sec(seg([['left', icon('tl')], ['center', icon('tc')], ['right', icon('tr')], ['justify', icon('tj')]], e.align, v => now({ align: v }), 'Alignment'),
        h('div', { class: 'tools' }, [['italic', 'Italic', h('i', { style: { fontFamily: 'Bodoni Moda' } }, 'I')], ['upper', 'All capitals', 'AA'], ['drop', 'Drop capital', 'Drop']].map(([k, l, c]) => h('button', { 'aria-label': l, title: l, 'aria-pressed': String(!!e[k]), style: e[k] ? { background: 'var(--ink)', color: 'var(--bg)' } : {}, onclick: () => now({ [k]: !e[k] }) }, c))),
        slider('Line space', e.lh, .7, 2.2, .01, v => v.toFixed(2), v => set({ lh: v })), slider('Tracking', e.ls, -.08, .6, .005, v => Math.round(v * 1000), v => set({ ls: v })),
        slider('Columns', e.cols, 1, 4, 1, v => v, v => set(x => ({ cols: v, auto: v > 1 ? false : x.auto })))),
      colours('Colour', e.color, c => set({ color: c })));
  }
  if (all('image')) {
    b.push(sec(one && h('div', { class: 'row' }, h('button', { class: 'solid', onclick: () => Panels.pick(e) }, e.src ? 'Replace' : 'Add photo'), Store.pic(e.src) && h('button', { 'aria-pressed': String(Ed.crop), style: Ed.crop ? { background: '#ffb300', color: '#111' } : {}, onclick: () => Ed.setCrop(!Ed.crop) }, Ed.crop ? 'Done' : 'Reposition')), Ed.crop && h('p', { class: 'hint' }, 'Drag the photo inside its frame.'),
      slider('Zoom', e.zoom, 1, 5, .01, pct, v => set({ zoom: v })), one && h('div', { class: 'row' }, h('button', { onclick: () => { now({ x: 0, y: 0, w: Ed.doc.size.w, h: Ed.doc.size.h, rot: 0 }); Ed.order('bottom'); } }, 'Fill page'), Ed.shown().length > 1 && h('button', { onclick: () => Ed.acrossFold(e) }, 'Run across both'))),
      sec(h('h3', {}, 'Frame'), seg([['none', icon('rect')], ['round', icon('round')], ['ellipse', icon('ellipse')], ['arch', icon('arch')]], e.mask, v => now({ mask: v }), 'Frame shape')),
      sec(h('h3', {}, 'Look'), h('select', { id: 'fLook', 'aria-label': 'Photo look', onchange: v => { const f = FX[v.target.value]; if (f) now({ bright: f[0], contrast: f[1], sat: f[2], tint: f[3] }); } }, (() => { const m = Object.keys(FX).find(k => String(FX[k]) === String([e.bright, e.contrast, e.sat, e.tint])); return [!m && h('option', { selected: true }, 'Custom'), ...Object.keys(FX).map(k => h('option', { selected: k === m }, k))]; })()),
        slider('Brightness', e.bright, .3, 2, .01, pct, v => set({ bright: v })), slider('Contrast', e.contrast, .3, 2.5, .01, pct, v => set({ contrast: v })), slider('Colour', e.sat, 0, 2, .01, pct, v => set({ sat: v }))), colours('Ink over photo', e.tint, c => set({ tint: c }), true));
  }
  if (all('shape')) b.push(colours('Fill', e.fill, c => set({ fill: c }), true), colours('Outline', e.stroke, c => set(x => ({ stroke: c, sw: c ? x.sw || 2 : 0 })), true), sec(e.stroke && slider('Outline', e.sw, 0, 40, .5, v => v + ' pt', v => set({ sw: v })), e.h < 12 ? slider('Thickness', e.h, .25, 12, .25, v => v + ' pt', v => set({ h: v })) : seg([['rect', icon('rect')], ['round', icon('round')], ['ellipse', icon('ellipse')], ['arch', icon('arch')]], e.kind, v => now({ kind: v }), 'Shape')));
  b.push(sec(h('h3', {}, 'Arrange'), h('div', { class: 'tools' }, [['top', 'Bring to front'], ['up', 'Forward'], ['down', 'Backward'], ['bottom', 'Send to back']].map(([k, l]) => ib(k, l, () => Ed.order(k)))),
    h('div', { class: 'tools' }, [['al', 'Align left'], ['ac', 'Centre across'], ['ar', 'Align right'], ['at', 'Align top'], ['am', 'Centre down'], ['ab', 'Align bottom']].map(([k, l]) => ib(k, one ? l + ' on page' : l, () => Ed.align(k))))),
    sec(slider('Opacity', e.opacity, 0, 1, .01, pct, v => set({ opacity: v })), one && slider('Rotation', e.rot, -180, 180, 1, v => Math.round(v) + '°', v => set({ rot: v })), h('label', { class: 'f w' }, 'Blend', h('select', { id: 'fBlend', onchange: v => now({ blend: v.target.value }) }, [['normal', 'Normal'], ['multiply', 'Multiply'], ['screen', 'Screen'], ['overlay', 'Overlay'], ['difference', 'Difference']].map(([v, l]) => h('option', { value: v, selected: v === e.blend }, l))))));
  return [...head, h('div', { class: 'cols' }, b)];
}
}
