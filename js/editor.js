// The page editor: view, selection, touch and mouse gestures, text editing, undo.
{
const { $, h, toast } = UI, stage = $('stage'), board = $('board'), over = $('over');
const MARGIN = 36;
const Ed = window.Ed = { doc: null, spread: 0, page: 0, sel: [], multi: false, crop: false, editing: null, z: 1, tx: 0, ty: 0 };
let undo = [], redo = [], last = '', saveT = 0, clip = [], fitted = true;

/* ---------- document ---------- */
const spreads = () => Pages.spreads(Ed.doc);
const shown = () => spreads()[Ed.spread] || [0];
const narrow = () => innerWidth <= 1000;
const pageOf = el => Ed.doc.pages.findIndex(p => p.els.includes(el));
const byId = id => { for (const p of Ed.doc.pages) { const e = p.els.find(e => e.id === id); if (e) return e; } };
const nodeOf = el => board.querySelector(`[data-id="${el.id}"]`);
const offX = i => Math.max(0, shown().indexOf(i)) * Ed.doc.size.w;
const selected = () => Ed.sel.map(byId).filter(Boolean);
const active = () => Ed.doc.pages[Ed.page];

Ed.open = (doc, page = 0) => {
  Object.assign(Ed, { doc, sel: [], editing: null, crop: false, multi: false }); undo = []; redo = []; last = JSON.stringify(doc);
  $('home').hidden = true; $('editor').hidden = false; $('docTitle').value = doc.title;
  Ed.go(Math.min(page, doc.pages.length - 1)); Panels.show(narrow() ? null : 'pages');
};
Ed.close = async () => { Ed.stopEdit(); await Ed.save(); Ed.doc = null; $('editor').hidden = true; $('home').hidden = false; };
Ed.save = async () => {
  clearTimeout(saveT); saveT = 0; if (!Ed.doc) return;
  try { await Store.saveDoc(JSON.parse(JSON.stringify(Ed.doc))); try { localStorage.masthead = JSON.stringify({ id: Ed.doc.id, page: Ed.page }); } catch {} }
  catch { toast('This issue could not be saved in the browser. Export a project file to keep it.', 7000); }
};
// Call after every finished change
Ed.commit = () => {
  // Measured heights of text are not edits
  const key = d => JSON.stringify({ ...d, updated: 0 }, function (k, v) { return k === 'h' && this.auto ? 0 : v; }), now = key(Ed.doc), was = key(JSON.parse(last));
  if (now !== was) { undo.push(last); if (undo.length > 80) undo.shift(); redo = []; Ed.doc.updated = Date.now(); last = JSON.stringify(Ed.doc); clearTimeout(saveT); saveT = setTimeout(Ed.save, 500); }
  bar(); Panels.refreshPages();
};
const step = (from, to) => {
  if (Ed.editing) Ed.stopEdit(); if (!from.length) return;
  to.push(last); last = from.pop(); Ed.doc = JSON.parse(last); Ed.doc.updated = Date.now(); Ed.sel = Ed.sel.filter(byId); Ed.crop = false;
  $('docTitle').value = Ed.doc.title; Ed.go(Math.min(Ed.page, Ed.doc.pages.length - 1), true); Panels.refreshPages(); clearTimeout(saveT); saveT = setTimeout(Ed.save, 500);
};
Ed.undo = () => step(undo, redo); Ed.redo = () => step(redo, undo);

function bar() {
  $('undo').disabled = !undo.length; $('redo').disabled = !redo.length;
  const s = shown(), n = spreads().length; $('prev').disabled = Ed.spread === 0; $('next').disabled = Ed.spread >= n - 1;
  $('where').textContent = innerWidth <= 620 ? `${s[0] + 1}/${Ed.doc.pages.length}` : s.map(i => i + 1).join('–') + ` of ${Ed.doc.pages.length}`;
}

/* ---------- view ---------- */
Ed.go = (page, keepSel) => {
  Ed.stopEdit(); Ed.page = Math.max(0, page); Ed.spread = spreads().findIndex(s => s.includes(Ed.page)); if (!keepSel) { Ed.sel = []; Ed.crop = false; }
  draw(); if (!keepSel) Ed.fit(); bar(); Panels.inspect(); Panels.refreshPages();
};
Ed.turn = d => { const s = spreads()[Ed.spread + d]; if (s) Ed.go(s[0]); };
function draw() {
  board.replaceChildren(...shown().map(i => Render.pageNode(Ed.doc.pages[i], Ed.doc.size, i + 1, true)));
  for (const i of shown()) for (const e of Ed.doc.pages[i].els) { grow(e); if (e.type === 'image') learnAlpha(e.src); }
  place();
}
Ed.draw = draw;
function grow(el) { if (el.type === 'text' && el.auto) { const n = nodeOf(el); if (n && n.firstChild.offsetHeight) { el.h = n.firstChild.offsetHeight; n.style.height = el.h + 'px'; } } }
// Update one element in place, without reloading its picture
Ed.sync = el => {
  const old = nodeOf(el); if (!old) return; const n = Render.elNode(el, true, pageOf(el) + 1);
  if (el.type === 'text') { old.style.cssText = n.style.cssText; if (Ed.editing === el) Render.styleText(old.firstChild, el); else old.replaceChildren(...n.childNodes); grow(el); }
  else if (el.type === 'image') {
    const a = old.querySelector('img'), b = n.querySelector('img');
    if (a && b && a.src === b.src && !old.querySelector('.tint') === !n.querySelector('.tint')) { old.style.cssText = n.style.cssText; old.firstChild.style.cssText = n.firstChild.style.cssText; a.style.cssText = b.style.cssText; if (el.tint) old.querySelector('.tint').style.background = el.tint; }
    else { old.replaceWith(n); learnAlpha(el.src); }
  } else old.style.cssText = n.style.cssText;
};
Ed.fit = () => {
  if (!Ed.doc) return; const r = stage.getBoundingClientRect(), W = Ed.doc.size.w * shown().length, H = Ed.doc.size.h, pad = Math.min(36, r.width * .05), low = narrow() ? innerHeight * .42 : 0 /* room for the sheet */;
  Ed.z = Math.min((r.width - pad * 2) / W, (r.height - low - pad * 2) / H); Ed.tx = (r.width - W * Ed.z) / 2; Ed.ty = Math.max(pad, (r.height - low - H * Ed.z) / 2); fitted = true; place();
};
function zoomAt(x, y, k) { const z = Math.min(8, Math.max(.12, Ed.z * k)); Ed.tx = x - (x - Ed.tx) * z / Ed.z; Ed.ty = y - (y - Ed.ty) * z / Ed.z; Ed.z = z; fitted = false; place(); }
Ed.zoom = k => zoomAt(stage.clientWidth / 2, stage.clientHeight / 2, k);
function place(guides = []) {
  if (!Ed.doc) return; const { z, tx, ty } = Ed; board.style.transform = `translate(${tx}px,${ty}px) scale(${z})`; over.textContent = '';
  if (shown().length > 1) over.append(h('div', { class: 'act', style: { left: tx + offX(Ed.page) * z + 'px', top: ty + 'px', width: Ed.doc.size.w * z + 'px', height: Ed.doc.size.h * z + 'px' } }));
  const sel = selected();
  for (const i of shown()) for (const el of Ed.doc.pages[i].els) {
    const on = sel.includes(el), n = el.type === 'text' && !el.auto && nodeOf(el), run = n && Render.overset(n); if (!on && !run) continue;
    const b = h('div', { class: on ? 'sel' + (Ed.crop ? ' crop' : '') + (Ed.editing === el ? ' edit' : '') : 'sel', style: { left: tx + (offX(i) + el.x) * z + 'px', top: ty + el.y * z + 'px', width: el.w * z + 'px', height: el.h * z + 'px', transform: `rotate(${el.rot}deg)`, ...(on ? {} : { outline: 'none' }) } });
    if (run) b.append(h('div', { class: 'ovs', title: 'More text than fits' }, '+'));
    if (on && sel.length === 1 && !el.lock && !Ed.crop && Ed.editing !== el) {
      const small = el.h * z < 60, thin = el.type === 'shape' && el.h < 6;
      for (const [x, y] of [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]]) {
        if ((small && x && y && thin) || (small && !y && !thin && el.type !== 'text') || (small && !x && !thin) || (el.w * z < 60 && !x) || (thin && y)) continue;
        b.append(h('div', { class: 'hd', 'data-h': x + ',' + y, style: { left: (x + 1) * 50 + '%', top: (y + 1) * 50 + '%', cursor: x && y ? (x === y ? 'nwse-resize' : 'nesw-resize') : x ? 'ew-resize' : 'ns-resize' } }));
      }
      // keep the rotate handle on screen for elements that touch the top edge
      const up = ty + el.y * z > 40; b.append(h('div', { class: 'hd rot', 'data-h': 'rot', title: 'Rotate', style: { left: '50%', top: up ? '-30px' : 'calc(100% + 30px)', cursor: 'grab' } }));
    }
    over.append(b);
  }
  for (const g of guides) over.append(h('div', { class: 'gd', style: g.v != null ? { left: tx + g.v * z + 'px', top: ty - 10 + 'px', width: '1px', height: Ed.doc.size.h * z + 20 + 'px' } : { top: ty + g.hz * z + 'px', left: tx - 10 + 'px', height: '1px', width: Ed.doc.size.w * shown().length * z + 20 + 'px' } }));
}
Ed.place = place;
new ResizeObserver(() => { if (Ed.doc) { if (fitted) Ed.fit(); else place(); bar(); } }).observe(stage);

