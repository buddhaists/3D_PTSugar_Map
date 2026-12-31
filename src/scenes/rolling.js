// 展示車廂與農機具：外形對照現場照片與空拍圖；沒有近照的機具只做示意外形
import { THREE, box, cyl, cone, sph, cap, torus, group, place, mat, M, rod, pipe, canvasTex, rng, wheelset, coupler, wagon, fuse, bake } from '../core/kit.js';
import { hitachiLoco } from './loco-hitachi.js';
import { drawNo, drawWing } from './loco-parts.js';

const HALF = Math.PI / 2;
/** 車台：底盤、連結器、四個輪子；車頭方向為 +z */
function deck(L, color = M.black, w = 1.5) { const g = group(box(w, .16, L, color, 0, .74, 0)); coupler(g, L / 2 + .05, 1); coupler(g, -L / 2 - .05, -1); wheelset(g, [L * .3, -L * .3], .24); g.L = L; return g; }
/** 沿車長方向的弧形屋頂 */
function arch(L, half, rise, y, color) { const r = (half * half + rise * rise) / (2 * rise), a = Math.asin(half / r), m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, 14, 1, true, -a, a * 2), mat(color, { rough: .55, side: 1 })); m.rotation.x = -HALF; m.position.y = y + rise - r; m.castShadow = m.receiveShadow = true; return m; }

let mural; const muralTex = () => mural ||= canvasTex(512, 128, g => { // 車身彩繪（示意，不是原圖）
  g.fillStyle = '#6db99a'; g.fillRect(0, 0, 512, 128); g.fillStyle = '#7ec6e6'; g.fillRect(0, 0, 512, 62); const r = rng(6);
  for (let i = 0; i < 9; i++) { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(r() * 512, 10 + r() * 34, 26, 9, 0, 0, 7); g.fill(); }
  for (let i = 0; i < 60; i++) { g.strokeStyle = ['#3f8b46', '#5aa84d'][i % 2]; g.lineWidth = 4; const x = i * 8.7; g.beginPath(); g.moveTo(x, 128); g.quadraticCurveTo(x + 4, 90, x + (r() * 18 - 9), 58 + r() * 22); g.stroke(); }
  for (let i = 0; i < 16; i++) { g.fillStyle = ['#f0b13a', '#e5654f', '#f6e27a'][i % 3]; const x = 16 + i * 32, y = 96 + r() * 18; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + Math.cos(k * 1.26) * 6, y + Math.sin(k * 1.26) * 6, 4.5, 0, 7); g.fill(); } }
});
/** 淺綠色遊園客車：開放式車廂、彩繪側板、弧形車頂 */
export function greenCoach({ color = '#79bf9d', roof = '#a9d6bd', tex = muralTex, cloth } = {}) {
  const g = deck(4.1), L = 4.1, c = mat(color, { rough: .5 }), mm = new THREE.MeshStandardMaterial({ map: tex(), roughness: .6 });
  g.add(box(1.6, .06, L, M.wood, 0, .86, 0));
  for (const s of [-1, 1]) { g.add(box(.05, .72, L - .1, c, s * .8, 1.22, 0)); const p = new THREE.Mesh(new THREE.PlaneGeometry(L - .2, .62), mm); p.position.set(s * .828, 1.2, 0); p.rotation.y = s * HALF; g.add(p, box(.07, .06, L, c, s * .8, 1.6, 0), box(.07, .08, L, c, s * .8, 2.42, 0)); for (let i = 0; i < 5; i++) g.add(box(.06, .84, .06, c, s * .8, 2, -L / 2 + .06 + i * (L - .12) / 4)); }
  for (const s of [-1, 1]) g.add(box(1.6, .72, .05, c, 0, 1.22, s * (L / 2 - .05))); g.add(arch(L + .36, .96, .3, 2.44, roof)); if (cloth) for (const s of [-1, 1]) for (const i of [0, 1, 3]) g.add(box(.015, .76, .94, cloth, s * .79, 2, -L / 2 + .55 + i * (L - .12) / 4)); for (let i = -1; i < 2; i++) g.add(box(1.3, .07, .4, M.wood, 0, 1.25, i * 1.15), box(1.3, .42, .05, M.wood, 0, 1.5, i * 1.15 - .2)); return g;
}
/** 封閉式客車廂；v 為車頭白色 V 字線 */
export function coach(color, { v = true, L = 3.8, trim = '#e9ecee' } = {}) {
  const g = deck(L), c = mat(color, { rough: .5 }), W = mat(trim, { rough: .6 }), G = mat('#8fb0b6', { rough: .12, metal: .2 }); g.add(box(1.62, 1.72, L - .1, c, 0, 1.72, 0), arch(L + .1, .84, .2, 2.57, color));
  for (const s of [-1, 1]) { g.add(box(.02, .07, L - .1, W, s * .818, 1.62, 0)); for (let i = 0; i < 4; i++) g.add(box(.03, .56, .6, G, s * .812, 2.08, -L / 2 + .62 + i * (L - 1.24) / 3)); const z = s * (L / 2 - .035); g.add(box(.62, .52, .02, G, -.38, 2.1, z), box(.62, .52, .02, G, .38, 2.1, z)); if (v) for (const k of [-1, 1]) { const b = box(.92, .09, .02, W, k * .4, 1.42, z); b.rotation.z = k * .62; g.add(b); } for (const k of [-1, 1]) g.add(place(cyl(.08, .08, .05, mat('#fff3c4')), k * .5, 1.32, z, HALF)); } return g;
}
/** 棚車：直立肋條與中央車門 */
export function boxWagon(color = '#e6a91f', L = 3.7) { const g = deck(L), c = mat(color, { rough: .6 }), d = mat('#c98f17', { rough: .65 }); g.add(box(1.56, 1.5, L - .1, c, 0, 1.6, 0), arch(L, .82, .16, 2.34, color)); for (const s of [-1, 1]) { for (let i = 0; i < 9; i++) g.add(box(.05, 1.46, .05, d, s * .79, 1.6, -L / 2 + .12 + i * (L - .24) / 8)); g.add(box(.05, 1.3, .9, d, s * .805, 1.56, 0), box(.03, .06, L, M.black, s * .8, .9, 0)); } return g; }
/** 平車；load 為上面的配重箱與黃色燈 */
export function flatCar(L = 2.9, load = true) { const g = deck(L); g.add(box(1.6, .1, L, mat('#2a2b2c', { rough: .75 }), 0, .86, 0)); if (load) g.add(box(1.2, .42, .7, M.black, 0, 1.12, -L * .24), cone(.13, .14, mat('#e8a21b'), .3, 1.4, -L * .24, 12)); return g; }
export function tankCar(color = '#aeb4b6', L = 3.8) { const g = deck(L), c = mat(color, { rough: .45, metal: .35 }), t = place(cyl(.66, .66, L - .3, c, 0, 0, 0, 28), 0, 1.58, 0, HALF); g.add(t); for (const s of [-1, 1]) { const e = sph(.66, c, 0, 1.58, s * (L / 2 - .15), 24); e.scale.z = .28; g.add(e, box(1, .4, .16, M.black, 0, 1, s * L * .3), place(torus(.67, .025, M.iron), 0, 1.58, s * L * .24)); } g.add(cyl(.22, .22, .24, c, 0, 2.32, 0, 18), box(.5, .03, L * .5, M.iron, 0, 2.28, 0)); return g; }
/** 空的運蔗車：兩側立桿 */
export function stakeWagon(L = 3.5) { const g = deck(L); g.add(box(1.5, .08, L, mat('#3a3431', { rough: .85 }), 0, .86, 0)); for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) g.add(rod([s * .7, .85, -L / 2 + .1 + i * (L - .2) / 4], [s * .78, 2.05, -L / 2 + .1 + i * (L - .2) / 4], .03, M.black, 6)); for (const y of [1.25, 1.7]) g.add(rod([s * .75, y, -L / 2 + .08], [s * .75, y, L / 2 - .08], .02, M.black, 6)); } return g; }

