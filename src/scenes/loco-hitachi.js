// 日立牌內燃機車：外形、駕駛艙與儀表板
// 依據：802 號現場照片（編號、排氣管、一黃二白的頭燈）與同型 853 號近照（駕駛艙、儀表板、車尾、走行部）
// 座標：車頭（引擎蓋）朝 +z，軌面高 .23，車架上緣 1.05
import { THREE, box, cyl as cyl0, sph as ball, group, place, at, mat, M, rod as rod0, canvasTex, rng, clamp, bake, FONT } from '../core/kit.js';

const HALF = Math.PI / 2, L = 5.3, FRONT = L / 2, REAR = -L / 2;
const MAROON = '#6f2430', BROWN = '#77564a', TURQ = '#74b0a3', ORANGE = '#eda02a';
const DECK = 1.05, HOOD = 2.24, HZ0 = -1.02, HZ1 = 2.44, HW = .78, CW = .92, CZ0 = -2.6, CZ1 = -1.02; // 引擎蓋與駕駛室範圍
const BAND0 = 1.84, BAND1 = 1.95;

/* ---------- 形狀 ---------- */
const poly = pts => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); return s; };
/** 圓角矩形；k 傳入 Shape 或 Path（開孔） */
function rr(cx, cy, w, h, r, K = THREE.Path) { const s = new K(), a = cx - w / 2, b = cy - h / 2, c = a + w, d = b + h; s.moveTo(a + r, b); s.lineTo(c - r, b); s.quadraticCurveTo(c, b, c, b + r); s.lineTo(c, d - r); s.quadraticCurveTo(c, d, c - r, d); s.lineTo(a + r, d); s.quadraticCurveTo(a, d, a, d - r); s.lineTo(a, b + r); s.quadraticCurveTo(a, b, a + r, b); return s; }
function plate(shape, holes, depth, m, x = 0, y = 0, z = 0, ry = 0) { shape.holes = holes; const o = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: LITE ? 3 : 7 }), m); o.castShadow = o.receiveShadow = true; return place(o, x, y, z, 0, ry); }
/** 側牆：形狀的橫軸是車長方向，x0 是靠車內或車外較小的 x */
const side = (shape, holes, d, m, x0) => plate(shape, holes, d, m, x0 + d, 0, 0, -HALF);
const xcyl = (r, w, m, x, y, z, seg = 18) => place(cyl(r, r, w, m, 0, 0, 0, seg), x, y, z, 0, 0, HALF);
const zcyl = (r, w, m, x, y, z, seg = 18, r2 = r) => place(cyl(r, r2, w, m, 0, 0, 0, seg), x, y, z, HALF);
/** LITE：製作大量複製的簡化版時，降低圓形零件的面數，並省略螺栓 */
let LITE = false; const N = s => LITE ? Math.max(5, Math.round(s * .45)) : s;
const cyl = (a, b, h, m, x = 0, y = 0, z = 0, s = 24) => cyl0(a, b, h, m, x, y, z, N(s)), rod = (a, b, r, m, s = 10) => rod0(a, b, r, m, N(s));
const pipe = (p, r, m, s = 10) => group(p.slice(1).map((b, i) => rod(p[i], b, r, m, s)), LITE ? [] : p.slice(1, -1).map(q => ball(r * 1.05, m, ...q, Math.max(6, s))));
/** 小零件多，圓環依大小決定面數 */
const torus = (R, r, m, x = 0, y = 0, z = 0, arc = 6.2832, seg = R < .035 ? 10 : R < .08 ? 20 : 34) => { const o = new THREE.Mesh(new THREE.TorusGeometry(R, r, LITE ? 4 : R < .02 ? 5 : 6, N(seg), arc), m); o.castShadow = o.receiveShadow = true; return place(o, x, y, z); };
const sph = (r, m, x, y, z, seg = 14) => ball(r, m, x, y, z, N(seg));
const bolt = (x, y, z, m, r = .014) => LITE ? group() : zcyl(r, .012, m, x, y, z, 6);

/* ---------- 貼圖：銘牌、儀表面、標籤共用一張，整輛車只多一次繪製 ---------- */
const AW = 2048, AH = 1024;
const DIAL = { water: [0, 380], conv: [240, 380], amp: [480, 380], oil: [720, 380], rpm: [960, 380], air: [1200, 380], press: [1440, 380] };
const R = {
  hazard: [0, 0, 1024, 360], speed: [1040, 0, 360, 360], no: [1420, 0, 320, 150], blank: [1420, 340, 320, 36], oval: [1420, 165, 290, 165], wing: [1750, 0, 290, 150], round: [1750, 170, 130, 130], newera: [1890, 170, 150, 150],
  lens: [1700, 390, 220, 220], l_water: [0, 640, 330, 64], l_conv: [340, 640, 400, 64], l_amp: [750, 640, 330, 64], l_a: [1090, 640, 330, 64], l_b: [1430, 640, 330, 64], red: [0, 720, 700, 64], N: [1950, 390, 90, 90]
}; for (const k in DIAL) R['d_' + k] = [...DIAL[k], 232, 232];

