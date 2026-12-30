// Issues and photos, kept in this browser's IndexedDB. Falls back to memory if storage is blocked.
{
let db = null;
const mem = { docs: new Map(), assets: new Map() };
const urls = new Map(); // asset id -> { url, w, h }

const open = new Promise(res => {
  try {
    const r = indexedDB.open('masthead', 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('docs', { keyPath: 'id' }); r.result.createObjectStore('assets', { keyPath: 'id' }); };
    r.onsuccess = () => { db = r.result; res(true); };
    r.onerror = r.onblocked = () => res(false);
  } catch { res(false); }
});

const run = (store, mode, fn) => new Promise((res, rej) => {
  const tx = db.transaction(store, mode), rq = fn(tx.objectStore(store));
  tx.oncomplete = () => res(rq && rq.result);
  tx.onerror = tx.onabort = () => rej(tx.error || Error('Storage failed'));
});
const put = async (s, v) => { await open; if (db) await run(s, 'readwrite', o => o.put(v)); else mem[s].set(v.id, v); };
const all = async s => { await open; return db ? run(s, 'readonly', o => o.getAll()) : [...mem[s].values()]; };
const get = async (s, id) => { await open; return db ? run(s, 'readonly', o => o.get(id)) : mem[s].get(id); };
const del = async (s, id) => { await open; if (db) await run(s, 'readwrite', o => o.delete(id)); else mem[s].delete(id); };

const loadImg = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(Error('That file is not a picture this browser can open.')); i.src = src; });

// Bring a photo in: large ones are reduced to 3000 px, enough for a full page at 300 dpi
async function addPhoto(file) {
  const tmp = URL.createObjectURL(file);
  try {
    const img = await loadImg(tmp), w0 = img.naturalWidth || 1000, h0 = img.naturalHeight || 1000;
    const k = Math.min(1, 3000 / Math.max(w0, h0)), w = Math.round(w0 * k), h = Math.round(h0 * k);
    let blob = file;
    if (k < 1 || !/^image\/(jpeg|png|webp)$/.test(file.type)) {
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      c.getContext('2d').drawImage(img, 0, 0, w, h);
      const keep = /png|webp|svg|gif/.test(file.type); // may be transparent
      blob = await new Promise(r => c.toBlob(r, keep ? 'image/png' : 'image/jpeg', .92));
      c.width = 0;
    }
    return await putAsset({ id: Tpl.uid(), blob, w, h, name: file.name || 'Photo', added: Date.now() });
  } finally { URL.revokeObjectURL(tmp); }
}
async function putAsset(a) {
  // Safari can lose Blobs kept in IndexedDB, so the bytes are stored
  await put('assets', { id: a.id, type: a.blob.type, bytes: await a.blob.arrayBuffer(), w: a.w, h: a.h, name: a.name, added: a.added });
  urls.set(a.id, { url: URL.createObjectURL(a.blob), w: a.w, h: a.h, name: a.name });
  return a.id;
}
async function loadAssets() {
  for (const a of (await all('assets')).sort((a, b) => a.added - b.added))
    if (!urls.has(a.id)) urls.set(a.id, { url: URL.createObjectURL(new Blob([a.bytes], { type: a.type })), w: a.w, h: a.h, name: a.name });
}
async function removeAsset(id) { await del('assets', id); const u = urls.get(id); if (u) URL.revokeObjectURL(u.url); urls.delete(id); }

// src is "art:name" for a built-in picture, or an asset id
const pic = src => !src ? null : src.startsWith('art:') ? (Object.hasOwn(ART, src.slice(4)) ? { url: ART[src.slice(4)], w: 1050, h: 1400 } : null) : urls.get(src) || null;

const usedAssets = doc => [...new Set(doc.pages.flatMap(p => p.els).filter(e => e.type === 'image' && e.src && !e.src.startsWith('art:')).map(e => e.src))];
const toDataURL = blob => new Promise((r, j) => { const f = new FileReader(); f.onload = () => r(f.result); f.onerror = j; f.readAsDataURL(blob); });

async function packDoc(doc) {
  const assets = [];
  for (const id of usedAssets(doc)) { const a = await get('assets', id); if (a) assets.push({ id, w: a.w, h: a.h, name: a.name, data: await toDataURL(new Blob([a.bytes], { type: a.type })) }); }
  return new Blob([JSON.stringify({ masthead: 1, doc, assets })], { type: 'application/json' });
}