/* ---------- 依現場照片補上的車廂 ---------- */
// 車身文字共用一張貼圖：[x, y, 寬, 高]
const MARK = { caboose: [0, 0, 512, 256], wing: [520, 0, 290, 150], warn: [520, 160, 256, 128], 810: [0, 270, 320, 150], 845: [330, 300, 320, 150], 804: [660, 300, 320, 150] };
let marks; const markMat = () => marks ||= (() => { const m = new THREE.MeshStandardMaterial({ map: canvasTex(1024, 512, g => {
  drawWing(g, [190, 70, 130], '#e09a1c'); drawWing(g, MARK.wing, '#1b1c1f'); for (const n of ['810', '845', '804']) drawNo(g, MARK[n], n);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#f4efe2'; g.font = '700 46px "Noto Sans TC",sans-serif'; g.fillText('守', 150, 60); g.fillText('車', 372, 60); g.font = '700 22px "Noto Sans TC",sans-serif'; g.fillText('請勿攀爬', 60, 50); g.fillText('以策安全', 60, 80); [...'禁止搭乘'].forEach((c, i) => g.fillText(c, 480, 40 + i * 30));
  g.fillStyle = '#c9c79a'; g.fillRect(...MARK.warn); g.fillStyle = '#a3352c'; g.font = '700 44px "Noto Sans TC",sans-serif'; g.fillText('請勿攀爬', 648, 200); g.fillText('以策安全', 648, 250);
}), roughness: .6, alphaTest: .4 }); m.map.anisotropy = 4; return m; })();
/** 貼在車側的文字；s 為左右側 */
const mark = (k, w, h, x, y, z, s) => { const [a, b, c, d] = MARK[k], q = new THREE.PlaneGeometry(w, h), uv = q.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, (a + uv.getX(i) * c) / 1024, 1 - (b + (1 - uv.getY(i)) * d) / 512); const m = new THREE.Mesh(q, markMat()); m.position.set(s * x, y, z); m.rotation.y = s * HALF; m.receiveShadow = true; return m; };
/** 車頭的編號牌：蓋在大量複製的車頭上，list 的 no 為編號 */
export function numberPlates(list) { const g = group(); for (const c of list) { if (!c.no) continue; const o = group(); for (const s of [-1, 1]) o.add(mark(c.no, .32, .15, .935, 1.7, -1.46, s)); o.position.set(c.x, 0, c.z); o.rotation.y = c.ry; g.add(o); } bake(g); return g; }
/** 810 號打開的引擎蓋側門與裡面的引擎（外形示意）；只有車頭右側開著 */
export function openHood(c) {
  const g = group(), P = mat('#93a3a8', { rough: .5 }), B = mat('#6f2430', { rough: .5 }), H = mat('#77564a', { rough: .55 }), W = mat('#e9e8e2', { rough: .6 }), x = -.79;
  g.add(box(.04, .98, 1.1, mat('#17181a', { rough: .9 }), x, 1.62, -.06), box(.1, .74, .3, P, x - .04, 1.66, -.42));
  for (let i = 0; i < 4; i++) g.add(rod([x - .05, 1.26 + i * .07, -.24], [x - .05, 1.22 + i * .08, .44], .026, P, 8)); for (let i = 0; i < 4; i++) g.add(place(cyl(.05, .05, .08, P, 0, 0, 0, 14), x - .05, 1.58, -.12 + i * .15, 0, 0, HALF)); g.add(rod([x - .04, 2.02, -.26], [x - .05, 1.6, .46], .014, P, 6));
  for (const z of [-.62, .5]) { g.add(box(.5, .72, .025, B, x - .25, 1.48, z), box(.5, .11, .027, W, x - .25, 1.895, z), box(.5, .16, .025, H, x - .25, 2.03, z)); for (let i = 0; i < 8; i++) g.add(box(.36, .012, .04, M.black, x - .25, 1.5 + i * .045, z)); }
  g.position.set(c.x, 0, c.z); g.rotation.y = c.ry; fuse(g); bake(g); return g;
}
const WIRE = '#8a5a14';
/** 守車：鐵絲網窗、開著的車門、踏板與藍色長椅 */
export function caboose(color = '#e09a1c', L = 3.8) {
  const g = deck(L), c = mat(color, { rough: .6 }), W = mat(WIRE, { rough: .7 }), U = mat('#2f6aa3', { rough: .6 }), a = -L / 2 + .05, b = L / 2 - .05, y0 = .84, y1 = 2.5, w0 = -.42, w1 = 1.3, d0 = -1.6, d1 = -.95, H = (x, z0, z1, lo, hi, m = c, t = .05) => box(t, hi - lo, z1 - z0, m, x, (lo + hi) / 2, (z0 + z1) / 2);
  g.add(box(1.6, .06, L - .1, mat('#4a4038', { rough: .9 }), 0, .86, 0), arch(L + .12, .86, .24, y1, color), box(.4, .06, 2, U, .5, 1.25, .4), box(.05, .34, 2, U, .34, 1.06, .4));
  for (const s of [-1, 1]) { const x = s * .79;
    g.add(H(x, a, d0, y0, y1), H(x, d1, w0, y0, y1), H(x, w1, b, y0, y1), H(x, w0, w1, y0, 1.72), H(x, w0, w1, 2.32, y1), H(x, d0, d1, 2.4, y1)); // 車側，留出門洞與窗洞
    for (const z of [w0, (w0 + w1) / 2, w1]) g.add(box(.09, .66, .05, c, x, 2.02, z)); for (const y of [1.72, 2.32]) g.add(box(.09, .05, w1 - w0, c, x, y, (w0 + w1) / 2));
    for (let i = 1; i < 17; i++) g.add(box(.01, .6, .012, W, x, 2.02, w0 + i * (w1 - w0) / 17)); for (let i = 1; i < 7; i++) g.add(box(.01, .012, w1 - w0, W, x, 1.72 + i * .6 / 7, (w0 + w1) / 2)); // 鐵絲網
    g.add(box(.55, 1.5, .04, c, s * .5, 1.63, d0 + .03)); for (const z of [d0 - .07, d1 + .07]) g.add(pipe([[x, 2, z], [x + s * .08, 1.95, z], [x + s * .08, 1.3, z], [x, 1.25, z]], .016, c, 6)); g.add(rod([x, 1.5, d0], [x, 1.5, d1], .012, W, 6));
    g.add(box(.26, .04, .6, c, s * .92, .52, (d0 + d1) / 2)); for (const z of [d0, d1]) g.add(box(.05, .34, .04, c, s * .82, .69, z)); g.add(mark('caboose', 1.9, .82, .818, 1.36, .36, s));
    const z = s > 0 ? b : a; g.add(box(1.58, .88, .05, c, 0, 1.28, z), box(1.58, .2, .05, c, 0, 2.42, z)); for (const k of [-1, 1]) g.add(box(.42, .62, .05, c, k * .58, 2.02, z)); for (let i = 1; i < 8; i++) g.add(box(.012, .6, .01, W, -.37 + i * .092, 2.02, z), box(.74, .012, .01, W, 0, 1.72 + i * .075, z)); g.add(box(1.4, .16, .05, c, 0, 2.58, z)); }
  return g;
}
/** 黑色圓筒罐車：罐體架在平車上，四角有橘色鋼柱 */
export function blackTank(L = 4.2) {
  const g = deck(L), K = mat('#1b1d21', { rough: .38, metal: .2 }), D = mat('#33291f', { rough: .8 }), O = mat('#e8912a', { rough: .5 }), l = L - .75; g.add(box(1.64, .06, L, K, 0, .87, 0)); for (const s of [-1, 1]) g.add(box(.05, .2, L, D, s * .82, .76, 0));
  g.add(place(cyl(.68, .68, l, K, 0, 0, 0, 32), 0, 1.78, 0, HALF), place(torus(.683, .01, M.iron), 0, 1.78, .1), cyl(.2, .2, .16, K, 0, 2.5, .2, 18), cyl(.25, .25, .04, K, 0, 2.59, .2, 18), box(.08, .06, .3, K, 0, 2.62, -.02));
  for (const e of [-1, 1]) { g.add(box(1.3, .12, .14, K, 0, .96, e * l * .32)); for (const s of [-1, 1]) g.add(box(.1, .3, .12, K, s * .4, 1.12, e * l * .32), rod([s * .5, .9, e * (L / 2 - .08)], [s * .42, 1.36, e * (l / 2 - .02)], .035, K, 6), box(.07, 1.75, .07, O, s * .78, 1.75, e * (L / 2 - .12)), rod([s * .78, 2.58, e * (L / 2 - .12)], [s * .42, 2.36, e * (l / 2 - .02)], .025, O, 6)); }
  for (const s of [-1, 1]) for (const [y, x] of [[2.12, .63], [1.55, .68]]) g.add(pipe([[s * x, y, -.3], [s * (x + .09), y, -.3], [s * (x + .09), y, .1], [s * x, y, .1]], .012, K, 6)); g.add(mark('warn', .46, .23, .7, 1.8, -.95, 1), mark('warn', .46, .23, .7, 1.8, .95, -1)); return g;
}
/** 黑色長方形水箱車，橘色扶手 */
export function boxTank(L = 3.4) {
  const g = deck(L), K = mat('#1f2023', { rough: .45 }), O = mat('#e8a25a', { rough: .55 }); g.add(box(1.62, .1, L, K, 0, .86, 0), box(1.14, .6, L - .9, K, 0, 1.22, 0), box(1.18, .03, L - .86, K, 0, 1.53, 0), box(.5, .18, .36, O, .2, 1.63, .7));
  for (const s of [-1, 1]) { for (const z of [-1, 1]) g.add(pipe([[s * .74, .9, z * 1.5], [s * .74, 1.68, z * 1.5], [s * .74, 1.68, z * .6]], .022, O, 8), rod([s * .74, .9, z * 1.05], [s * .74, 1.68, z * 1.05], .02, O, 6), box(.2, .03, .3, O, s * .88, .66, z * 1.3)); g.add(mark('wing', .26, .135, .576, 1.3, 0, s)); } return g;
}
/** 黑色矮邊車；h 為側板高度，ribs 為外側肋條 */
export function sideWagon({ L = 3.1, h = .5, color = '#242629', ribs = 0, logo = true } = {}) { const g = deck(L), c = mat(color, { rough: .7 }), d = mat('#17181a', { rough: .8 }); g.add(box(1.6, .08, L, d, 0, .86, 0)); for (const s of [-1, 1]) { g.add(box(.05, h, L - .1, c, s * .77, .9 + h / 2, 0), box(1.56, h, .05, c, 0, .9 + h / 2, s * (L / 2 - .08)), box(.08, .05, L - .06, d, s * .77, .92 + h, 0)); for (let i = 0; i < ribs; i++) g.add(box(.05, h, .06, d, s * .81, .9 + h / 2, -L / 2 + .15 + i * (L - .3) / (ribs - 1))); if (logo) g.add(mark('wing', .3, .155, .8, .92 + h / 2, .3, s)); } return g; }
/** 橘色框架工作車；crew 為有屋頂的一節（綠色桶子），另一節放木桌椅 */
export function frameWagon(crew = false, L = crew ? 3.3 : 4.1) {
  const g = deck(L), O = mat(crew ? '#e8a62a' : '#c97a2e', { rough: .6 }), G = mat('#1f7a4d', { rough: .5 }), N = mat('#8f5a2c', { rough: .8 }), w = .7, a = crew ? -L / 2 + .1 : -L / 2 + .95, b = L / 2 - .1; g.add(box(1.56, .07, L, mat('#3b3f3c', { rough: .85 }), 0, .86, 0)); // 沒有框架的那一段靠近車頭
  for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) g.add(box(.06, 1.62, .06, O, s * w, 1.7, a + i * (b - a) / 3)); for (const y of [1.65, 2.5]) g.add(box(.05, .06, b - a, O, s * w, y, (a + b) / 2)); for (const z of [a, b]) g.add(box(w * 2, .06, .05, O, 0, 2.5, z)); if (crew) g.add(rod([s * w, 2.05, a], [s * w, 2.48, a + .5], .02, O, 6), rod([s * w, .95, b], [s * w, 1.6, b - .9], .02, O, 6)); }
  if (crew) g.add(arch(L, .8, .16, 2.54, '#a8683c'), cyl(.28, .28, .7, G, -.3, 1.25, .8, 20), cyl(.28, .28, .7, G, .32, 1.25, .5, 20), box(.8, .55, .7, mat('#d9b36a', { rough: .7 }), 0, 1.18, -.7));
  else { g.add(box(.7, .05, .6, N, -.25, 1.42, .05), box(.6, .4, .6, mat('#4d8f94', { rough: .7 }), .3, 1.1, 1.1), box(.55, .5, .5, O, -.35, 1.15, 1.15), box(.46, .04, .42, O, .34, 1.3, -.1), box(.46, .4, .04, O, .34, 1.55, .12)); for (const x of [-.55, .05]) for (const z of [-.2, .3]) g.add(box(.05, .52, .05, N, x, 1.15, z)); for (const x of [.15, .53]) for (const z of [-.28, .08]) g.add(box(.04, .4, .04, O, x, 1.1, z)); } return g;
}
let sea; const seaTex = () => sea ||= canvasTex(512, 128, g => { g.fillStyle = '#7fb4d6'; g.fillRect(0, 0, 512, 128); const r = rng(14); for (let i = 0; i < 14; i++) { g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(r() * 512, 14 + r() * 40, 20 + r() * 26, 7, 0, 0, 7); g.fill(); } g.fillStyle = '#4f86b4'; g.beginPath(); g.moveTo(0, 128); for (let x = 0; x <= 512; x += 32) g.lineTo(x, 74 + r() * 26); g.lineTo(512, 128); g.fill(); for (let i = 0; i < 40; i++) { g.fillStyle = ['#e9eef0', '#3f7a86', '#a9cfe0'][i % 3]; g.fillRect(r() * 512, 88 + r() * 36, 8 + r() * 22, 3); } }); // 藍色風景（示意，不是原圖）
/** 黑色框架的彩繪客車，上半部掛著擋風布 */
export const muralCoach = () => greenCoach({ color: '#25282a', roof: '#4a4c4a', tex: seaTex, cloth: mat('#cfc8a6', { rough: .8 }) });