/* ---------- selection ---------- */
Ed.select = (ids, page) => {
  if (Ed.editing && !ids.includes(Ed.editing.id)) Ed.stopEdit();
  Ed.sel = ids; Ed.crop = false; if (page != null) Ed.page = page; else if (ids.length) { const p = pageOf(byId(ids[0])); if (p >= 0) Ed.page = p; }
  if (!ids.length) Ed.multi = false;
  place(); Panels.inspect(); Panels.refreshPages(true);
};
const local = e => { const r = stage.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
const toBoard = p => ({ x: (p.x - Ed.tx) / Ed.z, y: (p.y - Ed.ty) / Ed.z });
const pageAt = b => { const { w, h: H } = Ed.doc.size; if (b.y < 0 || b.y > H) return -1; const k = Math.floor(b.x / w); return k >= 0 && k < shown().length ? shown()[k] : -1; };
// Small opacity maps, so taps pass through the clear parts of a cut-out photo
const alpha = new Map();
function learnAlpha(src) {
  const p = Store.pic(src); if (!p || alpha.has(src)) return; alpha.set(src, null);
  Store.loadImg(p.url).then(img => { const c = document.createElement('canvas'), w = c.width = 96, h = c.height = Math.max(1, Math.min(400, Math.round(96 * p.h / p.w))), x = c.getContext('2d'); x.drawImage(img, 0, 0, w, h); alpha.set(src, { w, h, d: x.getImageData(0, 0, w, h).data }); }).catch(() => {});
}
function clear(el, x, y) { // x, y inside the frame
  const p = el.type === 'image' && Store.pic(el.src), a = p && alpha.get(el.src); if (!a) return false; const c = Render.crop(el, p);
  const u = Math.floor((x - c.x) / c.w * a.w), v = Math.floor((y - c.y) / c.h * a.h); return u >= 0 && v >= 0 && u < a.w && v < a.h && a.d[(v * a.w + u) * 4 + 3] < 20;
}
function hit(b, slack = 0) {
  const i = pageAt(b); if (i < 0) return null; const x = b.x - offX(i);
  for (const el of [...Ed.doc.pages[i].els].reverse()) {
    if (el.lock) continue; const a = -el.rot * Math.PI / 180, dx = x - el.x - el.w / 2, dy = b.y - el.y - el.h / 2;
    const lx = dx * Math.cos(a) - dy * Math.sin(a), ly = dx * Math.sin(a) + dy * Math.cos(a);
    if (Math.abs(lx) <= el.w / 2 + slack && Math.abs(ly) <= el.h / 2 + slack && !clear(el, lx + el.w / 2, ly + el.h / 2)) return el;
  }
  return null;
}
const covers = el => el.x <= 1 && el.y <= 1 && el.x + el.w >= Ed.doc.size.w - 1 && el.y + el.h >= Ed.doc.size.h - 1;

/* ---------- gestures ---------- */
const pts = new Map(); let g = null, pinch = null, tap = null, space = false;
stage.addEventListener('pointerdown', e => {
  if (!Ed.doc || e.button > 1) return;
  const p = local(e); pts.set(e.pointerId, p);
  if (Ed.editing && nodeOf(Ed.editing)?.contains(e.target) && pts.size === 1) { g = null; return; }
  if (pts.size >= 2) { // second finger down: pinch, pan, or a quick tap to undo
    if (g?.moved) finish(g); g = null; tap = null;
    if (!pinch) pinch = { t: performance.now(), n: 2, moved: false }; pinch.n = Math.max(pinch.n, pts.size); pinch.base = span(); return;
  }
  const b = toBoard(p), touch = e.pointerType === 'touch', hd = e.target.dataset?.h;
  if (e.pointerType !== 'touch' || !Ed.editing) e.preventDefault();
  if (Ed.editing) Ed.stopEdit(); else if (document.activeElement !== document.body) document.activeElement?.blur();
  try { stage.setPointerCapture(e.pointerId); } catch {}
  const el = hit(b, touch ? 6 / Ed.z : 2 / Ed.z), sel = selected(), add = e.shiftKey || Ed.multi, base = { id: e.pointerId, p, b, touch, el, add };
  if (e.button === 1 || space) g = { ...base, kind: 'pan', tx: Ed.tx, ty: Ed.ty };
  else if (hd) g = { ...base, kind: hd === 'rot' ? 'rotate' : 'resize', h: hd.split(',').map(Number), t: sel[0], o: { ...sel[0] } };
  else if (Ed.crop && sel[0] && el === sel[0]) g = { ...base, kind: 'crop', t: sel[0], o: { ...sel[0] } };
  else if (el && (Ed.sel.includes(el.id) || (!touch && !covers(el)))) g = { ...base, kind: 'move', fresh: !Ed.sel.includes(el.id) };
  else g = { ...base, kind: touch ? 'pan' : 'marquee', tx: Ed.tx, ty: Ed.ty };
});
const span = () => { const [a, b] = [...pts.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) || 1 }; };
let frame = 0, pend = null;
stage.addEventListener('pointermove', e => {
  if (!pts.has(e.pointerId)) return; const p = local(e); pts.set(e.pointerId, p);
  if (pinch) {
    if (pts.size < 2) return; const s = span(), o = pinch.base; if (!pinch.moved && Math.hypot(s.x - o.x, s.y - o.y) + Math.abs(s.d - o.d) < 10) return;
    pinch.moved = true; Ed.tx += s.x - o.x; Ed.ty += s.y - o.y; zoomAt(s.x, s.y, s.d / o.d); pinch.base = s; return;
  }
  if (!g || g.id !== e.pointerId) return;
  if (!g.moved) {
    if (Math.hypot(p.x - g.p.x, p.y - g.p.y) < (g.touch ? 8 : 3)) return; g.moved = true;
    if (g.kind === 'move') { if (g.fresh) Ed.select(g.add ? [...Ed.sel, g.el.id] : [g.el.id]); g.items = selected().filter(x => !x.lock).map(t => ({ t, x: t.x, y: t.y })); }
  }
  pend = { p, shift: e.shiftKey, alt: e.altKey }; if (!frame) frame = requestAnimationFrame(() => { frame = 0; if (g && g.moved && pend) act(g, pend); });
});
function act(g, { p, shift, alt }) {
  const b = toBoard(p), dx = b.x - g.b.x, dy = b.y - g.b.y;
  if (g.kind === 'pan') { Ed.tx = g.tx + p.x - g.p.x; Ed.ty = g.ty + p.y - g.p.y; fitted = false; return place(); }
  if (g.kind === 'marquee') { place(); over.append(h('div', { class: 'mq', style: { left: Math.min(p.x, g.p.x) + 'px', top: Math.min(p.y, g.p.y) + 'px', width: Math.abs(p.x - g.p.x) + 'px', height: Math.abs(p.y - g.p.y) + 'px' } })); g.end = b; return; }
  if (g.kind === 'move') {
    if (!g.items.length) return; let mx = dx, my = dy; if (shift) { if (Math.abs(dx) > Math.abs(dy)) my = 0; else mx = 0; }
    const s = alt ? { x: 0, y: 0, guides: [] } : snapMove(g.items, mx, my);
    for (const i of g.items) { i.t.x = i.x + mx + s.x; i.t.y = i.y + my + s.y; const n = nodeOf(i.t); if (n) { n.style.left = i.t.x + 'px'; n.style.top = i.t.y + 'px'; } }
    return place(s.guides);
  }
  const { t, o } = g, a = o.rot * Math.PI / 180, lx = dx * Math.cos(a) + dy * Math.sin(a), ly = -dx * Math.sin(a) + dy * Math.cos(a);
  if (g.kind === 'crop') {
    const pic = Store.pic(t.src); if (pic) { const c = Render.crop(o, pic), fx = c.w - o.w, fy = c.h - o.h; if (fx > .5) t.px = clamp(o.px - lx / fx, 0, 1); if (fy > .5) t.py = clamp(o.py - ly / fy, 0, 1); }
  } else if (g.kind === 'rotate') {
    const i = pageOf(t), cx = offX(i) + o.x + o.w / 2, cy = o.y + o.h / 2; let r = o.rot + (Math.atan2(b.y - cy, b.x - cx) - Math.atan2(g.b.y - cy, g.b.x - cx)) * 180 / Math.PI;
    r = ((r + 180) % 360 + 360) % 360 - 180; const q = Math.round(r / 45) * 45; if (Math.abs(r - q) < 3 && !alt) r = q; if (shift) r = Math.round(r / 15) * 15; t.rot = +r.toFixed(1);
  } else {
    const [hx, hy] = g.h; let w = Math.max(6, o.w + lx * hx), H = hy ? Math.max(4, o.h + ly * hy) : o.h, guides = [];
    if (!o.rot && !alt) { const s = snapEdge(t, hx, hy, hx < 0 ? o.x + o.w - w : o.x + w, hy < 0 ? o.y + o.h - H : o.y + H); guides = s.guides; if (s.x) w += s.x * hx; if (s.y) H += s.y * hy; }
    if (t.type === 'text' && o.auto && hx && hy) { const k = Math.max(.05, Math.max(w / o.w, H / o.h)); t.size = +clamp(o.size * k, 3, 900).toFixed(1); w = o.w * t.size / o.size; H = o.h * t.size / o.size; guides = []; }
    else if (t.type === 'text' && hy) t.auto = false;
    else if (shift && hx && hy) { const k = Math.max(w / o.w, H / o.h); w = o.w * k; H = o.h * k; }
    t.w = w; t.h = H; if (t.type === 'text' && t.auto) { Ed.sync(t); H = t.h; }
    const ax = hx || -0, ay = hy || (t.type === 'text' && t.auto ? 1 : 0), sx = (w - o.w) * ax / 2, sy = (H - o.h) * ay / 2;
    t.x = o.x + o.w / 2 + sx * Math.cos(a) - sy * Math.sin(a) - w / 2; t.y = o.y + o.h / 2 + sx * Math.sin(a) + sy * Math.cos(a) - H / 2; Ed.sync(t); return place(guides);
  }
  Ed.sync(t); place();
}
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
Ed.clamp = clamp;
function targets(skip, i) {
  const { w, h: H } = Ed.doc.size, v = [0, MARGIN, w / 2, w - MARGIN, w], z = [0, MARGIN, H / 2, H - MARGIN, H];
  for (const e of Ed.doc.pages[i].els) if (!skip.includes(e) && !e.rot && !covers(e)) { v.push(e.x, e.x + e.w / 2, e.x + e.w); z.push(e.y, e.y + e.h / 2, e.y + e.h); }
  return { v, z };
}
const near = (list, ps) => { let best = null; for (const t of list) for (const p of ps) { const d = t - p; if (Math.abs(d) < 5 / Ed.z && (!best || Math.abs(d) < Math.abs(best.d))) best = { d, t }; } return best; };
function snapMove(items, dx, dy) {
  const i = pageOf(items[0].t), x0 = Math.min(...items.map(i => i.x)) + dx, x1 = Math.max(...items.map(i => i.x + i.t.w)) + dx, y0 = Math.min(...items.map(i => i.y)) + dy, y1 = Math.max(...items.map(i => i.y + i.t.h)) + dy;
  const T = targets(items.map(i => i.t), i), a = near(T.v, [x0, (x0 + x1) / 2, x1]), b = near(T.z, [y0, (y0 + y1) / 2, y1]);
  return { x: a ? a.d : 0, y: b ? b.d : 0, guides: [...(a ? [{ v: a.t + offX(i) }] : []), ...(b ? [{ hz: b.t }] : [])] };
}
function snapEdge(t, hx, hy, x, y) { const i = pageOf(t), T = targets([t], i), a = hx && near(T.v, [x]), b = hy && near(T.z, [y]); return { x: a ? a.d : 0, y: b ? b.d : 0, guides: [...(a ? [{ v: a.t + offX(i) }] : []), ...(b ? [{ hz: b.t }] : [])] }; }