function face(g, [x, y, w], { bg, fg, min, max, step, unit = '', title = '', minor = 5, red, num = 27, fmt = v => v }) {
  const c = w / 2; g.save(); g.translate(x + c, y + c); g.scale(w / 232, w / 232); g.fillStyle = '#141414'; g.beginPath(); g.arc(0, 0, 115, 0, 7); g.fill(); g.fillStyle = bg; g.beginPath(); g.arc(0, 0, 108, 0, 7); g.fill();
  const r = rng(w + x); for (let i = 0; i < 120; i++) { g.fillStyle = `rgba(70,45,20,${r() * .07})`; const a = r() * 6.3, q = 60 + r() * 45; g.beginPath(); g.arc(Math.cos(a) * q, Math.sin(a) * q, 2 + r() * 9, 0, 7); g.fill(); } // 錶面泛黃的斑點
  const A = v => Math.PI * (.75 + 1.5 * (v - min) / (max - min)); g.textAlign = 'center'; g.textBaseline = 'middle'; if (red) { g.strokeStyle = red[2] || '#d9a521'; g.lineWidth = 9; g.beginPath(); g.arc(0, 0, 97, A(red[0]), A(red[1])); g.stroke(); }
  g.strokeStyle = g.fillStyle = fg; const n = Math.round((max - min) / step) * minor; for (let i = 0; i <= n; i++) { const v = min + i * step / minor, a = A(v), big = i % minor === 0; g.lineWidth = big ? 4 : 1.8; g.beginPath(); g.moveTo(Math.cos(a) * 103, Math.sin(a) * 103); g.lineTo(Math.cos(a) * (big ? 86 : 94), Math.sin(a) * (big ? 86 : 94)); g.stroke(); if (big) { g.font = `600 ${num}px Arial`; g.fillText(fmt(v), Math.cos(a) * 66, Math.sin(a) * 66); } }
  g.font = `600 ${title.length > 6 ? 11 : 14}px Arial`; g.fillText(title, 0, -28); g.font = '600 19px Arial'; g.fillText(unit, 0, 60); g.restore();
}
const EMBLEM = '#d5d7d3';
const atlas = (cache => no => cache[no] ||= (() => {
  const t = canvasTex(AW, AH, g => {
    // 端梁警示條紋：左右對稱，由中央往下斜開
    g.fillStyle = ORANGE; g.fillRect(...R.hazard); g.fillStyle = '#17171a'; for (const s of [-1, 1]) { g.save(); g.beginPath(); g.rect(s < 0 ? 0 : 512, 0, 512, 360); g.clip(); for (let i = -1; i < 9; i++) { const x = 512 + s * (i * 104 - 40); g.beginPath(); g.moveTo(x, 0); g.lineTo(x + s * 52, 0); g.lineTo(x + s * 262, 360); g.lineTo(x + s * 210, 360); g.fill(); } g.restore(); }
    face(g, R.speed, { bg: '#e6dcc2', fg: '#231f1a', min: 0, max: 50, step: 10, unit: 'km/h', title: 'SPEED' });
    const D = (k, o) => face(g, R['d_' + k], o), dark = { bg: '#17191a', fg: '#e9e4d2' }, old = { bg: '#c9a878', fg: '#2b2119' };
    D('water', { ...dark, min: 40, max: 120, step: 20, unit: '°C', red: [70, 95, '#5f9b57'] }); D('conv', { ...dark, min: 40, max: 140, step: 20, unit: '°C', num: 23, red: [115, 140, '#c4432f'] }); D('amp', { ...dark, min: -60, max: 60, step: 30, unit: 'A', num: 24 }); D('oil', { ...dark, min: 0, max: 8, step: 2, unit: 'kg/cm²' });
    D('rpm', { bg: '#e3dac0', fg: '#26211b', min: 0, max: 2500, step: 500, unit: 'r/min', num: 21 }); D('air', { ...old, min: 0, max: 10, step: 2, unit: 'kg/cm²', title: 'PRESSURE GAUGE' }); D('press', { ...old, bg: '#a98a64', min: 0, max: 10, step: 2, unit: 'kg/cm²', title: 'PRESSURE GAUGE' });
    // 編號牌、台糖飛翼、圓徽、製造廠銘牌
    const [nx, ny, nw, nh] = R.no; g.fillStyle = MAROON; g.fillRect(nx, ny, nw, nh); g.strokeStyle = EMBLEM; g.lineWidth = 12; g.strokeRect(nx + 6, ny + 6, nw - 12, nh - 12); g.fillStyle = '#eeeee8'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 112px Arial'; g.fillText([...no].join('\u200a'), nx + nw / 2, ny + nh / 2 + 6); for (const a of [20, nw - 20]) for (const b of [20, nh - 20]) { g.beginPath(); g.arc(nx + a, ny + b, 5, 0, 7); g.fill(); }
    const [wx, wy, ww, wh] = R.wing, wc = wx + ww / 2; g.fillStyle = EMBLEM; for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(wc + s * 30, wy + 30 + i * 22); g.lineTo(wc + s * (140 - i * 24), wy + 30 + i * 22); g.lineTo(wc + s * (126 - i * 24), wy + 46 + i * 22); g.lineTo(wc + s * 30, wy + 46 + i * 22); g.fill(); }
    g.beginPath(); g.arc(wc, wy + 75, 48, 0, 7); g.fill(); g.fillStyle = MAROON; g.beginPath(); g.arc(wc, wy + 75, 39, 0, 7); g.fill(); g.fillStyle = EMBLEM; g.font = `900 50px ${FONT}`; g.fillText('糖', wc, wy + 77);
    const [rx, ry] = R.round; g.fillStyle = EMBLEM; g.beginPath(); g.arc(rx + 65, ry + 65, 60, 0, 7); g.fill(); g.strokeStyle = MAROON; g.lineWidth = 8; g.beginPath(); g.arc(rx + 65, ry + 65, 46, 0, 7); for (const k of [-22, 0, 22]) { g.moveTo(rx + 24, ry + 65 + k); g.lineTo(rx + 106, ry + 65 + k); } g.moveTo(rx + 65, ry + 20); g.lineTo(rx + 65, ry + 110); g.stroke();
    const [ox, oy, ow, oh] = R.oval; g.fillStyle = EMBLEM; g.beginPath(); g.ellipse(ox + ow / 2, oy + oh / 2, 143, 80, 0, 0, 7); g.fill(); g.fillStyle = MAROON; g.beginPath(); g.ellipse(ox + ow / 2, oy + oh / 2, 133, 70, 0, 0, 7); g.fill(); g.fillStyle = EMBLEM; g.font = '800 50px Arial'; g.fillText('HITACHI', ox + ow / 2, oy + oh / 2 + 3); g.beginPath(); g.arc(ox + ow / 2, oy + 36, 11, 0, 7); g.fill();
    g.fillStyle = TURQ; g.fillRect(...R.newera); g.fillStyle = '#3d7f73'; g.font = 'italic 700 34px Georgia,serif'; g.fillText('New-Era', R.newera[0] + 75, R.newera[1] + 84); g.font = '700 22px Georgia,serif'; g.fillText('24V', R.newera[0] + 75, R.newera[1] + 48);
    const [lx, ly, lw] = R.lens; g.fillStyle = '#e9eef0'; g.fillRect(lx, ly, lw, lw); for (let i = 0; i < 22; i++) { g.fillStyle = i % 2 ? '#c3ccd0' : '#fbfdfd'; g.fillRect(lx + i * 10, ly, 10, lw); } const gr = g.createRadialGradient(lx + 110, ly + 110, 5, lx + 110, ly + 110, 110); gr.addColorStop(0, 'rgba(255,250,225,.95)'); gr.addColorStop(.4, 'rgba(255,255,255,.1)'); gr.addColorStop(1, 'rgba(70,80,85,.6)'); g.fillStyle = gr; g.fillRect(lx, ly, lw, lw);
    // 標籤：三塊看得清楚的照抄；其他的油漆蓋住了，只留斑駁的痕跡
    const lab = (k, s, seed) => { const [x, y, w, h] = R[k], r = rng(seed); g.fillStyle = '#b39a6b'; g.fillRect(x, y, w, h); g.fillStyle = '#2a2117'; if (s) { g.font = `700 ${Math.min(46, w / s.length * .88)}px ${FONT}`; g.fillText(s, x + w / 2, y + h / 2 + 2); } for (let i = 0; i < (s ? 26 : 130); i++) { g.fillStyle = r() > .4 ? 'rgba(116,176,163,.62)' : 'rgba(60,48,32,.35)'; g.fillRect(x + r() * w * .96, y + r() * h * .9, 3 + r() * (s ? 9 : 30), 1 + r() * 8); } g.strokeStyle = '#4d8a7e'; g.lineWidth = 5; g.strokeRect(x + 2, y + 2, w - 4, h - 4); };
    lab('l_water', '引擎水溫表', 3); lab('l_conv', '動力變換器溫度表', 4); lab('l_amp', '電流表', 5); lab('l_a', '', 6); lab('l_b', '', 7);
    g.fillStyle = '#9b4a34'; g.fillRect(...R.red); g.fillStyle = 'rgba(116,176,163,.8)'; { const r = rng(12); for (let i = 0; i < 60; i++) g.fillRect(r() * 690, 720 + (r() > .5 ? r() * 12 : 52 + r() * 8), 6 + r() * 34, 5); g.fillRect(340, 720, 9, 64); }
    g.fillStyle = EMBLEM; g.fillRect(...R.blank);
  });
  t.anisotropy = 8; const m = new THREE.MeshStandardMaterial({ map: t, roughness: .55, metalness: .05 }); m.userData.shared = true; return m;
})())({});
/** 把平面的 UV 對到貼圖上的一格 */
function uvTo(geo, k, box2) { const [x, y, w, h] = R[k], uv = geo.attributes.uv, p = geo.attributes.position; for (let i = 0; i < uv.count; i++) { const u = box2 ? (p.getX(i) - box2[0]) / box2[2] : uv.getX(i), v = box2 ? (p.getY(i) - box2[1]) / box2[3] : uv.getY(i); uv.setXY(i, (x + 1 + u * (w - 2)) / AW, 1 - (y + h - 1 - v * (h - 2)) / AH); } return geo; }
const nm = o => { o.castShadow = false; o.receiveShadow = true; return o; };
const decal = (A, k, w, h, x, y, z, ry = 0) => place(nm(new THREE.Mesh(uvTo(new THREE.PlaneGeometry(w, h), k), A)), x, y, z, 0, ry);
const disc = (A, k, r, x = 0, y = 0, z = 0) => place(nm(new THREE.Mesh(uvTo(new THREE.CircleGeometry(r, 28), k), A)), x, y, z);
/** 沿外框剪出形狀的銘牌（飛翼、橢圓） */
const cut = (A, k, pts, w, h, x, y, z, ry) => { const g = new THREE.ShapeGeometry(poly(pts.map(([a, b]) => [a * w / 2, b * h / 2]))); return place(nm(new THREE.Mesh(uvTo(g, k, [-w / 2, -h / 2, w, h]), A)), x, y, z, 0, ry); };
const OVAL = Array.from({ length: 24 }, (_, i) => [Math.cos(i * Math.PI / 12) * .98, Math.sin(i * Math.PI / 12) * .97]), WING = [[-.95, .6], [-.25, .62], [0, .66], [.25, .62], [.95, .6], [.4, -.45], [.18, -.6], [0, -.65], [-.18, -.6], [-.4, -.45]];

let tread; const treadMat = () => tread ||= (() => { const m = new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, g => { g.fillStyle = '#5d8a82'; g.fillRect(0, 0, 256, 256); const r = rng(8); for (let i = 0; i < 420; i++) { g.fillStyle = r() > .5 ? 'rgba(72,48,46,.22)' : 'rgba(110,180,168,.16)'; g.beginPath(); g.arc(r() * 256, r() * 256, 3 + r() * 13, 0, 7); g.fill(); } g.lineCap = 'round'; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const k = (x + y) % 2 ? 1 : -1; for (const [o, c] of [[2, 'rgba(20,35,33,.6)'], [0, '#86bdb2']]) { g.strokeStyle = c; g.lineWidth = 5; g.beginPath(); g.moveTo(x * 32 + 16 - 9, y * 32 + 16 - 9 * k + o); g.lineTo(x * 32 + 16 + 9, y * 32 + 16 + 9 * k + o); g.stroke(); } } }, { repeat: true }), roughness: .6, metalness: .1 }); m.userData = { scale: .36, shared: true }; return m; })();