/** 淺藍色軌道車：兩頭有斜擋風玻璃與置物箱，中間開放；北端兩側的車門開著 */
export function railcar(color = '#3f8fd0', L = 4.8) {
  const g = deck(L), c = mat(color, { rough: .5 }), d = mat('#2f73ad', { rough: .6 }), W = mat('#c9dcea', { rough: .6 }), R = mat('#b3352c', { rough: .5 }), F = 1.66, top = 2.5, wy = 1.62; g.add(box(1.5, .06, F * 2, M.black, 0, .86, 0), arch(F * 2 - .42, .84, .13, top, color));
  for (const e of [-1, 1]) {
    g.add(box(1.56, wy - .84, .04, c, 0, (wy + .84) / 2, e * F), box(1.3, .04, .66, d, 0, .86, e * (F + .34)), box(1.3, .5, .03, c, 0, 1.1, e * (F + .67))); for (const s of [-1, 1]) g.add(box(.03, .5, .66, c, s * .65, 1.1, e * (F + .34)), place(cyl(.07, .07, .012, M.black, 0, 0, 0, 16), s * .3, 1.42, e * (F + .024), HALF));
    const w = group(), h = Math.hypot(top - wy, .26); for (const y of [.05, h - .07]) w.add(box(1.56, y < .1 ? .1 : .16, .04, c, 0, y, 0)); for (const x of [-.74, 0, .74]) w.add(box(x ? .1 : .12, h, .04, c, x, h / 2, 0)); for (const x of [-.37, .37]) w.add(box(.6, h - .2, .012, M.glass, x, h / 2, 0)); w.position.set(0, wy, e * F); w.rotation.x = -e * Math.atan(.26 / (top - wy)); g.add(w); // 往後斜的擋風玻璃
    g.add(box(1.4, .05, .34, d, 0, 1.55, e * (F - .19)), box(.5, .4, .4, c, .35, 1.08, e * (F - .55)), rod([-.2, 1.55, e * (F - .3)], [-.28, 1.85, e * (F - .42)], .018, R, 6), rod([.1, .9, e * (F - .75)], [.14, 1.6, e * (F - .7)], .018, R, 6));
  }
  for (const s of [-1, 1]) { const x = s * .77; g.add(box(.05, .08, F * 2 - .5, c, x, top - .02, 0), box(.05, .12, 2.1, M.black, x, .84, -.05)); for (const z of [1.38, .78, -.72, -1.36]) g.add(box(.06, top - .86, .06, c, x, (top + .86) / 2, z));
    g.add(box(.045, .72, .28, c, x, 1.22, F - .14), box(.045, .72, .94, c, x, 1.22, -F + .47), box(.05, .08, .95, W, x + s * .003, 1.42, -F + .47), box(.05, .08, .28, W, x + s * .003, 1.42, F - .14)); // 車側；南端是關著的門
    g.add(box(.62, .72, .035, c, s * 1.09, 1.24, 1.38), box(.62, .08, .042, W, s * 1.09, 1.42, 1.38), box(.62, .05, .035, c, s * 1.09, 2.42, 1.38), box(.04, .85, .035, c, s * 1.38, 2.02, 1.38), box(.04, .85, .035, c, s * .8, 2.02, 1.38)); // 打開的車門
    g.add(rod([x, 1.45, -.72], [x, 1.45, -.25], .016, c, 6), rod([x, 1.45, -.25], [x, .9, -.25], .016, c, 6)); }
  g.add(box(.62, .32, 1.1, M.black, .1, 1.12, 0), mark('warn', .34, .17, .425, 1.13, .1, 1)); return g;
}
/** 土黃色柵欄車：上半部為直立木條 */
export function slatWagon(L = 3.7) {
  const g = deck(L), c = mat('#cfa273', { rough: .75 }), o = mat('#d9932f', { rough: .65 }), D = mat('#5a4030', { rough: .85 }); g.add(box(1.5, .06, L - .1, D, 0, .86, 0), box(1.56, .1, L - .04, D, 0, .84, 0), arch(L + .06, .83, .22, 2.46, '#b98a55'));
  for (const s of [-1, 1]) { g.add(box(.05, .78, L - .1, c, s * .77, 1.28, 0), box(.05, .08, L - .1, c, s * .77, 2.44, 0), box(.06, .03, L - .1, D, s * .772, 1.5, 0)); for (let i = 0; i < 13; i++) g.add(box(.04, .76, i % 4 ? .06 : .1, o, s * .77, 2.04, -L / 2 + .1 + i * (L - .2) / 12)); const z = s * (L / 2 - .05); g.add(box(1.58, 1.58, .05, c, 0, 1.68, z), box(1.3, .14, .05, c, 0, 2.52, z)); } return g;
}

