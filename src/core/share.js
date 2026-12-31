// 分享：把目前畫面做成明信片，並產生「同一個視角、同一個時刻」的連結
import { el, modal, toast } from './ui.js';
import { audio } from './audio.js';
import { KAI, FONT, clamp } from './kit.js';
const HOME = 'https://buddhaists.github.io/3D_PTSugar_Map/', W = 1500, H = 1120;
/** 本機預覽時也給正式網址，貼出去才打得開 */
const base = () => /^(localhost|127\.|\[)/.test(location.host) || location.protocol === 'file:' ? HOME : location.origin + location.pathname.replace(/index\.html$/, '');
export const viewLink = app => { const { cam, ctl } = app.engine, n = v => Math.round(v * 10) / 10, s = app.inst?.sky; return `${base()}#${app.scene}${s ? '@' + [...cam.position.toArray(), ...ctl.target.toArray(), s.tod % 4, ...(app.engine.lensK ? [app.engine.lens] : [])].map(n).join(',') : ''}`; };
/** 解析連結裡的視角 */
export const readView = h => { const v = (h.split('@')[1] || '').split(',').map(Number); return (v.length === 7 || v.length === 8) && v.every(Number.isFinite) && v.slice(0, 6).every(x => Math.abs(x) < 900) ? { pos: v.slice(0, 3), tgt: v.slice(3, 6), tod: v[6], lens: clamp(v[7] || 0, 0, 100) } : null; };
const LINES = ['我在屏東糖廠，找到甜甜的秘密', '這張空照圖，會長出一座糖廠', '七十公尺的大煙囪，今晚又亮了', '搭五分車，穿越屏東四百年'];

function draw(shot, line, when) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.fillStyle = '#f7f1e1'; g.fillRect(0, 0, W, H); g.drawImage(shot, 36, 36, W - 72, 860); g.strokeStyle = '#6b1f2c'; g.lineWidth = 3; g.strokeRect(36, 36, W - 72, 860);
  g.fillStyle = '#43121b'; g.font = `700 58px ${KAI}`; g.fillText(line, 48, 976); g.font = `400 27px ${FONT}`; g.fillStyle = '#6f5a4a'; g.fillText('屏東糖廠 3D 實境｜文物館・五分車展示區・歷史公園・阿緱辦公廳舍', 50, 1030); g.fillStyle = '#6b1f2c'; g.font = `700 27px ${FONT}`; g.fillText(base().replace(/^https?:\/\//, ''), 50, 1076);
  /* 郵票：煙囪與甘蔗 */
  const x = W - 216, y = 846, w = 164, h = 210; g.save(); g.shadowColor = '#0006'; g.shadowBlur = 14; g.fillStyle = '#fffaf0'; g.beginPath(); g.rect(x, y, w, h); g.fill(); g.restore(); g.fillStyle = '#f7f1e1'; for (let i = 0; i <= 11; i++) for (const Y of [y, y + h]) { g.beginPath(); g.arc(x + i * w / 11, Y, 4.6, 0, 7); g.fill(); } for (let i = 0; i <= 14; i++) for (const X of [x, x + w]) { g.beginPath(); g.arc(X, y + i * h / 14, 4.6, 0, 7); g.fill(); }
  const sky = g.createLinearGradient(0, y, 0, y + h); sky.addColorStop(0, '#6b1f2c'); sky.addColorStop(1, '#f2a81d'); g.fillStyle = sky; g.fillRect(x + 13, y + 13, w - 26, h - 26); g.fillStyle = '#fff4dc'; g.beginPath(); g.moveTo(x + 74, y + 168); g.lineTo(x + 79, y + 50); g.lineTo(x + 93, y + 50); g.lineTo(x + 98, y + 168); g.fill(); g.strokeStyle = '#dfe8a8'; g.lineWidth = 4; for (const [a, k] of [[36, 1], [50, -1], [118, 1], [132, -1]]) { g.beginPath(); g.moveTo(x + a, y + 168); g.lineTo(x + a + k * 3, y + 92); g.moveTo(x + a + k * 2, y + 112); g.quadraticCurveTo(x + a + 12, y + 90, x + a + 17, y + 108); g.moveTo(x + a + k * 2, y + 106); g.quadraticCurveTo(x + a - 10, y + 84, x + a - 16, y + 104); g.stroke(); } g.fillStyle = '#fff4dc'; g.font = `700 21px ${KAI}`; g.textAlign = 'center'; g.fillText('屏糖找甜頭', x + w / 2, y + 190);
  /* 郵戳 */
  g.save(); g.translate(x - 26, y + 158); g.rotate(-.2); g.strokeStyle = g.fillStyle = '#2b3f66d0'; g.lineWidth = 4; for (const R of [60, 45]) { g.beginPath(); g.arc(0, 0, R, 0, 7); g.stroke(); } g.font = `700 20px ${FONT}`; g.fillText('屏東', 0, -14); g.font = `700 16px ${FONT}`; g.fillText(when, 0, 8); g.fillText('糖廠', 0, 30); g.lineWidth = 3; for (let i = 0; i < 4; i++) { g.beginPath(); for (let u = 0; u <= 60; u += 4) g.lineTo(-68 - u, -24 + i * 15 + Math.sin(u / 8) * 4); g.stroke(); } g.restore(); return c;
}
export async function copy(text) { try { await navigator.clipboard.writeText(text); toast('<b>連結已複製</b>貼到 LINE 或社群，朋友會看到一樣的畫面'); } catch { const i = el('input', { value: text, readOnly: true, ariaLabel: '分享連結' }); modal('複製這個連結', i); i.select(); } }

/** 打開明信片視窗 */
export async function postcard(app) {
  audio.play('shutter'); const shot = app.engine.capture(1428, 860), url = viewLink(app), d = new Date(), when = `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`; let k = app.inst?.sky?.night > .8 ? 2 : 0, blob; try { await document.fonts?.ready; } catch { }
  const img = el('img', { alt: '明信片預覽', className: 'pcard' }), bs = LINES.map((t, i) => el('button', { type: 'button', textContent: t, onclick: () => { audio.play('click'); k = i; paint(); } })), dl = el('a', { className: 'act', download: '屏東糖廠明信片.jpg', textContent: '下載明信片' });
  const file = () => new File([blob], 'ptsugar-postcard.jpg', { type: 'image/jpeg' }), text = () => `${LINES[k]}｜屏東糖廠 3D 實境`;
  const paint = async () => { bs.forEach((b, i) => b.setAttribute('aria-pressed', i === k)); blob = await new Promise(r => draw(shot, LINES[k], when).toBlob(r, 'image/jpeg', .9)); if (img.src) URL.revokeObjectURL(img.src); img.src = dl.href = URL.createObjectURL(blob); }; await paint();
  const go = el('button', { type: 'button', className: 'act', textContent: '分享給朋友', onclick: async () => { const f = file(), full = { title: '屏糖找甜頭', text: text(), url }; try { await navigator.share(navigator.canShare?.({ files: [f] }) ? { ...full, files: [f] } : full); } catch (e) { if (e.name !== 'AbortError') copy(url); } } });
  const ln = el('a', { className: 'act', target: '_blank', rel: 'noopener', textContent: '傳到 LINE', onclick: () => ln.href = 'https://line.me/R/share?text=' + encodeURIComponent(`${text()}\n${url}`), href: 'https://line.me/' });
  modal('明信片拍好了！', img, el('div', { className: 'seg lines' }, bs), el('div', { className: 'shr' }, navigator.share ? go : null, dl, ln, el('button', { type: 'button', className: 'act', textContent: '複製這個視角的連結', onclick: () => copy(url) })), el('p', { className: 'src', textContent: '朋友打開連結，會停在你拍照的同一個位置、同一個時刻。照片只在你的裝置上產生，不會自動上傳。' }));
}