/* ---------- 車身 ---------- */
function shell(g, A, no) {
  const B = mat(MAROON, { rough: .5 }), H = mat(BROWN, { rough: .55 }), W = mat('#e9e8e2', { rough: .6 }), O = mat(ORANGE, { rough: .5 }), K = M.black, D = mat('#35171b', { rough: .7 }), T = mat(TURQ, { rough: .55 }), RB = mat('#1d1c1c', { rough: .75 });

  /* 車架：橘色側梁、踏板、兩端黑色裙板 */
  g.add(box(2.04, .05, L, mat('#69303a', { rough: .75 }), 0, DECK - .025, 0), box(1.5, .2, L - .1, K, 0, .9, 0));
  for (const s of [-1, 1]) {
    g.add(box(.05, .15, L, O, s * 1.02, .965, 0)); if (!LITE) for (let i = 0; i < 9; i++) g.add(xcyl(.012, .012, O, s * 1.05, .93 + (i % 2) * .07, -2.4 + i * .6, 6));
    for (const [z, d] of [[2.52, -1], [REAR + .08, 1]]) g.add(pipe([[s * 1.02, .9, z + d * .78], [s * 1.02, .47, z + d * .78], [s * 1.05, .42, z + d * .72], [s * 1.05, .42, z + d * .02]], .022, O, 8), box(.1, .02, .74, O, s * 1.03, .425, z + d * .38), box(.045, .62, .06, O, s * 1.02, .62, z)); // 上下車踏板
  }

  /* 引擎蓋：暗紅、白線、棕色圓角頂 */
  const hl = HZ1 - HZ0, hz = (HZ0 + HZ1) / 2, cap = poly([[-HW, BAND1], [HW, BAND1]]); cap.lineTo(HW, HOOD - .13); cap.quadraticCurveTo(HW, HOOD - .02, HW - .13, HOOD); cap.quadraticCurveTo(0, HOOD + .05, -HW + .13, HOOD); cap.quadraticCurveTo(-HW, HOOD - .02, -HW, HOOD - .13);
  g.add(box(HW * 2, BAND0 - DECK, hl, B, 0, (BAND0 + DECK) / 2, hz), box(HW * 2 + .004, BAND1 - BAND0, hl + .004, W, 0, (BAND0 + BAND1) / 2, hz), plate(cap, [], hl, H, 0, 0, HZ0));
  for (const s of [-1, 1]) {
    const X = s * HW, col = y => y > BAND1 ? H : y > BAND0 ? W : B;
    for (const z of [1.5, .88, .26, -.32, -.9]) g.add(box(.006, HOOD - DECK - .16, .012, D, X, (HOOD + DECK) / 2 - .04, z)); g.add(box(.006, .012, 2.4, D, X, 2.12, .3), box(.006, .012, 2.4, D, X, DECK + .07, .3));
    for (const [z, w] of [[1.19, .46], [.57, .42], [-.03, .4], [-.61, .4]]) for (let i = 0; i < 13; i++) { const y = 1.52 + i * .042; if (Math.abs(y - BAND0) < .008 || Math.abs(y - BAND1) < .008) continue; g.add(place(box(.03, .009, w, col(y), 0, 0, 0), X + s * .008, y, z, 0, 0, s * -.75), box(.005, .014, w - .02, D, X, y - .012, z)); } // 百葉散熱窗
    for (const z of [.94, -.25]) g.add(pipe([[X, 1.48, z], [X + s * .035, 1.48, z], [X + s * .035, 1.62, z], [X, 1.62, z]], .007, B, 6)); for (const [z, y] of [[1.5, 2.03], [1.5, 1.2], [.26, 2.03], [.26, 1.24], [-.9, 2.0], [-.9, 1.22]]) g.add(box(.03, .09, .05, D, X + s * .012, y, z), box(.02, .05, .11, B, X + s * .014, y, z)); // 門把與扣鎖
    g.add(pipe([[X, 2.02, 2.36], [X + s * .07, 2.02, 2.36], [X + s * .07, 1.1, 2.36], [X, 1.1, 2.36]], .016, W, 8), pipe([[X, 2.02, 1.62], [X + s * .07, 2.02, 1.62], [X + s * .07, 1.16, 1.62], [X, 1.16, 1.62]], .016, W, 8), rod([X + s * .07, 1.54, 2.36], [X + s * .07, 1.54, 1.62], .016, W, 8)); // H 形扶手
    const tx = s * .66; g.add(pipe([[tx, 2.2, 1.5], [tx, 2.33, 1.44], [tx, 2.33, -.86], [tx, 2.2, -.92]], .015, W, 8), rod([tx, 2.2, .7], [tx, 2.33, .7], .013, W, 6), rod([tx, 2.2, -.1], [tx, 2.33, -.1], .013, W, 6), pipe([[tx, 2.2, 2.2], [tx, 2.32, 2.16], [tx, 2.32, 1.76], [tx, 2.2, 1.72]], .015, W, 8), pipe([[s * .16, 2.22, 2.36], [s * .2, 2.34, 2.36], [s * .68, 2.32, 2.36], [s * .7, 2.18, 2.36]], .015, W, 8));
    const cx = s * .45; g.add(box(.36, .012, .28, H, cx, HOOD + .024, -.62), cyl(.075, .075, .1, mat('#5b3a2f', { rough: .4 }), cx, HOOD + .07, -.62, 20)); for (const a of [-.14, .14]) g.add(cyl(.012, .012, .02, H, cx + a, HOOD + .035, -.71, 6)); // 引擎蓋上的加注口
    g.add(box(.012, .3, .1, B, s * (HW + .005), 1.62, -.965)); for (const [a, b, m] of [[DECK, BAND0, B], [BAND0, BAND1, W]]) g.add(box(CW - HW, b - a, .006, m, s * (CW + HW) / 2, (a + b) / 2, CZ1 + .002));
  }
  g.add(cyl(.05, .055, .2, H, -.36, 2.34, 1.62, 16), cyl(.12, .125, .02, H, -.36, 2.44, 1.62, 22)); const dome = new THREE.Mesh(new THREE.SphereGeometry(.125, 22, 10, 0, 6.2832, 0, HALF), H); dome.castShadow = true; g.add(place(dome, -.36, 2.45, 1.62), torus(.05, .008, H, -.36, 2.3, 1.62)); g.children.at(-1).rotation.x = HALF; // 蘑菇形通氣帽
  g.add(cyl(.055, .055, 1.02, mat('#7d5344', { rough: .6 }), 0, 2.72, -.8, 16), cyl(.05, .05, .01, K, 0, 3.232, -.8, 16), cyl(.085, .095, .05, H, 0, 2.27, -.8, 16), box(.02, .03, .2, H, 0, 2.95, -.92)); const stack = new THREE.Object3D(); stack.position.set(0, 3.24, -.8); g.add(stack); g.stack = stack; // 排氣管

  /* 車頭正面：散熱百葉上的白色 V 字 */
  const zf = HZ1 + .004, gw = .56; g.add(box(gw * 2, .98, .012, mat('#141314', { rough: .9 }), 0, 1.6, zf)); if (!LITE) for (let i = 0; i < 24; i++) g.add(box(.006, .94, .01, mat('#2d2a29', { rough: .6 }), -gw + .05 + i * .044, 1.6, zf + .01));
  for (const s of [-1, 1]) g.add(box(.035, 1.04, .075, B, s * (gw + .012), 1.6, zf + .03), pipe([[s * .68, 1.95, HZ1], [s * .68, 1.95, HZ1 + .06], [s * .68, 1.78, HZ1 + .06], [s * .68, 1.78, HZ1]], .011, W, 6)); g.add(box(gw * 2 + .06, .03, .075, H, 0, 2.11, zf + .03), box(gw * 2 + .06, .03, .075, B, 0, 1.09, zf + .03));
  const f = y => gw * Math.pow(clamp((y - 1.2) / .86), 1.45); for (let i = 0; i < 14; i++) { const y = 1.145 + i * .07, h = .034, xo = k => Math.min(gw, f(y + k + .13)), xi = k => f(y + k - .05), q = (a, b, m) => { if (Math.abs(b(h) - a(h)) + Math.abs(b(-h) - a(-h)) < .004) return; const o = plate(poly([[a(-h), -h], [b(-h), -h], [b(h), h], [a(h), h]]), [], .008, m); g.add(place(o, 0, y, zf + .045, -.4)); }; q(() => -gw, k => -xo(k), B); q(xo, () => gw, B); q(k => -xo(k), k => -xi(k), W); q(xi, xo, W); q(k => -xi(k), xi, H); } // 每片葉片依 V 字的斜邊裁切
  for (const x of [-.7, -.35, 0, .35, .7]) g.add(bolt(x, 2.17, HZ1 + .006, H)); for (const y of [1.2, 1.45, 1.7]) for (const s of [-1, 1]) g.add(bolt(s * .74, y, HZ1 + .006, B)); g.add(zcyl(.07, .1, B, -.72, 1.16, HZ1 + .05, 16), zcyl(.05, .015, D, -.72, 1.16, HZ1 + .105, 16));

  /* 三顆頭燈：上白、下左白、下右黃 */
  const lamp = (x, y, z, r, d, m) => { const c = new THREE.Mesh(new THREE.SphereGeometry(r, 22, 9, 0, 6.2832, 0, HALF), H); c.castShadow = true; c.scale.y = 1.05; g.add(place(c, x, y, z, -d * HALF), place(torus(r * .97, r * .09, K), x, y, z + d * .004)); const l = disc(A, 'lens', r * .93, x, y, z + d * .012); if (m) l.material = m; if (d < 0) l.rotation.y = Math.PI; g.add(l); };
  lamp(0, 2.72, 2.3, .1, 1); lamp(.115, 2.52, 2.3, .1, 1, mat('#e6b21e', { rough: .25, emissive: '#d59a00', ei: .35 })); lamp(-.115, 2.52, 2.3, .1, 1); g.add(box(.05, .34, .02, H, 0, 2.5, 2.24), box(.28, .02, .06, H, 0, 2.4, 2.24), box(.2, .02, .16, H, 0, 2.27, 2.24)); for (const s of [-1, 1]) g.add(rod([s * .09, 2.28, 2.24], [s * .09, 2.4, 2.24], .012, K, 6));

  /* 駕駛室牆面：外棕紅、內青綠，兩層鐵板 */
  const top = K2 => { const s = poly([[-CW, DECK], [CW, DECK], [CW, 2.9]]); s.quadraticCurveTo(0, 3.18, -CW, 2.9); s.lineTo(-CW, DECK); return s; }, Tp = mat(TURQ, { pattern: 'plaster', scale: .8, rough: .6 });
  const win = () => [-1, 1].map(s => rr(s * .51, 2.55, .66, .52, .11)); g.add(plate(top(), win(), .02, H, 0, 0, CZ1 - .02), plate(top(), win(), .015, Tp, 0, 0, CZ1 - .036), plate(top(), win(), .02, H, 0, 0, CZ0), plate(top(), win(), .015, Tp, 0, 0, CZ0 + .021));
  // 後面的大 V 字：白線從兩側彎到正中央
  for (const s of [-1, 1]) { const v = new THREE.Shape(); v.moveTo(s * CW, BAND1); v.quadraticCurveTo(s * .34, 1.93, 0, 1.24); v.lineTo(0, 1.07); v.quadraticCurveTo(s * .3, 1.78, s * CW, BAND0 - .02); const m = new THREE.Shape(); m.moveTo(s * CW, BAND0 - .02); m.quadraticCurveTo(s * .3, 1.78, 0, 1.07); m.lineTo(0, DECK); m.lineTo(s * CW, DECK); g.add(plate(v, [], .008, W, 0, 0, CZ0 - .008), plate(m, [], .006, B, 0, 0, CZ0 - .006)); g.add(box(.13, .36, .03, B, s * .5, 1.52, CZ0 - .02), box(.15, .02, .035, H, s * .5, 1.8, CZ0 - .018)); }
  g.add(pipe([[-.72, 2.17, CZ0], [-.72, 2.17, CZ0 - .06], [.72, 2.17, CZ0 - .06], [.72, 2.17, CZ0]], .014, W, 8)); // 後窗下的橫扶手
  // 側牆：前半是推拉窗，後半是出入口
  const wall = () => poly([[CZ0, DECK], [CZ1, DECK], [CZ1, 2.9], [CZ0, 2.9]]), holes = () => [rr(-1.46, 2.5, .7, .64, .015), rr(-2.2, 1.93, .54, 1.72, .02)];
  for (const s of [-1, 1]) {
    const X = s * CW, o = d => s > 0 ? CW - d : -CW; g.add(side(wall(), holes(), .02, H, o(.02)), side(wall(), holes(), .015, Tp, s > 0 ? CW - .036 : -CW + .021));
    for (const [z, w] of [[-1.475, .91], [-2.535, .13]]) g.add(box(.006, BAND0 - DECK, w, B, X + s * .002, (BAND0 + DECK) / 2, z), box(.008, BAND1 - BAND0, w, W, X + s * .003, (BAND0 + BAND1) / 2, z));
    const AL = mat('#b9bfc0', { rough: .35, metal: .6 }), wx = X - s * .018; for (const [z, w, k] of [[-1.29, .36, .008], [-1.63, .36, -.008]]) { g.add(box(.012, .6, w - .04, M.glass, wx + k, 2.5, z)); for (const e of [-1, 1]) g.add(box(.02, .64, .022, AL, wx + k, 2.5, z + e * (w / 2 - .011)), box(.02, .022, w, AL, wx + k, 2.5 + e * .309, z)); }
    g.add(box(.05, .025, .78, H, X, 2.165, -1.46), pipe([[X, 2.08, -1.12], [X + s * .05, 2.08, -1.12], [X + s * .05, 2.08, -1.8], [X, 2.08, -1.8]], .012, W, 8));
    for (const z of [-1.88, -2.53]) g.add(pipe([[X, 2.42, z], [X + s * .06, 2.42, z], [X + s * .06, 1.14, z], [X, 1.14, z]], .016, W, 8)); g.add(box(.05, .03, .56, K, X, DECK + .015, -2.2));
    if (no) { const e = X + s * .009, ry = s * HALF; g.add(box(.012, .15, .3, K, X + s * .002, 1.7, -1.46), decal(A, 'no', .3, .14, e, 1.7, -1.46, ry)); }
    const e = X + s * .008, ry = s * HALF; g.add(cut(A, 'wing', WING, .25, .13, e, 1.51, -1.46, ry), cut(A, 'round', OVAL, .08, .08, e, 1.37, -1.46, ry), cut(A, 'oval', OVAL, .25, .143, e, 1.2, -1.46 + .12, ry));
  }
  // 左側車門關著，右側車門推到窗後，看得到駕駛艙
  const dr = () => poly([[-2.47, DECK + .03], [-1.93, DECK + .03], [-1.93, 2.78], [-2.47, 2.78]]), dh = () => [rr(-2.2, 2.38, .34, .62, .07)]; g.add(side(dr(), dh(), .012, H, .885), side(dr(), dh(), .012, T, .872), box(.01, .68, .4, M.glass, .885, 2.38, -2.2), box(.008, .77, .54, B, .899, 1.455, -2.2), box(.009, .11, .54, W, .9, 1.895, -2.2), box(.03, .12, .025, K, .915, 1.75, -1.98));

  /* 弧形車頂 */
  const roof = (w, y, t, d) => { const s = poly([[-w, y - .07], [-w + .02, y + .02]]); s.quadraticCurveTo(0, y + .31, w - .02, y + .02); s.lineTo(w, y - .07); s.lineTo(w - .025, y - .07); s.lineTo(w - .04, y); s.quadraticCurveTo(0, y + .31 - t * 2, -w + .04, y); s.lineTo(-w + .025, y - .07); return s; };
  g.add(plate(roof(1.02, 2.93, .02), [], 1.98, H, 0, 0, -2.82), plate(roof(CW - .03, 2.89, .02), [], 1.5, Tp, 0, 0, -2.56));
  g.add(cyl(.1, .1, .02, K, 0, 3.1, -1.72, 18)); for (let i = 0; i < 6; i++) g.add(rod([Math.cos(i * 1.047) * .085, 3.1, -1.72 + Math.sin(i * 1.047) * .085], [Math.cos(i * 1.047) * .085, 3.26, -1.72 + Math.sin(i * 1.047) * .085], .005, K, 5)); const rg = torus(.085, .006, K, 0, 3.26, -1.72); rg.rotation.x = HALF; g.add(rg);

  /* 上掀式前後窗、撐桿、喇叭、紅燈 */
  for (const d of [1, -1]) for (const s of [-1, 1]) {
    const z = d > 0 ? CZ1 : CZ0, open = d > 0 ? 1.18 : .62, F = new THREE.Group(), fr = () => { const w = .37, a = .1; return poly([[-w, 0], [w, 0], [w, -.42], [w - a, -.58], [-w + a, -.58], [-w, -.42]]); }, h = () => [rr(0, -.3, .56, .42, .08)];
    F.add(plate(fr(), h(), .014, H, 0, 0, d > 0 ? 0 : -.014), plate(fr(), h(), .012, T, 0, 0, d > 0 ? -.013 : .001), plate(rr(0, -.3, .59, .45, .09, THREE.Shape), [rr(0, -.3, .53, .39, .07)], .034, RB, 0, 0, -.017)); const gl = box(.55, .41, .008, mat('#c6d6d4', { rough: .2, opacity: .34, side: 1 }), 0, -.3, 0); gl.castShadow = false; F.add(gl);
    for (const x of [-.24, .24]) F.add(box(.06, .025, .03, H, x, .01, 0), box(.035, .05, .04, T, x * .7, -.565, -d * .03)); F.add(rod([.1, -.03, d * .03], [-.2, -.1, d * .03], .006, K, 5)); place(F, s * .51, 2.86, z + d * .012, -d * open); g.add(F);
    const L1 = [Math.cos(open) * .47, Math.sin(open) * .47]; for (const e of [-1, 1]) { const a = [s * .51 + e * .31, 2.29, z - d * .02], b = [s * .51 + e * .33, 2.86 - L1[0], z + d * L1[1]], c = a.map((v, i) => v + (b[i] - v) * .55); g.add(rod(a, b, .01, T, 7), rod(a, c, .015, T, 8)); if (e * s < 0) g.add(rod(c, [c[0] + .05 * s, c[1], c[2]], .006, T, 5), xcyl(.022, .014, T, c[0] + .055 * s, c[1], c[2], 14)); } // 伸縮撐桿與旋鈕
    g.add(place(cyl(.012, .03, .07, mat('#c22a22', { rough: .3, emissive: '#5a0805', ei: .4 }), 0, 0, 0, 12), s * .84, 2.88, z + d * .04, d * HALF), zcyl(.034, .015, H, s * .84, 2.88, z + d * .008, 12));
  }
  const horn = (x, y, z, d) => g.add(zcyl(.018, .2, H, x, y, z + d * .1, 12), place(cyl(.06, .018, .13, H, 0, 0, 0, 20), x, y, z + d * .25, d * HALF), place(torus(.06, .006, H), x, y, z + d * .315), zcyl(.045, .02, H, x, y, z + d * .03, 14), place(cyl(.045, .045, .004, K, 0, 0, 0, 16), x, y, z + d * .3, HALF)); horn(-.28, 2.96, CZ1, 1); horn(-.27, 2.93, CZ0 + .02, -1);
  lamp(.07, 2.92, CZ0 - .15, .095, -1); lamp(-.09, 2.87, CZ0 - .15, .062, -1); lamp(.02, 2.5, CZ0 - .1, .065, -1); g.add(box(.3, .015, .16, K, 0, 2.8, CZ0 - .08), box(.05, .02, .1, K, .02, 2.58, CZ0 - .05), pipe([[-.03, 2.8, CZ0 - .1], [.05, 2.7, CZ0 - .08], [.03, 2.57, CZ0 - .05]], .005, K, 5));

  /* 端梁、扇形連結器、鏈條 */
  for (const d of [1, -1]) {
    const z = d * (FRONT + .012), pts = [[-1.03, 1.03], [1.03, 1.03], [1.03, .6], [.72, .3], [-.72, .3], [-1.03, .6]], pg = uvTo(new THREE.ShapeGeometry(poly(pts)), 'hazard', [-1.03, .3, 2.06, .73]); g.add(plate(poly(pts), [], .045, K, 0, 0, d > 0 ? FRONT - .035 : -FRONT - .01), place(nm(new THREE.Mesh(pg, A)), 0, 0, z, 0, d > 0 ? 0 : Math.PI));
    for (const s of [-1, 1]) { g.add(box(.16, .02, .13, K, s * .8, .7, z + d * .07), box(.02, .17, .13, K, s * .8, .78, z + d * .07), box(.16, .17, .02, K, s * .8, .78, z + d * .012), xcyl(.03, .024, M.iron, s * .8, .8, z + d * .08, 10)); for (const y of [.4, .95]) g.add(bolt(s * .52, y, z + d * .005, K)); }
    if (d < 0) for (const s of [-1, 1]) g.add(box(.05, .3, .04, O, s * .5, .88, z - .025), box(.05, .3, .04, O, s * .3, .88, z - .025), box(.24, .02, .05, O, s * .4, 1.03, z - .025)); if (d < 0) g.add(box(.22, .4, .03, O, -.42, .46, z - .11), box(.03, .4, .11, O, -.31, .46, z - .055));
    for (let i = 0; i < 5; i++) { const h = new THREE.Mesh(new THREE.CylinderGeometry(i % 4 ? .25 : .29, i % 4 ? .25 : .29, .03, 22, 1, false, -HALF, Math.PI), K); h.castShadow = true; g.add(place(h, 0, .45 + i * .085, z + d * .03, 0, d > 0 ? 0 : Math.PI)); } g.add(box(.3, .32, .16, K, 0, .62, z + d * .1), cyl(.02, .02, .42, M.iron, 0, .63, z + d * .26, 8), cyl(.04, .04, .015, K, 0, .81, z + d * .2, 14));
    g.add(box(.13, .035, .34, K, 0, .665, z + d * .38), box(.13, .035, .34, K, 0, .575, z + d * .38), box(.1, .08, .2, K, 0, .62, z + d * .34)); for (const y of [.57, .67]) g.add(box(.24, .035, .09, K, 0, y, z + d * .56)); for (const s of [-1, 1]) g.add(box(.05, .15, .12, K, s * .1, .62, z + d * .55)); g.add(cyl(.014, .014, .22, M.iron, 0, .64, z + d * .55, 8), torus(.03, .006, K, 0, .78, z + d * .55), box(.05, .02, .05, K, 0, .69, z + d * .28), box(.05, .02, .05, K, 0, .69, z + d * .44));
    for (const s of [-1, 1]) { const x = s * .37; g.add(box(.12, .14, .12, K, x, .64, z + d * .06), zcyl(.014, .12, K, x, .64, z + d * .17, 8), torus(.03, .009, K, x, .64, z + d * .25)); if (!LITE) for (let i = 0; i < 4; i++) { const t = torus(.024, .008, K, x, .59 - i * .043, z + d * .26); t.scale.y = 1.35; t.rotation.y = i % 2 ? HALF : 0; g.add(t); } if (!LITE) g.add(place(torus(.032, .01, K, 0, 0, 0, 4.2), x, .39, z + d * .26, 0, 0, 2.6)); }
  }
}

