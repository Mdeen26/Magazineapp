// Draws pages: as DOM for the editor and thumbnails, and onto a canvas for export.
{
const RADIUS = { none: () => 0, rect: () => 0, round: (w, h) => Math.min(w, h) * .08 };
// Corner radii [x, y] shared by CSS and canvas
const maskCSS = (kind, w, h) => kind === 'ellipse' ? '50%' : kind === 'arch' ? `${Math.min(w / 2, h)}px ${Math.min(w / 2, h)}px 0 0` : kind === 'round' ? RADIUS.round(w, h) + 'px' : '0';

function crop(el, p) { // where the whole picture sits, relative to its frame
  const k = Math.max(el.w / p.w, el.h / p.h) * el.zoom, w = p.w * k, h = p.h * k;
  return { w, h, x: (el.w - w) * el.px, y: (el.h - h) * el.py };
}

// n is the page number, shown wherever a folio says #
function fillText(box, el, n) {
  box.textContent = '';
  const text = el.folio && n ? el.text.replace(/#/g, n) : el.text;
  if (el.drop && el.text.length > 1) {
    const s = document.createElement('span'); s.className = 'dropcap'; s.textContent = el.text[0];
    s.style.fontSize = el.size * el.lh * 3 / .78 + 'px'; s.style.marginRight = el.size * .5 + 'px';
    box.append(s, el.text.slice(1));
  } else box.textContent = text;
}
function styleText(box, el) {
  Object.assign(box.style, { fontFamily: `"${el.font}", ${/Inter|Archivo|Anton|Oswald|Syne|Grotesk/.test(el.font) ? 'sans-serif' : 'serif'}`, fontSize: el.size + 'px', fontWeight: el.weight, fontStyle: el.italic ? 'italic' : 'normal',
    textAlign: el.align, color: el.color, lineHeight: el.lh, letterSpacing: el.ls + 'em', textTransform: el.upper ? 'uppercase' : 'none', columnCount: el.auto ? 'auto' : el.cols, columnGap: (el.gap ?? 16) + 'px', height: el.auto ? 'auto' : '100%', overflow: el.auto ? 'visible' : 'hidden' });
}

function elNode(el, live, n) {
  const d = document.createElement('div');
  d.className = 'el el-' + el.type; d.dataset.id = el.id;
  Object.assign(d.style, { left: el.x + 'px', top: el.y + 'px', width: el.w + 'px', height: el.h + 'px', transform: el.rot ? `rotate(${el.rot}deg)` : '', opacity: el.opacity, mixBlendMode: el.blend });
  if (el.type === 'text') { const b = document.createElement('div'); b.className = 'tx'; styleText(b, el); fillText(b, el, n); d.append(b); }
  else if (el.type === 'image') {
    const f = document.createElement('div'); f.className = 'frame'; f.style.borderRadius = maskCSS(el.mask, el.w, el.h);
    const p = Store.pic(el.src);
    if (p) {
      const c = crop(el, p), i = document.createElement('img'); i.src = p.url; i.draggable = false; i.alt = '';
      Object.assign(i.style, { width: c.w + 'px', height: c.h + 'px', left: c.x + 'px', top: c.y + 'px' });
      if (el.bright !== 1 || el.contrast !== 1 || el.sat !== 1) i.style.filter = `brightness(${el.bright}) contrast(${el.contrast}) saturate(${el.sat})`;
      f.append(i);
      if (el.tint) { const t = document.createElement('div'); t.className = 'tint'; t.style.background = el.tint; f.append(t); f.style.isolation = 'isolate'; }
    } else if (live) { f.classList.add('empty'); const s = document.createElement('span'); s.textContent = 'Add photo'; s.style.fontSize = Math.min(14, el.w / 7) + 'px'; f.append(s); }
    d.append(f);
  } else Object.assign(d.style, { background: el.fill || 'transparent', border: el.sw && el.stroke ? `${el.sw}px solid ${el.stroke}` : '', borderRadius: maskCSS(el.kind, el.w, el.h) });
  return d;
}

function pageNode(page, size, n, live) {
  const d = document.createElement('div'); d.className = 'page'; d.dataset.page = page.id;
  Object.assign(d.style, { width: size.w + 'px', height: size.h + 'px', background: page.bg });
  for (const e of page.els) d.append(elNode(e, live, n));
  return d;
}
// A page drawn at a given width, for shelves and page lists
function thumb(page, size, width, n) {
  const w = document.createElement('div'); w.className = 'thumb'; w.style.width = width + 'px'; w.style.height = width * size.h / size.w + 'px';
  const p = pageNode(page, size, n); p.style.transform = `scale(${width / size.w})`; p.inert = true; w.append(p); return w;
}

// Sample copy is cut at a sentence end so that it fills its box without running over
function trimToFit(el) {
  const host = document.createElement('div'); host.className = 'offstage'; document.body.append(host);
  const parts = el.text.split(/(?<=\.\s)/), ok = k => { host.replaceChildren(elNode({ ...el, text: parts.slice(0, k).join('').trimEnd() })); return !overset(host.firstChild); };
  let lo = 1, hi = parts.length; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (ok(m)) lo = m; else hi = m - 1; }
  host.remove(); return parts.slice(0, lo).join('').trimEnd();
}
const overset = node => { const b = node.firstChild; return b.scrollWidth > b.clientWidth + 2 || b.scrollHeight > b.clientHeight + 2; };

/* ---------- canvas ---------- */
function path(ctx, kind, w, h) {
  ctx.beginPath();
  if (kind === 'ellipse') ctx.ellipse(w / 2, h / 2, Math.max(0, w / 2), Math.max(0, h / 2), 0, 0, Math.PI * 2);
  else if (kind === 'arch') { const r = Math.min(w / 2, h); ctx.moveTo(0, h); ctx.lineTo(0, r); ctx.arcTo(0, 0, r, 0, r); ctx.lineTo(w - r, 0); ctx.arcTo(w, 0, w, r, r); ctx.lineTo(w, h); ctx.closePath(); }
  else if (kind === 'round') { const r = Math.max(0, Math.min(RADIUS.round(w, h), w / 2, h / 2)); ctx.moveTo(r, 0); ctx.arcTo(w, 0, w, h, r); ctx.arcTo(w, h, 0, h, r); ctx.arcTo(0, h, 0, 0, r); ctx.arcTo(0, 0, w, 0, r); ctx.closePath(); }
  else ctx.rect(0, 0, w, h);
}
// Same maths as the CSS filters; done by hand because Safari on iPad has no canvas filter
function adjust(ctx, w, h, b, c, s) {
  const im = ctx.getImageData(0, 0, w, h), d = im.data, o = 127.5 * (1 - c), cl = v => v < 0 ? 0 : v > 255 ? 255 : v;
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue;
    const r = cl(cl(d[i] * b) * c + o), g = cl(cl(d[i + 1] * b) * c + o), l = cl(cl(d[i + 2] * b) * c + o);
    d[i] = (.213 + .787 * s) * r + (.715 - .715 * s) * g + (.072 - .072 * s) * l;
    d[i + 1] = (.213 - .213 * s) * r + (.715 + .285 * s) * g + (.072 - .072 * s) * l;
    d[i + 2] = (.213 - .213 * s) * r + (.715 - .715 * s) * g + (.072 + .928 * s) * l;
  }
  ctx.putImageData(im, 0, 0);
}
async function drawImage(ctx, el, scale) {
  const p = Store.pic(el.src); if (!p) return;
  const img = await Store.loadImg(p.url), c = crop(el, p);
  path(ctx, el.mask, el.w, el.h); ctx.clip();
  if (el.bright === 1 && el.contrast === 1 && el.sat === 1 && !el.tint) return ctx.drawImage(img, c.x, c.y, c.w, c.h);
  const o = document.createElement('canvas'), k = Math.min(scale, 3000 / Math.max(el.w, el.h)); o.width = Math.max(1, Math.round(el.w * k)); o.height = Math.max(1, Math.round(el.h * k));
  const x = o.getContext('2d'); x.scale(o.width / el.w, o.height / el.h); x.drawImage(img, c.x, c.y, c.w, c.h); x.setTransform(1, 0, 0, 1, 0, 0);
  adjust(x, o.width, o.height, el.bright, el.contrast, el.sat);
  if (el.tint) { x.globalCompositeOperation = 'multiply'; x.fillStyle = el.tint; x.fillRect(0, 0, o.width, o.height); }
  ctx.drawImage(o, 0, 0, el.w, el.h); o.width = 0;
}
// Text is measured from the laid-out DOM, so line breaks and columns match the editor exactly
function drawText(ctx, el, node) {
  const box = node.firstChild, origin = node.getBoundingClientRect(), range = document.createRange();
  ctx.fillStyle = el.color; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
  if (!el.auto) { ctx.beginPath(); ctx.rect(0, 0, el.w, el.h); ctx.clip(); }
  const walk = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const n = walk.currentNode, cs = getComputedStyle(n.parentElement), ls = parseFloat(cs.letterSpacing) || 0;
    ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const native = 'letterSpacing' in ctx; if (native) ctx.letterSpacing = ls + 'px';
    if ('fontKerning' in ctx) ctx.fontKerning = 'normal';
    const asc = ctx.measureText('Hg').fontBoundingBoxAscent;
    const put = (a, b) => {
      range.setStart(n, a); range.setEnd(n, b); const rs = [...range.getClientRects()].filter(r => r.width); if (!rs.length) return;
      if (b - a > 1 && (rs.length > 1 || (ls && !native))) { for (let i = a; i < b;) { const l = n.data.codePointAt(i) > 0xffff ? 2 : 1; put(i, i + l); i += l; } return; }
      const r = rs[0], s = n.data.slice(a, b); ctx.fillText(el.upper ? s.toUpperCase() : s, r.left - origin.left, r.top - origin.top + asc);
    };
    for (const m of n.data.matchAll(/\S+/g)) put(m.index, m.index + m[0].length);
  }
}
async function toCanvas(page, size, scale, n) {
  const c = document.createElement('canvas'); c.width = Math.round(size.w * scale); c.height = Math.round(size.h * scale);
  const ctx = c.getContext('2d'), host = document.createElement('div'); host.className = 'offstage';
  // laid out unrotated: rotation is applied by the canvas
  const flat = pageNode({ ...page, els: page.els.map(e => ({ ...e, rot: 0 })) }, size, n); host.append(flat); document.body.append(host);
  try {
    await Promise.all([...new Set(page.els.filter(e => e.type === 'text').map(e => `${e.italic ? 'italic ' : ''}${e.weight} 20px "${e.font}"`))].map(f => document.fonts.load(f)));
    ctx.fillStyle = page.bg; ctx.fillRect(0, 0, c.width, c.height);
    for (const [i, el] of page.els.entries()) {
      ctx.save(); ctx.scale(scale, scale); ctx.globalAlpha = el.opacity; ctx.globalCompositeOperation = el.blend === 'normal' ? 'source-over' : el.blend;
      ctx.translate(el.x + el.w / 2, el.y + el.h / 2); ctx.rotate(el.rot * Math.PI / 180); ctx.translate(-el.w / 2, -el.h / 2);
      if (el.type === 'image') await drawImage(ctx, el, scale);
      else if (el.type === 'text') drawText(ctx, el, flat.children[i]);
      else {
        if (el.fill) { path(ctx, el.kind, el.w, el.h); ctx.fillStyle = el.fill; ctx.fill(); }
        if (el.sw && el.stroke) { const s = Math.min(el.sw, el.w / 2, el.h / 2); ctx.translate(s / 2, s / 2); path(ctx, el.kind, el.w - s, el.h - s); ctx.lineWidth = s; ctx.strokeStyle = el.stroke; ctx.stroke(); }
      }
      ctx.restore();
    }
  } finally { host.remove(); }
  return c;
}

window.Render = { trimToFit, overset, elNode, pageNode, thumb, crop, styleText, fillText, toCanvas };
}