// Rebuild an imported issue field by field, so a damaged file cannot break the editor
const num = (v, d, lo = -1e4, hi = 1e4) => Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d;
const str = (v, d, max = 2e5) => typeof v === 'string' ? v.slice(0, max) : d;
const col = (v, d) => typeof v === 'string' && (v === '' || /^#[0-9a-f]{6}$/i.test(v)) ? v : d;
const one = (v, list, d) => list.includes(v) ? v : d;
function cleanDoc(d, ids) {
  if (!d || !Array.isArray(d.pages) || !d.pages.length || !d.size) throw Error('no pages');
  return { id: Tpl.uid(), v: 1, title: str(d.title, 'Untitled', 200), style: Object.hasOwn(Tpl.STYLES, d.style) ? d.style : 'vesta', updated: Date.now(),
    size: { key: str(d.size.key, 'magazine', 20), w: num(d.size.w, 603, 100, 3000), h: num(d.size.h, 783, 100, 3000) },
    pages: d.pages.map(p => ({ id: Tpl.uid(), bg: col(p.bg, '#ffffff') || '#ffffff', els: (Array.isArray(p.els) ? p.els : []).filter(e => e && ['text', 'image', 'shape'].includes(e.type)).map(e => {
      const o = { id: Tpl.uid(), type: e.type, x: num(e.x, 0), y: num(e.y, 0), w: num(e.w, 100, 1), h: num(e.h, 100, .25), rot: num(e.rot, 0, -360, 360), opacity: num(e.opacity, 1, 0, 1), blend: one(e.blend, ['normal', 'multiply', 'screen', 'overlay', 'difference'], 'normal') };
      if (e.lock) o.lock = true;
      if (e.type === 'text') Object.assign(o, { text: str(e.text, ''), auto: !!e.auto, font: Object.hasOwn(Tpl.FONTS, e.font) ? e.font : 'Inter', size: num(e.size, 11, 1, 1000), weight: num(e.weight, 400, 100, 900), italic: !!e.italic, align: one(e.align, ['left', 'center', 'right', 'justify'], 'left'), color: col(e.color, '#111111'), lh: num(e.lh, 1.3, .5, 4), ls: num(e.ls, 0, -.3, 2), upper: !!e.upper, cols: num(e.cols, 1, 1, 6), gap: num(e.gap, 16, 0, 200), drop: !!e.drop }, e.folio ? { folio: true } : {});
      if (e.type === 'image') Object.assign(o, { src: typeof e.src === 'string' ? (e.src.startsWith('art:') ? e.src : ids.get(e.src) || '') : '', zoom: num(e.zoom, 1, 1, 8), px: num(e.px, .5, 0, 1), py: num(e.py, .5, 0, 1), mask: one(e.mask, ['none', 'round', 'ellipse', 'arch'], 'none'), bright: num(e.bright, 1, 0, 3), contrast: num(e.contrast, 1, 0, 3), sat: num(e.sat, 1, 0, 3), tint: col(e.tint, '') });
      if (e.type === 'shape') Object.assign(o, { kind: one(e.kind, ['rect', 'round', 'ellipse', 'arch'], 'rect'), fill: col(e.fill, ''), stroke: col(e.stroke, ''), sw: num(e.sw, 0, 0, 200) });
      return o;
    }) })) };
}
async function unpackDoc(text) {
  let j; try { j = JSON.parse(text); cleanDoc(j.doc, new Map()); } catch { throw Error('That is not a Masthead project file.'); }
  const ids = new Map();
  for (const a of Array.isArray(j.assets) ? j.assets : []) {
    const m = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(a.data || ''); if (!m) continue;
    const bin = atob(m[2]), u = new Uint8Array(bin.length); for (let i = 0; i < u.length; i++) u[i] = bin.charCodeAt(i);
    ids.set(a.id, await putAsset({ id: Tpl.uid(), blob: new Blob([u], { type: m[1] }), w: num(a.w, 1000, 1, 1e5), h: num(a.h, 1000, 1, 1e5), name: str(a.name, 'Photo', 200), added: Date.now() }));
  }
  const doc = cleanDoc(j.doc, ids); await put('docs', doc); return doc;
}

window.Store = { ready: open, persistent: () => !!db, saveDoc: d => put('docs', d), docs: async () => (await all('docs')).sort((a, b) => b.updated - a.updated), doc: id => get('docs', id), delDoc: id => del('docs', id), addPhoto, loadAssets, removeAsset, photos: urls, pic, loadImg, packDoc, unpackDoc };
}