function finish(g) {
  if (g.kind === 'move') for (const { t } of g.items || []) { // dropped on the facing page: move it there
    const from = pageOf(t), c = t.x + t.w / 2 + offX(from), to = shown()[Math.floor(c / Ed.doc.size.w)];
    if (to != null && to !== from && t.w <= Ed.doc.size.w) { Ed.doc.pages[from].els.splice(Ed.doc.pages[from].els.indexOf(t), 1); t.x += offX(from) - offX(to); Ed.doc.pages[to].els.push(t); Ed.page = to; draw(); }
  }
  if (g.kind === 'marquee' && g.end) {
    const [x0, x1] = [g.b.x, g.end.x].sort((a, b) => a - b), [y0, y1] = [g.b.y, g.end.y].sort((a, b) => a - b), ids = g.add ? [...Ed.sel] : [];
    for (const i of shown()) for (const e of Ed.doc.pages[i].els) { const x = e.x + offX(i); if (!e.lock && !covers(e) && x < x1 && x + e.w > x0 && e.y < y1 && e.y + e.h > y0 && !ids.includes(e.id)) ids.push(e.id); }
    return Ed.select(ids);
  }
  if (g.kind !== 'pan') { place(); Panels.inspect(); Ed.commit(); }
}
function up(e) {
  if (!pts.delete(e.pointerId)) return;
  if (pinch) { if (!pts.size) { const q = pinch; pinch = null; if (!q.moved && performance.now() - q.t < 350 && e.type === 'pointerup') { if (q.n === 2) Ed.undo(); else Ed.redo(); } } else if (pts.size > 1) pinch.base = span(); return; }
  if (!g || g.id !== e.pointerId) return; const d = g; g = null; if (frame) { cancelAnimationFrame(frame); frame = 0; if (d.moved && pend) act(d, pend); } pend = null;
  if (d.moved) return finish(d); if (e.type === 'pointercancel' || d.kind === 'resize' || d.kind === 'rotate') return;
  tap = d; // finished in the click event, where iPadOS allows the keyboard to open
}
stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
let lastTap = { t: 0 };
stage.addEventListener('click', () => {
  const d = tap; tap = null; if (!d || !Ed.doc) return; const now = performance.now(), el = d.el, i = pageAt(d.b);
  if (!el) { lastTap = { t: 0 }; Ed.select([], i >= 0 ? i : null); if (narrow()) Panels.show(null); return; }
  const was = Ed.sel.length === 1 && Ed.sel[0] === el.id, dbl = lastTap.id === el.id && now - lastTap.t < 400; lastTap = { t: now, id: el.id };
  if (d.add) return Ed.select(Ed.sel.includes(el.id) ? Ed.sel.filter(x => x !== el.id) : [...Ed.sel, el.id], i);
  if (was && el.type === 'text' && (d.touch || dbl)) return Ed.edit(el);
  if (was && dbl && el.type === 'image') return Store.pic(el.src) ? Ed.setCrop(!Ed.crop) : Panels.pick(el);
  if (was && Ed.crop) return;
  Ed.select([el.id], i);
});
Ed.setCrop = on => { Ed.crop = on; place(); Panels.inspect(); };
stage.addEventListener('wheel', e => {
  e.preventDefault(); const p = local(e), k = e.deltaMode ? 30 : 1;
  if (e.ctrlKey || e.metaKey) zoomAt(p.x, p.y, Math.exp(-e.deltaY * k * .008)); else { Ed.tx -= (e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX) * k; Ed.ty -= (e.shiftKey ? 0 : e.deltaY) * k; fitted = false; place(); }
}, { passive: false });
for (const t of ['gesturestart', 'gesturechange']) document.addEventListener(t, e => e.preventDefault()); // stop Safari zooming the whole app
stage.addEventListener('contextmenu', e => e.preventDefault());

