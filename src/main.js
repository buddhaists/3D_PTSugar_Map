// 進入點：場景管理、導覽流程與介面事件
import { Engine } from './core/engine.js';
import * as kit from './core/kit.js';
import { voice } from './core/voice.js';
import { audio } from './core/audio.js';
import { progress, BADGES } from './core/progress.js';
import { $, el, Console, modal, lightbox, toast } from './core/ui.js';
import { readView } from './core/share.js';
import { SURE as SURE_FAC } from './data/shanhua.js';
import { SURE_PT } from './data/campus.js';
const SURE = { ...SURE_FAC, ...SURE_PT };

const SCENES = [
  { id: 'campus', title: '糖廠全景', load: () => import('./scenes/campus.js') },
  { id: 'lobby', title: '大廳沙盤', load: () => import('./scenes/lobby.js') },
  { id: 'map', title: '據點地圖', load: () => import('./scenes/map.js') },
  { id: 'museum', title: '文物館', load: () => import('./scenes/museum.js') },
  { id: 'park', title: '火車與歷史公園', load: () => import('./scenes/park.js') },
  { id: 'office', title: '阿緱辦公廳舍', load: () => import('./scenes/office.js') },
  { id: 'factory', title: '製糖工廠', load: () => import('./scenes/factory.js') },
  { id: 'farm', title: '萬丹育種場', load: () => import('./scenes/farm.js') },
  { id: 'quiz', title: '徽章與闖關', load: () => import('./scenes/quiz.js') }
];
const engine = new Engine($('#stage'), $('#labels'));
const app = { engine, kit, voice, audio, progress, BADGES, toast, lightbox, el, scene: null, def: null, cur: -1, auto: false, go, showStop, visit: userStop, say, modal, stopTour };
window.app = app;
let busy = false, stamp = 0;

/* ---------- 場景 ---------- */
async function go(id, stop = -1, keepAuto = false) {
  if (busy) return; const s = SCENES.find(x => x.id === id); if (!s) return; busy = true; const my = ++stamp;
  if (!keepAuto) setAuto(false); voice.stop(); app.leave?.(); app.leave = null; $('#veil span').textContent = s.title; $('#veil').classList.add('on'); $('#nav').classList.remove('open'); $('#menuBtn').setAttribute('aria-expanded', false);
  await new Promise(r => setTimeout(r, 320));
  try {
    const def = (await s.load()).default; app.inst?.dispose?.(); engine.clear(); engine.running = def.type !== 'map'; $('#map').hidden = def.type !== 'map'; $('#stage').style.visibility = def.type === 'map' ? 'hidden' : ''; app.scene = id; app.def = def; app.cur = -1; app.stops = def.stops;
    document.body.dataset.scene = id; $('#card').hidden = true; $('#tools2').replaceChildren(); $('#tools2').hidden = true;
    const inst = app.inst = await def.build(app); if (def.type !== 'map') { engine.mount(inst.root, def.env); def.stops.forEach((p, i) => { p.pin && (p._l = engine.label(`${p.no ?? i + 1}<span>${p.name}</span>`, p.pin, { click: () => userStop(i), cls: 'pin' })); }); inst.mounted?.(); if (inst.tools) { $('#tools2').replaceChildren(...inst.tools()); $('#tools2').hidden = false; } }
    engine.update = inst.update ? (dt, t) => inst.update(dt, t) : null; audio.scene(def.sound || 'park'); [...$('#nav').children].forEach(b => b.setAttribute('aria-current', b.dataset.id === id)); $('#barScene').textContent = s.title; $('#bWalk').hidden = !def.walk; paintStops(); home(0); inst.ready?.();
    history.replaceState(null, '', '#' + id); if (typeof stop === 'string') stop = def.stops.findIndex(x => x.id === stop);
    // 先跑一格並預熱著色器，避免掀開布幕時卡頓
    if (def.type !== 'map') { engine.r.compile(engine.scene, engine.cam); }
  } catch (e) { console.error(e); toast('<b>場景載入失敗</b>請重新整理頁面再試一次'); }
  busy = false; $('#veil').classList.remove('on'); if (my === stamp && stop >= 0) await showStop(stop);
}
const offset = () => { const c = $('#card'), on = !c.hidden, m = innerWidth <= 860; engine.setOffset(on && !m && !engine.walk ? (innerWidth > 1180 ? c.offsetWidth * .5 - 90 : c.offsetWidth * .5 - 60) : 0, on && m && !c.classList.contains('shut') && innerHeight > 480 ? innerHeight * .19 : 0); };
new MutationObserver(offset).observe($('#card'), { attributes: true, attributeFilter: ['hidden', 'class'] }); addEventListener('resize', offset);
function home(d = 1.8) { const h = app.def.home; if (!h) return; if (app.def.type === 'map') app.inst.home(); else engine.fly(h[0], h[1], d, h[2]); }

