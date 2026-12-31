// 德馬牌（DIEMA）內燃機車 113 號：外形、駕駛艙與儀表板
// 依據：113 號的車尾、右側、連結器與駕駛艙近照；車頭正面與左側依網站原有的 113 號照片
// 儀表與把手的用途多數是推測，見 README「資料的限制」
// 座標：車頭（引擎蓋）朝 +z，左側是 +x，軌面高 .23，車架上緣 DECK
import { THREE, box, group, place, at, mat, M, canvasTex, rng, clamp, bake, FONT } from '../core/kit.js';
import { HALF, EMBLEM, AW, AH, R, poly, rr, plate, side, xcyl, zcyl, cyl, rod, pipe, torus, sph, bolt, nm, decal, disc, cut, WING, OVAL, ballLever, drawNo, drawWing, drawLens, headlamp, hungWin, slideWin, swingDoor, knuckle } from './loco-parts.js';

const L = 5.54, FRONT = L / 2, REAR = -L / 2, DECK = 1.07, TAN = '#dc9638', RED = '#c3222e', RUST = '#c57f33';
const HW = .8, HS = 2.17, HOOD = 2.3, HZ0 = -.71, HZ1 = 2.58, CW = 1.07, CZ1 = HZ0, CZ0 = -2.74, EAVE = 3.02, ROOF = 3.18;
const WX = .56, WY = 2.67, SZ = -1.39, DZ = -2.285; // 前後窗、側窗與車門的中心