/* ---------- text editing ---------- */
const readText = root => { let s = ''; const go = n => { for (const c of n.childNodes) { if (c.nodeType === 3) s += c.data; else if (c.nodeName === 'BR') s += '\n'; else { if (/DIV|P/.test(c.nodeName) && s && !s.endsWith('\n')) s += '\n'; go(c); } } }; go(root); return s.replace(/\u00a0/g, ' '); };
Ed.edit = el => {
  const n = nodeOf(el); if (!n || el.lock) return; if (Ed.sel[0] !== el.id || Ed.sel.length > 1) Ed.select([el.id]); Ed.editing = el; const b = n.firstChild; b.textContent = el.text;
  b.contentEditable = 'plaintext-only'; if (b.contentEditable !== 'plaintext-only') b.contentEditable = 'true';
  b.spellcheck = true; b.addEventListener('input', () => { el.text = readText(b); grow(el); place(); });
  b.addEventListener('paste', e => { e.preventDefault(); e.stopPropagation(); document.execCommand('insertText', false, e.clipboardData.getData('text/plain')); });
  b.focus({ preventScroll: true }); const s = getSelection(); s.selectAllChildren(b); if (el.text.length > 60) s.collapseToEnd(); place();
};
Ed.stopEdit = () => {
  const el = Ed.editing; if (!el) return; const b = nodeOf(el)?.firstChild; Ed.editing = null; if (b) { el.text = readText(b).replace(/\n$/, ''); b.blur(); }
  getSelection()?.removeAllRanges(); if (el.folio && !el.text.includes('#')) delete el.folio;
  if (!el.text.trim()) { const p = Ed.doc.pages[pageOf(el)]; p.els.splice(p.els.indexOf(el), 1); Ed.sel = []; draw(); Panels.inspect(); } else { Ed.sync(el); place(); }
  Ed.commit();
};
// Keep the text being typed above the iPad keyboard
window.visualViewport?.addEventListener('resize', () => { scrollTo(0, 0); if (!Ed.editing) return; const r = nodeOf(Ed.editing).getBoundingClientRect(), v = visualViewport, line = Math.min(r.bottom, r.top + 160); if (line > v.height - 24) { Ed.ty -= line - v.height + 24; fitted = false; place(); } });