/* ---------- 導覽點 ---------- */
function paintStops() { $('#stopList').replaceChildren(...app.stops.map((s, i) => { const seen = progress.seen(app.scene).includes(s.id); return el('li', {}, el('button', { type: 'button', className: i === app.cur ? 'cur' : '', onclick: () => userStop(i) }, el('b', { textContent: s.no ?? i + 1 }), el('span', { textContent: s.name }), el('em', { textContent: seen ? '✓' : '', title: '看過了' }))); })); app.stops.forEach((s, i) => s._l?.el.classList.toggle('cur', i === app.cur)); const c = $('#stopList .cur'); c?.scrollIntoView({ block: 'nearest' }); }
function userStop(i) { audio.play('click'); const a = app.auto; if (a) setAuto(false); showStop(i); if (innerWidth <= 860) shutStops(true); }
async function showStop(i) {
  const s = app.stops[i]; if (!s) return false; const my = ++stamp; app.leave?.(); app.leave = null; app.cur = i; if (engine.walk) engine.setWalk(false);
  const n = progress.see(app.scene, s.id); if (app.scene === 'museum' && n >= 5) progress.win(4); if (app.scene === 'map' && n >= 5) progress.win(7);
  paintStops(); card(s, i); if (s.cam) engine.fly(s.cam[0], s.cam[1], 2.2, s.cam[2]); s.go?.(app);
  app.leave = s.enter?.(app, app.auto) || null; const ok = await voice.say(s.text); return ok && my === stamp;
}
function card(s, i) {
  const c = $('#card'), con = new Console(); s.panel?.(con, app); const m = innerWidth <= 860;
  const shut = el('button', { type: 'button', textContent: m ? '▾' : '✕', ariaLabel: m ? '收合導覽卡' : '關閉導覽卡', onclick: () => { if (innerWidth <= 860) { c.classList.toggle('shut'); shut.textContent = c.classList.contains('shut') ? '▴' : '▾'; } else c.hidden = true; } });
  const text = [].concat(s.text);
  c.replaceChildren(el('div', { className: 'hd' }, el('span', { textContent: '登錄編號' }), el('span', { className: 'no', textContent: `${app.def.code}-${/^\d+$/.test(s.no ?? i + 1) ? String(s.no ?? i + 1).padStart(2, '0') : s.no}` }), shut),
    el('div', { className: 'bd' }, el('div', { className: 'rw' }, el('span', { textContent: '名稱' }), el('div', {}, el('h2', { textContent: s.title || s.name }))), s.place ? placeRow(s) : null, s.era ? el('div', { className: 'rw' }, el('span', { textContent: '年代' }), el('div', { textContent: s.era })) : null, con.el,
      el('div', { className: 'rw' }, el('span', { textContent: '說明' }), el('div', { className: 'tx' }, text.map(p => el('p', { textContent: p })))),
      s.photos ? el('div', { className: 'ph' }, s.photos.map(([f, cap]) => el('figure', {}, el('button', { type: 'button', title: '看大圖', onclick: () => lightbox(f, cap) }, el('img', { src: kit.IMG(f), alt: cap, loading: 'lazy' })), el('figcaption', { textContent: cap })))) : null,
      el('p', { className: 'src', textContent: '資料來源：' + (s.src || '復興國小甜甜秘密小隊專題網站（2019）') })));
  if (!con.el.children.length) con.el.remove(); c.hidden = false; c.querySelector('.bd').scrollTop = 0;
}
/** 位置與可信度；在平面圖上有標示的才給按鈕 */
function placeRow(s) { const [t, c, d] = SURE[s.place.s]; return el('div', { className: 'rw pos' }, el('span', { textContent: '位置' }), el('div', {}, el('p', { textContent: s.place.at }), el('p', { className: 'sure', title: d }, el('i', { style: `background:${c}` }), t), s.place.ev ? el('button', { type: 'button', textContent: '在平面圖上看', onclick: () => { audio.play('click'); app.openPlan?.(s.id); } }) : null)); }
/** 場景人物或物件臨時說話 */
function say(text) { if (app.auto) setAuto(false); stamp++; return voice.say(text); }

/* ---------- 自動導覽：逐點播放，播完換下一個場景 ---------- */
function setAuto(on) { app.auto = on; const b = $('#bPlay'); b.querySelector('.ic').textContent = on ? '❚❚' : '▶'; b.querySelector('.tx').textContent = on ? '暫停導覽' : '自動導覽'; }
let run = 0;
async function autoTour() {
  const my = ++run; setAuto(true); let i = Math.max(0, app.cur);
  while (app.auto && my === run) {
    const ok = await showStop(i); if (!app.auto || my !== run) return; if (!ok) { setAuto(false); return; }
    await new Promise(r => setTimeout(r, 1100)); if (!app.auto || my !== run) return;
    if (++i >= app.stops.length) { const k = SCENES.findIndex(s => s.id === app.scene) + 1; if (k >= SCENES.length) { setAuto(false); return; } await go(SCENES[k].id, -1, true); await new Promise(r => setTimeout(r, 900)); i = 0; }
  }
}
function stopTour() { run++; setAuto(false); stamp++; voice.stop(); }

