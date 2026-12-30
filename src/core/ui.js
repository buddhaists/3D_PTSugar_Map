// 介面元件：導覽卡、操作台控制項、儀表、燈箱
import { IMG } from './kit.js';
import { audio } from './audio.js';
export const $ = s => document.querySelector(s);
export const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); for (const k in props) { if (k === 'html') e.innerHTML = props[k]; else if (k in e && k !== 'list') e[k] = props[k]; else e.setAttribute(k, props[k]); } e.append(...kids.flat().filter(x => x != null)); return e; };
/** 操作台：每個方法加入一個控制項並回傳可更新的物件 */
export class Console {
  constructor() { this.el = el('div', { className: 'con' }); }
  add(e) { this.el.append(e); return e; }
  title(t) { this.add(el('p', { className: 't', textContent: t })); return this; }
  note(h) { const p = this.add(el('p', { html: h })); let old = h; return { set: x => { if (x !== old) p.innerHTML = old = x; } }; }
  slider(label, min, max, step, val, fmt, cb) { const o = el('output'), i = el('input', { type: 'range', min, max, step, value: val }); i.setAttribute('aria-label', label); const show = v => { o.textContent = fmt ? fmt(v) : v; i.setAttribute('aria-valuetext', o.textContent); }; show(val); i.oninput = () => { show(+i.value); cb(+i.value, true); }; this.add(el('div', { className: 'fld' }, el('label', {}, el('span', { textContent: label }), o), i)); return { get v() { return +i.value; }, set(v, fire = true) { i.value = v; show(+i.value); if (fire) cb(+i.value, false); } }; }
  seg(label, opts, cur, cb) { if (label) this.title(label); const bs = opts.map(([v, t]) => el('button', { type: 'button', textContent: t, onclick: () => { audio.play('click'); set(v); } })), d = el('div', { className: 'seg' }, bs); const paint = v => bs.forEach((b, i) => b.setAttribute('aria-pressed', opts[i][0] === v)); const set = (v, fire = true) => { paint(v); if (fire) cb(v); }; paint(cur); this.add(d); return { set }; }
  btn(t, cb, pri) { const b = el('button', { type: 'button', className: 'act' + (pri ? ' pri' : ''), textContent: t, onclick: () => { audio.play('click'); cb(b); } }); this.add(b); return b; }
  row(...btns) { const d = el('div', { className: 'seg' }); btns.forEach(([t, cb, pri]) => { const b = el('button', { type: 'button', className: 'act' + (pri ? ' pri' : ''), textContent: t, onclick: () => { audio.play('click'); cb(b); } }); d.append(b); }); this.add(d); return [...d.children]; }
  gauges(...defs) { const d = el('div', { className: 'gs' }); this.add(d); return defs.map(g => { const x = gauge(g); d.append(x.el); return x; }); }
  table(rows, head) { const t = el('table', { html: (head ? '<tr>' + head.map(h => `<th>${h}</th>`).join('') + '</tr>' : '') + rows.map(r => '<tr>' + r.map((c, i) => i ? `<td>${c}</td>` : `<th>${c}</th>`).join('') + '</tr>').join('') }); this.add(el('div', { className: 'ov' }, t)); return { set: rows => { [...t.rows].slice(head ? 1 : 0).forEach((r, i) => [...r.cells].forEach((c, j) => { if (rows[i]) c.innerHTML = rows[i][j]; })); } }; }
}
export function gauge({ k, min = 0, max = 100, unit = '', fmt = v => Math.round(v), red }) {
  const P = (r, a) => [50 + r * Math.cos(a), 48 + r * Math.sin(a)].map(x => x.toFixed(1)).join(' '), A = t => Math.PI * (.85 + 1.3 * t), arc = (a, b, c) => `<path d="M${P(38, A(a))}A38 38 0 ${b - a > .77 ? 1 : 0} 1 ${P(38, A(b))}" fill="none" stroke="${c}" stroke-width="6"/>`;
  let s = arc(0, 1, '#2f5144') + (red !== undefined ? arc((red - min) / (max - min), 1, '#b4442f') : ''); for (let i = 0; i <= 10; i++) s += `<path d="M${P(31, A(i / 10))}L${P(27, A(i / 10))}" stroke="#7fc7a4" stroke-width="1.2"/>`;
  const e = el('div', { className: 'ga', html: `<svg viewBox="0 0 100 72" aria-hidden="true">${s}<g class="n"><path d="M50 48L50 17" stroke="#f2a81d" stroke-width="3" stroke-linecap="round"/></g><circle cx="50" cy="48" r="4.5" fill="#f2a81d"/></svg><div class="v"></div><div class="k">${k}</div>` }), n = e.querySelector('.n'), v = e.querySelector('.v'); let last;
  const set = x => { const q = fmt(x); if (x === last) return; last = x; const t = Math.min(1, Math.max(0, (x - min) / (max - min))); n.setAttribute('transform', `rotate(${-117 + 234 * t} 50 48)`); v.textContent = q + (unit ? ' ' + unit : ''); }; set(min); return { el: e, set };
}
const dlg = () => $('#dlg');
export function modal(title, ...body) { const d = dlg(); d.replaceChildren(el('div', { className: 'dl' }, el('button', { className: 'x', textContent: '關閉', onclick: () => d.close() }), el('h2', { textContent: title }), ...body)); if (!d.open) d.showModal(); d.onclick = e => { if (e.target === d) d.close(); }; }
export const lightbox = (f, cap) => modal(cap, el('img', { src: IMG(f), alt: cap }));
let tt; export function toast(html) { const t = $('#toast'); t.innerHTML = html; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 3800); }