/* ---------- commands ---------- */
Ed.add = (e, page = Ed.page) => { const el = { rot: 0, opacity: 1, blend: 'normal', ...e, id: Tpl.uid() }; Ed.doc.pages[page].els.push(el); draw(); Ed.select([el.id], page); Ed.commit(); return el; };
Ed.apply = (props, els = selected()) => { for (const e of els) { Object.assign(e, typeof props === 'function' ? props(e) : props); Ed.sync(e); } place(); };
Ed.remove = () => { if (!Ed.sel.length) return; Ed.stopEdit(); for (const p of Ed.doc.pages) p.els = p.els.filter(e => !Ed.sel.includes(e.id)); Ed.sel = []; draw(); Ed.select([]); Ed.commit(); };
Ed.copy = () => { const s = selected(); if (s.length) clip = JSON.parse(JSON.stringify(s)); };
Ed.paste = (items = clip, shift = 14) => { if (!items.length) return; const ids = items.map(e => { const n = { ...JSON.parse(JSON.stringify(e)), id: Tpl.uid(), x: e.x + shift, y: e.y + shift }; delete n.lock; active().els.push(n); return n.id; }); draw(); Ed.select(ids, Ed.page); Ed.commit(); };
Ed.duplicate = () => Ed.paste(selected());
Ed.order = how => {
  for (const p of Ed.doc.pages) {
    const s = p.els.filter(e => Ed.sel.includes(e.id)); if (!s.length) continue; const rest = p.els.filter(e => !s.includes(e));
    if (how === 'top') p.els = [...rest, ...s]; else if (how === 'bottom') p.els = [...s, ...rest];
    else { const edge = how === 'up' ? p.els.indexOf(s.at(-1)) + 1 : p.els.indexOf(s[0]) - 1, k = clamp(how === 'up' ? edge - s.length + 1 : edge, 0, rest.length); p.els = [...rest.slice(0, k), ...s, ...rest.slice(k)]; }
  }
  draw(); Panels.inspect(); Ed.commit();
};
Ed.align = k => {
  const s = selected().filter(e => !e.lock), { w, h: H } = Ed.doc.size; if (!s.length) return;
  const b = s.length > 1 ? { x: Math.min(...s.map(e => e.x)), y: Math.min(...s.map(e => e.y)), r: Math.max(...s.map(e => e.x + e.w)), b: Math.max(...s.map(e => e.y + e.h)) } : { x: 0, y: 0, r: w, b: H };
  Ed.apply(e => ({ al: { x: b.x }, ac: { x: (b.x + b.r - e.w) / 2 }, ar: { x: b.r - e.w }, at: { y: b.y }, am: { y: (b.y + b.b - e.h) / 2 }, ab: { y: b.b - e.h } })[k], s); Ed.commit();
};
// A photo that runs over the fold is the same photo on both pages, offset by one page width
Ed.acrossFold = el => {
  const s = shown(), { w, h: H } = Ed.doc.size; if (s.length < 2) return; const from = pageOf(el), to = s.find(i => i !== from);
  Object.assign(el, { x: -offX(from), y: 0, w: w * 2, h: H, rot: 0, mask: 'none' }); const twin = { ...el, id: Tpl.uid(), x: -offX(to) };
  for (const [i, e] of [[from, el], [to, twin]]) { const p = Ed.doc.pages[i]; p.els = [e, ...p.els.filter(x => x !== e)]; }
  draw(); Ed.select([el.id, twin.id]); Ed.commit();
};
Ed.pagesOp = (op, arg) => {
  const P = Ed.doc.pages, i = Ed.page; let to = i;
  if (op === 'blank') { P.splice(i + 1, 0, { id: Tpl.uid(), bg: '#ffffff', els: [] }); to = i + 1; }
  if (op === 'dup') { const c = JSON.parse(JSON.stringify(P[i])); c.id = Tpl.uid(); c.els.forEach(e => e.id = Tpl.uid()); P.splice(i + 1, 0, c); to = i + 1; }
  if (op === 'del') { if (P.length === 1) return toast('An issue needs at least one page.'); P.splice(i, 1); to = Math.min(i, P.length - 1); }
  if (op === 'move') { to = i + arg; if (to < 0 || to >= P.length) return; P.splice(to, 0, P.splice(i, 1)[0]); }
  if (op === 'layout') {
    const l = Tpl.LAYOUTS.find(l => l.id === arg.id), made = Tpl.build(arg.id, Ed.doc.style, Ed.doc.size);
    if (l.spread) { // must begin on a left-hand page
      const s = shown(), left = s[0] % 2 === 1 ? s[0] : 0;
      if (arg.replace && left) { P.splice(left, s.length, ...made); to = left; } else { const end = s.at(-1) + 1; to = end % 2 ? end : s[0]; P.splice(to, 0, ...made); }
    } else if (arg.replace) P[i] = made[0]; else { P.splice(i + 1, 0, made[0]); to = i + 1; }
  }
  Ed.go(to); Ed.commit();
};

