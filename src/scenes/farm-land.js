// 育種場四周的地景：大武山、屏東平原、萬丹市街、蔗田、果園與西側院落。
// 大武山由公開高程資料算出；田塊、道路、聚落的位置依 Google 地球空拍視角反算；樹木、街屋、作物為示意
import { THREE, group, mat, instanced, rng, canvasTex, clamp, IMG } from '../core/kit.js';
import { P } from '../data/wandan.js';
import { house } from './campus-site.js';

/** 開場先看空拍視角的全景，再推近到育種場。前兩組是鏡頭與目標，第三個是水平視角 */
export const WIDE = [[507, 140, 27], [-52, 57.7, 6], 69], HOME = [[292, 80, 6], [-62, 28, -8], 69];

const RAD = Math.PI / 180, A0 = 20, A1 = 165, E0 = -1.4, E1 = 7; // dawu_ridge.webp 涵蓋的方位角與仰角（度）
/** 大武山：在二十多公里外，所以跟著鏡頭移動，方位與仰角固定 */
function range() {
  const R = 800, N = 96, M = 8, p = [], u = [], id = []; for (let i = 0; i <= N; i++) { const a = (A0 + (A1 - A0) * i / N) * RAD; for (let j = 0; j <= M; j++) { const e = (E0 + (E1 - E0) * j / M) * RAD; p.push(-Math.sin(a) * R, Math.tan(e) * R, Math.cos(a) * R); u.push(i / N, j / M); if (i < N && j < M) { const b = i * (M + 1) + j; id.push(b, b + 1, b + M + 1, b + 1, b + M + 2, b + M + 1); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(id);
  const t = new THREE.TextureLoader().load(IMG('dawu_ridge')); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter;
  // 透明邊緣要在地面與房屋之前畫好，所以用自訂混色，留在不透明的繪製順序裡
  const o = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide, fog: false, toneMapped: false, depthTest: false, depthWrite: false, blending: THREE.CustomBlending })); o.frustumCulled = false; o.renderOrder = -9; o.userData.dyn = true; return o;
}

/** 地面圖：依序鋪上，不寫入深度，遠看不會閃爍 */
function sheet(e0, e1, s0, s1, map, order, rep = 0) {
  const [x0, z0] = P(e0, s0), [x1, z1] = P(e1, s1), g = new THREE.BufferGeometry(), a = rep ? e0 / rep : 0, b = rep ? e1 / rep : 1, c = rep ? -s0 / rep : 1, d = rep ? -s1 / rep : 0;
  g.setAttribute('position', new THREE.Float32BufferAttribute([x0, 0, z0, x1, 0, z0, x1, 0, z1, x0, 0, z1], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([a, c, b, c, b, d, a, d], 2)); g.setIndex([0, 2, 1, 0, 3, 2]);
  map.anisotropy = 16; const o = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, roughness: 1, depthTest: false, depthWrite: false })); o.position.y = -.12; o.renderOrder = order; o.receiveShadow = true; o.frustumCulled = false; o.userData.dyn = true; return o;
}

