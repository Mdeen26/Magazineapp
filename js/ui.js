// Small DOM helpers, icons, dialogs and messages.
{
const $ = id => document.getElementById(id);
const h = (tag, props = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'style') Object.assign(e.style, v);
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k.includes('-') || k === 'for' || k === 'list') e.setAttribute(k, v);
    else if (k === 'class') e.className = v;
    else e[k] = v;
  }
  e.append(...kids.flat().filter(k => k != null && k !== false)); return e;
};
const ICONS = {
  back: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7', undo: 'M8 5L4 9l4 4M4 9h10a5 5 0 010 10h-3', redo: 'M16 5l4 4-4 4M20 9H10a5 5 0 000 10h3',
  pages: 'M4 5h8v14H4zM12 5h8v14h-8', layouts: 'M4 4h16v16H4zM4 11h16M12 11v9', text: 'M5 7V5h14v2M12 5v14M9 19h6', photos: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9h.01', shapes: 'M4 4h9v9H4zM15.5 9.5a5.5 5.5 0 11-5.5 5.5',
  eye: 'M2.5 12S6 5.5 12 5.5 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12zM12 9.500a2.500 2.500 0 110 5 2.500 2.500 0 010-5z', x: 'M6 6l12 12M18 6L6 18', plus: 'M12 5v14M5 12h14', copy: 'M8 8h11v11H8zM16 8V5H5v11h3', trash: 'M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12',
  up: 'M12 19V6M6 11l6-6 6 6', down: 'M12 5v13M6 13l6 6 6-6', top: 'M5 4h14M12 20V8M7 13l5-5 5 5', bottom: 'M5 20h14M12 4v12M7 11l5 5 5-5', lock: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 017 0v3',
  al: 'M4 4v16M8 8h11M8 15h7', ac: 'M12 4v16M5 8h14M8 15h8', ar: 'M20 4v16M5 8h11M9 15h7', at: 'M4 4h16M8 8v11M15 8v7', am: 'M4 12h16M8 5v14M15 8v8', ab: 'M4 20h16M8 5v11M15 9v7',
  tl: 'M4 6h16M4 11h10M4 16h13', tc: 'M4 6h16M7 11h10M5 16h14', tr: 'M4 6h16M10 11h10M7 16h13', tj: 'M4 6h16M4 11h16M4 16h16', rect: 'M4 6h16v12H4z', round: 'M8 6h8a4 4 0 014 4v4a4 4 0 01-4 4H8a4 4 0 01-4-4v-4a4 4 0 014-4z', ellipse: 'M12 5a7 7 0 110 14 7 7 0 010-14z', arch: 'M6 20V11a6 6 0 0112 0v9z', line: 'M4 12h16',
};
const icon = n => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'i'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', ICONS[n]); s.append(p); return s; };
const ib = (name, label, onclick, props = {}) => h('button', { 'aria-label': label, title: label, onclick, ...props }, icon(name));

let tt;
const toast = (msg, ms = 3200) => { const t = $('toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), ms); };
const dialog = (...kids) => { const d = $('dlg'); d.replaceChildren(...kids); if (!d.open) d.showModal(); return d; };
const closeDialog = () => $('dlg').open && $('dlg').close();
const ask = (title, text, yes, fn) => dialog(h('h2', {}, title), h('p', {}, text), h('div', { class: 'foot' }, h('button', { onclick: closeDialog }, 'Cancel'), h('button', { class: 'solid', onclick: () => { closeDialog(); fn(); } }, yes)));
window.UI = { $, h, icon, ib, toast, dialog, closeDialog, ask };
}