/* ---------- 介面事件 ---------- */
SCENES.forEach(s => $('#nav').append(el('button', { type: 'button', textContent: s.title, 'data-id': s.id, onclick: () => { audio.play('click'); go(s.id); } })));
$('#menuBtn').onclick = () => { if (innerWidth > 860) return go(SCENES[0].id); const o = $('#nav').classList.toggle('open'); $('#menuBtn').setAttribute('aria-expanded', o); };
const shutStops = v => { $('#stops').classList.toggle('shut', v); $('#stopsBtn').setAttribute('aria-expanded', !$('#stops').classList.contains('shut')); }; $('#stopsBtn').onclick = () => shutStops(); if (innerWidth <= 860) shutStops(true);
$('#bPlay').onclick = () => app.auto ? stopTour() : autoTour();
const step = d => { const a = app.auto, i = Math.min(app.stops.length - 1, Math.max(0, app.cur + d)); audio.play('click'); if (a) { run++; app.cur = i; autoTour(); } else showStop(i); }; $('#bPrev').onclick = () => step(-1); $('#bNext').onclick = () => step(1);
$('#bHome').onclick = () => { audio.play('click'); if (app.auto) stopTour(); app.inst?.release?.(); home(); };
$('#bWalk').onclick = () => { audio.play('click'); if (app.auto) stopTour(); app.inst?.release?.(); engine.setWalk(!engine.walk, engine.walk ? null : app.def.walk); if (engine.walk) toast(engine.mobile ? '<b>步行模式</b>左下搖桿移動，拖曳畫面轉頭' : '<b>步行模式</b>WASD 或方向鍵移動，拖曳畫面轉頭'); };
engine.onWalk = on => { $('#bWalk').setAttribute('aria-pressed', on); $('#joy').hidden = !(on && engine.mobile); };
engine.onHover = (t, e) => { const d = $('#tip'); d.hidden = !t; if (t) { d.textContent = t; d.style.left = Math.min(innerWidth - 180, e.clientX) + 'px'; d.style.top = e.clientY + 'px'; } };
const joy = $('#joy'), knob = joy.firstElementChild; const jm = e => { const b = joy.getBoundingClientRect(); let x = (e.clientX - b.left) / b.width * 2 - 1, y = (e.clientY - b.top) / b.height * 2 - 1; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } engine.joy = [x, y]; knob.style.transform = `translate(${x * 38}px,${y * 38}px)`; }; joy.onpointerdown = e => { joy.setPointerCapture(e.pointerId); jm(e); }; joy.onpointermove = e => { if (e.buttons || e.pressure) jm(e); }; joy.onpointerup = joy.onpointercancel = () => { engine.joy = [0, 0]; knob.style.transform = ''; };
voice.onsub = t => { $('#sub').textContent = t; audio.duck(!!t); };
progress.on = n => { audio.play('badge'); toast(`<b>獲得徽章：${BADGES[n][0]}</b>${BADGES[n][1]}（${progress.count}/10）`); };
const sfx = () => $('#bSfx').classList.toggle('off', !audio.on); sfx(); $('#bSfx').onclick = async () => { await audio.toggle(); sfx(); };
$('#bVoice').onclick = () => {
  const sel = el('select', { onchange: () => { voice.choose(sel.value); st(); } }, voice.options.map(v => el('option', { value: v.name, textContent: `${/TW/i.test(v.lang) ? '台灣｜' : ''}${v.name}（${v.lang}）`, selected: v === voice.v }))), info = el('p'), st = () => info.textContent = voice.taiwanese ? '目前使用台灣華語語音。' : voice.v ? '目前選的不是台灣語音。' : '這台裝置沒有台灣華語語音，導覽會改用字幕播放。Windows 可在「設定 → 時間與語言 → 語音」新增「中文（台灣）」；也可以改用 Microsoft Edge，它內建台灣語音。'; st();
  const r = el('input', { type: 'range', min: .7, max: 1.4, step: .1, value: voice.rate, ariaLabel: '語速', oninput: () => { voice.setRate(+r.value); ro.textContent = r.value + ' 倍'; } }), ro = el('span', { textContent: voice.rate + ' 倍' }), mu = el('input', { type: 'checkbox', checked: voice.muted, onchange: () => voice.setMuted(mu.checked) });
  modal('語音導覽設定', info, el('h3', { textContent: '語音' }), sel, el('h3', {}, '語速　', ro), r, el('p', {}, el('label', {}, mu, ' 靜音，只看字幕')), el('button', { className: 'act', type: 'button', textContent: '試聽', onclick: () => { stopTour(); voice.say('歡迎來到屏東糖廠，我們一起尋找甜甜的秘密。'); } }));
};
$('#bHelp').onclick = () => modal('操作說明', el('div', { html: `<h3>看</h3><p>滑鼠拖曳旋轉、滾輪縮放、右鍵平移。手機單指旋轉、雙指縮放與平移。迷路時按「回到全景」。</p><h3>飛</h3><p>「糖廠全景」可以看開場飛行、切換清晨到夜晚，還能把眼前的畫面拍成明信片，連同視角一起分享給朋友。</p><h3>聽</h3><p>「自動導覽」會依序走完全部場景。也可以點左邊清單或場景裡的編號牌，只聽一個地方。</p><h3>動手</h3><p>右邊導覽卡的深色操作台可以開動機器。場景裡的人物、火車、文物也能直接點。</p><h3>步行</h3><p><kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> 或方向鍵移動；手機用左下搖桿。</p><h3>快速鍵</h3><p><kbd>空白鍵</kbd> 播放或暫停導覽，<kbd>N</kbd> 下一個，<kbd>P</kbd> 上一個，<kbd>H</kbd> 回到全景。</p><h3>關於內容</h3><p>文史內容與照片來自屏東縣復興國小「甜甜秘密小隊」2019 年專題網站。3D 模型依照片、平面圖與尺寸記錄重建，沒有記錄的細部為示意。</p><h3>版權標示</h3><p><b>© David Kao</b></p><p>整個網站（第三方函式庫除外）採用 <a href="https://creativecommons.org/licenses/by-nc-nd/4.0/deed.zh-hant" target="_blank" rel="license noopener">姓名標示─非商業性─禁止改作（CC BY-NC-ND 4.0）</a> 國際授權條款。</p><p>本授權條款允許使用者重製、散布、傳輸著作，但不得為商業目的之使用，亦不得修改該著作。使用時必須按照著作人指定的方式表彰其姓名。</p><p>標示姓名時請寫「David Kao」。第三方函式庫各依原本的授權。</p>` }), el('button', { className: 'act', type: 'button', textContent: '清除我的徽章與作答紀錄', onclick: e => { progress.reset(); e.target.textContent = '已清除'; paintStops(); if (app.scene === 'quiz') go('quiz'); } }));
addEventListener('keydown', e => { if (/INPUT|SELECT|TEXTAREA|BUTTON/.test(e.target.tagName) || $('#dlg').open || !$('#intro').hidden || document.body.classList.contains('planning') || document.body.classList.contains('cine')) return; const f = { Space: () => $('#bPlay').click(), KeyN: () => step(1), KeyP: () => step(-1), KeyH: () => $('#bHome').click() }[e.code]; if (f) { e.preventDefault(); f(); } });