/* ---------- 位置資料：[東, 南]，單位公尺 ---------- */
const ROAD = [[-900, -414.5], [-420, -208], [0, -27.5], [190, 54.2], [262, 86], [330, 122], [420, 142], [560, 152], [800, 160], [1750, 190]];
const TRACKS = [[[160, 26], [245, -135], [332, -312]], [[-22, -240], [110, -190], [245, -135], [480, -42]], [[-104, -84], [-22, -240], [20, -330]], [[-207, -40], [-207, 300], [-210, 460]], [[-420, 190], [-207, 192], [45, 201]], [[-120, 195], [-120, 297]], [[-207, 297], [45, 300]], [[44, 200], [46, 300], [150, 302], [300, 306]], [[193, 100], [196, 200], [196, 265]], [[100, 155], [97, 262]]];
const CANE = [[[-96, -84], [154, 16], [240, -132], [-15, -232]], [[172, 26], [262, 66], [345, -88], [253, -124]], [[-10, -246], [240, -142], [322, -308], [150, -372], [35, -330]], [[257, -138], [475, -50], [512, -54], [560, -205], [336, -310]], [[-120, -94], [-34, -244], [8, -328], [-130, -380], [-300, -170]]];
const PLOTS = [['#a8957c', [[62, 100], [62, 160], [97, 160], [97, 100]]], ['#a8927a', [[60, 6], [60, 95], [184, 95], [184, 62]]], ['#a8957c', [[97, 104], [97, 152], [172, 155], [172, 104]]], ['#8c7a66', [[200, 125], [200, 168], [262, 165], [256, 130]]], ['#2f6b38', [[105, 158], [105, 200], [188, 200], [180, 158]]], ['#1f5138', [[97, 205], [97, 263], [160, 263], [160, 205]]], ['#a59078', [[162, 205], [162, 264], [193, 264], [193, 205]]], ['#2b6a3a', [[200, 206], [200, 266], [286, 272], [286, 212]]], ['#3b7444', [[50, 204], [50, 240], [93, 240], [93, 204]]], ['#47794a', [[50, 250], [50, 296], [290, 300], [290, 270], [96, 264]]], ['#a08b72', [[-16, 246], [-16, 294], [40, 296], [40, 246]]], ['#2d6a35', [[0, 308], [0, 376], [88, 376], [88, 308]]], ['#3a7540', [[92, 308], [92, 332], [285, 336], [285, 310]]], ['#35683a', [[92, 336], [92, 372], [160, 374], [160, 338]]], ['#2c5f35', [[-160, 312], [-160, 372], [-84, 380], [-84, 312]]], ['#8f806a', [[-20, 380], [-20, 404], [110, 420], [110, 392]]], ['#28583a', [[112, 396], [112, 470], [300, 480], [300, 400]]], ['#2b6a38', [[300, 312], [300, 396], [420, 400], [420, 330]]], ['#3a7040', [[-200, 400], [-200, 560], [90, 560], [90, 430], [-30, 410]]], ['#33683c', [[290, 186], [290, 260], [352, 262], [352, 190]]], ['#3f7a44', [[300, 490], [300, 600], [460, 600], [460, 480]]], ['#2f6338', [[-400, 200], [-400, 440], [-215, 440], [-215, 200]]], ['#7d8a52', [[-400, 20], [-400, 180], [-215, 180], [-215, 20]]], ['#3a6b3c', [[-400, -180], [-400, 10], [-215, 10], [-215, -102]]]];
const NETS = [[-200, -142, -96, -24], [-139, -106, -66, -24], [-92, -58, -44, -20], [-200, -142, -112, -98]];
const ORCH = [[-202, -125, 206, 292, 12.4], [-114, -20, 206, 292, 12.4], [-14, 40, 206, 242, 9]];
const road = e => { for (let i = 1; i < ROAD.length; i++) if (e <= ROAD[i][0]) { const [a, b] = [ROAD[i - 1], ROAD[i]], t = (e - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * t; } return 190; };
/** 萬丹市街的西緣（東座標），依空拍視角 */
const EDGE = [[-900, 700], [-620, 640], [-420, 620], [-215, 585], [-50, 525], [60, 455], [150, 420], [260, 400], [400, 470], [600, 520], [900, 560], [1100, 700]], edge = s => { for (let i = 1; i < EDGE.length; i++) if (s <= EDGE[i][0]) { const a = EDGE[i - 1], b = EDGE[i]; return a[1] + (b[1] - a[1]) * clamp((s - a[0]) / (b[0] - a[0])); } return 700; };

function draw(e0, s0, size, px, fine) {
  return canvasTex(px, px, g => {
    const k = px / size, r = rng(fine ? 31 : 32), path = (L, close) => { g.beginPath(); L.forEach(([e, s], i) => i ? g.lineTo(e, s) : g.moveTo(e, s)); if (close) g.closePath(); }, poly = (L, c) => { path(L, 1); g.fillStyle = c; g.fill(); }, rect = (a, b, c, d, f) => { g.fillStyle = f; g.fillRect(a, c, b - a, d - c); }, line = (L, w, c) => { path(L); g.strokeStyle = c; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; g.stroke(); };
    g.scale(k, k); g.translate(-e0, -s0);
    /* 底色：零碎田塊 */
    rect(e0, e0 + size, s0, s0 + size, '#5d7a48'); const C = ['#31573a', '#436842', '#284e36', '#586c48', '#7c705a', '#3b603c', '#4a6b45', '#8d7f68']; for (let s = s0; s < s0 + size;) { const d = 34 + r() * 40; for (let e = e0 - r() * 60; e < e0 + size;) { const w = 50 + r() * 120; rect(e, e + w - 3, s, s + d - 3, C[r() * 8 | 0]); e += w; } s += d; }
    /* 市街地坪與街道 */
    const T = []; for (let s = -900; s <= 1100; s += 40) T.push([edge(s) - 8 + Math.sin(s * .07) * 14, s]); T.push([1560, 1100], [1700, 300], [1640, -500], [1400, -900]); poly(T, '#8f8c85'); g.save(); path(T, 1); g.clip(); g.fillStyle = '#6c6b68'; for (let s = -900; s < 1100; s += 58) g.fillRect(380, s, 1400, 7); for (let e = 420; e < 1700; e += 118) g.fillRect(e, -900, 8, 2000); for (let i = 0; i < 900; i++) rect(400 + r() * 1250, 0, 0, 0, '#000'), g.fillStyle = r() < .55 ? '#40623c' : '#7c7a73', g.beginPath(), g.arc(420 + r() * 1230, -880 + r() * 1960, 3 + r() * 9, 0, 7), g.fill(); g.restore();
    PLOTS.forEach(([c, L]) => { poly(L, c); g.save(); path(L, 1); g.clip(); const [a, b] = [Math.min(...L.map(q => q[0])), Math.max(...L.map(q => q[0]))], t = Math.min(...L.map(q => q[1])), u = Math.max(...L.map(q => q[1])); g.globalAlpha = .16; for (let s = t; s < u; s += 3) rect(a, b, s, s + 1.3, '#0d2412'); g.restore(); });
    CANE.forEach(L => poly(L, '#1f4a30')); poly([[345, -88], [475, -40], [520, -20], [455, 60], [400, 75], [290, 62]], '#85827b');
    /* 場區與林地底色 */
    poly([[-205, -18], [-52, -18], [60, 4], [60, 200], [-205, 192]], '#6b8748'); rect(-205, -165, 0, 190, '#3c5a33'); rect(-205, -52, -18, 18, '#3c5a33'); rect(-165, -116, 168, 188, '#3f7a3a'); rect(-114, -60, 160, 190, '#35552f'); rect(-60, 200, 200, 262, '#6b8748');
    TRACKS.forEach(L => line(L, 5.4, '#b3a084')); NETS.forEach(([a, b, c, d]) => { rect(a, b, c, d, '#8d8f86'); for (let s = c; s < d; s += 2.6) rect(a, b, s, s + 1.1, '#c3c5bb'); });
    ORCH.forEach(([a, b, c, d, w]) => { rect(a, b, c, d, '#8a8263'); for (let s = c + 4; s < d; s += w) rect(a, b, s - 2.6, s + 2.6, '#3a5a34'); });
    /* 西側院落的地坪：第二張空拍圖 */
    rect(-163, -98, 20, 166, '#6f8f4c'); rect(-163, -104, 36, 50, '#c2b6a2'); poly([[-145, 48], [-104, 48], [-104, 55], [-130, 60], [-145, 60]], '#c2b6a2'); rect(-160, -126, 48, 78, '#b5aa98'); rect(-162, -139, 80, 126, '#b9afa0'); poly([[-139, 92], [-100, 92], [-100, 97], [-124, 122], [-139, 122]], '#aaa294'); rect(-159, -98, 123, 166, '#c9bba6'); rect(-159, -146, 125, 164, '#9b9587'); rect(-103, -98, 27, 122, '#5f6064'); rect(-103, -62, 27, 33, '#5f6064'); line([[-141, 27], [-135, 25], [-127, 29], [-119, 29], [-117, 33], [-120, 37]], 1.5, '#d4c6ad'); line([[-128, 62], [-118, 72]], 1.5, '#d4c6ad');
    line(ROAD, 12.5, '#8b8b76'); line(ROAD, 9.5, '#74736f'); line([[420, 142], [436, 330], [500, 900]], 9, '#74736f'); line([[560, 152], [600, -300], [700, -900]], 9, '#74736f');
    /* 顆粒：近看不會是一整片平塗 */
    for (let i = 0; i < (fine ? 26000 : 9000); i++) { g.globalAlpha = .1 + r() * .1; g.fillStyle = r() < .5 ? '#13240f' : '#d9d2a8'; const q = fine ? .5 + r() * 1.3 : 2 + r() * 4; g.fillRect(e0 + r() * size, s0 + r() * size, q, q); } g.globalAlpha = 1;
  });
}
/** 平原：田塊、聚落與樹叢，重複鋪到山腳 */
const plain = () => canvasTex(1024, 1024, (g, w, h) => { const r = rng(19), C = ['#345840', '#456449', '#2a4b3b', '#566c50', '#6c6a5a', '#3d5c44', '#264636']; g.fillStyle = '#3a5a42'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) for (let x = 0; x < w;) { const d = 10 + (r() * 5 | 0) * 8; g.fillStyle = C[r() * 7 | 0]; g.fillRect(x, y, d - 1, 15); x += d; }
  for (let k = 0; k < 13; k++) { const cx = r() * w, cy = r() * h, R = 22 + r() * 70; for (let i = 0; i < R * 6; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * R; g.fillStyle = ['#b9b6b0', '#a5a19b', '#cbc8c1', '#8d8983', '#96766b', '#8796a0'][r() * 6 | 0]; g.fillRect((cx + Math.cos(a) * d * .8 + w) % w, (cy + Math.sin(a) * d * 1.4 + h) % h, 2 + r() * 4, 2 + r() * 3); } } for (let i = 0; i < 2600; i++) { g.fillStyle = r() < .5 ? '#284a2b' : '#315733'; g.beginPath(); g.arc(r() * w, r() * h, .8 + r() * 2, 0, 7); g.fill(); } }, { repeat: true });