export const KIND = { green: () => greenCoach(), mural: muralCoach, blue: () => coach('#1f3f8c'), sky: () => railcar(), slat: () => slatWagon(), yellow: () => boxWagon(), long: () => boxWagon('#e8e6da', 5.4), caboose: () => caboose(), peach: () => caboose('#dba679'), flat: () => flatCar(), plain: () => flatCar(2.9, false), btank: () => blackTank(), ltank: () => tankCar('#25282c', 4.6), boxtank: () => boxTank(), greentank: () => tankCar('#1f7a4d', 3.3), low: () => sideWagon(), navy: () => sideWagon({ L: 2.9, h: .62, color: '#2d3a4d' }), high: () => sideWagon({ L: 3.6, h: 1.25, ribs: 7, logo: false }), frame: () => frameWagon(), crew: () => frameWagon(true), cane: () => stakeWagon(), loco: () => hitachiLoco('') };
/** 同型車輛共用模型：把原型合批後以 InstancedMesh 複製。list=[{x,z,ry}…] */
export function stamp(proto, list) {
  proto.traverse(o => { o.userData.dyn = false; }); fuse(proto); bake(proto); proto.updateMatrixWorld(true); const out = group(), m = new THREE.Matrix4(), q = new THREE.Object3D();
  proto.traverse(o => { if (!o.isMesh || o.isInstancedMesh) return; const I = new THREE.InstancedMesh(o.geometry, o.material, list.length); list.forEach((p, i) => { q.position.set(p.x, p.y || 0, p.z); q.rotation.set(0, p.ry || 0, 0); q.scale.setScalar(p.s || 1); q.updateMatrix(); I.setMatrixAt(i, m.multiplyMatrices(q.matrix, o.matrixWorld)); }); I.castShadow = o.castShadow; I.receiveShadow = true; I.computeBoundingSphere(); out.add(I); }); return out;
}