/* ---------- keyboard ---------- */
addEventListener('keydown', e => {
  if (!Ed.doc || !$('reader').hidden || $('dlg').open) return; const cmd = e.metaKey || e.ctrlKey, k = e.key.toLowerCase();
  if (Ed.editing) { if (e.key === 'Escape') { e.preventDefault(); Ed.stopEdit(); } return; }
  if (/^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement?.tagName) && document.activeElement.type !== 'range') return;
  const on = fn => { e.preventDefault(); fn(); };
  if (cmd && k === 'z') return on(e.shiftKey ? Ed.redo : Ed.undo); if (cmd && k === 'y') return on(Ed.redo);
  if (cmd && k === 'c') return on(Ed.copy); if (cmd && k === 'x') return on(() => { Ed.copy(); Ed.remove(); }); if (cmd && k === 'd') return on(Ed.duplicate);
  if (cmd && k === 'a') return on(() => Ed.select(active().els.filter(e => !e.lock).map(e => e.id), Ed.page)); if (cmd && k === 's') return on(() => { Ed.save(); toast('Saved'); });
  if (cmd && (k === '=' || k === '+')) return on(() => Ed.zoom(1.25)); if (cmd && k === '-') return on(() => Ed.zoom(.8)); if (cmd && k === '0') return on(Ed.fit);
  if (cmd && k === ']') return on(() => Ed.order('up')); if (cmd && k === '[') return on(() => Ed.order('down'));
  if (cmd || document.activeElement?.type === 'range') return;
  if (k === 'delete' || k === 'backspace') return on(Ed.remove); if (k === 'escape') return on(() => Ed.crop ? Ed.setCrop(false) : Ed.select([]));
  if (k === ' ' && document.activeElement === document.body) { e.preventDefault(); space = true; return; }
  if (k === 'pageup') return on(() => Ed.turn(-1)); if (k === 'pagedown') return on(() => Ed.turn(1));
  if (k === 'enter' && Ed.sel.length === 1 && document.activeElement === document.body && selected()[0].type === 'text') return on(() => Ed.edit(selected()[0]));
  const d = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] }[k];
  if (d) on(() => { if (!Ed.sel.length) return d[0] && Ed.turn(d[0]); const m = e.shiftKey ? 10 : 1; Ed.apply(x => x.lock ? {} : { x: x.x + d[0] * m, y: x.y + d[1] * m }); Ed.commit(); });
});
addEventListener('keyup', e => { if (e.key === ' ') space = false; }); addEventListener('blur', () => space = false);