/* ---------- 走行部：三軸、曲柄配重、兩節式連動桿 ---------- */
const AX = [1.18, -.02, -1.22], WR = .32, WY = .55, CR = .125;
function running(g) {
  const K = M.black, I = M.iron, S = mat('#8d8a84', { rough: .4, metal: .6 }), dk = mat('#26272a', { rough: .6, metal: .3 }), wheels = [];
  for (const s of [-1, 1]) {
    g.add(box(.035, .24, 3.5, dk, s * .56, .83, 0)); if (!LITE) for (let i = 0; i < 16; i++) g.add(xcyl(.011, .01, K, s * .58, .78 + (i % 2) * .1, -1.6 + i * .21, 6));
    for (const z of AX) { for (let i = 0; i < 5; i++) g.add(box(.07, .018, .62 - i * .1, K, s * .64, .95 - i * .021, z)); g.add(box(.12, .17, .2, dk, s * .6, WY + .06, z), box(.05, .1, .07, K, s * .63, .84, z)); for (const e of [-1, 1]) g.add(box(.05, .42, .04, K, s * .6, .7, z + e * .14)); g.add(box(.05, .04, .32, K, s * .6, .76, z), rod([s * .64, .94, z - .3], [s * .62, 1, z - .34], .012, K, 6), rod([s * .64, .94, z + .3], [s * .62, 1, z + .34], .012, K, 6)); } // 板片彈簧與軸箱
    for (const z of [1.72, .58, -.62]) g.add(place(box(.05, .46, .05, K), s * .5, .64, z, .12), box(.08, .2, .05, I, s * .42, .56, z - .04)); g.add(rod([s * .5, .44, 1.9], [s * .5, .44, -1.7], .014, K, 6), zcyl(.09, .28, dk, s * .62, .5, 1.92, 18)); // 煞車塊與拉桿
    g.add(zcyl(.17, .82, dk, s * .74, .68, -2.04, 24), sph(.168, dk, s * .74, .68, -1.63, 18), sph(.168, dk, s * .74, .68, -2.45, 18)); for (const z of [-1.8, -2.28]) g.add(place(torus(.173, .012, K), s * .74, .68, z)); // 風缸
  }
  for (const z of AX) { const w = new THREE.Group(); w.userData.dyn = true; w.position.set(0, WY - .01, z); w.add(xcyl(.05, 1.24, I, 0, 0, 0, 12));
    for (const s of [-1, 1]) { const p = s > 0 ? 0 : HALF, c = Math.cos(p), d = Math.sin(p); w.add(xcyl(WR, .09, K, s * .43, 0, 0, 30), xcyl(WR + .035, .025, I, s * .375, 0, 0, 30), xcyl(WR - .05, .1, dk, s * .43, 0, 0, 30)); const ck = poly([[-.07, .19], [.07, .19], [.09, 0], [.17, -.1], [.12, -.23], [-.12, -.23], [-.17, -.1], [-.09, 0]]), m = plate(ck, [], .05, K), h = group(m); place(m, .025, 0, 0, 0, -HALF); h.position.x = s * .68; h.rotation.x = p; w.add(h, xcyl(.03, .16, S, s * .74, c * CR, d * CR, 12), xcyl(.055, .02, dk, s * .8, c * CR, d * CR, 14)); }
    g.add(w); wheels.push(w); }
  const rods = [-1, 1].map(s => { const r = new THREE.Group(); r.userData.dyn = true; const x = s * .765; for (const [a, b] of [[AX[0], AX[1]], [AX[1], AX[2]]]) r.add(box(.03, .06, a - b - .12, dk, x, 0, (a + b) / 2), box(.034, .022, a - b - .2, S, x, 0, (a + b) / 2)); for (const z of AX) r.add(xcyl(.075, .045, dk, x, 0, z, 18), xcyl(.035, .06, S, x, 0, z, 12), box(.04, .06, .06, dk, x, .085, z)); r.add(xcyl(.04, .05, dk, x, 0, AX[1] - .16, 14)); g.add(r); return r; });
  return { wheels, rods };
}

