// 平面圖檢視器：四種圖面、縮放平移、圖層開關、點選區域看依據並跳到 3D 現場
import { el } from './ui.js';
import { audio } from './audio.js';
import { PLACES, SURE, FLOWS } from '../data/shanhua.js';

const FIGS = [
  ['core', '圖一', '製糖工場 1F', '描自航照的建物輪廓，加上十一道工序的位置。加熱器、蒸發罐和沉澱槽實際在 2F，畫在這裡是為了對照流程。'],
  ['site', '圖二', '全廠配置', '製糖工場在廠區西側，砂糖倉庫群在東北，大門在南側的南 122 鄉道。糖包由移倉列車沿軌道送往倉庫，戶外的走向是推估。黑色虛線框是圖一的範圍。紅色虛線廠界取自 OpenStreetMap，不是地籍界線。'],
  ['floors', '圖三', '上層平台', '左半是 2F，右半是 3F 與更高的局部平台。工場多數區域是 1F 挑高，加上鋼構走道和操作平台，不是整棟都有 2F、3F。'],
  ['seca', '圖四 A', '南北剖面', '由南到北是鍋爐間、壓榨間、蒸發區和北棟。垂直高度沒有量測資料，只表示上下關係。蒸發罐靠東牆，是投影到剖面上的。'],
  ['secb', '圖四 B', '東西剖面', '甘蔗從東側堆場經兩段輸送機升高，進入細裂機，再往西通過四組壓榨機。垂直高度沒有量測資料，只表示上下關係。']
];
/** 導覽點預設打開的圖 */
const HOME = { rail: 'site', store: 'site' };
const KEYS = {
  core: [['v', '影片拍到，位置可對照'], ['e', '影片拍到，棟別為推估'], ['g', '用途為推估'], ['o', '其他建物'], ['rail', '糖包軌道'], ...FLOWS.map(f => ['line', f[1], f[2]]), ['dash', '影片參觀動線', '#c3201f']],
  site: [['v', '位置可對照'], ['e', '棟別為推估'], ['g', '用途為推估'], ['o', '其他建物'], ['rail', '糖包軌道（走向為推估）'], ['line', '砂糖運送', '#7a7f86'], ['dash', '廠界', '#c3201f']],
  floors: [['pv', '影片可見的樓板與平台'], ['hole', '樓板開口'], ['pq', '影片有跡象，高度待確認'], ['g', '推估的樓層'], ['st', '樓梯']],
  seca: [['v', '位置可對照'], ['e', '棟別為推估'], ['g', '用途為推估'], ['pv', '樓板與平台']], secb: [['v', '位置可對照'], ['pv', '樓板與平台']]
};
const marker = ([id, , c]) => `<marker id="c-m-${id}" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="13" markerHeight="13" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path d="M0 0L10 5L0 10Z" fill="${c}"/></marker>`;
const pat = (id, bg, fg, w) => `<pattern id="c-${id}" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="9" height="9" fill="${bg}"/><path d="M0 0V9" stroke="${fg}" stroke-width="${w}"/></pattern>`;
const DEFS = `<svg width="0" height="0" aria-hidden="true" style="position:absolute;min-width:0"><defs>${FLOWS.map(marker).join('')}${pat('hat', '#fff', '#c9cfc4', 2.4)}${pat('hag', '#eaf3e4', '#9dbf8b', 3)}<pattern id="c-stp" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="#fff"/><path d="M0 0H6" stroke="#1c211b" stroke-width="3"/></pattern></defs></svg>`;
const cache = {};