/** 簡化的樹：一棵兩團樹葉 */
function blobs(list, seed = 8) { const q = rng(seed), C = ['#31552e', '#3b6230', '#294a2c', '#456b34'], B = []; for (const [x, z, s, one] of list) for (let i = 0; i < (one ? 1 : 2); i++) B.push({ x: x + (i ? (q() - .5) * 1.5 * s : 0), y: (i ? 2.3 : 1.25) * s, z: z + (i ? (q() - .5) * 1.5 * s : 0), s: (i ? 1.05 : 1.35) * s, sy: (one ? 1 : 1.25) * s, ry: q() * 6, c: C[q() * 4 | 0] }); const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = .84 + (Math.sin(p.getX(i) * 9.1 + p.getY(i) * 7.7 + p.getZ(i) * 5.3) + 1) * .15; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } g.computeVertexNormals(); return instanced(g, mat('#ffffff', { rough: .95, flat: true }), B, false); }

export function buildLand(app, add) {
  const { engine } = app, mob = engine.mobile, r = rng(77), mt = range(), px = mob ? 1024 : 2048;
  add(mt, sheet(-12000, 14000, -12000, 12000, plain(), -8, 2400), sheet(-1000, 1800, -1350, 1450, draw(-1000, -1350, 2800, px, false), -7), sheet(-420, 600, -420, 600, draw(-420, -420, 1020, px, true), -6));
  /* 大片蔗田：兩公尺高的綠色田塊 */
  const row = canvasTex(256, 256, (g, w, h) => { const q = rng(6); g.fillStyle = '#21493a'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) { g.fillStyle = '#183a2c'; g.fillRect(0, y, w, 5); } for (let i = 0; i < 2600; i++) { g.fillStyle = ['#2f6040', '#193c2c', '#396b42', '#21493a'][q() * 4 | 0]; g.globalAlpha = .55; g.fillRect(q() * w, q() * h, 2 + q() * 7, 1 + q() * 2); } g.globalAlpha = 1; }, { repeat: true }); row.repeat.set(1 / 24, 1 / 24); row.anisotropy = 8; const cm = new THREE.MeshStandardMaterial({ map: row, roughness: .95 });
  for (const L of CANE) { const cx = L.reduce((a, q) => a + q[0], 0) / L.length, cs = L.reduce((a, q) => a + q[1], 0) / L.length, sh = new THREE.Shape(L.map(([e, s]) => { const d = Math.hypot(e - cx, s - cs), k = 1 - 7 / d, [x, z] = P(cx + (e - cx) * k, cs + (s - cs) * k); return new THREE.Vector2(x, -z); })), g = new THREE.ExtrudeGeometry(sh, { depth: 2.1, bevelEnabled: false }); g.rotateX(-Math.PI / 2); add(new THREE.Mesh(g, cm)); }
  /* 樹：院落四周的林帶、馬路行道樹、果園 */
  const T = [], belt = (e0, e1, s0, s1, d, s) => { const q = mob ? d * 1.5 : d; for (let e = e0; e < e1; e += q) for (let u = s0; u < s1; u += q) { const [x, z] = P(e + r() * q * .7, u + r() * q * .7); T.push([x, z, s * (.8 + r() * .4)]); } };
  belt(-203, -170, 0, 188, 6, 2.3); belt(-203, -100, -17, 15, 6, 2.5); belt(-114, -62, 168, 189, 6, 2.3); belt(-161, -118, 170, 187, 5, 1); for (let e = -410; e < 420; e += mob ? 16 : 9) for (const o of [-9.5, 10]) { if (e > -125 && e < 125 || r() < .16) continue; const [x, z] = P(e, road(e) + o); T.push([x, z, 1.5 + r()]); }
  for (const [e, s, k] of [[-143, 21, 1.4], [-132, 33, 1], [-112, 24, 1.5], [-109, 40, 1.3], [-122, 78, 1.1], [-108, 60, 1.4], [-133, 86, 1.2], [-118, 86, .9], [-108, 112, 1.6], [-112, 104, 1.5], [-106, 119, 1.3], [-105, 84, 1.2]]) { const [x, z] = P(e, s); T.push([x, z, k]); }
  for (let i = 0; i < (mob ? 110 : 320); i++) { const s = -820 + r() * 1850, e = r() < .35 ? edge(s) - 50 + r() * 60 : 460 + r() * 1150, [x, z] = P(e, s); if (Math.abs(s - road(e)) > 9) T.push([x, z, 1.7 + r() * 1.6]); } for (let i = 0; i < (mob ? 40 : 110); i++) { const [x, z] = P(90 + r() * 330, 300 + r() * 260); T.push([x, z, 1.3 + r()]); } for (let i = 0; i < (mob ? 30 : 80); i++) { const [x, z] = P(330 + r() * 230, -420 + r() * 90); T.push([x, z, 1.8 + r()]); }
  const O = []; for (const [a, b, c, d, w] of ORCH) for (let s = c + 4; s < d; s += w) for (let e = a + 1; e < b; e += mob ? 5.4 : 3.4) if (r() > .06) { const [x, z] = P(e, s + (r() - .5) * 1.4); O.push([x, z, 1.25 + r() * .5, 1]); }
  const veg = group(blobs(T), blobs(O, 9)); add(veg);
  /* 西側院落：量自第二張空拍圖 */
  const H = (e0, e1, s0, s1, o) => { const [x1, z1] = P(e0, s0), [x0, z0] = P(e1, s1); add(house(x0, x1, z0, z1, o)); }, gray = { wall: '#d5cfc2', tile: 'corrugated' };
  H(-162.5, -152, 24, 46, { ...gray, h: 3.6, rise: .3, ridge: 'z', top: '#cdc8bd' }); H(-160, -128, 50, 75, { ...gray, h: 3.8, rise: .2, top: '#aaa59b' }); H(-157.5, -147, 50, 70, { ...gray, h: 5.2, rise: 1.5, ridge: 'z', top: '#565b66' }); H(-139, -129, 49, 72, { ...gray, h: 5.2, rise: 1.5, ridge: 'z', top: '#4f545f' }); H(-118, -106, 68, 77, { ...gray, h: 3, rise: 1, top: '#6a6d76' }); H(-159, -145, 83, 103, { ...gray, h: 6, rise: 1.4, ridge: 'z', top: '#a7a6a8' }); H(-159, -145, 103, 123, { ...gray, h: 6.4, rise: 1.4, ridge: 'z', top: '#b6b4b2' }); H(-145, -141, 80, 124, { ...gray, h: 3.2, rise: .2, ridge: 'z', top: '#9fb0a6' }); H(-138, -119, 130, 139, { ...gray, h: 4.6, rise: 1.1, top: '#5d606b' }); H(-139, -120, 141, 158, { ...gray, h: 5, rise: 1.6, top: '#454a57' }); H(360, 430, -365, -310, { ...gray, h: 9, rise: 3, top: '#2f5fa8' });
  /* 萬丹市街：沿街密集的兩到四層街屋 */
  const B = [], w = mob ? 20 : 12.5, C = ['#d9d4ca', '#c7c2b8', '#e2ded6', '#b5b1aa', '#cfc3b2', '#a9adb0', '#b98f7f', '#8fa3ad', '#dcd8d0', '#c9c6c0']; for (let s = -880, k = 0; s < 1080; s += 29, k++) for (let e = 400 + (k % 3) * 4; e < 1660; e += w) { const far = clamp((e - 1250) / 420), j = edge(s) + Math.sin(s * .05) * 22; if (e < j || r() < .13 + far * .55 || Math.abs(s - road(e)) < 15 || (e - 420) % 118 < 11) continue; const h = 5 + (r() * r() * 5 | 0) * 3.1, [x, z] = P(e, s + r() * 5); B.push({ x, y: h / 2, z, sx: w * (.72 + r() * .24), sy: h, sz: 12 + r() * 9, c: C[r() * 10 | 0] }); }
  for (let i = 0; i < 34; i++) { const [x, z] = P(330 + r() * 120, -62 + r() * 105), h = 4 + r() * 2; B.push({ x, y: h / 2, z, sx: 9 + r() * 22, sy: h, sz: 8 + r() * 9, c: C[r() * 10 | 0] }); } for (let i = 0; i < 22; i++) { const [x, z] = P(215 + r() * 90, 105 + r() * 60), h = 3.5 + r() * 2; if (Math.abs(100 - z - road(-x)) > 16) B.push({ x, y: h / 2, z, sx: 8 + r() * 14, sy: h, sz: 7 + r() * 8, c: C[r() * 10 | 0] }); }
  add(instanced(new THREE.BoxGeometry(1, 1, 1), mat('#ffffff', { rough: .9 }), B, false));
  /* 遠景地名：只在高空俯瞰時出現 */
  const tags = [['北大武山' + (mob ? '' : '　3,092 公尺'), 28346, 4080, 3150], ['南大武山' + (mob ? '' : '　2,841 公尺'), 27820, -1935, 2950]].map(([t, e, n, h]) => { const d = Math.hypot(e, n), l = engine.label(t, [0, 0, 0], { cls: 'tag' }); return Object.assign(l, { dir: [-e / d * 700, (h - 150) / d * 700 - .5, n / d * 700] }); }), place = [['萬丹市街', 860, 20, 30], ['萬丹鄉公所', 332, 148, 16], ['萬惠宮', 784, 801, 24]].map(([t, e, s, y]) => { const [x, z] = P(e, s); return engine.label(t, [x, y, z], { cls: 'tag' }); });
  return { update(cam, free) { mt.position.copy(cam.position); const on = free && cam.position.y > 45; tags.forEach(l => { l.p.copy(cam.position); l.p.x += l.dir[0]; l.p.y += l.dir[1]; l.p.z += l.dir[2]; l.on = on; }); place.forEach(l => l.on = on); const n = clamp(cam.position.y * .04, .08, 3); if (Math.abs(n - cam.near) > cam.near * .12) { cam.near = n; cam.updateProjectionMatrix(); } } };
}