/* ---------- 農機具與重機具（外形示意） ---------- */
const tyre = (r, w, x, y, z, hub = '#d9b23a') => group(place(cyl(r, r, w, mat('#26262a', { rough: .95 }), 0, 0, 0, 22), x, y, z, 0, 0, HALF), place(cyl(r * .5, r * .5, w + .03, mat(hub, { rough: .6 }), 0, 0, 0, 16), x, y, z, 0, 0, HALF));
const crawler = (L, x, c = '#3a3936') => { const g = group(box(.42, .5, L - .5, mat(c, { rough: .8 }), x, .42, 0)); for (const s of [-1, 1]) g.add(place(cyl(.33, .33, .42, mat(c, { rough: .8 }), 0, 0, 0, 18), x, .42, s * (L / 2 - .28), 0, 0, HALF)); for (let i = 0; i < 9; i++) g.add(box(.46, .05, .1, M.black, x, .7, -L / 2 + .4 + i * (L - .8) / 8)); return g; };
const TOOL = {
  tractor(c) { const m = mat(c, { rough: .55 }), g = group(box(.72, .62, 1.7, m, 0, 1.12, .75), box(.74, .5, .05, M.black, 0, 1.1, 1.62), box(.9, .3, 1.1, m, 0, .85, -.6), box(.5, .1, .45, M.black, 0, 1.2, -.62), box(.5, .45, .08, M.black, 0, 1.45, -.86), rod([.28, 1.4, .9], [.28, 2.15, .9], .035, M.iron), rod([0, 1.25, -.1], [0, 1.55, -.3], .025, M.iron), place(torus(.19, .02, M.black), 0, 1.57, -.31, -1.05)); for (const s of [-1, 1]) { g.add(tyre(.74, .36, s * .72, .74, -.62), tyre(.4, .24, s * .58, .4, 1.3), box(.4, .06, 1, m, s * .72, 1.54, -.6)); for (const z of [-1.05, .05]) g.add(rod([s * .52, 1.1, z], [s * .52, 2.42, z], .03, M.black, 6)); } g.add(box(1.3, .06, 1.5, m, 0, 2.45, -.5)); return g; },
  dozer(c) { const m = mat(c, { rough: .5 }), g = group(crawler(3.2, -.8), crawler(3.2, .8), box(1.1, .8, 1.7, m, 0, 1.15, .55), box(1.05, .7, .05, M.black, 0, 1.12, 1.42), box(1.3, .35, 1.2, m, 0, .95, -.8), box(.6, .5, .5, M.black, 0, 1.35, -.75), rod([.3, 1.5, .8], [.3, 2.2, .8], .05, M.iron)); for (const s of [-1, 1]) { g.add(box(.12, .16, 2.4, m, s * 1.12, .5, 1)); for (const z of [-1.3, -.2]) g.add(rod([s * .6, 1.1, z], [s * .6, 2.4, z], .035, m, 6)); } g.add(box(1.4, .07, 1.4, m, 0, 2.42, -.75), box(2.7, .85, .1, m, 0, .55, 2.25)); return g; },
  loader(c) { const m = mat(c, { rough: .5 }), g = group(box(1.9, .5, 1.9, m, 0, .95, -1), box(1.5, 1.1, 1.3, m, 0, 1.75, -1), box(1.52, .5, 1.1, mat('#5b6a70', { rough: .2 }), 0, 1.95, -1), box(1.7, .1, 1.5, m, 0, 2.34, -1), box(1.7, .8, 1.5, m, 0, 1.15, 1), box(1.3, .05, 1.1, M.black, 0, 1.57, 1)); for (const x of [-1, 1]) for (const z of [-1.1, 1.1]) g.add(tyre(.6, .42, x * .98, .6, z)); return g; },
  truck(c) { const g = group(box(1.7, .16, 5.2, M.iron, 0, .8, 0), box(1.75, 1.15, 1.25, mat('#b8543f', { rough: .55 }), 0, 1.5, 1.95), box(1.6, .5, .04, mat('#8fb0b6', { rough: .15 }), 0, 1.75, 2.59), place(cyl(.72, .72, 3.2, mat(c, { rough: .4 }), 0, 0, 0, 26), 0, 1.65, -.55, HALF), cyl(.26, .26, .2, M.iron, 0, 2.42, -.3)); for (const x of [-1, 1]) for (const z of [-1.7, 1.8]) g.add(tyre(.46, .28, x * .78, .46, z)); return g; },
  trailer(c) { const m = mat(c, { rough: .6 }), g = group(box(2, .12, 5, m, 0, .9, 0), rod([0, .8, 2.5], [0, .55, 3.6], .05, m)); for (const s of [-1, 1]) { for (let i = 0; i < 8; i++) g.add(box(.05, 1.3, .05, m, s * .98, 1.6, -2.45 + i * .7)); for (const y of [1.3, 1.75, 2.2]) g.add(box(.05, .06, 5, m, s * .98, y, 0)); for (const z of [-1, 0]) g.add(tyre(.45, .26, s * .82, .45, z)); g.add(box(2, .06, .05, m, 0, 2.2, s * 2.47), box(2, .06, .05, m, 0, 1.5, s * 2.47)); } return g; },
  harrow(c) { const m = mat(c, { rough: .7 }), g = group(); for (const x of [-.75, 0, .75]) g.add(box(.1, .12, 4.8, m, x, .8, 0)); for (let i = 0; i < 6; i++) { g.add(box(1.7, .1, .1, m, 0, .8, -2.2 + i * .88)); for (const x of [-.7, -.2, .3, .8]) g.add(rod([x, .8, -2.2 + i * .88], [x, .12, -2.4 + i * .88], .035, M.iron, 6)); } g.add(rod([0, .8, 2.4], [0, .6, 3.3], .06, m)); return g; },
  disc(c) { const m = mat(c, { rough: .75 }), g = group(box(2.1, .12, .12, m, 0, .82, .3), box(2.1, .12, .12, m, 0, .82, -.3), box(.12, .12, 1.4, m, 0, .82, .3)); for (let i = 0; i < 7; i++) { const x = -.9 + i * .3; g.add(place(cyl(.34, .34, .025, M.iron, 0, 0, 0, 20), x, .36, -.3, 0, .32, HALF), rod([x, .8, -.3], [x, .36, -.3], .02, m, 5)); } return g; },
  plough(c) { const m = mat(c, { rough: .75 }), g = group(rod([-.5, .8, -1.2], [.4, .8, 1.3], .06, m), rod([.4, .8, -1.1], [.4, .8, 1.3], .05, m), rod([.4, .8, 1.3], [0, 1.4, 1.3], .04, m)); for (let i = 0; i < 3; i++) { const b = box(.06, .5, .6, M.iron, -.4 + i * .33, .35, -1 + i * .8, .55); b.rotation.x = .25; g.add(b, rod([-.35 + i * .33, .8, -1 + i * .8], [-.35 + i * .33, .4, -1 + i * .8], .035, m, 6)); } g.add(tyre(.26, .1, .7, .26, .2, '#777')); return g; },
  rake(c) { const m = mat(c, { rough: .8 }), g = group(rod([-1.7, .75, -.8], [1.7, .75, .8], .05, m)); for (let k = 0; k < 4; k++) { const x = -1.35 + k * .9, z = -.63 + k * .42; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; g.add(rod([x, .72, z], [x + Math.cos(a) * .14, .72 + Math.sin(a) * .68, z + Math.cos(a) * .66], .014, M.iron, 4)); } const t = torus(.5, .02, m, x, .72, z); t.rotation.y = HALF - .2; g.add(t); } return g; },
  boom(c) { const m = mat(c, { rough: .6 }), g = group(box(1.5, .5, 1.7, mat('#d9d6cb', { rough: .6 }), 0, .85, -4.8), box(.9, .8, .8, M.iron, .1, 1.4, -4.9)); for (const s of [-1, 1]) { g.add(tyre(.42, .26, s * .85, .42, -4.8), rod([s * .22, 1.3, -4.2], [s * .12, 1.05, 5.4], .05, m, 6)); } for (let i = 0; i < 12; i++) g.add(rod([-.2, 1.27, -4 + i * .78], [.2, 1.25, -3.6 + i * .78], .025, m, 5)); g.add(box(1, .6, .12, m, 0, .6, 5.45), rod([0, 1.05, 5.4], [0, .3, 5.4], .05, m)); return g; },
  frame(c) { const m = mat(c, { rough: .65 }), g = group(); for (const x of [-1, 1]) { for (const z of [-1.6, 0, 1.6]) g.add(box(.1, 1.7, .1, m, x, .95, z)); g.add(box(.1, .1, 3.3, m, x, 1.8, 0), box(.1, .1, 3.3, m, x, .3, 0)); } for (const z of [-1.6, 0, 1.6]) g.add(box(2.1, .1, .1, m, 0, 1.8, z), box(2.1, .1, .1, m, 0, .3, z)); g.add(box(1.4, .8, 1.2, M.iron, 0, .75, .7)); return g; },
  wheel(c) { const m = mat(c, { rough: .55 }), g = group(cyl(1.15, 1.25, .1, M.concrete, 0, .05, 0, 28), cyl(.12, .12, 1.1, m, 0, .6, 0)); g.add(place(torus(.75, .07, m), 0, 1, 0)); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; g.add(rod([0, 1, 0], [Math.cos(a) * .75, 1 + Math.sin(a) * .75, 0], .03, m, 6)); } g.add(place(cyl(.17, .17, .24, m), 0, 1, 0, HALF)); return g; },
  conveyor(c) { const m = mat(c, { rough: .55 }), g = group(); const S = z => .55 + (z + 3.1) * .24; for (const s of [-1, 1]) g.add(rod([s * .5, S(-3.1), -3.1], [s * .5, S(3.1), 3.1], .07, m), rod([s * .5, S(.9), .9], [s * .6, .1, .5], .05, m), rod([s * .5, S(2.3), 2.3], [s * .6, .1, 2.6], .05, m), tyre(.36, .2, s * .72, .36, -.6)); const b = box(.86, .05, 6.3, M.black, 0, 1.33, 0); b.rotation.x = -Math.atan(.24); g.add(b); for (let i = 0; i < 9; i++) g.add(box(1, .06, .06, m, 0, S(-2.9 + i * .72) + .07, -2.9 + i * .72)); return g; },
  pipe(c) { const m = mat(c, { rough: .45 }), g = group(pipe([[.1, .4, -.8], [.05, .4, 5.7], [4.6, .4, 6.5]], .17, m, 16)); for (const [x, z] of [[.1, .4], [.07, 2.6], [.05, 4.8], [1.8, 6], [3.6, 6.3]]) g.add(place(torus(.2, .05, M.iron), x, .4, z, 0, z > 5.7 ? HALF : 0), box(.3, .3, .2, M.concrete, x, .13, z)); g.add(cyl(.32, .36, .6, mat('#2f6b86', { rough: .5 }), .1, .32, -1), place(torus(.2, .025, M.red), .1, .95, -1, HALF)); return g; }
};
export const tool = (kind, color) => TOOL[kind](color);
export const TOOL_NAME = { tractor: '曳引機', dozer: '履帶式機具', loader: '輪式機具', truck: '白色罐體機具', trailer: '黃色拖車', harrow: '耙具', disc: '圓盤類農具', plough: '犁具', rake: '輪式耙具', boom: '長臂機具', frame: '框架型機具', wheel: '輪形機件', conveyor: '輸送機類機具', pipe: '白色管線' };
