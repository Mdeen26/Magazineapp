// Start-up, the home shelf, export and the reader.
{
const { $, h, icon, toast, dialog, closeDialog } = UI;
$('back').append(icon('back')); $('undo').append(icon('undo')); $('redo').append(icon('redo')); $('prev').append(icon('back')); $('next').append(icon('next')); $('preview').append(icon('eye'), h('span', {}, 'Preview')); $('preview').setAttribute('aria-label', 'Preview');

async function home() {
  try { delete localStorage.masthead; } catch {}
  const docs = await Store.docs(); $('shelf').hidden = !docs.length;
  $('issues').replaceChildren(...docs.map(d => h('div', { class: 'issue' }, h('button', { 'aria-label': 'Open ' + d.title, onclick: () => Ed.open(d) }, Render.thumb(d.pages[0], d.size, 150, 1)), h('b', {}, d.title), h('small', {}, `${d.pages.length} pages, ${new Date(d.updated).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}`),
    h('div', { class: 'row' }, h('button', { onclick: async () => { await Store.saveDoc({ ...JSON.parse(JSON.stringify(d)), id: Tpl.uid(), title: d.title + ' copy', updated: Date.now() }); home(); } }, 'Duplicate'), h('button', { onclick: () => UI.ask('Delete this issue?', `“${d.title}” will be removed from this browser. This cannot be undone.`, 'Delete', async () => { await Store.delDoc(d.id); home(); }) }, 'Delete')))));
}
function templates() {
  const w = 320; $('templates').replaceChildren(...Tpl.ISSUES.map(i => { const s = Tpl.SIZES[i.size], t = Render.thumb(Tpl.build(i.pages[0], i.style, s)[0], s, w); t.style.width = '100%'; t.style.height = 'auto'; t.style.aspectRatio = s.w + '/' + s.h; return h('button', { onclick: () => create(i) }, t, h('b', {}, i.title), h('span', {}, i.kind)); }));
  const ro = new ResizeObserver(es => { for (const e of es) e.target.firstChild.style.transform = `scale(${e.contentRect.width / Tpl.SIZES.magazine.w})`; }); $('templates').querySelectorAll('.thumb').forEach(t => ro.observe(t));
}
function create(issue) {
  let size = 'magazine'; const title = h('input', { id: 'newTitle', class: 'txt', value: issue ? issue.title + ' 01' : 'Untitled', maxLength: 120, autocomplete: 'off' });
  const go = async () => { const d = issue ? Tpl.newDoc({ title: title.value.trim() || 'Untitled', style: issue.style, size, pages: issue.pages }) : Tpl.newDoc({ title: title.value.trim() || 'Untitled', size }); closeDialog(); Ed.open(d); await Ed.save(); if (!Store.persistent()) toast('This browser is not keeping data. Export a project file before you leave.', 7000); };
  dialog(h('h2', {}, issue ? issue.title : 'Blank issue'), h('p', { style: { margin: 0 } }, issue ? `${issue.kind}. ${Tpl.newDoc({ title: '', style: issue.style, pages: issue.pages }).pages.length} pages to make your own.` : 'One empty page. Add layouts as you go.'), h('label', { class: 'l', for: 'newTitle' }, 'Title'), title,
    h('label', { class: 'l', for: 'newSize' }, 'Page size'), h('select', { id: 'newSize', onchange: e => size = e.target.value }, Object.entries(Tpl.SIZES).map(([k, s]) => h('option', { value: k }, `${s.name} (${s.note})`))),
    h('div', { class: 'foot' }, h('button', { onclick: closeDialog }, 'Cancel'), h('button', { class: 'solid', onclick: go }, 'Create')));
}
$('newBlank').onclick = () => create(null); $('openFile').onclick = () => $('projFile').click();
$('projFile').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { Ed.open(await Store.unpackDoc(await f.text())); } catch (x) { toast(x.message, 5000); } };
$('photoFile').onchange = e => { const f = [...e.target.files]; e.target.value = ''; if (f.length) Ed.takeFiles(f); };

$('back').onclick = async () => { await Ed.close(); home(); };
$('undo').onclick = Ed.undo; $('redo').onclick = Ed.redo; $('prev').onclick = () => Ed.turn(-1); $('next').onclick = () => Ed.turn(1); $('where').onclick = Ed.fit;
$('docTitle').onchange = e => { Ed.doc.title = e.target.value.trim() || 'Untitled'; e.target.value = Ed.doc.title; Ed.commit(); }; $('docTitle').onkeydown = e => { if (e.key === 'Enter') e.target.blur(); };