/* ---------- 駕駛艙 ----------
   內裝座標（掛在轉了 180° 的群組裡）：x 向右是司機座位側，z 向後遞增，前牆 z = 1.056 */
const Y0 = DECK + .02;
const needleGeo = (l, w) => { const g = new THREE.ShapeGeometry(poly([[-w, -l * .25], [w, -l * .25], [w * .35, l], [-w * .35, l]])); return g; };
function gaugeOf(A, G, live, key, r, x, y, z, { min, max, v0 = min, light, tilt = 0, plateOf = true }) {
  const T = mat(TURQ, { rough: .55 }), o = place(group(), x, y, z, tilt); if (plateOf) o.add(box(r * 2.5, r * 2.5, .004, mat('#7ab8ab', { rough: .5 }), 0, 0, .002)); o.add(disc(A, key, r, 0, 0, .0055), place(torus(r * 1.02, r * .09, T, 0, 0, 0, 6.2832, 30), 0, 0, .006));
  const n = new THREE.Group(); n.userData.dyn = true; n.add(nm(new THREE.Mesh(needleGeo(r * .78, r * .05), mat(light ? '#f3efdd' : '#1d1a17', { rough: .5 })))); const hub = zcyl(r * .1, .003, M.black, 0, 0, .001, 12); hub.castShadow = false; n.add(hub); n.position.z = .0085; o.add(n); G.add(o);
  let cur = v0; const set = v => { cur = v; n.rotation.z = -Math.PI * (-.75 + 1.5 * clamp((v - min) / (max - min))); }; set(v0); live[key] = { set, get v() { return cur; } };
}
/** 球頭操縱桿：以底部為轉軸 */
const ballLever = (h, m, r = .024) => { const o = group(rod([0, 0, 0], [0, h * .35, 0], .013, m, 8), rod([0, h * .35, 0], [.0, h, 0], .008, m, 8), sph(r, mat('#17131a', { rough: .15 }), 0, h + r * .6, 0, 18)); o.userData.dyn = true; return o; };