/* ---------- photos from outside ---------- */
Ed.placePhoto = (src, at) => {
  const p = Store.pic(src); if (!p) return; const sel = selected();
  let t = null, page = Ed.page; if (at) { page = pageAt(at); if (page < 0) page = Ed.page; const e = hit(at); if (e?.type === 'image') t = e; } else if (sel.length === 1 && sel[0].type === 'image') t = sel[0];
  if (t) { Ed.apply({ src, zoom: 1, px: .5, py: .5 }, [t]); Ed.select([t.id]); Ed.commit(); return; }
  const { w: W, h: H } = Ed.doc.size, k = Math.min(W * .6 / p.w, H * .6 / p.h), w = p.w * k, hh = p.h * k;
  Ed.add(Tpl.P(src, at ? at.x - offX(page) - w / 2 : (W - w) / 2, at ? at.y - hh / 2 : (H - hh) / 2, w, hh), page);
};
Ed.takeFiles = async (files, at) => {
  const pics = [...files].filter(f => f.type.startsWith('image/') || /\.(jpe?g|png|webp|heic|gif|avif)$/i.test(f.name)); if (!pics.length) return toast('Only pictures can be added here.');
  toast(pics.length > 1 ? `Adding ${pics.length} photos` : 'Adding photo', 20000); let first = null, bad = 0;
  for (const f of pics) try { const id = await Store.addPhoto(f); first ??= id; } catch { bad++; }
  if (first && Ed.doc) Ed.placePhoto(first, at); Panels.refreshPhotos();
  toast(bad ? `${bad} of ${pics.length} could not be added. Try JPEG or PNG, or free up browser storage.` : pics.length > 1 ? 'Photos added to your library' : 'Photo added', bad ? 6000 : 1800);
};
const drag = e => { if (!Ed.doc) return; e.preventDefault(); document.body.classList.toggle('drop', e.type === 'dragover'); };
for (const t of ['dragover', 'dragleave']) document.addEventListener(t, drag);
document.addEventListener('drop', e => { drag(e); if (!Ed.doc) return; const inside = stage.contains(e.target), at = inside ? toBoard(local(e)) : null, src = e.dataTransfer.getData('text/masthead'); if (src) { if (inside) Ed.placePhoto(src, at); } else if (e.dataTransfer.files.length) Ed.takeFiles(e.dataTransfer.files, at); });
document.addEventListener('paste', e => { if (!Ed.doc || Ed.editing || /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName)) return; const f = [...e.clipboardData.files]; e.preventDefault(); if (f.length) Ed.takeFiles(f); else if (clip.length) Ed.paste(); });
for (const t of ['pagehide', 'visibilitychange']) addEventListener(t, () => { if (saveT && (t === 'pagehide' || document.hidden)) Ed.save(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && saveT) Ed.save(); });

Object.assign(Ed, { selected, active, shown, narrow, pageOf, nodeOf });
}