/* ---------- export ---------- */
$('export').onclick = () => {
  Ed.stopEdit(); let dpi = 200, spreads = false; const doc = Ed.doc, msg = h('p', { role: 'status', class: 'hint' });
  const run = (make, name) => async ev => {
    const bs = [...$('dlg').querySelectorAll('button')]; bs.forEach(b => b.disabled = true);
    try { msg.textContent = 'Preparing'; const blob = await make(); msg.textContent = 'Saving'; await Export.save(blob, name()); msg.textContent = 'Saved.'; } catch (x) { msg.textContent = 'Not saved. ' + (x?.message || 'Try again.'); }
    bs.forEach(b => b.disabled = false); ev.target.focus?.();
  };
  const opt = (t, d, b, fn) => h('div', { class: 'opt' }, h('div', {}, h('b', {}, t), h('p', {}, d)), h('button', { class: 'solid', onclick: fn }, b));
  dialog(h('h2', {}, 'Export'), h('label', { class: 'l', for: 'xq' }, 'PDF quality'), h('select', { id: 'xq', onchange: e => dpi = +e.target.value }, [[110, 'Small, to send'], [200, 'Good, for screens'], [300, 'Print, 300 dpi']].map(([v, l]) => h('option', { value: v, selected: v === dpi }, l))),
    h('label', { class: 'l', for: 'xp' }, 'PDF pages'), h('select', { id: 'xp', onchange: e => spreads = e.target.value === 's' }, h('option', { value: 'p' }, 'Single pages, for a printer'), h('option', { value: 's' }, 'Facing pages, for reading')),
    h('div', { style: { height: '18px' } }), opt('PDF', 'The whole issue', 'Save PDF', run(() => Export.pdf(doc, { dpi, spreads }, (a, b) => msg.textContent = `Page ${a} of ${b}`), () => Export.fileName(doc, '.pdf'))),
    opt('Picture', `Page ${Ed.page + 1} as a PNG`, 'Save PNG', run(() => Export.png(doc, Ed.page), () => Export.fileName(doc, ` page ${Ed.page + 1}.png`))),
    opt('Project file', 'To back up, or keep editing on another device', 'Save file', run(() => Store.packDoc(doc), () => Export.fileName(doc, '.masthead.json'))), msg, h('div', { class: 'foot' }, h('button', { onclick: closeDialog }, 'Close')));
};

/* ---------- reader ---------- */
const reader = $('reader'); let track;
const flip = d => track.children[Math.min(track.children.length - 1, Math.max(0, Math.round(track.scrollLeft / track.clientWidth) + d))].scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', inline: 'center', block: 'nearest' });
function read(at) {
  const { doc } = Ed, { w, h: H } = doc.size; reader.hidden = false;
  track = h('div', { class: 'track', tabIndex: 0 }, Pages.spreads(doc).map(g => { const k = Math.min((innerWidth - 24) / (w * g.length), (innerHeight - 40) / H); return h('div', { class: 'leaf' }, h('div', {}, g.map(i => Render.thumb(doc.pages[i], doc.size, w * k, i + 1)))); }));
  reader.replaceChildren(track, UI.ib('x', 'Close preview', () => reader.hidden = true, { class: 'c' }), UI.ib('back', 'Previous', () => flip(-1), { class: 'p' }), UI.ib('next', 'Next', () => flip(1), { class: 'n' })); track.scrollLeft = at * track.clientWidth; track.focus({ preventScroll: true });
}
$('preview').onclick = () => { Ed.stopEdit(); read(Ed.spread); };
addEventListener('keydown', e => { if (reader.hidden) return; if (e.key === 'Escape') reader.hidden = true; if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); flip(e.key === 'ArrowRight' ? 1 : -1); } });
addEventListener('resize', () => { if (!reader.hidden) read(Math.round(track.scrollLeft / track.clientWidth)); });

(async () => {
  // Titles are sized by measuring them, so the typefaces must be ready first
  const faces = Object.entries(Tpl.FONTS).flatMap(([f, ws]) => ws.map(w => document.fonts.load(`${w} 20px "${f}"`)));
  await Promise.race([Promise.allSettled(faces), new Promise(r => setTimeout(r, 6000))]);
  templates(); try { await Store.loadAssets(); } catch { toast('Saved photos could not be loaded.'); }
  let was = null; try { was = JSON.parse(localStorage.masthead || 'null'); } catch {}
  const d = was && await Store.doc(was.id).catch(() => null); if (d) Ed.open(d, was.page); else await home();
  navigator.storage?.persist?.().catch(() => {}); document.body.dataset.ready = '1';
})();
}