function interior(g, A) {
  const G = new THREE.Group(); G.rotation.y = Math.PI; g.add(G); const T = mat(TURQ, { rough: .55 }), Td = mat('#609b8f', { rough: .6 }), Tl = mat('#88c0b4', { rough: .5 }), Tp = mat(TURQ, { pattern: 'plaster', scale: .8, rough: .6 }), K = mat('#15141a', { rough: .18 }), dirt = mat('#6b6a62', { rough: .9 }), P = treadMat(), live = {}, F = 1.057, r = rng(21);
  const add = (...o) => G.add(...o), hex = (x, y, z, s = .014) => add(zcyl(s, .014, Td, x, y, z, 6));

  /* 地板：菱形紋鋼板 */
  add(box(1.78, .025, 1.5, P, 0, DECK + .008, 1.81)); for (const [x, z, w, d] of [[-.5, 1.42, .5, .006], [.5, 1.6, .5, .006]]) add(box(w, .004, d, mat('#1f3431'), x, Y0 + .001, z)); add(box(.006, .004, 1.4, mat('#1f3431'), .3, Y0 + .001, 1.8), box(.006, .004, 1.4, mat('#1f3431'), -.3, Y0 + .001, 1.8)); for (const [x, z] of [[.36, 1.24], [.74, 1.24], [-.76, 1.24], [-.42, 1.26]]) add(box(.09, .02, .2, Td, x, Y0 + .012, z)); for (let i = 0; i < 26; i++) { const l = box(.022, .002, .013, mat(['#8a4a2c', '#a9673a', '#6d4630'][i % 3]), (r() > .5 ? 1 : -1) * (.6 + r() * .26), Y0 + .003, 1.1 + r() * 1.3, r() * 6); l.castShadow = false; add(l); } // 風吹進來的落葉

  /* 主操作台 */
  add(box(.72, .4, .6, Tp, 0, 1.76, 1.4), box(.74, .02, .62, mat('#6d9489', { rough: .7 }), 0, 1.968, 1.4), box(.5, .5, .4, Td, 0, 1.31, 1.32)); for (const x of [-.34, .34]) for (const z of [1.13, 1.4, 1.67]) add(cyl(.008, .008, .006, Tl, x, 1.98, z, 8));
  for (const [x, z] of [[-.3, 1.36], [-.24, 1.33], [-.18, 1.3], [-.12, 1.28], [-.06, 1.42], [-.2, 1.5], [-.14, 1.54], [.22, 1.33], [.28, 1.31], [-.26, 1.46]]) add(cyl(.011, .013, .008, Td, x, 1.982, z, 6), rod([x, 1.984, z], [x + .003, 2.025, z - .008], .0045, Tl, 6)); // 扳動開關
  add(cyl(.05, .056, .014, Td, .05, 1.985, 1.46, 22), cyl(.042, .046, .014, T, .05, 1.999, 1.46, 22), cyl(.032, .036, .012, Tl, .05, 2.012, 1.46, 22), cyl(.014, .014, .01, Td, .05, 2.022, 1.46, 14)); // 鳴笛按鈕
  add(cyl(.024, .026, .008, Td, .02, 1.982, 1.59, 16)); for (let i = 0; i < 7; i++) add(cyl(.003, .003, .002, M.black, .02 + (i ? Math.cos(i * 1.05) * .013 : 0), 1.987, 1.59 + (i ? Math.sin(i * 1.05) * .013 : 0), 6)); add(box(.09, .016, .045, Td, .2, 1.986, 1.61), box(.026, .02, .026, Tl, .18, 2, 1.61), box(.026, .02, .026, Tl, .215, 2, 1.61), box(.11, .002, .07, Td, .12, 1.979, 1.38));

  /* 儀表塔 */
  const tz = 1.27, tw = .46, t0 = 1.98, t1 = 2.88; add(box(tw, t1 - t0, .2, Tp, 0, (t0 + t1) / 2, 1.165)); for (const [x, y] of [[-.21, 2.66], [.21, 2.66], [-.21, 2.24], [.21, 2.24]]) add(zcyl(.005, .004, M.black, x, y, tz + .001, 8)); for (const s of [-1, 1]) add(box(.02, .16, .035, T, s * (tw / 2 + .01), 2.48, 1.16)); add(pipe([[.06, 2.88, 1.16], [.05, 2.98, 1.2], [-.12, 3, 1.28]], .014, Td, 8), pipe([[.1, 2.88, 1.16], [.1, 2.99, 1.16], [.62, 2.95, 1.16]], .013, Td, 8));
  const lab = (k, x, y, w = .09) => add(decal(A, k, w, .021, x, y, tz + .003)), Q = (k, rr, x, y, o) => gaugeOf(A, G, live, k, rr, x, y, tz, o);
  lab('l_water', -.125, 2.83); lab('l_conv', 0, 2.835, .105); lab('l_amp', .125, 2.83); Q('d_water', .034, -.125, 2.775, { min: 40, max: 120, light: 1, v0: 42 }); Q('d_conv', .034, 0, 2.775, { min: 40, max: 140, light: 1, v0: 42 }); Q('d_amp', .034, .125, 2.775, { min: -60, max: 60, light: 1, v0: 0 });
  lab('l_a', -.125, 2.685); Q('d_oil', .032, -.125, 2.63, { min: 0, max: 8, light: 1 }); lab('l_b', .115, 2.7, .1); Q('d_rpm', .058, .115, 2.61, { min: 0, max: 2500 }); lab('l_b', -.005, 2.545); lab('l_a', -.12, 2.375); Q('d_air', .054, -.12, 2.295, { min: 0, max: 10 }); lab('l_b', .115, 2.375, .1); Q('d_press', .058, .115, 2.285, { min: 0, max: 10 });
  const wl = mat('#c4161c', { rough: .16, emissive: '#7d0508', ei: .55 }); add(zcyl(.056, .004, mat('#0f1413', { rough: .9 }), -.005, 2.468, tz + .001, 28), place(torus(.056, .005, Td), -.005, 2.468, tz + .002), sph(.036, wl, -.002, 2.46, tz + .002, 22));
  add(place(box(tw + .02, .012, .07, Td), 0, 2.135, tz + .03, .5), box(tw + .02, .085, .012, T, 0, 2.075, tz + .008)); for (const s of [-1, 1]) add(box(.012, .13, .06, T, s * (tw / 2 + .004), 2.09, tz + .028)); add(place(decal(A, 'red', .2, .02, .07, 0, 0), .07, 2.143, tz + .034, -1.07)); for (let i = 0; i < 6; i++) { const x = -.17 + i * .068; add(place(torus(.015, .003, Td), x, 2.075, tz + .016)); if (i) { const b = sph(.0145, Tl, x, 2.075, tz + .014, 12); add(b); } else add(zcyl(.009, .004, M.black, x, 2.075, tz + .015, 12)); } // 六顆指示燈

  /* 操作台背面：警鈴、插座盒、螺栓 */
  add(zcyl(.075, .02, Td, -.1, 1.8, 1.71, 26)); const bell = new THREE.Mesh(new THREE.SphereGeometry(.066, 24, 10, 0, 6.2832, 0, HALF), Tl); bell.castShadow = true; add(place(bell, -.1, 1.8, 1.722, HALF), zcyl(.008, .012, Td, -.1, 1.8, 1.79, 8), pipe([[-.07, 1.74, 1.72], [-.05, 1.71, 1.74], [-.06, 1.67, 1.73]], .003, dirt, 5), box(.09, .06, .035, T, .08, 1.81, 1.715), box(.05, .075, .02, T, .08, 1.81, 1.71)); for (const y of [1.6, 1.64]) hex(.32, y, 1.706, .017); add(box(.1, .13, .03, T, -.31, 1.83, 1.71));
  // 後方的蓋箱、置物櫃與花式鐵欄
  add(box(.42, .5, .22, T, 0, 1.4, 1.83), box(.45, .03, .24, Td, 0, 1.665, 1.83), pipe([[-.05, 1.68, 1.83], [-.05, 1.72, 1.83], [.05, 1.72, 1.83], [.05, 1.68, 1.83]], .006, T, 6), box(.44, .44, .36, T, 0, 1.36, 2.13), box(.45, .012, .37, Td, 0, 1.586, 2.13), box(.56, .1, .95, P, 0, Y0 + .05, 1.86)); for (const y of [1.24, 1.46]) add(box(.012, .04, .06, Tl, .226, y, 2.27), cyl(.009, .009, .05, Tl, .23, y, 2.31, 8)); add(box(.38, .38, .01, Tl, 0, 1.36, 2.315), pipe([[.12, 1.4, 2.32], [.12, 1.4, 2.35], [.12, 1.33, 2.35], [.12, 1.33, 2.32]], .005, Td, 6));
  const rail = (a, b) => { const n = 3, y = 1.592; add(rod([a[0], y + .075, a[1]], [b[0], y + .075, b[1]], .005, Tl, 6)); for (let i = 0; i < n; i++) { const k = (i + .5) / n, t = torus(.027, .0032, Tl, a[0] + (b[0] - a[0]) * k, y + .034, a[1] + (b[1] - a[1]) * k); t.rotation.y = Math.abs(b[0] - a[0]) > .1 ? 0 : HALF; add(t); if (i) { const q = i / n; add(rod([a[0] + (b[0] - a[0]) * (q - .06), y + .005, a[1] + (b[1] - a[1]) * (q - .06)], [a[0] + (b[0] - a[0]) * (q + .02), y + .073, a[1] + (b[1] - a[1]) * (q + .02)], .003, Tl, 5)); } } for (const p of [a, b]) add(rod([p[0], y, p[1]], [p[0], y + .075, p[1]], .005, Tl, 6)); }; rail([-.21, 1.98], [-.21, 2.3]); rail([.21, 1.98], [.21, 2.3]); rail([-.21, 2.3], [.21, 2.3]);

  /* 空氣煞車：左右兩支黑柄把手，用一根連桿一起動 */
  const vx = -.46, vz = 1.66, vy = 1.86; add(cyl(.075, .075, .07, T, vx, vy - .05, vz, 26), cyl(.08, .08, .018, Td, vx, vy - .085, vz, 26), sph(.058, T, vx, vy, vz, 18), cyl(.04, .05, .03, Td, vx, vy + .06, vz, 18)); for (let i = 0; i < 6; i++) add(cyl(.013, .013, .06, T, vx + Math.cos(i * 1.047) * .058, vy + .003, vz + Math.sin(i * 1.047) * .058, 6)); for (const [a, b, d] of [[-.045, .02, 0], [.045, .02, .1], [0, -.045, -.06]]) add(cyl(.028, .028, .035, Tl, vx + a, vy - .12, vz + b, 6), pipe([[vx + a, vy - .13, vz + b], [vx + a, vy - .34 + d, vz + b], [vx + a * .4, vy - .42 + d, vz + b * .4 - .04], [vx + a * .4, Y0, vz + b * .4 - .04]], .017, T, 10)); add(xcyl(.03, .07, Tl, vx + .03, vy - .32, vz + .03, 6), cyl(.026, .026, .04, Tl, vx - .02, vy - .36, vz, 6));
  const bx = .36, bz = 1.74; add(cyl(.06, .06, .022, T, bx, 1.985, bz, 22), box(.12, .012, .11, T, bx - .02, 1.968, bz - .03), box(.12, .11, .012, T, bx - .05, 1.9, 1.708), cyl(.026, .03, .04, Tl, bx, 2.02, bz, 16)); hex(bx - .08, 1.88, 1.718); hex(bx - .02, 1.88, 1.718);
  const brake = [[vx, vz], [bx, bz]].map(([x, z]) => { const o = new THREE.Group(); o.userData.dyn = true; o.position.set(x, 2.02, z); o.add(cyl(.024, .024, .035, Tl, 0, .012, 0, 16), cyl(.012, .012, .02, Td, 0, .036, 0, 6), box(.032, .016, .11, Tl, 0, 0, .06), box(.03, .03, .04, Tl, 0, -.004, .12), place(cyl(.015, .015, .19, K, 0, 0, 0, 14), 0, -.004, .23, HALF), sph(.015, K, 0, -.004, .325, 12), box(.028, .014, .12, Tl, 0, 0, -.06), cyl(.013, .013, .03, Td, 0, .004, -.12, 10)); G.add(o); return o; });
  const link = new THREE.Group(); link.userData.dyn = true; link.add(rod([vx, 2.035, vz], [bx, 2.035, bz], .009, Tl, 8), rod([vx, 2.035, vz], [vx + .13, 2.035, vz + .013], .014, Tl, 8), rod([bx - .13, 2.035, bz - .013], [bx, 2.035, bz], .014, Tl, 8)); G.add(link); const setBrake = a => { brake.forEach(o => o.rotation.y = -a - .35); link.position.set(Math.sin(a + .35) * .12, 0, -Math.cos(a + .35) * .12); };

  /* 操作台右側：油門與換向桿 */
  add(box(.014, .3, .44, Tl, .366, 1.76, 1.38)); for (const [y, z] of [[1.63, 1.18], [1.63, 1.58], [1.89, 1.18], [1.89, 1.58]]) add(xcyl(.012, .012, Td, .376, y, z, 8)); add(xcyl(.032, .05, Td, .39, 1.76, 1.5, 16), xcyl(.022, .09, T, .41, 1.76, 1.5, 14), xcyl(.034, .05, Td, .39, 1.78, 1.3, 16), xcyl(.026, .13, T, .43, 1.78, 1.3, 14)); const lv = [ballLever(.2, Tl), ballLever(.3, Tl)]; at(lv[0], .44, 1.76, 1.5); at(lv[1], .47, 1.78, 1.3); lv[0].rotation.z = lv[1].rotation.z = -.32; add(...lv); add(pipe([[.47, 1.78, 1.28], [.49, 1.6, 1.24], [.5, 1.5, 1.3], [.5, 1.4, 1.36]], .009, T, 8)); for (const [x, z] of [[.33, 1.2], [.28, 1.26], [.22, 1.18], [.36, 1.1]]) add(pipe([[x, 1.58, z], [x, 1.2, z], [x + .02, Y0, z]], .015, T, 10), cyl(.023, .023, .03, Td, x, 1.52, z, 6), cyl(.022, .022, .028, Td, x + .005, 1.24, z, 6)); add(rod([.33, 1.56, 1.66], [.33, Y0, 1.68], .02, T, 10), box(.09, .02, .02, Td, .33, 1.42, 1.69), box(.09, .02, .02, Td, .33, 1.2, 1.7)); // 管線
  add(box(.07, .1, .03, T, .27, 1.16, 1.78), pipe([[.3, 1.16, 1.8], [.36, 1.17, 1.83], [.4, 1.12, 1.85], [.4, Y0, 1.85]], .02, T, 10), xcyl(.03, .035, Tl, .35, 1.17, 1.83, 6), cyl(.03, .03, .035, Tl, .4, 1.1, 1.85, 6));

  /* 左前牆：手煞車輪與鏈條、端子排、檢修門 */
  const wh = new THREE.Group(); wh.userData.dyn = true; wh.position.set(-.56, 1.86, F + .16); wh.add(torus(.17, .0115, T)); for (let i = 0; i < 6; i++) { const a = i * 1.047, c = Math.cos(a), s = Math.sin(a), c2 = Math.cos(a + .16), s2 = Math.sin(a + .16); wh.add(pipe([[c * .02, s * .02, .01], [c2 * .09, s2 * .09, .008], [c * .165, s * .165, 0]], .008, T, 7)); } wh.add(zcyl(.026, .04, Tl, 0, 0, .008, 16), zcyl(.014, .02, Td, 0, 0, .032, 6)); G.add(wh);
  add(zcyl(.013, .15, Td, -.56, 1.86, F + .08, 10), zcyl(.045, .012, dirt, -.56, 1.86, F + .05, 18), box(.12, .03, .07, T, -.56, 1.79, F + .04)); for (const s of [-1, 1]) for (let i = 0; i < 26; i++) { const y = 1.86 - i * .0305; if (y > Y0) add(box(i % 2 ? .007 : .011, .024, i % 2 ? .011 : .006, dirt, -.56 + s * .045, y, F + .05)); }
  const strip = (x, y, n, w = .024) => { add(box(n * w + .03, .05, .014, Td, x, y, F + .008)); for (let i = 0; i < n; i++) { const X = x + (i - (n - 1) / 2) * w; add(box(w * .8, .04, .014, T, X, y, F + .02), zcyl(.0045, .006, Tl, X, y + .01, F + .03, 6), zcyl(.0045, .006, Tl, X, y - .01, F + .03, 6)); } };
  strip(-.28, 1.98, 7); for (let i = 0; i < 7; i++) { const x = -.352 + i * .024; add(pipe([[x, 2, F + .02], [x + .004, 2.05, F + .03], [x + .04, 2.09 - i * .003, F + .025], [-.18, 2.105 - i * .004, F + .02]], .0038, Tl, 5)); } add(pipe([[-.86, 2.13, F + .012], [-.4, 2.14, F + .012], [-.2, 2.13, F + .012]], .006, T, 6), pipe([[-.84, 2.13, F + .012], [-.84, 1.99, F + .012], [-.87, 1.95, F + .02]], .006, T, 6)); for (const x of [-.46, -.38]) hex(x, 2.05, F + .008);
  const lv2 = [ballLever(.2, Tl), ballLever(.12, Tl, .018)]; at(lv2[0], -.41, 1.8, F + .16); at(lv2[1], -.385, 1.8, F + .22); lv2[0].rotation.z = .2; add(...lv2); add(xcyl(.024, .06, Td, -.39, 1.79, F + .18, 14));
  const hatch = x => { add(plate(rr(x, 1.4, .17, .34, .03, THREE.Shape), [], .008, Tl, 0, 0, F), plate(rr(x, 1.4, .184, .354, .034, THREE.Shape), [], .003, mat('#22413c'), 0, 0, F)); for (const y of [1.5, 1.28]) add(box(.09, .025, .012, T, x + Math.sign(x) * .06, y, F + .014), zcyl(.016, .02, Td, x + Math.sign(x) * .09, y + .01, F + .02, 10)); add(pipe([[x - Math.sign(x) * .05, 1.43, F + .01], [x - Math.sign(x) * .05, 1.425, F + .035], [x - Math.sign(x) * .05, 1.36, F + .035], [x - Math.sign(x) * .05, 1.355, F + .01]], .005, Td, 6)); }; hatch(-.79); hatch(.79);
  add(cyl(.045, .05, .06, T, -.78, Y0 + .1, F + .13, 18), cyl(.06, .06, .012, Td, -.78, Y0 + .07, F + .13, 18), cyl(.03, .03, .07, T, -.78, Y0 + .16, F + .13, 14), place(box(.1, .008, .14, Tl), -.78, Y0 + .2, F + .14, .14), pipe([[-.78, Y0 + .05, F + .13], [-.78, Y0 + .04, F + .2], [-.78, Y0, F + .22]], .02, T, 8)); // 腳踏閥
  add(cyl(.02, .02, .09, T, -.38, 1.4, F + .035, 12), cyl(.017, .017, .05, Tl, -.38, 1.32, F + .035, 6), cyl(.02, .02, .03, Td, -.38, 1.26, F + .035, 6), pipe([[-.36, 1.4, F + .04], [-.32, 1.4, F + .05], [-.31, 1.33, F + .05], [-.35, 1.3, F + .05], [-.35, Y0, F + .05]], .006, Tl, 7), box(.025, .62, .02, T, -.31, 1.38, F + .01), rod([-.62, Y0, 2.12], [-.62, Y0 + .34, 2.12], .022, T, 14), rod([-.62, Y0 + .34, 2.12], [-.62, Y0 + .44, 2.12], .017, Tl, 14), cyl(.038, .038, .006, Tl, -.62, Y0 + .34, 2.12, 18), cyl(.026, .026, .02, Td, -.62, Y0 + .18, 2.12, 16)); // 供油小閥與副座的座柱

  /* 右前牆：半月形面板與大圓表、繼電器、線束 */
  const hm = new THREE.Shape(); hm.moveTo(-.26, .07); hm.lineTo(.26, .07); hm.quadraticCurveTo(.25, -.08, .13, -.16); hm.quadraticCurveTo(0, -.2, -.13, -.16); hm.quadraticCurveTo(-.25, -.08, -.26, .07); const S0 = place(group(), .56, 2.17, F + .12, -.62); G.add(S0); S0.add(plate(hm, [], .008, T), zcyl(.1, .06, T, 0, -.03, .02, 34), zcyl(.09, .1, Td, 0, -.03, -.05, 30, .08), zcyl(.055, .03, Td, 0, -.03, -.11, 20), zcyl(.014, .008, Tl, -.13, .035, .012, 16), box(.004, .014, .002, M.black, -.13, .035, .017), zcyl(.01, .003, M.black, -.18, .03, .009, 12), zcyl(.007, .003, M.black, .18, -.01, .009, 10), rod([-.17, -.02, .008], [-.17, -.005, .034], .005, Tl, 6), rod([.19, .045, .008], [.19, .06, .034], .005, Tl, 6), box(.07, .012, .01, Td, 0, -.133, .045), zcyl(.013, .01, Tl, 0, .075, .012, 12)); gaugeOf(A, S0, live, 'speed', .088, 0, -.03, .05, { min: 0, max: 50, plateOf: false });
  add(zcyl(.058, .018, T, .31, 2.12, F + .045, 26), zcyl(.016, .004, M.black, .31, 2.12, F + .056, 14)); for (let i = 0; i < 3; i++) add(zcyl(.005, .004, Td, .31 + Math.cos(i * 2.1 + 1.57) * .038, 2.12 + Math.sin(i * 2.1 + 1.57) * .038, F + .055, 6));
  add(zcyl(.052, .03, Td, .45, 1.74, F + .02, 24), zcyl(.043, .05, T, .45, 1.74, F + .045, 24), disc(A, 'newera', .04, .45, 1.74, F + .0705)); const relay = (x, y, w, h, d = .06) => add(box(w + .03, h + .01, .008, Td, x, y, F + .004), plate(rr(x, y, w, h, .014, THREE.Shape), [], d, Tl, 0, 0, F)); relay(.44, 1.93, .06, .085); relay(.7, 1.99, .06, .08); relay(.78, 2, .06, .11); relay(.71, 1.83, .1, .1, .07); strip(.79, 2.085, 4, .018); strip(.7, 1.53, 8, .018); strip(.36, 1.5, 7, .02);
  const wire = (p, q = .0045, m = Tl) => { const c = new THREE.CatmullRomCurve3(p.map(a => new THREE.Vector3(...a))); const t = new THREE.Mesh(new THREE.TubeGeometry(c, p.length * 5, q, 5), m); t.castShadow = false; t.receiveShadow = true; add(t); };
  for (let i = 0; i < 9; i++) { const a = (i % 3) * .009, b = (i / 3 | 0) * .008; wire([[.24, 2.06 - a, F + .02 + b], [.32, 1.99 - a, F + .03 + b], [.355 + a, 1.86, F + .025 + b], [.36 + a, 1.7, F + .03 + b], [.35 + a, 1.58, F + .03 + b], [.3 + i * .018, 1.53, F + .03]]); } for (let i = 0; i < 5; i++) { const a = i * .008; wire([[.35, 1.9 - a, F + .02], [.5, 1.885 - a, F + .024], [.66, 1.9 - a, F + .02], [.8, 1.915 - a, F + .02], [.855 - a, 1.88, F + .02], [.855 - a, 1.76, F + .02], [.8, 1.72 - a, F + .02], [.7, 1.71 - a, F + .02], [.4, 1.7 - a, F + .02]]); wire([[.69 + a, 1.76, F + .03], [.7 + a, 1.68, F + .02], [.7 + a, 1.6, F + .02], [.65 + i * .025, 1.555, F + .028]]); }
  for (let i = 0; i < 8; i++) { wire([[.3 + i * .02, 1.48, F + .025], [.36 + i * .016, 1.33, F + .03], [.5 + i * .004, 1.2, F + .04], [.61, Y0, F + .06]]); if (i < 7) wire([[.64 + i * .02, 1.5, F + .025], [.64 + i * .01, 1.36, F + .03], [.63, Y0, F + .05]]); } wire([[.42, 1.7, F + .035], [.41, 1.5, F + .06], [.5, 1.3, F + .07], [.62, Y0, F + .07]], .015, T); wire([[.48, 1.7, F + .035], [.485, 1.5, F + .06], [.5, 1.32, F + .075], [.6, Y0, F + .08]], .015, T); wire([[.55, 2.1, F + .06], [.53, 1.9, F + .05], [.44, 1.8, F + .06]], .007, T); wire([[.6, 2.08, F + .06], [.58, 1.85, F + .05], [.46, 1.55, F + .05], [.38, 1.25, F + .1]], .006, T); wire([[.27, 2.02, F + .05], [.4, 1.95, F + .05], [.37, 1.75, F + .055], [.45, 1.82, F + .05], [.58, 1.92, F + .04]], .002);

  /* 右牆鏈條與掛鉤、左右插座座架 */
  for (let i = 0; i < 9; i++) { const t = torus(.0095, .0032, Tl, .868, 2.1 - i * .024, 1.32); t.scale.y = 1.4; t.rotation.y = i % 2 ? HALF : 0; add(t); } add(place(torus(.016, .004, Tl, 0, 0, 0, 4.4), .868, 1.87, 1.32, 0, HALF, 2.4)); for (const s of [-1, 1]) { add(box(.008, .08, .09, T, s * .872, 2.06, 1.52), box(.05, .008, .09, T, s * .85, 2.1, 1.52), xcyl(.02, .01, s > 0 ? M.black : Tl, s * .864, 2.05, 1.52, 14)); for (let i = 0; i < 7; i++) add(xcyl(.007, .006, Tl, s * .882, 1.25 + (i * .37 % .7), 1.2 + i * .1, 8)); }
  // 窗台、擋風玻璃雨刷馬達、頂部管線
  for (const s of [-1, 1]) { add(box(.72, .035, .05, T, s * .51, 2.2, F + .02), box(.7, .012, .012, Td, s * .51, 2.275, F + .01), cyl(.036, .036, .07, Td, s * .7, 2.83, F + .06, 16), wireTo(s)); } function wireTo(s) { return pipe([[s * .7, 2.86, F + .05], [s * .8, 2.83, F + .03], [s * .86, 2.88, F + .02]], .005, Td, 5); } add(pipe([[-.85, 2.92, F + .05], [-.4, 2.955, F + .05], [.4, 2.955, F + .05], [.85, 2.92, F + .05]], .012, Td, 8), pipe([[-.3, 2.99, 1.3], [-.1, 3, 1.3], [.5, 2.97, 1.3], [.8, 2.9, 1.3]], .016, Td, 8), box(.03, .03, .05, Tl, .3, 2.975, 1.3), box(.1, .008, .02, Tl, .36, 2.95, 1.31));
  add(box(1.76, .035, .04, T, 0, 2.2, 2.55)); for (const s of [-1, 1]) add(cyl(.036, .036, .07, Td, s * .7, 2.83, 2.5, 16));

  /* 司機座椅 */
  const V = mat('#6fbdb0', { rough: .38 }), seat = rr(0, 0, .4, .38, .13, THREE.Shape), sg = new THREE.ExtrudeGeometry(seat, { depth: .07, bevelEnabled: true, bevelThickness: .025, bevelSize: .02, bevelSegments: 4, curveSegments: 8 }), st = new THREE.Mesh(sg, V); st.castShadow = st.receiveShadow = true; add(place(st, .58, 1.56, 2.02, -HALF)); const bk = new THREE.Mesh(new THREE.ExtrudeGeometry(rr(0, 0, .36, .26, .07, THREE.Shape), { depth: .035, bevelEnabled: true, bevelThickness: .014, bevelSize: .014, bevelSegments: 3, curveSegments: 6 }), V); bk.castShadow = true; add(place(bk, .58, 1.88, 2.28, -.1)); for (const s of [-1, 1]) add(pipe([[.58 + s * .1, 1.53, 2.15], [.58 + s * .1, 1.52, 2.3], [.58 + s * .1, 1.6, 2.36], [.58 + s * .1, 1.86, 2.33]], .012, T, 8)); add(cyl(.03, .03, .4, Td, .58, 1.33, 2.02, 16), cyl(.045, .05, .05, T, .58, 1.49, 2.02, 16)); for (let i = 0; i < 4; i++) add(place(box(.045, .025, .24, T), .58 + Math.sin(i * HALF + .4) * .12, Y0 + .02, 2.02 + Math.cos(i * HALF + .4) * .12, 0, i * HALF + .4));
  setBrake(0); return { live, setBrake, levers: lv, wheel: wh };
}
/** 一般編號不明的同型車：座艙只做看得到輪廓的簡化版 */
function lite(g) { const T = mat(TURQ, { rough: .55 }), Td = mat('#609b8f', { rough: .6 }); g.add(box(1.78, .03, 1.5, Td, 0, DECK + .01, -1.81), box(.72, .9, .6, T, 0, 1.53, -1.4), box(.46, .9, .2, T, 0, 2.43, -1.165), box(.44, .55, .5, T, 0, 1.33, -2.05), box(.4, .1, .38, T, -.58, 1.55, -2.02), box(.36, .26, .05, T, -.58, 1.88, -2.3), cyl(.03, .03, .42, Td, -.58, 1.3, -2.02, 10), torus(.17, .012, T, .56, 1.86, -1.22)); }

