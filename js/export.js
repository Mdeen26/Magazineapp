// PDF, PNG and project files.
{
const canvasBlob = (c, type, q) => new Promise((r, j) => c.toBlob(b => b ? r(b) : j(Error('This device ran out of memory. Try a lower quality.')), type, q));

// A PDF with one JPEG per sheet. Page units are points, the same as the document's.
function makePDF(sheets, title) {
  const enc = new TextEncoder(), parts = [], at = []; let len = 0;
  const add = x => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); len += b.length; };
  const obj = (n, body) => { at[n] = len; add(`${n} 0 obj\n`); for (const b of [body].flat()) add(b); add('\nendobj\n'); };
  const hex = 'FEFF' + [...Array(title.length).keys()].map(i => title.charCodeAt(i).toString(16).padStart(4, '0')).join('');
  add('%PDF-1.4\n%\u00e2\u00e3\n');
  obj(1, '<</Type/Catalog/Pages 2 0 R>>');
  obj(2, `<</Type/Pages/Count ${sheets.length}/Kids[${sheets.map((_, i) => `${4 + i * 3} 0 R`).join(' ')}]>>`);
  obj(3, `<</Title<${hex}>/Creator(Masthead)>>`);
  sheets.forEach((s, i) => {
    const n = 4 + i * 3, draw = `q ${s.w} 0 0 ${s.h} 0 0 cm /I Do Q`;
    obj(n, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${s.w} ${s.h}]/Resources<</XObject<</I ${n + 1} 0 R>>>>/Contents ${n + 2} 0 R>>`);
    obj(n + 1, [`<</Type/XObject/Subtype/Image/Width ${s.pw}/Height ${s.ph}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${s.jpg.length}>>\nstream\n`, s.jpg, '\nendstream']);
    obj(n + 2, `<</Length ${draw.length}>>\nstream\n${draw}\nendstream`);
  });
  const start = len, count = 4 + sheets.length * 3;
  add(`xref\n0 ${count}\n0000000000 65535 f \n`); for (let i = 1; i < count; i++) add(String(at[i]).padStart(10, '0') + ' 00000 n \n');
  add(`trailer\n<</Size ${count}/Root 1 0 R/Info 3 0 R>>\nstartxref\n${start}\n%%EOF`);
  return new Blob(parts, { type: 'application/pdf' });
}

async function pdf(doc, { dpi = 200, spreads = false }, progress = () => {}) {
  const { w, h } = doc.size, k = dpi / 72, groups = spreads ? Pages.spreads(doc) : doc.pages.map((_, i) => [i]), sheets = [];
  let done = 0;
  for (const g of groups) {
    let c;
    for (const [j, i] of g.entries()) {
      progress(++done, doc.pages.length);
      const p = await Render.toCanvas(doc.pages[i], doc.size, k, i + 1);
      if (g.length === 1) c = p;
      else { if (!c) { c = document.createElement('canvas'); c.width = p.width * 2; c.height = p.height; } c.getContext('2d').drawImage(p, j * p.width, 0); p.width = 0; }
    }
    const jpg = new Uint8Array(await (await canvasBlob(c, 'image/jpeg', .93)).arrayBuffer());
    sheets.push({ w: w * g.length, h, pw: c.width, ph: c.height, jpg }); c.width = 0; // free memory early: iPads need it
    await new Promise(r => setTimeout(r));
  }
  return makePDF(sheets, doc.title);
}
const png = async (doc, i) => canvasBlob(await Render.toCanvas(doc.pages[i], doc.size, 200 / 72, i + 1), 'image/png');

// Hosted on claude.ai the page must ask before saving; elsewhere this is a normal download
async function save(blob, filename) {
  if (window.claude?.use) {
    const d = await window.claude.use('downloads');
    if (!d) throw Error('Saving files is not available in this view.');
    await d.save({ filename, data: blob }); return;
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
const fileName = (doc, ext) => (doc.title.replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'magazine') + ext;

// Cover stands alone, then pages pair up as they would in print
window.Pages = { spreads(doc) { const o = [[0]]; for (let i = 1; i < doc.pages.length; i += 2) o.push(i + 1 < doc.pages.length ? [i, i + 1] : [i]); return o; } };
window.Export = { pdf, png, save, fileName };
}
