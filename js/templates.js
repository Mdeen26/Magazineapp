// Page layouts, styles (themes) and whole-issue templates.
// Layouts are functions of a style, drawn on a 600 x 780 grid and scaled to the issue's page size.
{
const W = 600, H = 780;

const FONTS = {
  'Bodoni Moda': [400, 700, 900], 'Playfair Display': [400, 700, 900], 'DM Serif Display': [400],
  'Instrument Serif': [400], 'Cormorant Garamond': [300, 400, 700], 'EB Garamond': [400, 500, 700],
  'Anton': [400], 'Oswald': [300, 500, 700], 'Archivo': [400, 500, 700, 900], 'Inter': [400, 500, 700],
  'Space Grotesk': [400, 500, 700], 'Syne': [400, 700, 800], 'Pinyon Script': [400], 'UnifrakturCook': [700],
};

const SIZES = {
  magazine: { name: 'US magazine', note: '8.375 × 10.875 in', w: 603, h: 783 },
  letter: { name: 'US Letter', note: '8.5 × 11 in', w: 612, h: 792 },
  a4: { name: 'A4', note: '210 × 297 mm', w: 595, h: 842 },
  a5: { name: 'A5 zine', note: '148 × 210 mm', w: 420, h: 595 },
  oversize: { name: 'Oversize fashion', note: '9 × 12 in', w: 648, h: 864 },
  square: { name: 'Square art book', note: '8 × 8 in', w: 576, h: 576 },
};

const STYLES = {
  vesta: { label: 'Couture', name: 'VESTA', disp: 'Bodoni Moda', dw: 400, text: 'EB Garamond', ui: 'Archivo', paper: '#ffffff', ink: '#111111', accent: '#c4122f', soft: '#f2c9cc', dlh: .95, dls: -.02 },
  plinth: { label: 'Gallery', name: 'Plinth', disp: 'Instrument Serif', dw: 400, text: 'Inter', ui: 'Space Grotesk', paper: '#ffffff', ink: '#15171c', accent: '#1b3fd1', soft: '#fbd3cf', dlh: .95, dls: -.02 },
  loud: { label: 'Street', name: 'LOUDER', disp: 'Anton', dw: 400, text: 'Archivo', ui: 'Archivo', paper: '#ffffff', ink: '#0a0a0a', accent: '#ff3d1f', soft: '#ffd23c', dlh: 1.05, dls: 0, up: true },
  nocturne: { label: 'Nocturne', name: 'Nocturne', disp: 'UnifrakturCook', dw: 700, text: 'Cormorant Garamond', ui: 'Space Grotesk', paper: '#101012', ink: '#ece9e4', accent: '#d06a7c', soft: '#29262b', dlh: 1, dls: 0 },
};

const BODY = [
  'The coat arrived in a flat grey box, folded into itself like a letter. Nobody in the studio spoke while it was lifted out. It weighed almost four kilos, and it held its shape in the air for a moment before it fell.',
  'That moment is what the designer has been chasing for eleven years. Not the coat on the hanger, and not the coat on the body, but the half second between the two, when cloth is still deciding what it wants to be.',
  'The workroom sits above a tyre shop. In the morning the floor smells of rubber; by noon it smells of steam and wool. There are six people at the long table, and most of them have been there since the first collection, which sold nine pieces.',
  'You learn to leave things alone, one of the cutters says, turning a sleeve inside out. A seam that is fighting you is usually telling you something. She has kept every pattern the house has made in a set of steel drawers, and she can find any of them without reading the label.',
  'The new work is quieter than the last. The colour has been taken down to three reds and a black, and the volume has moved from the shoulder to the hem. Seen from the front the pieces are nearly plain. Seen from the side they open like a sail.',
  'What stays the same is the patience. Each coat takes nineteen hours, most of them spent on work that the wearer will never see: tape along the front edge, a line of silk where the collar turns, small lead weights sewn into the back so that it moves a beat behind the walk.',
  'By evening the box has been refolded and the table swept. The coat hangs by the window, where the last light finds the folds one at a time. Tomorrow it will be photographed. Tonight it is only a coat, and everyone stays a little longer than they need to.',
  'There is a photograph on the wall from the second year: four people, one lamp, a table made from a door. The lamp is still here. So is the door, sanded so often that the grain stands up like corduroy.',
  'Visitors ask about influence, and the answers wander. A fishing boat seen from a train. A grandmother who ironed newspapers. The way a theatre curtain keeps moving for a second after the applause has started. None of it shows, and all of it is in there.',
  'The next collection has no name yet. On the table there is a roll of undyed wool, a tin of pins and a note in pencil that says only: lighter. It could mean the colour. It could mean the weight. Nobody has asked, because the answer will change by Friday.',
  'Outside, the shop below is closing its shutters. A van is loaded, a radio is switched off. Upstairs somebody lifts the edge of the cloth, lets go, and watches it come down.',
].join('\n\u2003');

let cv;
const measure = (s, f, w, ls = 0) => {
  cv = cv || document.createElement('canvas').getContext('2d');
  cv.font = `${w} 100px "${f}"`;
  return cv.measureText(s).width / 100 + ls * s.length;
};
// The size at which the longest of these lines is exactly w wide
const fit = (lines, t, w, max = 400) => {
  const m = Math.max(...lines.map(s => measure(t.up ? s.toUpperCase() : s, t.disp, t.dw, t.dls)));
  return Math.min(max, Math.floor(w / m * .985 * 10) / 10);
};

const T = (text, x, y, w, o = {}) => ({ type: 'text', text, x, y, w, h: o.h || Math.ceil(text.split('\n').length * (o.size || 11) * (o.lh || 1.3)), auto: !o.h, font: 'Inter', size: 11, weight: 400, italic: false, align: 'left', color: '#111111', lh: 1.3, ls: 0, upper: false, cols: 1, drop: false, ...o });
const P = (src, x, y, w, h, o = {}) => ({ type: 'image', src, x, y, w, h, zoom: 1, px: .5, py: .5, mask: 'none', bright: 1, contrast: 1, sat: 1, tint: '', ...o });
const S = (fill, x, y, w, h, o = {}) => ({ type: 'shape', kind: 'rect', fill, stroke: '', sw: 0, x, y, w, h, ...o });
const disp = (t, text, x, y, w, size, o = {}) => T(text, x, y, w, { font: t.disp, weight: t.dw, size, lh: t.dlh, ls: t.dls, upper: !!t.up, color: t.ink, ...o });
const ui = (t, text, x, y, w, o = {}) => T(text, x, y, w, { font: t.ui, size: 9, weight: 500, lh: 1.35, color: t.ink, ...o });
const body = (t, x, y, w, h, o = {}) => T(BODY, x, y, w, { h, font: t.text, size: t.text === 'Inter' || t.text === 'Archivo' ? 9.6 : t.text === 'Cormorant Garamond' ? 12.6 : 11.8, lh: 1.42, color: t.ink, ...o });
const folio = (t, side = 'l', c) => [ui(t, side === 'l' ? '#   ' + t.name : 'Issue 01   #', side === 'l' ? 36 : 364, 750, 200, { align: side === 'l' ? 'left' : 'right', size: 8, color: c || t.ink, folio: true })];
const dark = t => t.paper !== '#ffffff';

const LAYOUTS = [
  { id: 'cover-star', group: 'Covers', name: 'Cover star', make: t => {
    const s = fit([t.name], t, 556), dk = dark(t);
    return { bg: dk ? '#77141f' : t.up ? t.soft : '#e9d9cd', els: [
      disp(t, t.name, 18, t.up ? 16 : 20, 564, s, { align: 'center', color: dk ? '#f3e9e4' : t.accent }),
      P(dk ? 'art:noir' : 'art:crimson', -40, 74, 680, 907, { py: 0 }),
      ui(t, 'Issue 01', 28, 14, 120, { size: 8.5, color: dk ? '#f3e9e4' : t.ink }),
      ui(t, 'The outerwear issue', 382, 14, 190, { size: 8.5, align: 'right', color: dk ? '#f3e9e4' : t.ink }),
      disp(t, 'The Long\nCoat', 130, 742 - 2 * 66 * t.dlh, 340, 66, { align: 'center', color: '#ffffff' }),
      ui(t, 'Nineteen\nhours of\nhandwork', 28, 470, 110, { size: 12, color: dk ? '#f3e9e4' : t.ink }),
    ] };
  } },
  { id: 'cover-full', group: 'Covers', name: 'Full bleed', make: t => {
    const s = fit([t.name], t, 548), c = dark(t) ? '#ffffff' : t.up ? '#0a0a0a' : '#ffffff';
    return { bg: '#f3b41c', els: [
      P('art:cobalt', 0, 0, W, H, { zoom: 1.22, px: .5, py: 0 }),
      disp(t, t.name, 20, 22, 560, s, { align: 'center', color: c }),
      disp(t, 'Blue\nperiod', 32, 300, 200, 44, { color: '#0a0a0a' }),
      ui(t, 'A column of cloth, a sun\nand very little else', 32, 300 + 88 * t.dlh + 12, 150, { size: 11, color: '#0a0a0a' }),
      ui(t, 'Issue 01', 32, 742, 200, { size: 9.5, color: '#ffffff' }),
    ] };
  } },
  { id: 'cover-frame', group: 'Covers', name: 'Framed plate', make: t => ({ bg: dark(t) ? t.paper : t.soft, els: [
    disp(t, t.name, 40, 32, 520, fit([t.name], t, 330, 120), {}),
    ui(t, 'Issue 01\nObjects, rooms\nand still life', 430, 48, 130, { size: 10, align: 'right' }),
    P('art:plinth', 40, 172, 520, 520, { py: .62 }),
    disp(t, 'On the shape of quiet things', 40, 712, 520, 25, {}),
  ] }) },
  { id: 'cover-type', group: 'Covers', name: 'Big type', make: t => {
    const l = ['Wear', 'It', 'Out'], s = Math.min(fit(l, t, 540), 218);
    return { bg: t.up ? t.accent : dark(t) ? t.accent : t.soft, els: [
      ui(t, t.name + ' — Issue 01', 30, 26, 300, { size: 11, weight: 700, color: '#0a0a0a' }),
      disp(t, l.join('\n'), 28, 58, 548, s, { lh: t.up ? 1.08 : .9, color: '#0a0a0a' }),
      P('art:noir', 214, 250, 420, 560, { py: 0 }),
      ui(t, 'Clothes for people\nwho leave the house', 370, 26, 200, { size: 11, align: 'right', weight: 700, color: '#0a0a0a' }),
    ] };
  } },
  { id: 'cover-bloom', group: 'Covers', name: 'Close-up', make: t => ({ bg: '#0c0c0f', els: [
    P('art:bloom', 0, 0, W, H, { zoom: 1.15 }),
    disp(t, t.name, 20, 26, 560, fit([t.name], t, 540), { align: 'center', color: '#ffffff' }),
    disp(t, 'In full bloom', 40, 676, 520, 42, { align: 'center', color: '#ffffff' }),
    ui(t, 'Issue 01', 200, 740, 200, { align: 'center', color: '#ffffff' }),
  ] }) },

  { id: 'contents-list', group: 'Contents', name: 'Contents list', make: t => {
    const items = [['6', 'The long coat', 'Nineteen hours in a workroom above a tyre shop'], ['14', 'Blue period', 'One colour, eight looks'], ['22', 'Quiet things', 'A still life in four objects'], ['30', 'Gold, twice', 'Rings made to be handed down'], ['36', 'In full bloom', 'The flower as a garment']];
    return { bg: t.paper, els: [
      disp(t, 'Contents', 36, 36, 528, fit(['Contents'], t, 400, 110)),
      ...items.flatMap(([n, a, b], i) => { const y = 214 + i * 102; return [
        S(t.ink, 36, y, 528, .75), disp(t, n, 36, y + 14, 90, 40, { color: t.accent }),
        disp(t, a, 140, y + 14, 420, 27), ui(t, b, 140, y + 56, 400, { size: 10.5, weight: 400 })]; }),
      ...folio(t)] };
  } },
  { id: 'contents-photo', group: 'Contents', name: 'Contents with photo', make: t => ({ bg: t.paper, els: [
    P('art:rose', 0, 0, 290, H),
    disp(t, 'In this\nissue', 322, 36, 250, fit(['In this', 'issue'], t, 220, 62)),
    ...[['6', 'The long coat'], ['14', 'Blue period'], ['22', 'Quiet things'], ['30', 'Gold, twice'], ['36', 'In full bloom'], ['48', 'Last look']].flatMap(([n, a], i) => {
      const y = 250 + i * 78; return [ui(t, n, 322, y, 60, { size: 10, weight: 700, color: t.accent }), disp(t, a, 322, y + 16, 250, 23)]; }),
    ...folio(t, 'r')] }) },
  { id: 'letter', group: 'Contents', name: "Editor's letter", make: t => ({ bg: t.paper, els: [
    disp(t, 'From the\neditor', 36, 40, 380, fit(['From the', 'editor'], t, 300, 76)),
    body(t, 36, 250, 330, 440, { drop: true }),
    S('#d9dbdf', 400, 250, 164, 218), P('art:noir', 400, 250, 164, 218, { py: .05, sat: 0 }), S(t.accent, 400, 484, 164, 2),
    ui(t, 'Your name\nEditor in chief', 400, 496, 164, { size: 10 }),
    T('Your name', 36, 694, 240, { font: 'Pinyon Script', size: 32, lh: 1.2, color: t.ink }), ...folio(t, 'r')] }) },

  { id: 'opener-photo', group: 'Features', name: 'Photo opener', make: t => { const s = fit(['The Long', 'Coat'], t, 470, 120); return { bg: '#5c0a18', els: [
    P('art:crimson', -90, 0, 780, 1040, { py: 0 }),
    disp(t, 'The Long\nCoat', 36, 728 - 2 * s * t.dlh, 528, s, { color: '#ffffff' }),
    ui(t, 'Words Your Writer   Photographs Your Photographer', 36, 740, 528, { size: 9.5, color: '#ffffff' })] }; } },
  { id: 'opener-type', group: 'Features', name: 'Type opener', make: t => { const lh = t.up ? 1.08 : .92, s = Math.min(fit(['Cloth', 'in the', 'air'], t, 510), 575 / 3 / lh); return { bg: t.accent, els: [
    disp(t, 'Cloth\nin the\nair', 34, 36, 532, s, { color: '#ffffff', lh }),
    T('For eleven years one small studio has been cutting coats for the half second before they land.', 36, 636, 330, { font: t.text, size: 17, lh: 1.3, color: '#ffffff' }),
    ...folio(t, 'l', '#ffffff')] }; } },
  { id: 'opener-half', group: 'Features', name: 'Half and half', make: t => ({ bg: t.paper, els: [
    P('art:ivory', 0, 0, W, 400),
    disp(t, 'Quiet things', 36, 424, 528, fit(['Quiet things'], t, 528, 110)),
    T('A coat, a chair, a vase: notes on objects that do not ask to be looked at.', 36, 560, 160, { font: t.text, size: 14, lh: 1.32, italic: t.text !== 'Archivo', color: t.accent }),
    body(t, 216, 562, 348, 172, { cols: 2, gap: 16 }), ...folio(t)] }) },
  { id: 'text-three', group: 'Features', name: 'Three columns', make: t => ({ bg: t.paper, els: [
    body(t, 36, 44, 528, 470, { cols: 3, gap: 16, drop: true }), S(t.ink, 36, 546, 528, .75),
    disp(t, 'It held its shape in the air\nbefore it fell.', 36, 566, 528, fit(['It held its shape in the air'], t, 520, 46), { color: t.accent }),
    ...folio(t)] }) },
  { id: 'text-photo', group: 'Features', name: 'Columns and photo', make: t => ({ bg: t.paper, els: [
    P('art:cobalt', 36, 44, 340, 440, { py: .2 }), ui(t, 'Column coat in wool gabardine, one of one', 396, 456, 168, { size: 9 }),
    disp(t, 'A beat\nbehind\nthe walk', 396, 40, 170, fit(['A beat', 'behind', 'the walk'], t, 166, 46)),
    body(t, 36, 508, 528, 226, { cols: 3, gap: 16 }), ...folio(t, 'r')] }) },
  { id: 'interview', group: 'Features', name: 'Interview', make: t => {
    const q = [['How does a coat begin?', 'With a mistake, usually. I drape something for one reason, and by the time I step back it has become something else. I pin that.'], ['Do you draw?', 'Badly, and only afterwards. The drawing is a way to remember, not a way to decide.'], ['Why so much red?', 'Red has the most shadows in it. Put a fold in a red cloth and you get five colours for free.'], ['When is it finished?', 'When I stop touching it as I walk past.']];
    return { bg: t.paper, els: [S('#d9dbdf', 356, 0, 244, 325), P('art:noir', 356, 0, 244, 325, { py: 0, sat: 0 }),
      disp(t, 'Five\ncolours\nfor free', 36, 40, 310, fit(['Five', 'colours', 'for free'], t, 290, 84)),
      ...q.flatMap(([a, b], i) => { const y = 364 + i * 93; return [T(a, 36, y, 180, { font: t.ui, weight: 700, size: 11, color: t.accent }), T(b, 226, y - 2, 338, { font: t.text, size: t.text === 'Cormorant Garamond' ? 13.5 : t.text === 'EB Garamond' ? 12.8 : 11, lh: 1.42, color: t.ink })]; }),
      ...folio(t)] };
  } },
  { id: 'quote', group: 'Features', name: 'Pull quote', make: t => { const s = Math.min(fit(['the most', 'shadows'], t, 510), 520 / 4 / t.dlh); return { bg: t.soft, els: [
    disp(t, 'Red has\nthe most\nshadows\nin it', 36, 680 - 4 * s * t.dlh, 528, s),
    ui(t, 'From the interview, page 8', 36, 700, 300, { size: 10.5 }), ...folio(t)] }; } },

  { id: 'look-grid', group: 'Fashion and art', name: 'Lookbook grid', make: t => ({ bg: t.paper, els: [
    ...[['crimson', '#e9d9cd'], ['cobalt', '#f3b41c'], ['noir', '#d9dbdf'], ['crimson', t.soft]].flatMap(([p, c], i) => {
      const x = 36 + (i % 2) * 270, y = 44 + (i >> 1) * 350; return [S(c, x, y, 258, 306), P('art:' + p, x, y, 258, 306, { py: i === 3 ? .15 : 0, zoom: i === 3 ? 1.7 : 1 }), ui(t, 'Look ' + (i + 1) + '\nCoat, wool. Hat, felt.', x, y + 312, 258, { size: 8.5 })]; }),
  ] }) },
  { id: 'full-photo', group: 'Fashion and art', name: 'Full page photo', make: t => ({ bg: '#111111', els: [P('art:rose', 0, 0, W, H), ui(t, 'Silk satin, from the bolt', 36, 744, 300, { size: 9, color: '#ffffff' })] }) },
  { id: 'arch', group: 'Fashion and art', name: 'Arch portrait', make: t => ({ bg: dark(t) ? t.paper : t.soft, els: [
    S('#d8232f', 130, 70, 340, 500, { kind: 'arch' }), P('art:noir', 130, 70, 340, 500, { py: 0, mask: 'arch' }),
    disp(t, 'Night dress', 36, 604, 528, 58, { align: 'center' }), ui(t, 'Cape and hat from the archive', 100, 690, 400, { align: 'center', size: 10.5 })] }) },
  { id: 'plate', group: 'Fashion and art', name: 'Gallery plate', make: t => ({ bg: t.paper, els: [
    P('art:plinth', 110, 100, 380, 507), T('Still life with arch', 110, 628, 380, { font: t.text, size: 13, italic: t.text !== 'Archivo', color: t.ink }),
    ui(t, 'Digital sculpture, dimensions variable\nCourtesy of the artist', 110, 650, 380, { size: 9, weight: 400 }), ...folio(t, 'r')] }) },
  { id: 'jewel', group: 'Fashion and art', name: 'Product story', make: t => ({ bg: t.paper, els: [
    P('art:rings', 0, 0, W, 560, { py: .5 }), disp(t, 'Gold, twice', 36, 578, 340, fit(['Gold, twice'], t, 320, 66)),
    ...['Left ring\n18 ct gold', 'Right ring\n18 ct gold', 'Pearls\nFreshwater'].map((s, i) => ui(t, s, 36 + i * 110, 684, 100, { size: 9.5 })),
    T('Made to be worn for forty years, then handed to someone else.', 400, 584, 164, { font: t.text, size: 13.5, lh: 1.35, color: t.ink }), ...folio(t)] }) },
  { id: 'collage', group: 'Fashion and art', name: 'Collage', make: t => ({ bg: t.up ? t.soft : t.paper, els: [
    P('art:rose', 36, 40, 300, 390), P('art:plinth', 270, 330, 294, 330, { rot: 3 }), S(t.accent, 60, 480, 190, 190, { kind: 'ellipse' }),
    P('art:noir', 40, 400, 270, 360, { py: 0, rot: -4 }), disp(t, 'Cut\n& paste', 360, 60, 210, fit(['Cut', '& paste'], t, 200, 70)), ui(t, 'Tear it up and start again', 400, 700, 164, { align: 'right', size: 10.5 })] }) },
  { id: 'back', group: 'Fashion and art', name: 'Back cover', make: t => ({ bg: t.accent, els: [disp(t, t.name, 100, 330, 400, fit([t.name], t, 260), { align: 'center', color: '#ffffff' }), ui(t, 'yourmagazine.com', 100, 736, 400, { align: 'center', color: '#ffffff' })] }) },

  { id: 'spread-pano', group: 'Spreads', name: 'Photo across two pages', spread: true, make: t => [
    { bg: '#3a0a18', els: [P('art:rose', 0, 0, W * 2, H, { py: .55 }), disp(t, 'Soft\nmachine', 36, 60, 540, fit(['Soft', 'machine'], t, 500, 130), { color: '#ffffff' })] },
    { bg: '#3a0a18', els: [P('art:rose', -W, 0, W * 2, H, { py: .55 }), T('Seven metres of satin, one still room, and a fan turned up to three.', 330, 640, 234, { font: t.text, size: 16, lh: 1.32, color: '#ffffff', align: 'right' })] }] },
  { id: 'spread-story', group: 'Spreads', name: 'Photo and story', spread: true, make: t => [
    { bg: '#f3b41c', els: [P('art:cobalt', 0, 0, W, H, { py: 1 })] },
    { bg: t.paper, els: [disp(t, 'Blue\nperiod', 36, 40, 528, fit(['Blue', 'period'], t, 360, 130)), T('One colour, one cloth, and a week spent waiting for the light.', 36, 330, 250, { font: t.text, size: 16, lh: 1.32, color: t.accent }), body(t, 36, 440, 528, 290, { cols: 2, gap: 18, drop: true }), ...folio(t, 'r')] }] },
  { id: 'spread-split', group: 'Spreads', name: 'Title across the fold', spread: true, make: t => {
    const s = fit(['IN BLOOM'], t, 1100, 330), b = { lh: t.dlh }, y = 520 - s * .2;
    return [{ bg: t.soft, els: [P('art:bloom', 120, 40, 360, 420), disp(t, 'In Bloom', 50, y, 1130, s, b)] },
      { bg: t.soft, els: [disp(t, 'In Bloom', 50 - W, y, 1130, s, b), body(t, 60, 40, 480, 420, { cols: 2, gap: 18 })] }];
  } },
];
const byId = Object.fromEntries(LAYOUTS.map(l => [l.id, l]));

const ISSUES = [
  { id: 'vesta', title: 'Vesta', kind: 'Fashion', style: 'vesta', size: 'magazine', pages: ['cover-star', 'contents-photo', 'letter', 'opener-photo', 'text-three', 'spread-story', 'look-grid', 'quote', 'jewel', 'full-photo', 'back'] },
  { id: 'plinth', title: 'Plinth', kind: 'Art', style: 'plinth', size: 'magazine', pages: ['cover-frame', 'contents-list', 'letter', 'spread-split', 'plate', 'interview', 'opener-half', 'arch', 'back'] },
  { id: 'loud', title: 'Louder', kind: 'Street style', style: 'loud', size: 'magazine', pages: ['cover-type', 'contents-photo', 'collage', 'opener-type', 'text-photo', 'spread-story', 'look-grid', 'quote', 'back'] },
  { id: 'nocturne', title: 'Nocturne', kind: 'Dark editorial', style: 'nocturne', size: 'magazine', pages: ['cover-star', 'contents-list', 'arch', 'spread-pano', 'interview', 'text-photo', 'jewel', 'back'] },
];

let n = 0;
const uid = () => Date.now().toString(36) + (n++).toString(36) + Math.random().toString(36).slice(2, 6);

// Build real pages from a layout, scaled to the page size
function build(layoutId, styleId, size) {
  const l = byId[layoutId], made = [l.make(STYLES[styleId] || STYLES.vesta)].flat();
  const sx = size.w / W, sy = size.h / H, k = Math.min(sx, sy);
  return made.map(p => ({ id: uid(), bg: p.bg, els: p.els.map(e => {
    const o = { rot: 0, opacity: 1, blend: 'normal', ...e, id: uid(), x: e.x * sx, y: e.y * sy, w: e.w * sx, h: e.h * sy };
    if (e.type === 'text') { o.size = +(e.size * k).toFixed(1); if (e.gap) o.gap = e.gap * k; if (e.auto) o.h = e.h * k; }
    if (e.kind === 'rect' && e.h < 4) o.h = e.h;
    if (e.text === BODY) o.text = Render.trimToFit(o);
    return o;
  }) }));
}
function newDoc({ title, style = 'vesta', size = 'magazine', pages = [] }) {
  const s = SIZES[size];
  const doc = { id: uid(), v: 1, title, style, size: { key: size, w: s.w, h: s.h }, pages: [], updated: Date.now() };
  for (const p of pages) doc.pages.push(...build(p, style, s));
  if (!doc.pages.length) doc.pages.push({ id: uid(), bg: '#ffffff', els: [] });
  return doc;
}
const issueDoc = (id, size) => { const i = ISSUES.find(i => i.id === id); return newDoc({ title: i.title + ' 01', style: i.style, size: size || i.size, pages: i.pages }); };

window.Tpl = { FONTS, SIZES, STYLES, LAYOUTS, ISSUES, build, newDoc, issueDoc, uid, T, P, S, BODY };
}