/** 駕駛艙可以點選的零件：[名稱, 說明, 中心, 大小]，座標為車輛座標 */
export const HITACHI_PARTS = [
  ['儀表板', '這一塊直立的鐵板，就是火車的儀表板。上面有七個圓形儀表、一顆大紅燈，下面還有一排六顆指示燈。', [0, 2.56, -1.27], [.46, .06, .02]],
  ['引擎水溫表', '標籤寫著「引擎水溫表」。引擎太熱會壞掉，所以司機要常常看冷卻水的溫度。', [.125, 2.795, -1.285], [.1, .11, .02]],
  ['動力變換器溫度表', '標籤寫著「動力變換器溫度表」。變換器用油來傳遞引擎的力量，拖得越重、爬坡越久，油就越熱。', [0, 2.795, -1.285], [.11, .11, .02]],
  ['電流表', '標籤寫著「電流表」。指針偏向正的一邊，表示正在幫電瓶充電。', [-.125, 2.795, -1.285], [.1, .11, .02]],
  ['小圓表', '標籤被油漆蓋住，看不清楚了。模型先當作油壓表，正確名稱要問老司機。', [.125, 2.645, -1.285], [.1, .12, .02]],
  ['白色大圓表', '這個表的底是白色的，標籤已經看不清楚。模型先當作引擎轉速表，油門開越大，指針就轉越多。', [-.115, 2.63, -1.285], [.15, .17, .02]],
  ['紅色大燈', '儀表板正中央有一顆紅色的大燈，非常顯眼，推測是提醒司機的警示燈。', [.005, 2.47, -1.295], [.12, .12, .06]],
  ['壓力表', '錶面上印著 PRESSURE GAUGE，意思就是壓力表。火車用壓縮空氣來煞車，壓力不夠就煞不住車。', [0, 2.3, -1.285], [.4, .17, .02]],
  ['指示燈', '下面這一排圓圓的，是六顆指示燈，上面有一條紅色的標籤。', [0, 2.09, -1.32], [.47, .1, .07]],
  ['扳動開關與按鈕', '桌面上有好多小小的扳動開關，中間圓圓一層一層的是大按鈕。頭燈、警示燈這些電器，就在這裡控制。', [0, 2.01, -1.42], [.6, .07, .3]],
  ['煞車把手', '黑色的長把手有兩支，左右各一支，中間用一根鐵桿連起來。司機坐左邊或右邊，都能操作同一組空氣煞車。', [-.36, 2.02, -1.9], [.1, .1, .36]],
  ['煞車閥', '這個粗粗的圓罐子接了好幾根管子，是控制壓縮空氣的煞車閥。', [.46, 1.8, -1.68], [.2, .5, .2]],
  ['黑色球頭操縱桿', '操作台右邊有兩支黑色圓頭的操縱桿，推測是用來控制油門和前進、後退。試駕時拉動油門，看看哪一支會動。', [-.5, 1.93, -1.4], [.14, .42, .36]],
  ['速度表位置', '司機正前方的大圓表，玻璃已經看不見裡面了。模型裝上時速表，是教學用的推測。', [-.56, 2.18, -1.2], [.26, .22, .16]],
  ['手煞車輪', '這個大轉輪連著鐵鍊，一直通到地板下面。停車以後把它轉緊，火車就不會自己溜走。', [.56, 1.86, -1.24], [.36, .36, .06]],
  ['警鈴', '這是一個圓圓的電鈴，可以發出聲音提醒司機。', [.1, 1.8, -1.76], [.16, .16, .1]],
  ['線束與繼電器', '以前沒有電腦，每一個開關都要拉一條電線。這些小方盒推測是繼電器，像電路的小閘門。', [-.62, 1.72, -1.1], [.5, .5, .06]],
  ['置物櫃', '鐵櫃上面有一圈漂亮的花式小欄杆，放茶杯或工具，火車搖晃也不容易掉下來。', [0, 1.6, -2.13], [.46, .14, .38]],
  ['司機座椅', '司機坐在右邊。青綠色的椅子可以轉動，轉個身就能看後面的車廂。', [-.58, 1.6, -2.05], [.44, .14, .42]]
];