/* ---------- 貼圖 ---------- */
const SMALL = ['oil', 'watA', 'watB', 'blank', 'watC', 'hour', 'fuel', 'air', 'amp'];
Object.assign(R, { d_no: [0, 0, 320, 150], d_wing: [330, 0, 290, 150], d_name: [630, 0, 360, 150], d_lens: [1000, 0, 220, 220], d_made: [1230, 0, 330, 66], d_crest: [1230, 76, 140, 140], d_warn: [1570, 0, 330, 190], d_yaz: [0, 230, 360, 360], d_tach: [370, 230, 300, 300], d_kmh: [680, 230, 300, 300], d_note: [990, 230, 200, 320], d_check: [1200, 230, 256, 256], d_clover: [1466, 230, 256, 256], d_pedal: [1732, 230, 120, 240] });
SMALL.forEach((k, i) => R['d_' + k] = [i * 210, 610, 200, 200]);
/** 錶面底色與玻璃裡的漬痕；之後以半徑 100 為單位繪製 */
function dialOn(g, k, draw) { const [x, y, w] = R['d_' + k], r = rng(x + y + 3); g.save(); g.translate(x + w / 2, y + w / 2); g.scale(w / 200, w / 200); g.beginPath(); g.arc(0, 0, 100, 0, 7); g.fillStyle = '#24323a'; g.fill(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = g.strokeStyle = '#dfe3dc'; draw(g);
  g.beginPath(); for (let i = 0; i <= 60; i++) { const a = i / 60 * 6.2832, q = 97 - r() * (w < 250 ? 12 : 5); g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } g.arc(0, 0, 101, 6.2832, 0, true); g.fillStyle = '#a8692a'; g.fill(); g.restore(); } // 邊緣剝落的油漆
const RAD = Math.PI / 180;
/** 刻度：A 把數值換成角度（度，逆時針），cx、cy 是弧心 */
function scale(g, A, min, max, minor, every, { r = 90, len = 10, num, size = 20, inset = 26, cx = 0, cy = 0, fmt = v => v } = {}) { const n = Math.round((max - min) / minor); for (let i = 0; i <= n; i++) { const v = min + i * minor, a = A(v) * RAD, c = Math.cos(a), s = -Math.sin(a), big = i % every === 0; g.lineWidth = big ? 3 : 1.4; g.beginPath(); g.moveTo(cx + c * r, cy + s * r); g.lineTo(cx + c * (r - len * (big ? 1 : .6)), cy + s * (r - len * (big ? 1 : .6))); g.stroke(); if (big && num !== false) { g.font = `600 ${size}px Arial`; g.fillText(fmt(v), cx + c * (r - inset), cy + s * (r - inset)); } } }
const txt = (g, s, x, y, z = 12, w = 600) => { g.font = `${w} ${z}px Arial`; g.fillText(s, x, y); }, odo = (g, s, y, z = 17) => { [...s].forEach((c, i) => { const x = (i - (s.length - 1) / 2) * z * .95; g.fillStyle = '#10181c'; g.fillRect(x - z * .42, y - z * .6, z * .84, z * 1.2); g.fillStyle = '#e9ece6'; txt(g, c, x, y, z); }); };
/** 各錶的角度公式，指針與刻度共用 */
const ARC = (min, max) => v => 145 - 110 * (v - min) / (max - min), PY = 52; // 小錶的指針軸心在下方
const ANG = { yaz: v => 225 - 5.4 * v, rpm: v => 225 - 7.4 * v, tach: v => 262 - 13.7 * v, kmh: v => 228 - 6.65 * v, oil: ARC(0, 6), watA: ARC(40, 120), watB: ARC(40, 120), watC: ARC(40, 120), fuel: v => 35 + 60 * v, air: v => 235 - 29 * v, amp: v => 90 - v * 1.6 };
let atlas; const texture = () => atlas ||= (() => {
  const t = canvasTex(AW, AH, g => {
    drawNo(g, R.d_no, '113', TAN); g.fillStyle = TAN; g.fillRect(...R.d_wing); drawWing(g, R.d_wing, TAN); drawLens(g, R.d_lens);
    { const [x, y, w, h] = R.d_name; g.fillStyle = '#f1f2ee'; g.fillRect(x, y, w, h); g.fillStyle = '#26282a'; g.beginPath(); for (const [i, [a, b]] of [[.05, .16], [.5, .1], [.95, .16], [.97, .5], [.95, .84], [.5, .9], [.05, .84], [.03, .5]].entries()) g[i ? 'lineTo' : 'moveTo'](x + a * w, y + b * h); g.fill(); g.fillStyle = '#f4f5f1'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 98px Arial'; g.fillText('DIEMA', x + w / 2, y + h / 2 + 5, w * .84); }
    { const [x, y, w, h] = R.d_made; g.fillStyle = '#b0752f'; g.fillRect(x, y, w, h); g.fillStyle = '#1f2a30'; g.fillRect(x + 7, y + 7, w - 14, h - 14); g.fillStyle = '#c9c6b4'; g.font = '600 36px Arial'; g.fillText('Made in Germany', x + w / 2, y + h / 2 + 2, w * .8); for (const a of [20, w - 20]) { g.beginPath(); g.arc(x + a, y + h / 2, 8, 0, 7); g.fill(); } }
    { const [x, y, w] = R.d_crest; g.fillStyle = TAN; g.fillRect(x, y, w, w); g.strokeStyle = EMBLEM; g.lineWidth = 10; g.beginPath(); g.arc(x + 70, y + 70, 60, 0, 7); g.stroke(); g.lineWidth = 9; for (const i of [-1, 0, 1]) { g.beginPath(); g.moveTo(x + 74 + i * 25, y + 34); g.quadraticCurveTo(x + 74 + i * 25, y + 80, x + 62 + i * 25, y + 104); g.stroke(); g.beginPath(); g.moveTo(x + 61 + i * 25, y + 58); g.lineTo(x + 60 + i * 25, y + 76); g.stroke(); } }
    { const [x, y, w, h] = R.d_warn; g.fillStyle = '#ecebe6'; g.fillRect(x, y, w, h); g.fillStyle = '#c03a35'; g.font = `700 50px ${FONT}`; g.fillText('請勿攀爬', x + 130, y + 60); g.fillText('以策安全', x + 200, y + 128); }
    dialOn(g, 'yaz', g => { scale(g, ANG.yaz, 0, 45, 1, 5, { r: 94, len: 7, size: 14, inset: 16 }); scale(g, ANG.rpm, 0, 30, 1, 5, { r: 45, len: 4, size: 12, inset: -10 }); txt(g, 'rpm', -22, 34, 8); txt(g, '×100', -22, 42, 6); txt(g, 'km/h', 48, 40, 8); txt(g, 'km', 0, 47, 12); odo(g, '025019', 63, 13); txt(g, 'YAZAKI   METER', 0, 80, 9); });
    dialOn(g, 'tach', g => { scale(g, ANG.tach, 2, 20, 1, 40, { r: 90, len: 8, num: false }); for (const v of [2, 5, 10, 15, 20]) { const a = ANG.tach(v) * RAD; txt(g, v, Math.cos(a) * 66, -Math.sin(a) * 66, 21); } txt(g, '12', -6, -32, 11); txt(g, 'U/min', 6, 52, 13); txt(g, '×100', 6, 66, 11); g.lineWidth = 2; g.strokeStyle = '#3fae8e'; g.beginPath(); const a = ANG.tach(6.5) * RAD; g.moveTo(Math.cos(a) * 88, -Math.sin(a) * 88); g.lineTo(Math.cos(a) * 50, -Math.sin(a) * 50); g.stroke(); });
    dialOn(g, 'kmh', g => { scale(g, ANG.kmh, 0, 40, 2, 5, { r: 90, len: 12, size: 19, inset: 28 }); odo(g, '18107', -28, 15); txt(g, 'KM', 0, 55, 17); txt(g, 'VDO', 0, 78, 11); });
    const small = (k, min, max, minor, every, label, o) => dialOn(g, k, g => { scale(g, ANG[k], min, max, minor, every, { r: 112, len: 12, size: 19, inset: 27, cy: PY, ...o }); txt(g, label, 14, 28, 17); });
    small('oil', 0, 6, .5, 2, 'kg/cm²', { size: 17 }); small('watA', 40, 120, 10, 4, '°C'); small('watB', 40, 120, 10, 4, 'TEMP'); small('watC', 40, 120, 10, 4, '°C');
    dialOn(g, 'blank', g => { const q = g.createLinearGradient(-80, -80, 80, 80); q.addColorStop(0, '#6f8a8c'); q.addColorStop(.5, '#aebfbd'); q.addColorStop(1, '#5d7779'); g.fillStyle = q; g.beginPath(); g.arc(0, 0, 98, 0, 7); g.fill(); g.strokeStyle = 'rgba(90,60,30,.5)'; g.lineWidth = 1.6; for (const y of [-28, -20, 34, 41]) { g.beginPath(); g.moveTo(-75, y); g.quadraticCurveTo(0, y + 12, 72, y - 6); g.stroke(); } });
    dialOn(g, 'hour', g => { for (const [s, x, y] of [['60', 0, -74], ['15', 74, 4], ['30', 0, 78], ['45', -74, 4]]) txt(g, s, x, y, 21); odo(g, '14195', -38, 20); g.lineWidth = 6; for (let i = 0; i < 3; i++) { const a = i * 1.047 + .5; g.beginPath(); g.moveTo(Math.cos(a) * 16, 10 + Math.sin(a) * 16); g.lineTo(-Math.cos(a) * 16, 10 - Math.sin(a) * 16); g.stroke(); } txt(g, 'h', 0, 46, 20); });
    dialOn(g, 'fuel', g => { g.beginPath(); g.moveTo(-28, -76); g.quadraticCurveTo(-98, 0, -20, 74); g.quadraticCurveTo(-62, 0, -28, -76); g.fill(); g.lineWidth = 4; g.strokeRect(2, -58, 32, 34); g.strokeRect(9, -68, 12, 10); });
    dialOn(g, 'air', g => { scale(g, ANG.air, 0, 10, 1, 2, { r: 88, len: 13, size: 22, inset: 27 }); txt(g, 'kp/cm²', 0, 60, 15); }); dialOn(g, 'amp', g => { scale(g, ANG.amp, -30, 30, 10, 3, { r: 84, len: 12, size: 21, inset: 26, cy: 20 }); txt(g, 'AMPERES', 0, 32, 16); });
    { // 安全注意事項：上半部被車燈擋住，只寫照片裡讀得到的字
      const [x, y, w, h] = R.d_note; g.fillStyle = '#d9d8cc'; g.fillRect(x, y, w, h); g.strokeStyle = '#26282a'; g.lineWidth = 3; g.strokeRect(x + 9, y + 9, w - 18, h - 18); g.fillStyle = '#26282a'; g.font = `700 21px ${FONT}`; g.textAlign = 'center'; ['安全注意事項', '作日常檢查。', '油現象。', '用良好。', '作及行車。', '謹防火災。'].forEach((s, i) => { const X = x + w - 28 - i * 29; [...s].forEach((c, j) => g.fillText(c, X, y + h - 34 - (s.length - 1 - j) * 25)); g.globalAlpha = .3; for (let j = 0; j < 5; j++) g.fillRect(X - 7, y + 26 + j * 25, 14, 12); g.globalAlpha = 1; }); for (const a of [18, w - 18]) for (const b of [18, h - 18]) { g.beginPath(); g.arc(x + a, y + b, 8, 0, 7); g.fill(); } }
    { const [x, y, w] = R.d_check, r = rng(5); g.fillStyle = '#27343b'; g.fillRect(x, y, w, w); g.save(); g.beginPath(); g.rect(x, y, w, w); g.clip(); g.fillStyle = '#50626a'; for (let i = -1; i < 9; i++) for (let j = -1; j < 9; j++) if ((i + j) % 2 === 0) { const a = x + i * 32, b = y + j * 32; g.beginPath(); g.moveTo(a + 32, b); g.lineTo(a + 64, b + 32); g.lineTo(a + 32, b + 64); g.lineTo(a, b + 32); g.globalAlpha = .3 + r() * .3; g.fill(); } g.globalAlpha = 1; for (let i = 0; i < 12; i++) { g.fillStyle = ['#a8692a', '#3b8d8d', '#c9cfcb'][i % 3]; g.beginPath(); g.arc(x + r() * w, y + r() * w, 1 + r() * 4, 0, 7); g.fill(); } g.restore(); }
    { const [x, y, w] = R.d_clover; g.fillStyle = '#222b31'; g.fillRect(x, y, w, w); g.fillStyle = '#2f3b42'; for (let i = 0; i < w; i += 6) g.fillRect(x, y + i, w, 2); g.fillStyle = '#5b6b72'; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const a = x + 36 + i * 60, b = y + 44 + j * 80; for (const [p, q] of [[-6, -6], [6, -6], [-6, 6], [6, 6]]) { g.beginPath(); g.arc(a + p, b + q, 6, 0, 7); g.fill(); } } }
    { const [x, y, w, h] = R.d_pedal; g.fillStyle = '#b5793a'; g.fillRect(x, y, w, h); for (let i = 0; i < 24; i++) { g.fillStyle = i % 2 ? '#8d5a28' : '#c98d4a'; g.fillRect(x + 8, y + i * 10, w - 16, 6); } g.fillStyle = '#a56c31'; g.fillRect(x + 12, y + 96, w - 24, 40); g.strokeStyle = '#7c4e22'; g.lineWidth = 3; g.strokeRect(x + 14, y + 98, w - 28, 36); g.fillStyle = '#75481e'; g.font = '800 28px Arial'; g.fillText('FESTO', x + w / 2, y + 117); }
  });
  t.anisotropy = 8; const m = new THREE.MeshStandardMaterial({ map: t, roughness: .5, metalness: .05 }); m.userData.shared = true; return m;
})();
/** 有鏽斑的漆面 */
const paint = {}; const speck = (k, base, dots, n, rough) => paint[k] ||= (() => { const m = new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, g => { const r = rng(n); g.fillStyle = base; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 26; i++) { const x = r() * 256, y = r() * 256, q = 20 + r() * 45, c = dots[i % dots.length]; for (const a of [-256, 0, 256]) for (const b of [-256, 0, 256]) { const e = g.createRadialGradient(x + a, y + b, 1, x + a, y + b, q); e.addColorStop(0, `rgba(${c},.13)`); e.addColorStop(1, `rgba(${c},0)`); g.fillStyle = e; g.fillRect(x + a - q, y + b - q, q * 2, q * 2); } } for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${dots[i % dots.length]},${.12 + r() * .3})`; const q = .5 + r() * 1.3; g.fillRect(r() * 256, r() * 256, q, q); } }, { repeat: true }), roughness: rough }); m.userData = { scale: 1, shared: true }; return m; })();
const inner = () => speck('o', '#d08226', ['96,48,14', '120,58,20', '232,150,48'], 2600, .48), brown = () => speck('b', '#8d6146', ['70,60,62', '66,44,34', '168,108,62'], 2200, .55);

/* ---------- 車身 ---------- */
function shell(g, A) {
  const B = mat(TAN, { rough: .5 }), Bd = mat('#b9792a', { rough: .6 }), Rd = mat(RED, { rough: .42 }), K = M.black, IN = inner(), RB = mat('#17191b', { rough: .6 }), CE = mat('#b4c8be', { pattern: 'plaster', scale: 1.4, rough: .8 }), lens = mat('#c41f2c', { rough: .25 }), DK = mat('#8b2230', { rough: .7 });

  /* 車架：紅色踏板、端梁、側架 */
  g.add(box(2.2, .05, L - .06, DK, 0, DECK - .025, 0), box(1.2, .16, L - .2, K, 0, .92, 0));
  for (const s of [-1, 1]) {
    const X = s * 1.09, X0 = s > 0 ? .7 : -.74; g.add(box(.05, .1, L - .04, Rd, X, DECK - .05, 0));
    const f = poly([[-2.72, 1], [2.72, 1], [2.72, .4], [1.6, .4], [1.55, .46], [-1.6, .46], [-1.65, .4], [-2.72, .4]]); g.add(side(f, [rr(1.66, .68, .13, .08, .035), rr(-.63, .68, .13, .08, .035)], .04, Rd, X0), box(.006, .012, .14, K, s * .742, .78, -.5));
    for (const z of [.62, -.55, -1.9]) g.add(box(.3, .3, .05, Rd, s * .9, .88, z)); // 支撐踏板的三角撐
    // 風缸：掛在車身外的紅色圓筒
    const c = new THREE.Mesh(new THREE.CapsuleGeometry(.2, .66, 7, 24), Rd); c.castShadow = c.receiveShadow = true; g.add(place(c, s * .92, .74, .67, HALF)); for (const z of [.36, .98]) g.add(place(torus(.203, .011, Rd, 0, 0, 0, 6.2832, 26), s * .92, .74, z), box(.05, .1, .035, Rd, s * .92, .98, z), xcyl(.014, .08, Rd, s * .92, 1.0, z, 8)); g.add(pipe([[s * .92, .76, .14], [s * .95, .82, .08], [s * .78, .94, .0]], .014, Rd, 7), cyl(.018, .018, .06, Rd, s * .92, .52, .67, 8));
    // 前方踏板：三個圓孔的紅鐵盒與兩階
    g.add(side(poly([[2.1, .73], [2.7, .73], [2.7, 1.0], [2.1, 1.0]]), [2.22, 2.4, 2.58].map(z => rr(z, .865, .085, .085, .042)), .02, Rd, s > 0 ? 1.03 : -1.05), box(.3, .02, .6, Rd, s * .9, .73, 2.4), box(.01, .25, .56, mat('#1a0a0c', { rough: .9 }), s * .99, .865, 2.4), box(.3, .27, .02, Rd, s * .9, .865, 2.11), box(.26, .025, .4, M.iron, s * .93, .56, 2.5), box(.3, .02, .52, Rd, s * .92, .33, 2.46), box(.02, .34, .52, Rd, s * .77, .5, 2.46), pipe([[s * .8, 1.0, 1.95], [s * .84, .82, 1.93], [s * .84, .6, 1.95], [s * .8, .48, 2.1]], .02, K, 8));
    // 車門下的黑色爬梯
    for (const z of [-2.14, -2.66]) g.add(box(.06, .62, .05, K, s * 1.06, .7, z)); for (const y of [.8, .42]) g.add(box(.1, .035, .5, K, s * 1.05, y, -2.4), box(.12, .008, .5, M.iron, s * 1.05, y + .02, -2.4)); g.add(xcyl(.13, .05, Rd, s * .77, .5, -1.86, 24), xcyl(.04, .06, K, s * .78, .5, -1.86, 12), box(.28, .02, .3, Rd, s * .93, .33, -2.55));
  }
  for (const d of [1, -1]) {
    const z = d * FRONT; g.add(plate(poly([[-1.115, DECK], [1.115, DECK], [1.115, .36], [1.0, .27], [-1.0, .27], [-1.115, .36]]), [], .035, Rd, 0, 0, d > 0 ? FRONT - .035 : REAR)); for (const s of [-1, 1]) g.add(plate(poly([[0, DECK], [.16, DECK], [.05, .4], [0, .37]]), [], .03, Rd, s * 1.1 + (d > 0 ? .015 : -.015), 0, z - d * .02, d > 0 ? HALF : -HALF));
    // 緩衝箱：一層一層的半圓形鐵板，前面夾著兩片直板
    const q = new THREE.Group(), half = r => { const s = poly([[-r, 0], [r, 0]]); s.absarc(0, .03, r, 0, Math.PI); return s; }; for (let i = 0; i < 6; i++) { const p = plate(half(.29), [], i > 4 ? .045 : .024, K); q.add(place(p, 0, .47 + i * .092, 0, HALF)); } q.add(box(.64, .54, .035, K, 0, .7, .015), box(.2, .5, .2, K, 0, .69, .1)); for (const s of [-1, 1]) q.add(box(.13, .5, .03, K, s * .12, .69, .325, s * .42)); q.add(cyl(.045, .05, .025, K, 0, .945, .2, 14), at(torus(.045, .009, K), 0, .995, .2), box(.17, .2, .24, K, 0, .72, .42)); place(q, 0, 0, z, 0, d > 0 ? 0 : Math.PI); g.add(q); knuckle(g, z + d * .58, d);
    for (const s of [-1, 1]) g.add(plate(rr(0, 0, .15, .2, .03, THREE.Shape), [rr(0, .02, .07, .07, .034)], .035, K, s * .86 - .017, .72, z + d * .08, HALF), box(.18, .035, .17, K, s * .86, .61, z + d * .085), box(.13, .22, .015, K, s * .86, .71, z + d * .006)); // 有圓孔的繫車座
  }

  /* 引擎蓋：上緣兩側與前緣都是斜面 */
  const sl = .2, zs = HZ1 - .16, hood = () => poly([[-HW, DECK], [HW, DECK], [HW, HS], [HW - sl, HOOD], [-HW + sl, HOOD], [-HW, HS]]); g.add(plate(hood(), [], zs - HZ0, B, 0, 0, HZ0), plate(poly([[-HW, DECK], [HW, DECK], [HW, HS], [-HW, HS]]), [], HZ1 - zs, B, 0, 0, zs));
  { const a = [-HW, HS, HZ1], b = [HW, HS, HZ1], c = [HW - sl, HOOD, zs], d = [-HW + sl, HOOD, zs], e = [HW, HS, zs], f = [-HW, HS, zs], G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute([a, b, c, a, c, d, b, e, c, a, d, f].flat(), 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(24).fill(0), 2)); G.computeVertexNormals(); const m = new THREE.Mesh(G, B); m.castShadow = m.receiveShadow = true; g.add(m); }
  const nameAng = -Math.atan2(HZ1 - zs, HOOD - HS); { const o = decal(A, 'd_name', .34, .14, 0, (HS + HOOD) / 2 + .004, (HZ1 + zs) / 2 + .003); o.rotation.x = nameAng; g.add(o); }
  for (const s of [-1, 1]) {
    const X = s * HW; for (const [y, h] of [[2.112, .026], [2.045, .05]]) g.add(box(.006, h, HZ1 - HZ0, K, X + s * .001, y, (HZ0 + HZ1) / 2)); g.add(box(.006, .008, HZ1 - HZ0, Bd, X, 2.165, (HZ0 + HZ1) / 2));
    for (const [z, w] of [[2.117, .67], [1.39, .72], [.555, .72], [-.18, .7]]) { g.add(box(.022, .7, w, B, X + s * .006, 1.59, z), box(.004, .72, w + .02, Bd, X + s * .001, 1.59, z)); for (const e of [-1, 1]) for (let i = 0; i < 9; i++) { const y = 1.36 + i * .058; g.add(place(box(.034, .008, .235, B), X + s * .026, y, z + e * .155, 0, 0, s * -.62), box(.004, .016, .225, Bd, X + s * .018, y - .016, z + e * .155)); } } // 四片側門，每片兩排百葉
    for (const z of [2.47, 1.015, .93, -.54]) for (const y of [1.8, 1.38]) g.add(cyl(.013, .013, .13, B, X + s * .024, y, z, 8), box(.012, .1, .05, B, X + s * .016, y, z)); // 鉸鏈
    for (const z of [1.76, .185]) g.add(box(.03, .74, .018, B, X + s * .016, 1.59, z), sph(.022, B, X + s * .03, 1.965, z, 10), sph(.018, B, X + s * .03, 1.215, z, 10), xcyl(.018, .04, B, X + s * .035, 1.6, z - .06, 10), place(box(.018, .09, .022, B), X + s * .055, 1.6, z - .06, .9)); // 門扣與把手
    // 黑色扶手：引擎蓋上緣一支、前角一支彎管
    g.add(pipe([[s * .7, 2.225, 2.32], [s * .71, 2.3, 2.3], [s * .71, 2.3, -.3], [s * .7, 2.225, -.32]], .015, K, 8), rod([s * .7, 2.22, 1.02], [s * .71, 2.3, 1.02], .012, K, 6), pipe([[s * .76, 2.13, 2.56], [s * .84, 2.15, 2.68], [s * .87, 2.1, 2.71], [s * .87, 1.72, 2.71], [s * .85, 1.5, 2.66], [s * .87, 1.3, 2.7], [s * .92, DECK, 2.72]], .015, K, 8));
    // 引擎蓋旁、駕駛室正面的黑色蓋板
    g.add(plate(rr(s * .938, 1.6, .2, .62, .02, THREE.Shape), [], .03, K, 0, 0, CZ1));
    g.add(zcyl(.058, .012, Bd, s * .73, 1.56, HZ1 + .006, 20), zcyl(.045, .016, B, s * .73, 1.56, HZ1 + .008, 20), zcyl(.055, .02, lens, s * .73, 1.2, HZ1 + .01, 20)); for (const y of [1.12, 1.9]) g.add(bolt(s * .74, y, HZ1 + .004, Bd));
  }
  // 散熱柵：黑底，一條一條略為彎曲的橘邊葉片
  g.add(box(1.33, .94, .012, mat('#0f1011', { rough: .95 }), 0, 1.62, HZ1 + .004)); for (const s of [-1, 1]) g.add(box(.03, .97, .05, K, s * .665, 1.62, HZ1 + .025)); for (const y of [1.14, 2.1]) g.add(box(1.36, .03, .05, K, 0, y, HZ1 + .025)); { const r = rng(4); for (let i = 0; i < 15; i++) { const y = 1.19 + i * .06, k = (r() - .5) * .016; for (const s of [-1, 1]) g.add(place(box(.655, .042, .006, K), s * .326, y + k / 2, HZ1 + .024, -.6, 0, s * k), place(box(.655, .009, .01, B), s * .326, y + .02 + k / 2, HZ1 + .036, 0, 0, s * k)); } }
  // 三顆頭燈：上面一顆、下面兩顆
  for (const [x, y] of [[0, 2.62], [-.105, 2.45], [.105, 2.45]]) headlamp(g, A, B, 'd_lens', x, y, 2.24, .09, 1); g.add(box(.05, .34, .035, B, 0, 2.45, 2.17), box(.26, .025, .06, B, 0, 2.345, 2.19), box(.16, .02, .14, B, 0, HOOD + .01, 2.19));
  // 引擎蓋上：架高的蓋板、黑色圓帽、圓形檢修蓋
  g.add(box(.86, .035, 1.0, B, 0, HOOD + .035, 1.45), plate(poly([[-.5, 0], [.5, 0], [.43, .035], [-.43, .035]]), [], 1.1, B, 0, HOOD + .05, .9), cyl(.06, .07, .07, B, .16, HOOD + .03, .67, 20), cyl(.115, .125, .025, K, .16, HOOD + .075, .67, 26), cyl(.05, .115, .035, K, .16, HOOD + .105, .67, 26), cyl(.125, .125, .004, K, .3, HOOD + .003, -.36, 26), cyl(.098, .1, .012, Bd, .3, HOOD + .006, -.36, 26), box(.05, .02, .035, RUST2(), .58, HOOD + .01, -.2));
  // 排氣管：貼著駕駛室正面，立在兩扇前窗中間
  g.add(cyl(.062, .062, .84, K, 0, 2.7, CZ1 + .1, 22), cyl(.052, .052, .006, mat('#050505'), 0, 3.121, CZ1 + .1, 18), cyl(.085, .09, .03, K, 0, HOOD + .015, CZ1 + .1, 22), box(.18, .03, .09, K, 0, 2.95, CZ1 + .05)); const stack = new THREE.Object3D(); stack.position.set(0, 3.16, CZ1 + .1); g.add(stack); g.stack = stack;

  /* 駕駛室：車頂兩側是斜角，前後各兩扇上掀窗 */
  const end = () => poly([[-CW, DECK], [CW, DECK], [CW, EAVE], [CW - .21, ROOF - .02], [-CW + .21, ROOF - .02], [-CW, EAVE]]), win = () => [-1, 1].map(s => rr(s * WX, WY, .76, .6, .012));
  g.add(plate(end(), win(), .02, B, 0, 0, CZ1 - .02), plate(end(), win(), .018, IN, 0, 0, CZ1 - .039), plate(end(), win(), .02, B, 0, 0, CZ0), plate(end(), win(), .018, IN, 0, 0, CZ0 + .021)); for (const [y, h] of [[2.112, .026], [2.045, .05]]) g.add(box(CW * 2, h, .005, K, 0, y, CZ0 - .001));
  const wall = () => poly([[CZ0, DECK], [CZ1, DECK], [CZ1, EAVE], [CZ0, EAVE]]), holes = () => [rr(SZ, 2.64, .94, .62, .1), rr(DZ, 2.035, .57, 1.88, .02)];
  for (const s of [-1, 1]) {
    const X = s * CW, o = d => s > 0 ? CW - d : -CW, ry = s * HALF; g.add(side(wall(), holes(), .02, B, o(.02)), side(wall(), holes(), .018, IN, s > 0 ? CW - .039 : -CW + .021));
    for (const [y, h] of [[2.112, .026], [2.045, .05]]) for (const [a, b] of [[CZ1, -2.0], [-2.57, CZ0]]) g.add(box(.005, h, a - b, K, X + s * .001, y, (a + b) / 2));
    // 橡膠框推拉窗：左窗是霧面，右窗是透明、推開一半
    g.add(side(rr(SZ, 2.64, .98, .66, .12, THREE.Shape), [rr(SZ, 2.64, .87, .55, .075)], .07, RB, s > 0 ? CW - .055 : -CW - .015)); const fog = mat('#dce7ec', { rough: .7, opacity: .8 }), clear = M.glass; const pane = (z, w, k, m) => { const p = box(.006, .56, w, m, s * (CW - .012 - k), 2.64, z); p.castShadow = false; return p; }, opt = { x: s * (CW - .02), y: 2.64, z: SZ, w: .87, h: .58 };
    if (s > 0) { g.add(pane(-1.62, .46, 0, fog)); slideWin(g, [pane(0, .5, .016, fog), box(.012, .56, .035, mat('#9aa7a8', { rough: .5 }), s * (CW - .028), 2.64, -.24)], { ...opt, z0: -1.17, z1: -1.57, v: 0 }); } else { g.add(pane(-1.2, .5, 0, clear)); slideWin(g, [pane(0, .5, .016, clear), box(.018, .56, .025, RB, s * (CW - .03), 2.64, -.235), box(.012, .12, .03, RB, s * (CW - .042), 2.62, -.2)], { ...opt, z0: -1.585, z1: -1.22, v: .86 }); }
    // 車門兩側的黑色扶手，端部有兩顆螺栓的底座
    for (const [z, a, b] of [[-1.955, 1.44, 2.4], [-2.625, 1.44, 2.4]]) { g.add(pipe([[X, b, z], [X + s * .07, b, z], [X + s * .07, a, z], [X, a, z]], .017, K, 9)); for (const y of [a, b]) g.add(box(.014, .13, .04, B, X + s * .006, y + .03, z)); }
    g.add(decal(A, 'd_no', .345, .165, X + s * .012, 1.86, -1.37, ry), box(.01, .165, .345, mat(EMBLEM, { rough: .4 }), X + s * .005, 1.86, -1.37), cut(A, 'd_wing', WING, .3, .155, X + s * .008, 1.575, -1.37, ry), cut(A, 'd_crest', OVAL, .11, .11, X + s * .008, 1.395, -1.37, ry), box(.62 * .02, .02, .6, Bd, X - s * .02, DECK + .012, DZ));
    // 後牆外的黑色蓋板與紅色反光鏡
    g.add(plate(rr(s * .87, 1.63, .27, .62, .025, THREE.Shape), [], .035, K, 0, 0, CZ0 - .035), plate(rr(s * .87, 1.63, .22, .57, .02, THREE.Shape), [], .012, RB, 0, 0, CZ0 - .046), zcyl(.082, .02, lens, s * .87, 1.16, CZ0 - .01, 24), zcyl(.055, .02, lens, s * .87, 1.16, CZ0 - .022, 20, .078), zcyl(.04, .04, lens, s * 1.005, 2.925, CZ0 - .014, 18)); 
  }
  /* 車門：左門關著，右門往內推開、靠在後牆上 */
  const door = (o, s) => { const h = [rr(0, 2.64, .42, .62, .09)]; o.add(plate(rr(0, 2.035, .55, 1.86, .01, THREE.Shape), h, .018, B, 0, 0, 0), plate(rr(0, 2.035, .55, 1.86, .01, THREE.Shape), [rr(0, 2.64, .42, .62, .09)], .012, IN, 0, 0, -.013), plate(rr(0, 2.64, .46, .66, .11, THREE.Shape), [rr(0, 2.64, .38, .58, .07)], .045, RB, 0, 0, -.019), box(.55, .026, .004, K, 0, 2.112, .019), box(.55, .05, .004, K, 0, 2.045, .019), decal(A, 'd_warn', .33, .19, 0, 1.93, .0225)); const gl = box(.4, .6, .006, M.glass, 0, 2.64, .004); gl.castShadow = false; o.add(gl, box(.05, .03, .05, B, s * -.2, 1.84, .03), place(box(.02, .1, .02, B), s * -.2, 1.8, .06), box(.04, .09, .03, B, s * -.2, 1.82, -.025)); return o; };
  for (const s of [1, -1]) swingDoor(g, door(group(), s), { s, x: CW - .05, y: 2.03, z: DZ, w: .55, h: 1.86, back: CZ0 + .075, v: s > 0 ? 0 : 1 });

  /* 車頂 */
  const rf = poly([[-CW - .035, EAVE - .03], [-CW + .2, ROOF], [CW - .2, ROOF], [CW + .035, EAVE - .03], [CW + .03, EAVE - .055], [CW - .206, ROOF - .025], [-CW + .206, ROOF - .025], [-CW - .03, EAVE - .055]]);
  g.add(plate(rf, [], 2.16, B, 0, 0, CZ0 - .06), box(1.72, .012, 1.95, CE, 0, ROOF - .05, (CZ0 + CZ1) / 2)); for (const s of [-1, 1]) g.add(place(box(.29, .012, 1.95, IN), s * .955, EAVE + .042, (CZ0 + CZ1) / 2, 0, 0, s * -.65));
  // 紅色警示燈的護籠、朝後的喇叭與護圈
  const bz = -1.43; for (let i = 0; i < 6; i++) { const a = i * 1.047; g.add(pipe([[Math.cos(a) * .12, ROOF, bz + Math.sin(a) * .12], [Math.cos(a) * .11, ROOF + .12, bz + Math.sin(a) * .11], [Math.cos(a) * .04, ROOF + .15, bz + Math.sin(a) * .04]], .006, Rd, 5)); } for (const [y, r] of [[.06, .117], [.15, .04]]) { const t = torus(r, .006, Rd, 0, ROOF + y, bz); t.rotation.x = HALF; g.add(t); } g.add(cyl(.085, .09, .03, Rd, 0, ROOF + .015, bz, 20));
  g.add(zcyl(.075, .11, B, 0, ROOF + .09, CZ0 + .05, 24, .028), place(torus(.075, .007, B), 0, ROOF + .09, CZ0 - .005), zcyl(.022, .22, B, 0, ROOF + .09, CZ0 + .2, 12), zcyl(.04, .05, B, 0, ROOF + .09, CZ0 + .32, 14), box(.03, .08, .05, B, 0, ROOF + .04, CZ0 + .25)); for (const z of [CZ0 + .02, CZ0 + .4]) g.add(pipe([[-.13, ROOF, z], [-.13, ROOF + .13, z], [-.08, ROOF + .2, z], [.08, ROOF + .2, z], [.13, ROOF + .13, z], [.13, ROOF, z]], .008, Bd, 6)); for (const [x, y] of [[-.13, .12], [.13, .12], [0, .2]]) g.add(rod([x, ROOF + y, CZ0 + .02], [x, ROOF + y, CZ0 + .4], .007, Bd, 6));
  // 車尾三顆燈：上面兩顆、下面一顆；中間掛著 DIEMA 銘牌
  for (const [x, y] of [[-.1, 3.08], [.1, 3.08], [0, 2.87]]) headlamp(g, A, Bd, 'd_lens', x, y, CZ0 - .13, .087, -1); g.add(box(.2, .02, .1, Bd, 0, 2.98, CZ0 - .05), box(.06, .22, .03, Bd, 0, 2.92, CZ0 - .02), zcyl(.045, .03, Bd, .03, 2.66, CZ0 - .02, 16), zcyl(.012, .06, Bd, .03, 2.66, CZ0 - .04, 8), box(.35, .145, .012, mat('#e8e9e4', { rough: .5 }), 0, 2.24, CZ0 - .007), decal(A, 'd_name', .34, .14, 0, 2.24, CZ0 - .0145, Math.PI));
  /* 上掀窗：上緣鉸鏈，兩側撐桿有旋鈕 */
  for (const d of [1, -1]) for (const s of [-1, 1]) {
    const x = s * WX, z = d > 0 ? CZ1 : CZ0, open = d > 0 ? .62 : .48, F = new THREE.Group(), w = .39; F.add(plate(rr(0, -.32, w * 2, .64, .02, THREE.Shape), [rr(0, -.32, .65, .5, .1)], .014, B, 0, 0, d > 0 ? 0 : -.014), plate(rr(0, -.32, w * 2, .64, .02, THREE.Shape), [rr(0, -.32, .65, .5, .1)], .01, IN, 0, 0, d > 0 ? -.011 : .001), plate(rr(0, -.32, .69, .54, .12, THREE.Shape), [rr(0, -.32, .62, .47, .09)], .036, RB, 0, 0, -.018)); const gl = box(.64, .49, .006, M.glass, 0, -.32, 0); gl.castShadow = false; F.add(gl);
    for (const e of [-1, 1]) F.add(box(.07, .03, .03, B, e * .25, .0, d * .012), box(.06, .035, .03, RUST2(), e * .24, -.625, -d * .025), s * d > 0 ? cyl(.012, .012, .05, RUST2(), e * .24, -.65, -d * .04, 6) : zcyl(.028, .025, RUST2(), e * .24, -.64, -d * .055, 6)); 
    hungWin(g, F, { x, y: 2.975, z: z + d * .014, d, max: d > 0 ? 1.1 : 1, open, w: w * 2, h: .64, m: RUST2(), foot: [.37, 2.4, z - d * .035], len: .36, r: .011, sleeve: [.22, .011], at: .22, knob: e => [rod([e * .37, 0, 0], [e * .295, 0, -d * .02], .009, RUST2(), 6), place(cyl(.024, .024, .02, RUST2(), 0, 0, 0, 10), e * .295, 0, -d * .02, 0, 0, HALF), sph(.02, RUST2(), e * .37, 0, 0, 8)] });
  }
}
const RUST2 = () => mat(RUST, { rough: .55 });

/* ---------- 走行部：外側軸箱與疊板彈簧，沒有連動桿 ---------- */
const AX = [1.17, .07, -1.16], WR = .34, AY = .57;
function running(g) {
  const K = M.black, I = M.iron, dk = mat('#26272a', { rough: .55, metal: .35 }), wheels = [];
  for (const s of [-1, 1]) for (const z of AX) {
    const X = s * .74; for (const e of [-1, 1]) { g.add(box(.05, .36, .12, K, X + s * .02, .58, z + e * .2)); for (const y of [.45, .58, .71]) g.add(xcyl(.014, .02, I, X + s * .05, y, z + e * .22, 6)); } g.add(box(.09, .25, .27, dk, X + s * .03, .57, z), box(.05, .04, .56, K, X + s * .02, .4, z), xcyl(.095, .05, dk, X + s * .09, .57, z, 24), xcyl(.07, .02, K, X + s * .12, .57, z, 20), xcyl(.02, .02, I, X + s * .135, .57, z, 6)); for (const a of [-1, 1]) for (const b of [-1, 1]) g.add(xcyl(.013, .02, I, X + s * .08, .57 + a * .1, z + b * .11, 6));
    for (let i = 0; i < 6; i++) g.add(box(.075, .016, .24 + i * .08, i % 2 ? dk : K, X + s * .02, .8 + i * .0175, z)); g.add(box(.09, .15, .06, K, X + s * .02, .82, z)); for (const e of [-1, 1]) g.add(xcyl(.024, .1, K, X + s * .02, .905, z + e * .33, 10), box(.05, .08, .05, K, X + s * .02, .95, z + e * .35)); // 疊板彈簧
  }
  for (const s of [-1, 1]) for (const z of [.62, -.55]) g.add(box(.06, .06, .34, K, s * .77, .93, z)); g.add(zcyl(.13, .6, dk, -.3, .62, -1.95, 20));
  for (const z of AX) { const w = new THREE.Group(); w.userData.dyn = true; w.position.set(0, AY, z); w.add(xcyl(.05, 1.35, I, 0, 0, 0, 12)); for (const s of [-1, 1]) w.add(xcyl(WR, .09, K, s * .43, 0, 0, 30), xcyl(WR + .035, .025, I, s * .375, 0, 0, 30), xcyl(WR - .05, .1, dk, s * .43, 0, 0, 30), box(.02, .1, .1, I, s * .485, .2, 0)); g.add(w); wheels.push(w); }
  return wheels;
}

/* ---------- 駕駛艙 ----------
   內裝座標（掛在轉了 180° 的群組裡）：x 向右、z 向後遞增，前牆在 z = F */
const Y0 = DECK + .02, F = -CZ1 + .04, DT = 2.04, IW = 1.03;
function interior(G, A) {
  const O = inner(), Br = brown(), T = mat(RUST, { rough: .5 }), Td = mat('#a5652a', { rough: .6 }), Tb = mat('#8a5a3a', { rough: .6 }), K = mat('#1a1d20', { rough: .35 }), hole = mat('#0b0c0d', { rough: .95 }), FL = mat('#48525a', { pattern: 'plaster', scale: 1.2, rough: .9 }), crack = mat('#6b3f16', { rough: .9 }), live = {}, r = rng(113), add = (...o) => G.add(...o);
  const wire = (p, q, m) => { const t = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(a => new THREE.Vector3(...a))), p.length * 5, q, 5), m); t.castShadow = false; t.receiveShadow = true; add(t); }, flat = (s, d, m, y) => place(plate(s, [], d, m), 0, y, F, HALF);

  /* 地板與中央黑色平台 */
  add(box(2.06, .025, 1.98, FL, 0, DECK + .008, F + .97), box(1.0, .18, .92, K, 0, Y0 + .09, F + .88), box(1.0, .006, .92, mat('#565b61', { rough: .8 }), 0, Y0 + .183, F + .88), box(.9, .025, .03, K, 0, Y0 + .195, F + .437)); for (const [x, z] of [[-.12, .95], [-.2, 1.1], [.1, 1.12]]) add(cyl(.022, .022, .004, hole, x, Y0 + .187, F + z, 14)); for (const x of [-.62, .62]) add(box(.005, .003, 1.9, hole, x, Y0 + .001, F + .97)); add(box(.5, .003, .005, hole, .75, Y0 + .001, F + 1.5), box(.5, .003, .005, hole, -.75, Y0 + .001, F + 1.5));

  /* 前牆：窗下飾板、螺絲、窗扣、中柱 */
  add(box(2.04, .022, .05, Br, 0, 2.36, F + .012)); for (const x of [-1, -.2, .2, .62, 1]) add(box(.03, .3, .008, O, x, 2.2, F + .004)); add(box(2.04, .03, .01, O, 0, 2.335, F + .006), box(2.04, .03, .02, O, 0, DT + .02, F + .008)); for (let i = 0; i < 12; i++) for (const y of [2.335, DT + .025]) { const x = -.96 + i * .175; if (Math.abs(x) > .2) add(zcyl(.007, .006, Td, x, y, F + .014, 6)); }
  for (const x of [-.18, .18]) add(box(.03, .8, .05, O, x, 2.74, F + .02)); add(box(.36, .045, .012, O, 0, 2.72, F + .008), box(2.0, .04, .03, O, 0, 2.995, F + .012)); for (const x of [-.13, 0, .13]) add(zcyl(.009, .008, Td, x, 2.72, F + .018, 6)); add(zcyl(.011, .008, Td, .01, 2.86, F + .006, 6));
  for (const x of [-.8, -.34]) { const s = poly([[0, -.06], [.022, -.02], [.022, .03], [.012, .05], [.008, .02], [-.008, .02], [-.012, .05], [-.022, .03], [-.022, -.02]]); add(plate(s, [], .008, T, x, 2.34, F + .03), zcyl(.007, .012, Td, x, 2.325, F + .042, 6)); }
  add(zcyl(.022, .035, T, .47, DT + .1, F + .025, 16), zcyl(.028, .01, Td, .47, DT + .1, F + .012, 16)); for (const [x, a] of [[.36, .2], [.3, .13], [.86, .15], [-.9, .1]]) add(box(.003, a, .003, crack, x, 2.27 - a / 2 + .04, F + .001)); // 按鈕與油漆裂痕

  /* 桌面：中央往前凸，兩側是較窄的翼板 */
  const desk = () => poly([[-IW, 0], [IW, 0], [IW, .3], [.72, .3], [.6, .42], [.6, .55], [-.6, .55], [-.6, .42], [-.72, .3], [-IW, .3]]); add(flat(desk(), .2, O, DT), flat(desk(), .005, Br, DT + .004)); const slot = (x, z, w, d) => add(box(w, .003, d, hole, x, DT + .005, F + z));
  slot(-.82, .1, .2, .014); slot(.82, .1, .2, .014); slot(-.53, .41, .02, .2); slot(-.45, .21, .02, .25); slot(.36, .24, .02, .27); slot(.52, .42, .02, .18); for (const [x, z, q] of [[-.49, .32, .014], [.27, .1, .016], [.45, .12, .01], [.44, .2, .014], [-.36, .47, .008], [.4, .5, .007]]) add(cyl(q, q, .003, hole, x, DT + .005, F + z, 14)); add(at(place(torus(.018, .005, T), 0, 0, 0, HALF), .44, DT + .008, F + .2));
  for (const x of [-.86, .86]) add(plate(rr(x, DT - .07, .13, .055, .008, THREE.Shape), [], .006, T, 0, 0, F + .3), rod([x - .04, DT - .072, F + .309], [x + .04, DT - .066, F + .309], .003, Td, 5)); add(place(cyl(.03, .03, .07, T, 0, 0, 0, 14), -.47, DT + .04, F + .1, .4, 0, 1.2), pipe([[-.43, DT + .05, F + .1], [-.38, DT + .09, F + .06], [-.3, DT + .07, F + .06]], .012, T, 8)); wire([[-.38, DT + .02, F + .1], [-.4, DT + .1, F + .2], [-.38, DT + .06, F + .3], [-.33, DT + .1, F + .33]], .006, Tb); wire([[-.36, DT + .02, F + .12], [-.38, DT + .13, F + .2], [-.33, DT + .12, F + .3]], .005, Tb); wire([[.24, DT + .012, F + .12], [.28, DT + .03, F + .14], [.31, DT + .012, F + .11], [.27, DT + .015, F + .08]], .003, K);

  /* 儀表：錶面、鏽色外環、指針 */
  const needle = (P, z, l, w, tail, m) => { const n = new THREE.Group(); n.userData.dyn = true; n.add(nm(new THREE.Mesh(new THREE.ShapeGeometry(poly([[-w, -tail], [w, -tail], [w * .5, l], [-w * .5, l]])), m))); n.position.z = z; P.add(n); return n; }, white = mat('#eef0ea', { rough: .5 });
  const gauge = (P, k, rad, x, y, { v0, py = 0, len = .78, w = .035, tail = .2, min, max } = {}) => { const o = at(group(), x, y, 0); o.add(disc(A, 'd_' + k, rad, 0, 0, .004), place(torus(rad * 1.06, rad * .13, T, 0, 0, 0, 6.2832, 30), 0, 0, .004)); P.add(o); if (v0 === undefined) return; const n = needle(o, .007, rad * len, rad * w, rad * tail, white); n.position.y = -py * rad; const c = zcyl(rad * (py ? .13 : .1), .003, white, 0, -py * rad, .0085, 14); c.castShadow = false; o.add(c); let cur = v0; const set = v => { cur = clamp(v, min, max); n.rotation.z = (ANG[k](cur) - 90) * RAD; }; set(v0); live[k] = { set, get v() { return cur; } }; };
  // 直立的儀表塔：上面九個小表排成三排，下面兩個大表
  const TW = place(group(), 0, DT, F + .2, -.17); add(TW); TW.add(box(.37, .63, .09, Br, 0, .315, -.046), box(.35, .05, .02, Br, 0, .655, -.05)); for (const x of [-.12, .11]) TW.add(box(.006, .03, .022, hole, x, .665, -.05)); for (const x of [-.15, -.05, .06, .15]) TW.add(zcyl(.006, .006, Td, x, .02, .002, 6)); TW.add(box(.374, .006, .094, Td, 0, .632, -.046));
  const lo = { py: .52, len: 1.05, tail: .1, w: .03 }; [['oil', -.112, .53, { ...lo, v0: 0, min: 0, max: 6 }], ['watA', 0, .53, { ...lo, v0: 42, min: 40, max: 120 }], ['watB', .112, .527, { ...lo, v0: 42, min: 40, max: 120 }], ['blank', -.115, .415, {}], ['watC', 0, .415, { ...lo, v0: 42, min: 40, max: 120 }], ['hour', .113, .41, {}], ['fuel', -.117, .3, { v0: .5, min: 0, max: 1, py: .6, len: .75, tail: .05 }], ['air', 0, .3, { v0: 0, min: 0, max: 10 }], ['amp', .114, .298, { v0: 0, min: -30, max: 30, py: .55, len: 1.15, tail: .1 }]].forEach(([k, x, y, o]) => gauge(TW, k, .036, x, y, o));
  gauge(TW, 'tach', .062, -.092, .135, { v0: 2, min: 2, max: 20, len: .82, w: .03, tail: .5 }); gauge(TW, 'kmh', .061, .085, .137, { v0: 0, min: 0, max: 40 }); TW.add(zcyl(.011, .03, T, 0, .222, .014, 12), zcyl(.016, .008, Td, 0, .222, .003, 12));
  // 大圓速度表：裝在桌面的鐵座上
  const SP = place(group(), -.3, DT, F + .39, -.3); add(SP); SP.add(plate(rr(0, .15, .22, .3, .01, THREE.Shape), [], .012, Br, 0, 0, -.014), box(.22, .004, .004, Td, 0, .12, .0), zcyl(.13, .1, T, 0, .265, -.045, 34), zcyl(.122, .02, Td, 0, .265, .008, 34), box(.055, .04, .03, T, 0, .405, -.01), zcyl(.013, .006, Td, 0, .408, .008, 14), box(.004, .012, .002, hole, 0, .408, .012)); for (const [x, y] of [[-.08, .13], [.085, .125], [-.06, .085], [.065, .07]]) SP.add(zcyl(.011, .014, T, x, y, .004, 6)); add(box(.24, .012, .07, Br, -.3, DT + .01, F + .4)); for (const x of [-.38, -.22]) add(cyl(.011, .011, .014, T, x, DT + .022, F + .41, 6));
  const sd = at(group(), 0, .265, .019); SP.add(sd); gauge(sd, 'yaz', .112, 0, 0, { v0: 0, min: 0, max: 45, len: .84, w: .022, tail: .18 }); const sn = needle(sd, .0062, .045, .004, 0, white); live.rpm = { set: v => { sn.rotation.z = (ANG.rpm(clamp(v, 0, 30)) - 90) * RAD; } }; live.rpm.set(0);

  /* 桌面上：三個保險絲盒、一排開關 */
  for (const x of [-.03, .1, .23]) add(box(.126, .018, .055, Br, x, DT + .013, F + .285), cyl(.008, .009, .016, T, x, DT + .03, F + .285, 10)); const kn = (x, z) => add(cyl(.008, .012, .03, T, x, DT + .018, F + z, 10), cyl(.015, .013, .012, T, x, DT + .037, F + z, 14)), tg = (x, z) => add(cyl(.014, .014, .01, Td, x, DT + .009, F + z, 6), rod([x, DT + .01, F + z], [x + .004, DT + .05, F + z - .006], .006, T, 8));
  kn(-.11, .37); add(cyl(.022, .026, .022, T, -.045, DT + .015, F + .365, 18), box(.012, .014, .044, T, -.045, DT + .032, F + .365, .5)); add(cyl(.024, .028, .014, T, .025, DT + .011, F + .36, 18), place(box(.006, .045, .026, T), .025, DT + .038, F + .36, 0, .7)); add(cyl(.024, .03, .012, T, .1, DT + .01, F + .355, 18), cyl(.014, .014, .024, Td, .1, DT + .02, F + .355, 14)); kn(.17, .35); add(cyl(.026, .034, .028, T, .235, DT + .018, F + .345, 18), box(.014, .03, .046, Td, .235, DT + .044, F + .345, .2)); tg(.285, .345); tg(.335, .34); add(box(.07, .003, .014, T, .16, DT + .005, F + .4)); for (const x of [-.13, .32]) add(cyl(.008, .008, .012, T, x, DT + .01, F + .285, 6));

  /* 六個黑球操縱桿：左右翼板各一支，中央左一支、右兩支 */
  const lever = (x, z, h, rx, rz) => { const o = ballLever(h, T, .026); at(o, x, DT + .002, F + z); o.rotation.set(rx, 0, rz); add(o); return o; }, levers = { wl: lever(-.8, .1, .16, 0, -.7), cl: lever(-.53, .37, .23, .05, 0), th: lever(.36, .14, .22, -.1, .05), cr: lever(.52, .37, .22, -.08, .06), wr: lever(.85, .1, .16, 0, -.45) };
  add(box(.03, .1, .012, hole, .2, DT - .1, F + .548), rod([.2, DT - .1, F + .54], [.215, DT - .09, F + .6], .012, T, 10)); { const b = sph(.024, T, .222, DT - .087, F + .625, 14); b.scale.set(.8, .8, 1.7); add(b); } // 前緣的橫桿

  /* 桌下的中央機櫃：門、曲柄、閥門、銘牌 */
  const cf = F + .42, cy = (Y0 + DT - .2) / 2; add(box(.84, DT - .2 - Y0, .42, O, 0, cy, F + .21), box(.66, .56, .008, O, .02, Y0 + .48, cf + .003), box(.02, .66, .012, T, -.32, Y0 + .43, cf + .004), box(.005, .56, .01, hole, .235, Y0 + .48, cf + .003), box(.66, .004, .01, hole, .02, Y0 + .76, cf + .003)); for (let i = 0; i < 6; i++) add(zcyl(.007, .006, Td, -.342, Y0 + .16 + i * .105, cf + .004, 6)); for (const [x, y, q] of [[.17, .46, .011], [.17, .49, .005], [.17, .43, .005], [.14, .46, .005], [.2, .46, .005], [-.2, .6, .004], [.05, .62, .004], [-.2, .44, .004]]) add(zcyl(q, .003, hole, x, Y0 + y, cf + .008, 10));
  add(box(.16, .036, .006, Td, .0, Y0 + .36, cf + .008), decal(A, 'd_made', .155, .031, 0, Y0 + .36, cf + .0125), box(.05, .035, .02, T, .25, Y0 + .43, cf + .012), box(.02, .045, .012, Td, .25, Y0 + .43, cf + .026), zcyl(.007, .05, T, .22, Y0 + .43, cf + .02, 8));
  const crank = new THREE.Group(); crank.userData.dyn = true; crank.position.set(-.37, Y0 + .66, cf + .02); crank.add(zcyl(.028, .035, T, 0, 0, 0, 16), rod([0, 0, .015], [.11, -.035, .03], .013, T, 8), rod([.11, -.035, .03], [.15, -.15, .035], .013, T, 8), zcyl(.018, .16, T, .15, -.155, .11, 14)); add(crank);
  add(box(.09, .05, .05, T, .34, Y0 + .7, cf + .025)); for (const x of [.32, .36]) add(cyl(.013, .013, .13, T, x, Y0 + .62, cf + .03, 8), cyl(.019, .019, .02, Td, x, Y0 + .65, cf + .03, 6), cyl(.017, .017, .02, Td, x, Y0 + .57, cf + .03, 6)); add(rod([.36, Y0 + .6, cf + .045], [.4, Y0 + .64, cf + .07], .009, T, 7)); for (const [x, b] of [[.04, -.12], [.15, -.08]]) add(zcyl(.02, .05, T, x, DT - .24, cf + .025, 12), cyl(.018, .018, .05, T, x, DT - .24, cf + .05, 10), rod([x, DT - .245, cf + .06], [x + b, DT - .262, cf + .09], .01, T, 8));

  /* 兩側腳踏空間：踏板、橫桿、裂開的通風格柵 */
  const pedals = []; for (const s of [-1, 1]) {
    const x = s * .72, gx = s * .87; add(box(.3, .012, .22, T, x, Y0 + .13, F + .2)); for (const e of [-1, 1]) add(box(.008, .13, .22, T, x + e * .146, Y0 + .065, F + .2));
    for (const e of [-1, 1]) { const o = new THREE.Group(); o.userData.dyn = true; o.position.set(x + e * .083, Y0 + .15, F + .12); const t = decal(A, 'd_pedal', .086, .16, 0, .027, .125); t.rotation.x = -HALF + .16; o.add(t, place(box(.09, .022, .17, T), 0, .014, .12, .16), place(box(.088, .02, .09, T), 0, .045, .02, .55), box(.09, .05, .05, Td, 0, .02, -.01), rod([0, .04, -.01], [0, .1, -.1], .011, Td, 7)); add(o); pedals.push(o); }
    add(rod([s * .42, Y0 + .27, F + .33], [s * 1.02, Y0 + .27, F + .33], .016, T, 12), box(.012, .12, .07, T, s * 1.024, Y0 + .27, F + .33), xcyl(.022, .05, Td, s * .99, Y0 + .27, F + .33, 12), box(.012, .12, .07, T, s * .426, Y0 + .27, F + .33));
    add(box(.29, .58, .006, O, gx, Y0 + .49, F + .004)); for (let i = 0; i < 6; i++) for (const y of [.24, .5, .74]) add(zcyl(.006, .005, Td, gx - s * .138, Y0 + y, F + .008, 6)); for (let i = 0; i < 11; i++) { const X = gx - .11 + i * .022, big = Math.abs(i - 5) < 2; for (const [y, h] of [[.33, .22], [.72, .1]]) add(box(.0045, h * (big ? .96 : 1), .003, hole, X, Y0 + y, F + .008), place(box(.013, h, .01, i % 3 ? T : O), X + .011, Y0 + y, F + .01, 0, .5)); } add(plate(rr(gx, Y0 + .555, .2, .12, .04, THREE.Shape), [], .004, hole, 0, 0, F + .008), box(.025, .07, .012, T, gx - .075, Y0 + .57, F + .016), place(box(.07, .17, .008, T), gx - .03, Y0 + .42, F + .035, .16, 0, .06), place(box(.012, .2, .004, hole), gx + .015, Y0 + .4, F + .017, 0, 0, .09));
  }
  add(place(box(.095, .24, .016, T), .485, Y0 + .3, F + .28, -.6), place(box(.09, .1, .016, T), .485, Y0 + .44, F + .2, -.2), pipe([[.54, Y0 + .4, F + .2], [.58, Y0 + .45, F + .17], [.6, Y0 + .38, F + .15], [.56, Y0 + .3, F + .15]], .012, T, 8), box(.12, .05, .05, T, -.5, Y0 + .3, F + .3), xcyl(.024, .05, Td, -.5, Y0 + .34, F + .31, 12)); for (const y of [0, .025]) add(rod([-.45, Y0 + .74 + y, F + .2], [-.45, Y0 + .42 + y, F + .3], .007, T, 7)); // 右側多一塊大踏板

  /* 兩張椅子：左邊直立柱，右邊有大彈簧 */
  for (const s of [-1, 1]) {
    const o = at(group(), s * .72, 0, F + 1.02), sy = 1.66, cu = new THREE.Mesh(new THREE.ExtrudeGeometry(rr(0, 0, .37, .36, .08, THREE.Shape), { depth: .045, bevelEnabled: true, bevelThickness: .022, bevelSize: .022, bevelSegments: 4, curveSegments: 7 }), K); cu.castShadow = cu.receiveShadow = true; const tp = decal(A, s > 0 ? 'd_check' : 'd_clover', .35, .34, 0, sy + .0685, 0); tp.rotation.x = -HALF; o.add(place(cu, 0, sy, 0, -HALF), tp, box(.3, .02, .3, hole, 0, sy - .03, 0));
    const bk = new THREE.Mesh(new THREE.ExtrudeGeometry(rr(0, 0, .37, .25, .06, THREE.Shape), { depth: .04, bevelEnabled: true, bevelThickness: .016, bevelSize: .014, bevelSegments: 3, curveSegments: 6 }), K); bk.castShadow = true; o.add(place(bk, 0, sy + .33, .2, -.12), box(.26, .035, .012, K, 0, sy + .27, .275)); for (const e of [-1, 1]) o.add(pipe([[e * .13, sy - .025, .1], [e * .14, sy - .02, .24], [e * .14, sy + .04, .29], [e * .13, sy + .36, .275]], .013, K, 8));
    if (s > 0) { o.add(cyl(.024, .024, .55, K, 0, Y0 + .28, 0, 14), cyl(.05, .05, .03, K, 0, sy - .055, 0, 16), cyl(.075, .075, .008, K, 0, sy - .09, 0, 20), cyl(.075, .075, .008, K, 0, Y0 + .21, 0, 20)); const n = 9, pts = []; for (let i = 0; i <= n * 10; i++) { const a = i / 10 * 6.2832; pts.push(new THREE.Vector3(Math.cos(a) * .052, Y0 + .22 + i / (n * 10) * (sy - .1 - Y0 - .22), Math.sin(a) * .052)); } const sp = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n * 11, .0105, 6), K); sp.castShadow = true; o.add(sp); }
    else o.add(cyl(.03, .03, .34, K, 0, sy - .2, 0, 16), cyl(.036, .036, .26, K, 0, Y0 + .13, 0, 16), cyl(.046, .046, .03, K, 0, Y0 + .27, 0, 16), rod([.08, sy - .035, -.02], [.26, sy - .045, -.05], .008, K, 7), sph(.017, K, .275, sy - .045, -.053, 12)); o.add(box(.16, .012, .12, K, 0, Y0 + .008, 0)); add(o);
  }
  /* 紅色 T 字長桿 */
  const Rd = mat('#b51f35', { rough: .35 }), rl = new THREE.Group(); rl.userData.dyn = true; rl.position.set(.38, Y0 + .21, F + .98); rl.add(rod([0, 0, 0], [0, .8, 0], .015, Rd, 12), sph(.022, Rd, 0, .06, 0, 10), xcyl(.018, .17, Rd, 0, .81, 0, 14)); rl.rotation.set(-.12, 0, .3); add(rl, box(.2, .012, .09, K, .4, Y0 + .193, F + .98), xcyl(.016, .18, K, .4, Y0 + .207, F + 1.01, 10), at(torus(.018, .005, K), .42, Y0 + .22, F + .95));

  /* 車頂：電扇、雨刷馬達、紅色圓燈、照明燈、安全注意事項 */
  const fan = place(group(), .85, 2.84, F + .21, .1, -.62); add(fan); fan.add(zcyl(.045, .1, K, 0, 0, -.09, 16), rod([0, 0, -.12], [0, .1, -.17], .012, T, 8)); const bl = new THREE.Group(); bl.userData.dyn = true; const Bl = mat('#4d5c66', { rough: .45, side: 1 }); for (let i = 0; i < 3; i++) { const p = new THREE.Mesh(new THREE.ShapeGeometry(poly([[-.012, .015], [.02, .015], [.055, .06], [.045, .105], [.0, .112], [-.035, .09]])), Bl), h = group(place(p, 0, 0, 0, 0, .45)); h.rotation.z = i * 2.094; bl.add(h); } fan.add(bl); for (let i = 0; i < 22; i++) { const a = i * .2856, c = Math.cos(a), s = Math.sin(a), t = pipe([[c * .024, s * .024, .055], [c * .095, s * .095, .05], [c * .128, s * .128, .02], [c * .128, s * .128, -.025]], .0022, T, 4); t.traverse(o => o.castShadow = false); fan.add(t); } for (const [q, z] of [[.129, .0], [.129, -.025], [.095, .051]]) fan.add(place(torus(q, .0032, T, 0, 0, 0, 6.2832, 30), 0, 0, z)); fan.add(zcyl(.026, .008, T, 0, 0, .057, 16)); add(place(box(.25, .3, .008, O), .9, 2.95, F + .12, .5, -.5));
  add(place(cyl(.028, .032, .1, T, 0, 0, 0, 14), .93, 2.72, F + .05, 0, 0, 1.1)); wire([[.9, 2.7, F + .06], [.95, 2.62, F + .08], [1.0, 2.66, F + .1], [.98, 2.8, F + .12]], .003, Tb); wire([[1.0, 2.86, F + .03], [.99, 2.72, F + .05], [1.01, 2.66, F + .1], [.96, 2.6, F + .16]], .003, Tb);
  const cy1 = ROOF - .056; add(cyl(.1, .1, .02, Rd, 0, cy1 - .01, F + .62, 24), cyl(.075, .06, .03, mat('#c9b9a6', { rough: .5 }), 0, cy1 - .03, F + .62, 20)); for (let i = 0; i < 4; i++) { const a = i * .785; add(rod([Math.cos(a) * .09, cy1 - .035, F + .62 + Math.sin(a) * .09], [-Math.cos(a) * .09, cy1 - .035, F + .62 - Math.sin(a) * .09], .006, Rd, 5)); } { const t = torus(.09, .01, Rd, 0, cy1 - .025, F + .62); t.rotation.x = HALF; add(t); }
  const hl = place(group(), .0, 2.975, F + .24, .75); hl.add(zcyl(.085, .06, mat('#9c8a68', { rough: .5 }), 0, 0, -.03, 26, .06), place(torus(.083, .008, mat('#b8a67f', { rough: .5 })), 0, 0, .002), disc(A, 'd_lens', .08, 0, 0, .004)); add(hl, rod([0, 3.0, F + .23], [0, cy1, F + .3], .01, Td, 7)); wire([[0, 2.99, F + .32], [-.03, 2.93, F + .35], [-.035, 2.85, F + .33], [-.045, 2.8, F + .3]], .003, K); wire([[0, 3.0, F + .3], [.05, 3.05, F + .42], [.02, cy1 - .01, F + .54]], .003, K); add(decal(A, 'd_note', .125, .2, .035, 2.87, F + .012));
  // 門框、角柱、側牆的飾板線與裂痕
  for (const s of [-1, 1]) { add(box(.03, 1.9, .03, O, s * 1.012, 2.03, F + .02), box(.012, .035, 1.95, O, s * 1.024, 2.992, F + .97), box(.006, .004, 1.18, crack, s * 1.028, 1.47, F + .6)); for (let i = 0; i < 7; i++) { const l = .08 + r() * .2; add(place(box(.004, l, .003, i % 2 ? Td : crack), s * 1.029, 2.2 - r() * .5, F + .35 + r() * .7, (r() - .5) * .25)); } for (let i = 0; i < 8; i++) add(xcyl(.007, .006, Td, s * 1.026, 2.992, F + .1 + i * .23, 6)); }
  return { live, levers, crank, pedals, rl, bl };
}

/** 駕駛艙視角：[按鈕, 眼睛位置, 看向哪裡]，座標為車輛座標，車頭朝 +z */
export const DIEMA_VIEW = { drive: ['司機座位', [.6, 2.6, -1.86], [.26, 2.3, -.95]], dash: ['儀表板', [.1, 2.52, -1.62], [.08, 2.28, -.95]], all: ['整個駕駛艙', [.12, 2.74, -2.5], [0, 1.98, -1]], left: ['左邊的操縱桿', [.3, 2.56, -1.85], [.68, 2.02, -.95]], right: ['右邊的操縱桿', [-.2, 2.56, -1.85], [-.6, 2.1, -.95]], under: ['桌子下面', [.1, 1.95, -2.35], [0, 1.58, -1.1]], pedal: ['腳踏板', [-.62, 1.9, -1.45], [-.78, 1.3, -.95]], roof: ['天花板', [.1, 2.3, -2.25], [-.18, 2.92, -1.2]], back: ['往後看', [.42, 2.6, -1.35], [.4, 2.5, -3]] };
/** 可以點選的零件：[名稱, 說明, 中心, 大小, 會不會鳴笛, 前後傾斜角度] */
const TT = .17, ST = .3, tw = (x, y, s) => [[-x, DT + y * Math.cos(TT) + .012 * Math.sin(TT), -(F + .2 - y * Math.sin(TT) + .012 * Math.cos(TT))], s, 0, TT];
export const DIEMA_PARTS = [
  ['直立的儀表板', '德馬牌的儀表板是直立的，像一座小塔，上面有九個小表和兩個大表。溪州牌的儀表板是橫的，可以互相比一比。', ...tw(0, .3, [.37, .6, .006])],
  ['油壓表', '這個小表的單位是每平方公分幾公斤，用來量壓力。推測是引擎的機油壓力。', ...tw(-.112, .53, [.085, .085, .014])],
  ['溫度表', '這個小表有八十、一百、一百二十的刻度，單位是攝氏度。推測是用來看引擎會不會太熱。', ...tw(0, .53, [.085, .085, .014])],
  ['溫度表 TEMP', '錶面上寫著英文 TEMP，就是溫度的意思。這輛車頭有好幾個溫度表，可見溫度很重要。', ...tw(.112, .527, [.085, .085, .014])],
  ['反光的小表', '這個表的玻璃起霧又反光，照片裡看不到刻度。它是量什麼的呢？等你到現場找答案。', ...tw(-.115, .415, [.085, .085, .014])],
  ['第三個溫度表', '這個表也看得到一百和一百二十，應該又是一個溫度表。', ...tw(0, .415, [.085, .085, .014])],
  ['計時表', '這個表像時鐘一樣，有十五、三十、四十五和六十，中間還有一排數字。推測是記錄引擎一共轉了幾個小時，時間到了就要保養。', ...tw(.113, .41, [.085, .085, .014])],
  ['油量表', '錶面上有一個白色彎月和小油桶的圖案，推測是油量表。月亮越寬的地方，表示油越多。', ...tw(-.117, .3, [.085, .085, .014])],
  ['氣壓表', '這個表從零到十，也是量壓力的。推測是煞車用的壓縮空氣，空氣不夠，火車就停不下來。', ...tw(0, .3, [.085, .085, .014])],
  ['電流表 AMPERES', '錶面上寫著 AMPERES，是電流的單位安培。指針在正中間，表示現在沒有電流通過。', ...tw(.114, .298, [.085, .085, .014])],
  ['引擎轉速表', '左下的大表是引擎轉速表。錶面的數字要乘以一百，指到十，就是每分鐘轉一千圈。', ...tw(-.092, .135, [.14, .14, .014])],
  ['時速表', '右下的大表寫著 KM 和 VDO。VDO 是德國的儀表牌子。它最高到四十公里，正好是這輛車頭的最高時速。', ...tw(.085, .137, [.14, .14, .014])],
  ['大圓速度表', '這個大圓表有兩圈數字：外圈是時速，內圈是引擎轉速。下面的數字是走過的公里數。錶面寫著 YAZAKI，是日本牌子，推測是後來加裝的。', [.3, DT + .27, -(F + .33)], [.27, .3, .05], 0, ST],
  ['速度表的鐵座', '這個鐵座用螺栓鎖在桌面上，把大圓表高高架起來，司機坐著就看得清楚。', [.3, DT + .06, -(F + .395)], [.23, .13, .04]],
  ['三個小蓋子', '這三個長方形小蓋子排成一排，推測裡面是保險絲。電流太大時，保險絲會先斷掉，保護電線。', [-.1, DT + .02, -(F + .285)], [.4, .04, .06]],
  ['鑰匙與開關', '這一排有拉鈕、旋鈕、按鈕，還有一支鑰匙，用來發動引擎和開車燈。按這裡會鳴笛，是教學設計。', [-.1, DT + .035, -(F + .36)], [.5, .07, .06], 1],
  ['最左邊的操縱桿', '左邊翼板上的黑球操縱桿，溝槽是橫的，只能左右撥動。右邊也有一支一樣的，推測兩邊的司機都能操作。', [.74, DT + .09, -(F + .1)], [.22, .18, .07]],
  ['最右邊的操縱桿', '右邊翼板上的黑球操縱桿，和左邊那支成對。火車頭會前後開，所以兩邊都要能操作。', [-.88, DT + .09, -(F + .1)], [.2, .18, .07]],
  ['中央左邊的操縱桿', '這支操縱桿沿著長長的溝槽前後移動。旁邊還有一條空的溝槽，原本的操縱桿不見了。', [.51, DT + .13, -(F + .36)], [.1, .26, .12]],
  ['中央右邊的操縱桿', '這支操縱桿的溝槽最長。模型先當作油門桿，試駕時拉動油門，看看它會不會動。', [-.36, DT + .13, -(F + .17)], [.08, .26, .16]],
  ['右前方的操縱桿', '這支操縱桿的溝槽比較短，模型先當作煞車桿，這是推測。', [-.52, DT + .13, -(F + .39)], [.08, .26, .12]],
  ['桌邊的把手', '桌子前緣有一個小方孔，裡面伸出一支圓頭把手，可以上下扳動。它的用途還要請教老司機。', [-.215, DT - .09, -(F + .6)], [.07, .11, .1]],
  ['曲柄', '這支彎彎的曲柄可以用手轉動，像搖冰機一樣。它的用途還要請教老司機。', [.29, Y0 + .58, -(F + .5)], [.26, .28, .16]],
  ['德國製造銘牌', '小銘牌上寫著 Made in Germany，意思是德國製造。這輛車頭坐船漂洋過海，才來到台灣。', [0, Y0 + .36, -(F + .43)], [.18, .06, .02]],
  ['機櫃門', '桌子下面是一個大鐵櫃，門的左邊有長鉸鏈，右邊有門閂。打開門，就能修理裡面的零件。', [0, Y0 + .3, -(F + .425)], [.7, .4, .012]],
  ['空氣閥門', '這些小閥門可以打開或關掉管子裡的壓縮空氣，推測是檢修時用的。', [-.34, Y0 + .64, -(F + .455)], [.13, .2, .09]],
  ['腳踏板 FESTO', '左右兩邊各有兩個腳踏板，上面寫著 FESTO。這是德國的氣動零件公司，所以推測踩下去是控制壓縮空氣，例如煞車或撒砂。', [.72, Y0 + .18, -(F + .22)], [.28, .12, .22]],
  ['腳踏板 FESTO', '左右兩邊各有兩個腳踏板，上面寫著 FESTO。這是德國的氣動零件公司，所以推測踩下去是控制壓縮空氣，例如煞車或撒砂。', [-.72, Y0 + .18, -(F + .22)], [.28, .12, .22]],
  ['大踏板', '只有右邊多了這塊長長的大踏板。它是做什麼的呢？等你來調查。', [-.485, Y0 + .34, -(F + .26)], [.11, .3, .16]],
  ['擱腳橫桿', '腳踏板前面有一根橫桿，司機可以把腳擱在上面休息。', [.72, Y0 + .27, -(F + .34)], [.56, .04, .04]],
  ['擱腳橫桿', '腳踏板前面有一根橫桿，司機可以把腳擱在上面休息。', [-.72, Y0 + .27, -(F + .34)], [.56, .04, .04]],
  ['通風格柵', '前牆下方有一片直條的格柵，中間已經裂開，還破了一個洞。推測是讓空氣流通用的。', [.87, Y0 + .53, -(F + .015)], [.28, .5, .03]],
  ['通風格柵', '前牆下方有一片直條的格柵，中間已經裂開，還破了一個洞。推測是讓空氣流通用的。', [-.87, Y0 + .53, -(F + .015)], [.28, .5, .03]],
  ['紅色 T 字長桿', '這支紅色長桿立在黑色平台上，頂端像英文字母 T，方便用力拉。推測是手煞車。', [-.27, Y0 + .6, -(F + .94)], [.3, .84, .16]],
  ['黑色平台', '地板中間有一塊高起來的黑色平台，下面推測是變速箱等傳動零件。', [0, Y0 + .12, -(F + .88)], [1.0, .16, .92]],
  ['左邊的座椅', '駕駛艙左右各有一張椅子。左邊這張的椅面有小花圖案，下面的把手可以調整椅子。', [.72, 1.7, -(F + 1.05)], [.42, .14, .42]],
  ['右邊的彈簧座椅', '右邊的椅子下面有一圈一圈的粗彈簧，火車晃動時坐起來比較舒服。椅面是格子布。', [-.72, 1.56, -(F + 1.05)], [.42, .44, .42]],
  ['電風扇', '南台灣很熱，引擎也很熱，所以天花板的角落裝了一台小電扇。試駕時它會轉動。', [-.85, 2.84, -(F + .21)], [.27, .27, .16]],
  ['照明燈與紅色圓燈', '前面這顆車燈掛在天花板上，後面還有一個紅色外框的圓燈，晚上開車時可以照亮駕駛艙。', [0, 3.03, -(F + .42)], [.22, .16, .5]],
  ['安全注意事項', '柱子上釘著一塊安全注意事項。看得到的字有：日常檢查、用良好、謹防火災。上半部被車燈擋住了。', [-.035, 2.84, -(F + .02)], [.14, .16, .02]],
  ['上掀窗的撐桿', '前窗可以往外掀開，讓風吹進來。兩側的撐桿有旋鈕，轉緊就能固定窗戶打開的角度。', [.2, 2.54, -(F - .02)], [.1, .26, .1]],
  ['上掀窗的撐桿', '前窗可以往外掀開，讓風吹進來。兩側的撐桿有旋鈕，轉緊就能固定窗戶打開的角度。', [-.915, 2.54, -(F - .02)], [.1, .26, .1]],
  ['窗扣', '窗台上這個像小叉子的鐵片是窗扣。關窗的時候，用它把窗框扣住。', [.34, 2.34, -(F + .035)], [.07, .13, .04]]
];

export function diemaLoco() {
  const g = new THREE.Group(), A = texture(); shell(g, A); const wheels = running(g);
  // 內裝單獨合批，鏡頭離遠時整組不畫
  const inn = new THREE.Group(), near = new THREE.LOD(); inn.rotation.y = Math.PI; const I = interior(inn, A); inn.userData.dyn = inn.userData.keep = true; near.userData.dyn = near.userData.keep = true; near.addLevel(inn, 0); { const e = new THREE.Group(); e.userData.dyn = true; near.addLevel(e, 16); } g.add(near);
  const bm = new THREE.MeshStandardMaterial({ color: '#d8342c', roughness: .2, emissive: '#ff2a1a', emissiveIntensity: .1 }), beacon = cyl(.055, .07, .1, bm, 0, ROOF + .08, -1.43, 18); beacon.userData.dyn = true; g.add(beacon);
  g.userData.dyn = true; bake(g); bake(inn); let a = 0, tm = 0; const Z = { rpm: 5.5, warm: 0, th: 0, br: 0 };
  Object.assign(g, { wheels, rods: [], L, r: WR, beacon, cab: [0, 2.42, -1.6] });
  g.roll = d => { a = (a + d / WR) % (Math.PI * 2); wheels.forEach(w => w.rotation.x = a); };
  const pose = () => { I.levers.th.rotation.x = -.1 + Z.th * .5; I.levers.cr.rotation.x = -.08 + Z.br * .4; I.pedals.forEach((p, i) => p.rotation.x = i % 2 ? Z.br * .12 : 0); }; pose();
  /** 試駕時更新儀表與操縱桿：v 時速、th 油門 0–1 */
  g.drive = (dt, v, th) => { tm += dt; const k = 1 - Math.exp(-dt * 3), q = I.live; Z.th += (th - Z.th) * k; Z.rpm += (5.5 + Z.th * 13 - Z.rpm) * k; Z.warm += ((v > .5 || th > 0 ? 1 : .4) - Z.warm) * dt * .12; Z.br += ((v > .8 && th < .02 ? 1 : 0) - Z.br) * k; const j = Math.sin(tm * 23) * .5 + Math.sin(tm * 37) * .5;
    q.kmh.set(v + j * .06); q.yaz.set(v + j * .08); q.tach.set(Z.rpm + j * .08); q.rpm.set(Z.rpm + j * .08); q.oil.set(1.2 + Z.rpm / 5 + j * .03); q.watA.set(44 + Z.warm * 38); q.watB.set(44 + Z.warm * (24 + Z.th * 26)); q.watC.set(43 + Z.warm * (28 + Z.th * 18)); q.fuel.set(.6); q.air.set(7 - Z.br * .8 + Math.sin(tm * .3) * .15); q.amp.set(4 + Z.th * 9 + j * .5);
    I.bl.rotation.z -= dt * 16; pose(); bm.emissiveIntensity = v > .3 ? .2 + 2.2 * Math.pow(Math.max(0, Math.sin(tm * 5)), 3) : .1; };
  return g;
}