/** 建立檢視器；app 需有 stops 與 showStop */
export function planViewer(app) {
  let fig = 'core', svg = null, box0 = null, vb = null, sel = null, back = null, my = 0; const layers = { flow: true, tour: false, label: true };
  const tabs = el('div', { className: 'ptabs', role: 'tablist' }, FIGS.map(([id, no, name]) => el('button', { type: 'button', role: 'tab', 'data-f': id, onclick: () => { audio.play('click'); show(id); } }, el('b', { textContent: no }), el('span', { textContent: name }))));
  const sheet = el('div', { className: 'psheet' }), info = el('div', { className: 'pinfo' }), layBox = el('div', { className: 'play' }), keyBox = el('ul', { className: 'pkey' }), cap = el('p', { className: 'pcap' });
  const mk = (t, title, fn) => el('button', { type: 'button', textContent: t, title, ariaLabel: title, onclick: fn }), zoomBar = el('div', { className: 'pzoom' }, mk('＋', '放大', () => zoom(.7)), mk('－', '縮小', () => zoom(1 / .7)), mk('全圖', '回到全圖', () => fit(false)));
  const root = el('section', { id: 'plan', hidden: true, role: 'dialog', ariaLabel: '善化糖廠平面圖' }, el('div', { html: DEFS, className: 'pdefs' }), el('div', { className: 'phead' }, tabs, el('button', { type: 'button', className: 'px', textContent: '回到 3D', onclick: () => close() })), el('div', { className: 'pmain' }, el('div', { className: 'pwrap' }, sheet, zoomBar), el('aside', { className: 'pside' }, info, layBox, keyBox, cap)));
  document.body.append(root);

  const name = id => app.stops.find(s => s.id === id)?.name || '';
  function paintInfo() {
    const p = sel && PLACES[sel];
    if (!p || !cache[fig]?.includes(`data-stop="${sel}"`)) { const f = FIGS.find(x => x[0] === fig); info.replaceChildren(el('h2', { textContent: `${f[1]}　${f[2]}` }), el('p', { textContent: fig === 'core' ? '點圖上的編號或建物，可以看它的樓層和判斷依據。' : f[3] })); cap.textContent = fig === 'core' ? f[3] : ''; }
    else { const i = app.stops.findIndex(s => s.id === sel), s = app.stops[i], [t, c, d] = SURE[p.s]; info.replaceChildren(el('h2', { textContent: `${s.no ?? ''}　${s.name}` }), el('p', { className: 'sure', title: d }, el('i', { style: `background:${c}` }), t), el('dl', {}, ...[['位置', p.at], ['樓層', p.fl], ['依據', p.ev]].flatMap(([a, b]) => [el('dt', { textContent: a }), el('dd', { textContent: b })])), el('button', { type: 'button', className: 'pgo', textContent: '到 3D 現場看', onclick: () => { close(false); app.visit(i); } })); cap.textContent = ''; }
  }
  function paintLayers() {
    layBox.hidden = fig !== 'core';
    layBox.replaceChildren(...[['flow', '物料流向'], ['tour', '參觀動線'], ['label', '文字與尺寸']].map(([k, t]) => el('button', { type: 'button', textContent: t, ariaPressed: layers[k], onclick: () => { layers[k] = !layers[k]; audio.play('click'); paintLayers(); } })));
    for (const k in layers) sheet.classList.toggle('no-' + k, !layers[k]);
  }
  function mark() { svg?.querySelectorAll('.hit').forEach(h => h.classList.toggle('sel', h.dataset.stop === sel)); }
  const pick = id => { sel = id; info.parentElement.scrollTop = 0; audio.play('click'); mark(); paintInfo(); };
  async function show(id) {
    fig = id; const m = ++my; [...tabs.children].forEach(b => b.setAttribute('aria-selected', b.dataset.f === id));
    paintInfo(); paintLayers(); keyBox.replaceChildren(...KEYS[id].map(([k, t, c]) => el('li', {}, el('i', { className: 'k-' + k, style: c ? `border-color:${c}` : '' }), t)));
    try { cache[id] ||= await fetch(`assets/plan/${id}.svg`).then(r => { if (!r.ok) throw Error(r.status); return r.text(); }); } catch { if (m === my) sheet.textContent = '圖面載入失敗，請確認網路後再試一次。'; return; }
    if (m !== my) return; sheet.innerHTML = cache[id]; svg = sheet.firstElementChild; svg.setAttribute('preserveAspectRatio', 'xMidYMid meet'); box0 = svg.getAttribute('viewBox').split(' ').map(Number);
    svg.querySelectorAll('.hit').forEach(h => { const t = name(h.dataset.stop); if (h.getAttribute('role')) h.setAttribute('aria-label', t); const ti = document.createElementNS('http://www.w3.org/2000/svg', 'title'); ti.textContent = t; h.append(ti); }); fit(); mark(); paintInfo();
  }
  /* 縮放與平移：直接改 viewBox，線條保持銳利 */
  const apply = () => svg?.setAttribute('viewBox', vb.map(v => v.toFixed(1)).join(' '));
  function fit(focus = true) {
    if (!box0) return; vb = [...box0]; const w = sheet.clientWidth, h = sheet.clientHeight;
    // 直式螢幕看全圖字會太小，一開始先對準工場主體，再左右拖
    if (focus && w && w / h < 1.2 && fig === 'core') vb = [225, 205, 860, 940]; else if (focus && w && w / h < 1.2 && box0[2] / box0[3] > 1.1) { const k = Math.max(.42, w / h / (box0[2] / box0[3])); vb = [box0[0] + box0[2] * .02, box0[1], box0[2] * k * 1.15, box0[3]]; } apply();
  }
  const at = (x, y) => { const m = svg.getScreenCTM().inverse(); return [m.a * x + m.e, m.d * y + m.f]; };
  function zoom(k, x, y) { if (!vb) return; const r = sheet.getBoundingClientRect(), [px, py] = at(x ?? r.left + r.width / 2, y ?? r.top + r.height / 2), w = Math.min(box0[2] * 1.15, Math.max(box0[2] * .1, vb[2] * k)); k = w / vb[2]; vb = [px - (px - vb[0]) * k, py - (py - vb[1]) * k, w, vb[3] * k]; clampBox(); apply(); }
  function clampBox() { for (const i of [0, 1]) { const c = vb[i] + vb[i + 2] / 2, a = box0[i], b = a + box0[i + 2]; vb[i] += Math.min(b, Math.max(a, c)) - c; } }
  const pts = new Map(); let moved = 0, gap = 0;
  sheet.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(clampN(e.deltaY, 120) * .0022), e.clientX, e.clientY); }, { passive: false });
  const clampN = (v, m) => Math.max(-m, Math.min(m, v)), dist = () => { const [a, b] = [...pts.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
  sheet.addEventListener('pointerdown', e => { if (!vb) return; if (!pts.size) moved = 0; pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 2) { gap = dist(); moved = 99; } });
  addEventListener('pointermove', e => {
    const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
    if (pts.size === 2) { const d = dist(), [a, b] = [...pts.values()]; if (d > 10) zoom(gap / d, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); gap = d; } else if (moved > 5) { const m = svg.getScreenCTM(); vb[0] -= dx / m.a; vb[1] -= dy / m.d; clampBox(); apply(); sheet.classList.add('drag'); }
  });
  const up = e => { pts.delete(e.pointerId); if (!pts.size) sheet.classList.remove('drag'); }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
  sheet.addEventListener('click', e => { const h = e.target.closest?.('.hit'); if (h && moved < 6) pick(h.dataset.stop); });
  sheet.addEventListener('keydown', e => { const h = e.target.closest?.('.hit'); if (h && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pick(h.dataset.stop); } });
  root.addEventListener('keydown', e => { if (e.key === 'Escape') close(); e.stopPropagation(); });
  function open(id, stop = null) { id ||= HOME[stop] || 'core'; back = document.activeElement; root.hidden = false; document.body.classList.add('planning'); sel = stop; show(id); root.querySelector('.px').focus(); }
  function close(focus = true) { if (root.hidden) return; root.hidden = true; document.body.classList.remove('planning'); if (focus) back?.focus?.(); }
  return { open, close, get isOpen() { return !root.hidden; } };
}