/** no 傳空字串時，製作給展示場大量複製的簡化版（沒有編號牌與內裝細節） */
export function hitachiLoco(no = '802') {
  const g = new THREE.Group(), A = atlas('802'); LITE = !no; shell(g, A, no); const { wheels, rods } = running(g), I = no ? interior(g, A) : (lite(g), null); LITE = false;
  const bm = new THREE.MeshStandardMaterial({ color: '#d8331f', roughness: .25, emissive: '#ff2a10', emissiveIntensity: .35 }), beacon = cyl(.055, .062, .13, bm, 0, 3.175, -1.72, 18); beacon.userData.dyn = true; g.add(beacon);
  g.userData.dyn = true; bake(g); let a = 0, tm = 0; const Z = { rpm: 0, warm: 0, th: 0, br: 0 };
  Object.assign(g, { wheels, rods, L, r: WR, beacon, cab: [0, 2.42, -1.7], eye: [-.5, 2.5, -2.02] });
  g.roll = d => { a = (a + d / WR) % (Math.PI * 2); wheels.forEach(w => w.rotation.x = a); rods.forEach((r, i) => { const b = a + (i ? 0 : HALF); r.position.set(0, WY - .01 + Math.cos(b) * CR, Math.sin(b) * CR); }); }; g.roll(0);
  /** 試駕時更新儀表與操縱桿：v 時速、th 油門 0–1 */
  g.drive = (dt, v, th) => { tm += dt; const k = 1 - Math.exp(-dt * 3), q = I.live; Z.th += (th - Z.th) * k; Z.rpm += (550 + Z.th * 1350 - Z.rpm) * k; Z.warm += ((v > .5 || th > 0 ? 1 : .4) - Z.warm) * dt * .12; const stop = v > .8 && th < .02 ? 1 : 0; Z.br += (stop - Z.br) * k; const j = Math.sin(tm * 23) * .5 + Math.sin(tm * 37) * .5;
    q.speed.set(v + j * .06); q.d_rpm.set(Z.rpm + j * 9); q.d_water.set(44 + Z.warm * 38); q.d_conv.set(44 + Z.warm * (22 + Z.th * 34)); q.d_amp.set(6 + Z.th * 16 + j * .6); q.d_oil.set(1.6 + Z.rpm / 420 + j * .03); q.d_air.set(7 - Z.br * .8 + Math.sin(tm * .3) * .15); q.d_press.set(Z.br * 3.6);
    I.setBrake(Z.br * .55); I.levers[1].rotation.x = .25 - Z.th * .7; beacon.material.emissiveIntensity = v > .3 ? .3 + 2.4 * Math.pow(Math.max(0, Math.sin(tm * 5)), 3) : .35; };
  return g;
}