/* ---------- 啟動 ---------- */
const start = async auto => { $('#intro').classList.add('bye'); setTimeout(() => $('#intro').hidden = true, 600); audio.unlock(); if (voice.ok) speechSynthesis.resume(); app.inst?.release?.(); if (auto === 'film') { voice.prime(); if (app.scene !== 'campus') await go('campus'); app.inst.film(); } else if (auto) autoTour(); else if (app.cur < 0 && app.def.type !== 'map' && !$('#intro').classList.contains('mini')) home(); };
$('#goFilm').onclick = () => start('film'); $('#goAuto').onclick = () => start(true); $('#goFree').onclick = () => start(false);
const hashId = () => location.hash.slice(1).split('@')[0], first = hashId(); app.view = readView(location.hash); if (app.view && first === 'campus') $('#intro').classList.add('mini');
await go(SCENES.some(s => s.id === first) ? first : SCENES[0].id);
$('#goFilm').disabled = $('#goAuto').disabled = $('#goFree').disabled = false; const hint = () => $('#introHint').textContent = voice.taiwanese ? '飛越糖廠與自動導覽都有台灣華語語音和字幕，建議開啟喇叭或耳機。' : '這台裝置找不到台灣華語語音，導覽會以字幕播放；可在「語音」設定查看安裝方式。'; hint(); voice.onlist = hint;
addEventListener('hashchange', () => { const id = hashId(); app.view = readView(location.hash); if (id !== app.scene || app.view) go(id); });
if ('serviceWorker' in navigator && (location.protocol === 'https:' || /^(localhost|127\.0\.0\.1)$/.test(location.hostname))) navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(r => setTimeout(() => r.active?.postMessage('photos'), 8000)).catch(() => { });
