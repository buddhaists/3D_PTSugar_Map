// 比利時製蒸汽機車 352 號：外形、走行部的連桿機構、駕駛艙與鍋爐
// 依據：352 號的正面、左側、車尾與駕駛艙近照。右側沒有近照，依左側對稱製作
// 閥門與把手的用途多數是推測，見 README「資料的限制」
// 座標：車頭（煙囪）朝 +z，左側是 +x，軌面高 .23，駕駛艙地板 DECK
import { THREE, box, group, place, at, mat, M, canvasTex, rng, clamp, bake, FONT } from '../core/kit.js';
import { HALF, MAROON, EMBLEM, AW, AH, R, poly, rr, plate, side, xcyl, zcyl, cyl, rod, pipe, torus, sph, nm, decal, disc, cut, WING, OVAL, drawNo, drawWing, addWin } from './loco-parts.js';

const FRONT = 2.7, REAR = -2.72, DECK = 1.08, HW = .95, TT = 2.1, TB = 1.3, TZ = 2.03, PZ = -1.46; // 水櫃上緣、下緣、前端、側板後緣
const BY = 1.82, BR = .47, CZ1 = -.62, CZ0 = -2.1, EAVE = 2.9, ARC = 2.356, BT = 2.24, BZ = -1.87; // 鍋爐、駕駛室、煤水櫃
const INK = '#2c2928', RED = '#c4222e', PALE = '#eceae2';
const arcY = x => EAVE + .2 - (ARC - Math.sqrt(ARC * ARC - x * x)); // 弧形車頂的高度

/* ---------- 貼圖 ---------- */
Object.assign(R, { s_no: [0, 0, 320, 170], s_back: [330, 0, 320, 170], s_wing: [660, 0, 290, 150], s_crest: [960, 0, 140, 140], s_warn: [1110, 0, 420, 190], s_dial: [0, 200, 320, 320], s_oval: [340, 200, 200, 300], s_lamp: [560, 200, 200, 200] });
let atlas; const texture = () => atlas ||= (() => {
  const t = canvasTex(AW, AH, g => {
    drawNo(g, R.s_no, '352', MAROON); drawNo(g, R.s_back, '352', INK); g.fillStyle = MAROON; g.fillRect(...R.s_wing); drawWing(g, R.s_wing, '#6a2a2c');
    { const [x, y, w] = R.s_crest; g.fillStyle = INK; g.fillRect(x, y, w, w); g.strokeStyle = g.fillStyle = EMBLEM; g.lineWidth = 9; g.beginPath(); g.arc(x + 70, y + 70, 61, 0, 7); g.stroke(); g.font = `800 82px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('州', x + 70, y + 74); }
    { const [x, y, w, h] = R.s_warn; g.fillStyle = INK; g.fillRect(x, y, w, h); g.fillStyle = '#e9ecec'; g.font = `800 72px ${FONT}`; ['請勿攀爬', '以策安全'].forEach((s, j) => [...s].forEach((c, i) => g.fillText(c, x + 56 + i * 102, y + 50 + j * 92))); }
    { // 壓力表：錶面已經褪色，看不出刻度數字，所以只畫淡淡的刻度
      const [x, y, w] = R.s_dial, c = w / 2, r = rng(352); g.save(); g.translate(x + c, y + c); const q = g.createRadialGradient(-20, -30, 10, 0, 0, c); q.addColorStop(0, '#efeada'); q.addColorStop(.75, '#ddd5bb'); q.addColorStop(1, '#9d8a63'); g.fillStyle = q; g.fillRect(-c, -c, w, w); g.strokeStyle = 'rgba(70,60,45,.34)'; for (let i = 0; i <= 30; i++) { const a = Math.PI * (.75 + 1.5 * i / 30), big = i % 5 === 0; g.lineWidth = big ? 4 : 2; g.beginPath(); g.moveTo(Math.cos(a) * 138, Math.sin(a) * 138); g.lineTo(Math.cos(a) * (big ? 118 : 127), Math.sin(a) * (big ? 118 : 127)); g.stroke(); } g.lineWidth = 2; g.beginPath(); g.arc(-52, 14, 9, 0, 7); g.stroke(); for (let i = 0; i < 70; i++) { const a = r() * 6.3, e = 135 + r() * 25; g.fillStyle = `rgba(110,60,25,${r() * .5})`; g.beginPath(); g.arc(Math.cos(a) * e, Math.sin(a) * e, 1 + r() * 6, 0, 7); g.fill(); } g.restore(); }
    { // 橢圓銘牌：字已經被鑿掉，只剩鑿痕
      const [x, y, w, h] = R.s_oval, r = rng(9); g.fillStyle = '#4b4d50'; g.fillRect(x, y, w, h); g.lineCap = 'round'; for (let i = 0; i < 90; i++) { const a = x + 62 + r() * 76, b = y + 55 + r() * 185; g.strokeStyle = i % 2 ? '#1c1d1f' : '#777a7c'; g.lineWidth = 3 + r() * 5; g.beginPath(); g.moveTo(a, b); g.lineTo(a + r() * 22 - 11, b + 8 + r() * 18); g.stroke(); } g.fillStyle = '#26282a'; for (const [a, b] of [[36, 150], [164, 150], [100, 32], [100, 268]]) { g.beginPath(); g.arc(x + a, y + b, 9, 0, 7); g.fill(); } }
    { const [x, y, w] = R.s_lamp, q = g.createRadialGradient(x + 75, y + 65, 4, x + 100, y + 100, 105); q.addColorStop(0, '#8b98a6'); q.addColorStop(.35, '#36404b'); q.addColorStop(1, '#0c0f13'); g.fillStyle = q; g.fillRect(x, y, w, w); }
  });
  t.anisotropy = 8; const m = new THREE.MeshStandardMaterial({ map: t, roughness: .5, metalness: .02 }); m.userData.shared = true; return m;
})();
/** 厚重又斑駁的黑漆。peel 是剝落後露出的紅色底漆數量 */
const paint = {}; const tar = (k, base, rough, peel, n = 900) => paint[k] ||= (() => { const m = new THREE.MeshStandardMaterial({ map: canvasTex(512, 512, g => { const r = rng(n + peel); g.fillStyle = base; g.fillRect(0, 0, 512, 512); for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? `rgba(0,0,0,${.1 + r() * .3})` : `rgba(190,190,185,${.03 + r() * .13})`; const q = .7 + r() * 2.2; g.fillRect(r() * 512, r() * 512, q, q); }
  for (let i = 0; i < peel; i++) { const x = 30 + r() * 452, y = 30 + r() * 452, q = 2 + r() * r() * r() * 24; for (const [c, e] of [['#0f0f10', 1.35], [i % 3 ? '#7d3226' : '#94402f', 1]]) { g.fillStyle = c; g.beginPath(); for (let j = 0; j < 9; j++) { const a = j * .698, d = q * e * (.55 + ((j * 7 + i * 3) % 5) * .13); g[j ? 'lineTo' : 'moveTo'](x + Math.cos(a) * d, y + Math.sin(a) * d); } g.fill(); } } }, { repeat: true }), roughness: rough, metalness: .12 }); m.userData = { scale: 1, shared: true }; return m; })();

/** 鉚釘：一次合併成一個網格。list 是位置，n 是顏色材質 */
function rivets(list, m, r = .0095) { const o = new THREE.IcosahedronGeometry(r, 0), G = THREE.mergeGeometries(list.map(p => o.clone().translate(...p))), q = new THREE.Mesh(G, m); q.castShadow = false; q.receiveShadow = true; return q; }
const line = (a, b, gap) => { const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / gap)); return Array.from({ length: n + 1 }, (_, i) => a.map((v, k) => v + (b[k] - v) * i / n)); };
const ring = (cx, cy, z, r, n, o = 0) => Array.from({ length: n }, (_, i) => [cx + Math.cos(o + i * 6.2832 / n) * r, cy + Math.sin(o + i * 6.2832 / n) * r, z]);
const circle = (r, n = 28, K = THREE.Path) => { const s = new K(); for (let i = 0; i < n; i++) { const a = i * 6.2832 / n; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } return s; };
const hex = (x, y, z, m, r = .02, d = .02) => zcyl(r, d, m, x, y, z, 6);

/* ---------- 車身 ---------- */
function shell(g, A) {
  const B = mat(INK, { rough: .5 }), Bl = mat('#24282e', { rough: .45 }), Rd = mat(RED, { rough: .45 }), K = mat('#1f1f21', { rough: .5 }), D = mat('#0c0c0d', { rough: .95 }), I = M.iron, fog = mat('#dfe5e6', { rough: .7, opacity: .82 }), Rv = [], add = (...o) => g.add(...o);

  /* 鍋爐與煙箱 */
  add(zcyl(BR, 2.5, Bl, 0, BY, .62, 40), zcyl(.53, .6, Bl, 0, BY, 2.15, 44)); for (const z of [1.72, .92, .1, -.5]) add(zcyl(BR + .006, .05, Bl, 0, BY, z, 40)); add(place(torus(.515, .02, Bl, 0, 0, 0, 6.2832, 44), 0, BY, 2.45), zcyl(.445, .03, Bl, 0, BY, 2.46, 40), zcyl(.435, .025, Bl, 0, BY, 2.485, 40, .3)); Rv.push(...ring(0, BY, 2.462, .487, 20));
  // 煙箱門：三支放射狀的壓桿、中央轉軸，左邊有兩片長鉸鏈
  add(zcyl(.045, .07, K, 0, BY, 2.51, 18), zcyl(.02, .1, K, 0, BY, 2.53, 10)); for (const a of [HALF, HALF + 2.09, HALF - 2.09]) add(rod([0, BY, 2.525], [Math.cos(a) * .42, BY + Math.sin(a) * .42, 2.5], .013, K, 8)); add(rod([0, BY, 2.55], [-.14, BY + .13, 2.55], .011, K, 7)); for (const y of [.15, -.1]) { add(box(.32, .045, .014, K, .33, BY + y, 2.485), cyl(.022, .022, .09, K, .5, BY + y, 2.485, 10)); Rv.push([.22, BY + y, 2.495], [.31, BY + y, 2.495], [.4, BY + y, 2.495]); } add(cyl(.014, .014, .38, K, .5, BY + .02, 2.485, 8));
  for (const s of [-1, 1]) add(pipe([[s * .5, BY + .12, 2.4], [s * .58, BY + .12, 2.42], [s * .58, BY - .1, 2.42], [s * .5, BY - .1, 2.4]], .011, K, 7));
  // 煙箱下的座架與前踏板
  add(box(.84, .6, .03, B, 0, 1.23, 2.29), box(1.12, .035, .42, K, 0, .955, 2.47), box(1.1, .05, .03, K, 0, .93, 2.67)); for (const s of [-1, 1]) { add(box(.03, .6, .62, B, s * .43, 1.23, 1.99)); Rv.push(...line([s * .36, 1.0, 2.31], [s * .36, 1.38, 2.31], .085), ...line([s * .2, 1.05, 2.31], [s * .2, 1.25, 2.31], .1)); add(pipe([[s * .5, .97, 2.62], [s * .5, 1.36, 2.62], [s * .5, 1.42, 2.57], [s * .5, 1.41, 2.52]], .014, K, 8)); } Rv.push(...line([-.5, .98, 2.655], [.5, .98, 2.655], .1));
  add(rod([-.92, 1.06, 2.2], [.92, 1.06, 2.2], .016, K, 8)); for (const s of [-1, 1]) add(box(.05, .09, .05, K, s * .62, 1.05, 2.2));
  // 煙囪：細管上套著大圓筒（火星攔截器）
  const cz = 2.12; add(cyl(.13, .155, .42, Bl, 0, 2.52, cz, 28), cyl(.155, .22, .07, Bl, 0, 2.34, cz, 28), cyl(.147, .147, .03, Bl, 0, 2.63, cz, 28), cyl(.225, .225, .3, Bl, 0, 2.9, cz, 34), cyl(.225, .13, .05, Bl, 0, 2.725, cz, 34), cyl(.2, .2, .008, D, 0, 3.052, cz, 30)); { const t = torus(.223, .011, K, 0, 3.05, cz, 6.2832, 34); t.rotation.x = HALF; add(t); } for (let i = 0; i < 4; i++) { const a = i * HALF + .6, c = Math.cos(a), s = Math.sin(a); add(rod([c * .15, 2.62, cz + s * .15], [c * .22, 2.78, cz + s * .22], .009, K, 6), sph(.018, K, c * .155, 2.62, cz + s * .155, 8)); }
  const stack = new THREE.Object3D(); stack.position.set(0, 3.08, cz); add(stack); g.stack = stack;
  add(pipe([[.36, 2.16, 2.0], [.36, 2.5, 2.0], [.36, 2.53, 1.96]], .011, K, 7));
  // 兩座圓頂：前面大、後面小，頂面微微鼓起
  const dome = (z, r, top) => { const o = new THREE.Mesh(new THREE.LatheGeometry([[r + .06, 2.2], [r + .02, 2.27], [r, 2.33], [r, top - .06], [r - .02, top - .025], [r - .07, top - .005], [.001, top]].map(p => new THREE.Vector2(...p)), 34), Bl); o.castShadow = o.receiveShadow = true; add(at(o, 0, 0, z)); }; dome(1.38, .26, 2.82); dome(.46, .225, 2.77);
  add(cyl(.018, .018, .08, K, .0, 2.85, 1.32, 8), rod([0, 2.88, 1.32], [0, 2.93, 1.4], .012, K, 7)); // 圓頂上的小彎管
  add(xcyl(.06, .05, K, .27, 2.62, 1.44, 16), xcyl(.03, .1, K, .32, 2.62, 1.46, 10), cyl(.034, .034, .2, K, .37, 2.62, 1.5, 12), cyl(.045, .045, .03, K, .37, 2.5, 1.5, 6), cyl(.012, .012, .1, K, .37, 2.76, 1.5, 8), pipe([[.37, 2.5, 1.5], [.37, 2.3, 1.49], [.44, 2.12, 1.45]], .017, K, 8)); for (const a of [0, HALF]) add(place(box(.15, .018, .018, K), .37, 2.81, 1.5, 0, a)); // 圓頂側面的大閥門與十字把手
  for (const s of [-1, 1]) { add(xcyl(.055, .03, K, s * .225, 2.52, .46, 12), xcyl(.028, .07, K, s * .26, 2.46, .46, 10), pipe([[s * .28, 2.46, .46], [s * .29, 2.34, .46], [s * .46, 2.12, .44]], .012, K, 7)); Rv.push(...[-1, 1].flatMap(e => [[s * .245, 2.56, .46 + e * .035], [s * .245, 2.49, .46 + e * .04]])); }
  // 安全閥、渦輪發電機與彎彎的排汽管
  add(cyl(.045, .05, .16, K, 0, 2.36, -.16, 14), cyl(.034, .034, .08, K, 0, 2.48, -.16, 12), cyl(.012, .012, .07, K, 0, 2.55, -.16, 8), cyl(.055, .055, .025, K, 0, 2.38, -.16, 6));
  add(box(.3, .03, .22, K, .02, 2.31, -.44), xcyl(.1, .13, K, .1, 2.43, -.44, 24), xcyl(.112, .03, K, .1, 2.43, -.44, 24), xcyl(.08, .2, K, -.06, 2.42, -.44, 20), xcyl(.03, .03, K, .175, 2.43, -.44, 10), cyl(.035, .035, .14, K, .08, 2.4, -.29, 12), pipe([[.1, 2.5, -.36], [.1, 2.78, -.35], [.1, 2.85, -.39], [.1, 2.91, -.47]], .019, K, 9)); for (let i = 0; i < 8; i++) { const a = i * .785; Rv.push([.17, 2.43 + Math.cos(a) * .085, -.44 + Math.sin(a) * .085]); }
  add(pipe([[.28, 2.22, .2], [.31, 2.19, -.55]], .008, K, 6), pipe([[-.28, 2.22, 1.7], [-.3, 2.2, -.55]], .012, K, 6));

  /* 前端號碼牌與兩顆車燈 */
  const lx = -.06; add(box(.46, .016, .2, K, lx, 2.385, 2.48), box(.42, .014, .2, K, lx, 2.61, 2.5), box(.38, .2, .02, mat(EMBLEM, { rough: .5 }), lx, 2.5, 2.575), decal(A, 's_no', .37, .19, lx, 2.5, 2.587)); for (const e of [-1, 1]) add(box(.02, .23, .1, K, lx + e * .19, 2.5, 2.5), place(plate(poly([[0, 0], [.13, 0], [0, -.1]]), [], .012, K), lx + e * .15, 2.377, 2.44, 0, -HALF));
  const lamp = (x, y, z, d) => { const c = new THREE.Mesh(new THREE.SphereGeometry(.078, 20, 9, 0, 6.2832, 0, HALF), K); c.castShadow = true; const l = disc(A, 's_lamp', .07, x, y, z + d * .012); if (d < 0) l.rotation.y = Math.PI; add(place(c, x, y, z, -d * HALF), place(torus(.076, .008, K), x, y, z + d * .006), l, cyl(.014, .014, .05, K, x, y - .085, z - d * .03, 8)); }; lamp(lx - .11, 2.71, 2.53, 1); lamp(lx + .1, 2.71, 2.53, 1);

  /* 紅色端梁與連結器 */
  for (const d of [1, -1]) {
    const f = d > 0, z = f ? FRONT : REAR, m = f ? Rd : K, zc = z - d * .05; add(box(1.6, .46, .1, m, 0, .65, zc)); if (f) add(box(1.12, .09, .2, Rd, 0, .885, z - .1)); else add(box(1.9, .5, .1, K, 0, .64, zc), box(1.9, .012, .16, K, 0, .9, z + .08));
    for (const s of [-1, 1]) { if (f) add(box(.2, .22, .16, Rd, s * .87, .46, z - .08), box(.05, .36, .3, Rd, s * .62, .66, z - .2)); else add(box(.012, .52, .17, Rd, s * .955, .64, z + .08)); for (const [x, y] of [[.62, .8], [.62, .5], [.34, .5]]) add(place(hex(0, 0, 0, m, .024, .03), s * x, y, z + d * .008)); }
    // 中央連結器：有開口的鐵箱、插銷與扣環
    const q = new THREE.Group(); q.add(box(.38, .035, .22, K, 0, .8, .1), box(.38, .035, .22, K, 0, .54, .1), box(.045, .28, .22, K, -.17, .67, .1), box(.045, .28, .22, K, .17, .67, .1), box(.3, .24, .01, D, 0, .67, .02), box(.09, .22, .15, K, .235, .69, .06), cyl(.022, .022, .34, I, 0, .68, .13, 12), cyl(.036, .036, .02, K, 0, .85, .13, 6)); for (const e of [-1, 1]) q.add(place(torus(.07, .017, K, 0, 0, 0, 6.2832, 20), e * .055, .63, .17, HALF - .35, .1 * e, 0)); place(q, 0, 0, z, 0, f ? 0 : Math.PI); add(q);
  }

  /* 兩側長水櫃：一路接到駕駛室側板，下緣在動輪上方轉彎 */
  const edge = (o = 0) => { const s = new THREE.Shape(); s.moveTo(TZ, TB + o); s.lineTo(TZ, TT); s.lineTo(PZ, TT); s.lineTo(PZ, DECK); s.lineTo(-.73 - o, DECK); s.lineTo(-.73 - o, TB - .14); s.quadraticCurveTo(-.73 - o, TB + o, -.55, TB + o); return s; };
  for (const s of [-1, 1]) {
    const X = s * HW, sx = (a, b) => s > 0 ? a : -b, ry = s * HALF; // 內側到外側
    add(box(.47, TT - TB, TZ + .6, B, s * .7, (TT + TB) / 2, (TZ - .6) / 2), side(edge(), [], .03, B, sx(HW - .03, HW)));
    const band = new THREE.Shape(); band.moveTo(TZ, TB); band.lineTo(-.55, TB); band.quadraticCurveTo(-.73, TB, -.73, TB - .14); band.lineTo(-.73, DECK - .01); band.lineTo(-.79, DECK - .01); band.lineTo(-.79, TB - .12); band.quadraticCurveTo(-.79, TB + .075, -.58, TB + .075); band.lineTo(TZ, TB + .075); add(side(band, [], .008, Rd, sx(HW, HW + .008)), box(.05, .035, TZ - PZ, Rd, s * (HW - .02), TT, (TZ + PZ) / 2), box(.48, .035, .03, Rd, s * .7, TT, TZ), box(.16, .075, .008, Rd, s * .87, TB + .037, TZ + .003));
    Rv.push(...line([X, 2.05, TZ - .03], [X, 2.05, PZ + .03], .062), ...line([X, TB + .11, TZ - .03], [X, TB + .11, -.6], .062), ...line([X, 2.0, .28], [X, 1.42, .28], .065), ...line([X, 2.0, -.62], [X, 1.45, -.62], .05), ...line([X, 2.0, -.69], [X, 1.45, -.69], .075), ...line([X, 2.0, TZ - .025], [X, 1.42, TZ - .025], .065), ...line([X, 2.0, PZ + .06], [X, 1.12, PZ + .06], .13), ...line([X, 1.1, -.85], [X, 1.1, PZ + .06], .1));
    for (const y of [2.05, 1.4]) Rv.push(...line([s * .52, y, TZ + .003], [s * .9, y, TZ + .003], .065)); Rv.push(...line([s * .5, 2, TZ + .003], [s * .5, 1.45, TZ + .003], .08)); for (const y of [1.92, 1.46]) add(box(.24, .02, .05, K, s * .68, y, TZ + .02), box(.02, .09, .05, K, s * .58, y + .03, TZ + .02), box(.02, .05, .05, K, s * .79, y + .02, TZ + .02));
    add(cyl(.16, .16, .03, K, s * .68, TT + .015, 1.76, 26), cyl(.16, .16, .03, K, s * .68, TT + .015, -.36, 26)); for (const z of [1.76, -.36]) add(pipe([[s * .62, TT + .03, z + .07], [s * .62, TT + .08, z + .07], [s * .62, TT + .08, z - .07], [s * .62, TT + .03, z - .07]], .007, K, 6)); // 加水口的圓蓋
    add(box(.012, .165, .3, mat(EMBLEM, { rough: .5 }), X + s * .006, 1.78, .745), decal(A, 's_no', .29, .155, X + s * .0125, 1.78, .745, ry), cut(A, 's_wing', WING, .28, .145, X + s * .004, 1.965, -1.07, ry), cut(A, 's_crest', OVAL, .1, .1, X + s * .004, 1.855, -1.07, ry), decal(A, 's_warn', .32, .145, X + s * .0035, 1.52, -1.07, ry), box(.006, .025, .1, mat(PALE), X, 1.42, .73));
    // 側板上的小門：兩片鉸鏈與彎把手
    for (const [w, h, y, z] of [[.42, .006, 1.44, -.97], [.006, .35, 1.265, -1.18], [.006, .35, 1.265, -.76]]) add(box(.004, h, w, D, X + s * .001, y, z)); for (const y of [1.34, 1.17]) add(box(.012, .08, .05, K, X + s * .006, y, -.77), cyl(.009, .009, .09, K, X + s * .012, y, -.76, 6)); add(pipe([[X, 1.29, -1.15], [X + s * .04, 1.29, -1.15], [X + s * .045, 1.26, -1.25]], .011, K, 7));
    // 車門兩邊的扶手
    for (const [z, a, b] of [[-1.4, 1.62, 2.01], [BZ - .06, 1.68, 2.1]]) add(pipe([[X, b, z], [X + s * .05, b, z], [X + s * .055, b - .03, z], [X + s * .055, a + .03, z], [X + s * .05, a, z], [X, a, z]], .015, K, 9)); add(box(.03, TT - DECK, .05, B, s * (HW - .03), (TT + DECK) / 2, PZ + .02), pipe([[s * .9, 2.12, BZ + .03], [s * .9, 2.1, BZ + .045], [s * .9, 1.66, BZ + .045]], .013, K, 8));

    /* 駕駛室側牆：大開口沒有門 */
    const hole = new THREE.Path(); hole.moveTo(-1.07, TT + .001); hole.lineTo(-1.07, 2.62); hole.quadraticCurveTo(-1.07, 2.8, -1.25, 2.8); hole.lineTo(-1.69, 2.8); hole.quadraticCurveTo(-1.87, 2.8, -1.87, 2.62); hole.lineTo(-1.87, TT + .001);
    add(side(poly([[CZ1, TT], [CZ1, EAVE + .01], [CZ0, EAVE + .01], [CZ0, TT]]), [hole], .025, B, sx(HW - .035, HW - .01)), box(.012, .045, CZ0 - BZ, B, X, BT, (CZ0 + BZ) / 2)); { const e = [[-1.06, TT], [-1.06, 2.62], [-1.11, 2.76], [-1.25, 2.81], [-1.69, 2.81], [-1.83, 2.76], [-1.88, 2.62], [-1.88, BT]].map(([z, y]) => [s * (HW - .008), y, z]); add(pipe(e, .008, B, 6)); }
    Rv.push(...line([X - s * .01, 2.2, CZ1 - .03], [X - s * .01, 2.84, CZ1 - .03], .075), ...line([X - s * .01, 2.86, CZ1 - .03], [X - s * .01, 2.86, CZ0 + .03], .075), ...line([X - s * .01, 2.3, CZ0 + .03], [X - s * .01, 2.84, CZ0 + .03], .1));

    /* 煤水櫃側板 */
    add(side(poly([[BZ, DECK], [BZ, BT], [-2.6, BT], [-2.54, DECK]]), [], .03, B, sx(HW - .03, HW))); Rv.push(...line([X, 2.2, BZ - .03], [X, 1.12, BZ - .03], .1), ...line([X, 2.15, BZ - .1], [X, 1.12, BZ - .1], .1), ...line([X, 2.2, -2.575], [X, 1.12, -2.52], .075), ...line([X, 1.11, BZ - .1], [X, 1.11, -2.5], .09));
    // 地板外緣的紅邊與吊掛踏板
    add(box(.03, .085, 1.82, Rd, s * (HW + .01), DECK - .045, -1.64)); Rv.push([X + s * .025, DECK - .045, -1.3], [X + s * .025, DECK - .045, -1.86]); add(pipe([[s * .93, 1.0, -1.5], [s * .94, .74, -1.55], [s * .95, .66, -1.61]], .017, Rd, 8), pipe([[s * .93, 1.0, -2.02], [s * .94, .74, -1.99], [s * .95, .66, -1.95]], .017, Rd, 8), box(.17, .02, .4, Rd, s * .93, .655, -1.78), box(.012, .05, .4, Rd, s * 1.01, .64, -1.78));
  }
  add(box(1.84, .05, 1.96, K, 0, DECK - .03, -1.6), box(1.1, .12, .9, K, 0, .98, -2.12), box(1.86, .3, .015, K, 0, DECK + .15, -.722)); // 駕駛艙底板

  /* 煤水櫃的後板與蓋板 */
  { const p = plate(poly([[-HW, 0], [HW, 0], [HW, 1.162], [-HW, 1.162]]), [], .03, mat('#34363a', { rough: .45 })); add(place(p, 0, DECK, -2.545, -.052), box(1.88, .025, .5, B, 0, BT - .012, -2.35)); const zb = y => -2.549 - (y - DECK) * .052; for (const y of [2.19, 1.12]) Rv.push(...line([-.9, y, zb(y)], [.9, y, zb(y)], .09)); for (const s of [-1, 1]) Rv.push(...line([s * .91, 2.15, zb(2.15)], [s * .91, 1.15, zb(1.15)], .09)); for (const y of [1.3, 1.5, 1.72, 1.92]) for (const x of [-.16, .16]) Rv.push([x, y, zb(y)]); for (let i = 0; i < 21; i++) add(box(.045, .05, .05, K, -.86 + i * .086, 1.035, -2.53)); const n = decal(A, 's_back', .29, .15, 0, 2.08, zb(2.08) - .018, Math.PI); add(box(.3, .16, .014, mat(EMBLEM, { rough: .5 }), 0, 2.08, zb(2.08) - .009), n); }

  /* 駕駛室前後牆 */
  const wx = .64, end = (y0) => { const s = new THREE.Shape(); s.moveTo(-HW + .03, y0); for (let i = 0; i <= 16; i++) { const x = (HW - .03) * (i / 8 - 1); s.lineTo(x, arcY(x)); } s.lineTo(HW - .03, y0); return s; }, win = (x, w = .34, h = .47) => rr(x, 2.56, w, h, .07);
  const bore = new THREE.Path(); bore.absarc(0, BY, BR + .008, 0, 6.2832, false); // 鍋爐穿過前牆
  add(plate(end(DECK), [win(-wx), win(wx), bore], .02, B, 0, 0, CZ1), plate(end(BT), [win(-wx, .3, .5), win(wx, .3, .5), rr(0, 2.52, .6, .54, .02)], .02, mat('#34363a', { rough: .45 }), 0, 0, CZ0));
  for (const s of [-1, 1]) {
    Rv.push(...line([s * .4, 2.42, CZ1 + .022], [s * .4, 2.98, CZ1 + .022], .1)); { const p = box(.29, .42, .006, fog); p.castShadow = false; const w = group(p, plate(rr(0, 0, .325, .455, .065, THREE.Shape), [rr(0, 0, .27, .4, .05)], .018, K, 0, 0, -.009)); w.userData.dyn = w.userData.keep = true; w.position.set(s * wx, 2.56, CZ1 + .006);
      addWin(g, { kind: 'front', name: '前窗', say: ['前窗關起來了。鍋爐把視線擋住，司機只能從左右兩扇小窗往前看。', '前窗轉開了。整片窗框會繞著中間的直軸轉動，讓風吹進又熱又窄的駕駛艙。'], hit: [[s * wx, 2.56, CZ1], [.35, .48, .07]], v: .14, move: [w], set: v => { w.rotation.y = s * 1.4 * v; } }); const q = box(.3, .5, .006, fog, s * wx, 2.56, CZ0 + .01); q.castShadow = false; add(q); }
    add(plate(rr(s * wx, 2.56, .39, .52, .09, THREE.Shape), [win(s * wx)], .015, K, 0, 0, CZ1 + .02), plate(rr(s * wx, 2.56, .35, .55, .08, THREE.Shape), [win(s * wx, .3, .5)], .015, K, 0, 0, CZ0 - .015));
    for (let i = 0; i < 5; i++) { const x = s * wx + (i - 2) * .052; add(pipe([[x, 2.8, CZ0 - .02], [x, 2.76, CZ0 - .05], [x, 2.36, CZ0 - .05], [x, 2.32, CZ0 - .02]], .0065, K, 6)); } // 後窗外的五支護欄
    for (const [z, d, w] of [[CZ1 + .02, 1, .4], [CZ0, -1, .38]]) { add(place(box(w, .012, .2, K), s * wx, 2.84, z + d * .09, d * .35)); for (const e of [-1, 1]) add(place(plate(poly([[0, 0], [.17, -.05], [.19, -.2], [.08, -.33], [0, -.36]]), [], .01, K), s * wx + e * w / 2 - (d > 0 ? .005 : -.005), 2.845, z, 0, d > 0 ? -HALF : HALF)); } // 遮陽罩
    Rv.push(...line([s * .36, 2.3, CZ0 - .003], [s * .36, 2.8, CZ0 - .003], .07), ...line([s * .9, 2.3, CZ0 - .003], [s * .9, 2.84, CZ0 - .003], .075));
  }
  for (let i = 0; i <= 28; i++) { const x = .9 * (i / 14 - 1); Rv.push([x, arcY(x) - .045, CZ0 - .003], [x, arcY(x) - .045, CZ1 + .022]); }
  add(box(.56, .014, .3, K, 0, 2.855, CZ0 - .14)); for (const e of [-1, 1]) { add(place(box(.1, .014, .3, K), e * .32, 2.835, CZ0 - .14, 0, 0, -e * .45), rod([e * .22, 2.72, CZ0], [e * .22, 2.85, CZ0 - .26], .012, K, 6), zcyl(.035, .012, K, e * .08, 2.98, CZ0 - .005, 14)); lamp(e * .09, 2.95, CZ0 - .19, -1); }
  // 弧形車頂，前後與兩側都有滴水邊
  { const s = new THREE.Shape(), n = 18, X = i => 1.0 * (i / (n / 2) - 1); for (let i = 0; i <= n; i++) s[i ? 'lineTo' : 'moveTo'](X(i), arcY(X(i)) + .03); for (let i = n; i >= 0; i--) s.lineTo(X(i), arcY(X(i))); add(plate(s, [], CZ1 - CZ0 + .2, B, 0, 0, CZ0 - .1)); for (const e of [-1, 1]) add(box(.05, .035, CZ1 - CZ0 + .22, mat('#4a3029', { rough: .8 }), e * 1.0, EAVE - .012, (CZ0 + CZ1) / 2)); }
  add(rivets(Rv, B));
}

/* ---------- 走行部：三對動輪、汽缸與外側的連桿機構 ---------- */
const WR = .33, AY = .23 + WR, AX = [1.06, .24, -.58], CR = .13, RX = .6, MX = .67; // 曲柄半徑、連動桿與主連桿的橫向位置
const ML = 1.94, LK = [.88, .51], EC = .07, VY = .86;
/** 兩端有圓頭的連桿，起點在原點、沿 +z 伸出 */
const bar = (l, h, m, t = .024, h2 = h) => { const o = new THREE.Group(); o.userData.dyn = true; o.len = l; o.add(place(plate(poly([[0, -h / 2], [l, -h2 / 2], [l, h2 / 2], [0, h / 2]]), [], t, m), t / 2, 0, 0, 0, -HALF), xcyl(h * .75, t + .008, m, 0, 0, 0, 14), xcyl(h2 * .75, t + .008, m, 0, 0, l, 14), xcyl(h * .35, t + .03, M.iron, 0, 0, 0, 6), xcyl(h2 * .35, t + .03, M.iron, 0, 0, l, 6)); return o; };
const aim = (o, x, ay, az, by, bz) => { o.position.set(x, ay, az); o.rotation.x = Math.atan2(ay - by, bz - az); o.scale.z = Math.hypot(by - ay, bz - az) / o.len; };
function running(g) {
  const K = mat('#1f1f21', { rough: .5 }), I = M.iron, Rd = mat(RED, { rough: .45 }), W = mat(PALE, { rough: .45 }), D = mat('#0c0c0d', { rough: .95 }), dk = mat('#2b2c2f', { rough: .5, metal: .3 }), wheels = [], Rv = [], add = (...o) => g.add(...o);
  /* 紅色車架與彈簧 */
  for (const s of [-1, 1]) {
    add(side(poly([[2.6, .98], [2.6, .5], [1.6, .42], [-1.1, .42], [-1.1, .98]]), [], .03, Rd, s > 0 ? .28 : -.31), side(poly([[-1.0, 1.0], [-1.0, .62], [-2.1, .52], [-2.66, .42], [-2.66, 1.0]]), [], .03, Rd, s > 0 ? .56 : -.59), box(.24, .54, .03, Rd, s * .44, .74, -1.0)); Rv.push(...line([s * .315, .93, 1.55], [s * .315, .93, -.95], .11), ...line([s * .595, .93, -1.1], [s * .595, .93, -2.6], .11), ...line([s * .595, .68, -1.9], [s * .595, .68, -2.6], .12), ...line([s * .595, .85, -1.2], [s * .595, .62, -1.3], .09));
    for (const z of AX) { for (let i = 0; i < 5; i++) add(box(.06, .016, .22 + i * .08, dk, s * .39, 1.0 + i * .018, z)); add(box(.075, .12, .05, K, s * .39, 1.04, z)); } add(box(.05, .035, 2.7, K, s * .6, 1.08, .6), rod([s * .62, 1.2, 1.45], [s * .56, 1.07, .9], .022, K, 8), rod([s * .6, 1.28, -.1], [s * .55, 1.05, -.6], .012, K, 6));
    // 煞車缸與連桿
    add(xcyl(.12, .08, K, s * .67, .64, -1.95, 22), xcyl(.085, .12, K, s * .69, .64, -1.95, 18), rod([s * .7, .62, -1.62], [s * .63, .86, -2.05], .018, K, 8), place(box(.03, .4, .055, K), s * .68, .78, -1.27, .22), rod([s * .67, .68, -1.36], [s * .69, .62, -1.9], .02, K, 8)); Rv.push(...Array.from({ length: 8 }, (_, i) => [s * .715, .64 + Math.cos(i * .785) * .1, -1.95 + Math.sin(i * .785) * .1])); for (let i = 0; i < 5; i++) add(box(.06, .016, .5 - i * .07, dk, s * .5, .62 - i * .018, -1.15));
  }
  for (const z of [2.3, .65, -.17, -1.0]) add(box(.58, .4, .03, K, 0, .7, z));
  /* 汽缸：外側是圓弧底的鐵箱，蓋子四周有螺栓 */
  for (const s of [-1, 1]) {
    const sh = new THREE.Shape(); sh.moveTo(.46, 1.0); sh.lineTo(.88, 1.03); sh.lineTo(.96, .97); sh.lineTo(.96, .6); sh.quadraticCurveTo(.95, .37, .74, .36); sh.lineTo(.6, .36); sh.lineTo(.46, .5); const c = plate(sh, [], .54, K); if (s < 0) { c.rotation.y = Math.PI; c.position.z = 2.38; } else c.position.z = 1.84; add(c, box(.52, .016, .58, K, s * .71, 1.02, 2.11)); for (const z of [2.3, 1.95]) add(cyl(.014, .014, .05, K, s * .72, 1.05, z, 6));
    add(zcyl(.185, .025, K, s * .74, AY, 2.392, 30), zcyl(.12, .03, K, s * .74, AY, 2.405, 24), zcyl(.185, .05, K, s * .74, AY, 1.82, 30), zcyl(.1, .1, K, s * .74, AY, 1.76, 20), zcyl(.045, .1, I, s * .74, AY, 1.7, 14), zcyl(.095, .05, K, s * .74, VY, 1.82, 22), zcyl(.055, .14, K, s * .74, VY, 1.74, 16), zcyl(.09, .025, K, s * .74, VY, 2.392, 22)); Rv.push(...ring(s * .74, AY, 2.408, .155, 12), ...ring(s * .74, AY, 1.79, .16, 12), ...ring(s * .74, VY, 1.79, .078, 8));
    add(box(.07, .06, 1.02, Rd, s * .74, .715, 1.24), side(poly([[.78, TB], [.68, TB], [.66, .66], [.76, .66]]), [], .035, K, s > 0 ? .66 : -.695), box(.12, .05, .16, K, s * .72, .74, .74)); // 紅色滑軌與吊架
    add(side(poly([[LK[1] + .24, .96], [LK[1] + .24, .86], [LK[1] - .03, .82], [LK[1] - .03, .94]]), [], .03, K, s > 0 ? .69 : -.72), xcyl(.04, .1, K, s * .74, LK[0], LK[1], 14), xcyl(.055, .06, K, s * .74, .99, .06, 18), box(.05, .35, .1, K, s * .64, .92, -.03)); { const a = bar(.4, .04, W, .022, .075); aim(a, s * .8, .9, .45, .99, .07); a.userData.dyn = false; add(a); }
  }
  /* 動輪：輪緣、輪輻、平衡塊與曲柄 */
  const tyre = circle(WR, 30, THREE.Shape), spoke = 6;
  for (const z of AX) { const w = new THREE.Group(); w.userData.dyn = true; w.position.set(0, AY, z); w.add(xcyl(.045, 1.1, I, 0, 0, 0, 12)); for (const s of [-1, 1]) { const x = s * .43, ph = s > 0 ? 0 : HALF, rim = plate(tyre.clone(), [circle(WR - .055, 30)], .075, K); w.add(place(rim, x - .0375, 0, 0, 0, HALF), xcyl(WR + .03, .02, dk, s * .385, 0, 0, 34), xcyl(.085, .1, K, x + s * .01, 0, 0, 20)); for (let i = 0; i < spoke; i++) { const a = i * 6.2832 / spoke + .3; w.add(place(box(.035, .23, .05, K), x, Math.cos(a) * .17, Math.sin(a) * .17, a)); }
    const cw = new THREE.Shape(); cw.absarc(0, 0, WR - .05, -.62, .62, false); cw.lineTo(Math.cos(.62) * .13, Math.sin(.62) * .13); cw.lineTo(Math.cos(.62) * .13, -Math.sin(.62) * .13); const c = plate(cw, [], .05, K), h = group(place(c, s > 0 ? .455 - .02 : -.485 + .02, 0, 0, 0, HALF)); h.rotation.x = ph - HALF; w.add(h); // 平衡塊在曲柄的對面
    const cy = Math.cos(ph) * CR, sz = Math.sin(ph) * CR; const cr = group(box(.05, .2, .1, K, 0, CR / 2, 0), xcyl(.03, .16, I, s * .06, CR, 0, 12)); cr.position.x = s * .51; cr.rotation.x = ph; w.add(cr); if (z === AX[2]) { const e = group(box(.02, .16, .06, K)); e.position.set(s * .7, (cy - Math.sin(ph) * EC) / 2, (sz + Math.cos(ph) * EC) / 2); e.rotation.x = ph - .5; w.add(e); } }
    g.add(w); wheels.push(w); }
  // 輪緣後面的圓片會擋住輪輻間的空隙，改成細環
  wheels.forEach(w => w.children.filter(o => o.geometry?.type === 'CylinderGeometry' && o.geometry.parameters.radiusTop > WR).forEach(o => { const p = plate(circle(WR + .03, 34, THREE.Shape), [circle(WR - .05, 30)], .02, dk); place(p, o.position.x - .01, 0, 0, 0, HALF); w.remove(o); o.geometry.dispose(); w.add(p); }));

  /* 會動的連桿：連動桿、主連桿、十字頭、偏心桿與擺動的弧形滑槽 */
  const sets = [1, -1].map(s => {
    const x = s * .74, o = { s, ph: s > 0 ? 0 : HALF }, dyn = (...c) => { const q = group(c); q.userData.dyn = true; g.add(q); return q; };
    o.coup = dyn(box(.026, .06, AX[0] - AX[2], W, 0, 0, (AX[0] + AX[2]) / 2), ...AX.map(z => xcyl(.052, .036, W, 0, 0, z, 16)), ...AX.map(z => xcyl(.022, .05, I, 0, 0, z, 6)));
    o.main = bar(ML, .1, W, .03, .07); o.main.add(box(.045, .15, .19, K, 0, 0, 0), xcyl(.03, .06, I, 0, 0, 0, 6)); g.add(o.main);
    o.cross = dyn(box(.07, .14, .15, K, 0, .075, 0), box(.05, .19, .08, K, 0, -.06, -.01), xcyl(.045, .1, K, 0, 0, 0, 16), xcyl(.022, .12, I, 0, 0, 0, 6), zcyl(.026, .56, W, 0, 0, .34, 14), ...[-1, 1].flatMap(a => [-1, 1].map(b => xcyl(.012, .09, I, 0, .1 + a * .03, b * .045, 6))));
    o.union = dyn(box(.02, .03, .28, W, 0, 0, .14), xcyl(.02, .03, I, 0, 0, 0, 8), xcyl(.022, .03, W, 0, 0, .28, 10)); o.comb = bar(.44, .036, W, .02); o.valve = dyn(box(.024, .042, .72, W, 0, 0, -.36), zcyl(.018, .3, W, 0, 0, .1, 10), box(.04, .07, .06, K, 0, 0, -.01)); o.ecc = bar(1.06, .055, W, .02, .035); o.arm = bar(.5, .035, W, .018, .03); o.drop = bar(.27, .03, W, .018); g.add(o.comb, o.ecc, o.arm, o.drop);
    o.link = dyn(...[-1, 1].map(e => { const p = plate(poly([[-.02, -.17], [-.012, -.07], [-.01, .05], [-.018, .17], [.014, .17], [.022, .05], [.02, -.07], [.012, -.17]]), [], .035, K); return place(p, .0175, 0, e * .028, 0, -HALF); }), box(.035, .03, .085, K, 0, .17, 0), box(.035, .03, .085, K, 0, -.17, 0), place(box(.03, .09, .04, K), 0, -.2, 0), xcyl(.022, .06, I, 0, -.225, 0, 8), xcyl(.035, .06, K, 0, 0, 0, 12)); return Object.assign(o, { x });
  });
  add(rivets(Rv.filter(p => Math.abs(p[0]) < .62), mat('#8f1f28', { rough: .5 })), rivets(Rv.filter(p => Math.abs(p[0]) >= .62), K));
  const pose = a => { wheels.forEach(w => w.rotation.x = a); for (const o of sets) {
    const t = a + o.ph, py = Math.cos(t) * CR, pz = Math.sin(t) * CR, s = o.s; o.coup.position.set(s * RX, AY + py, pz); const P = [AY + py, AX[2] + pz], C = P[1] + Math.sqrt(ML * ML - py * py); aim(o.main, s * MX, ...P, AY, C); o.cross.position.set(o.x, AY, C);
    const ey = AY + py - Math.sin(t) * EC, ez = AX[2] + pz + Math.cos(t) * EC, sw = Math.asin(clamp((ez - AX[2]) / .24, -.75, .75)) * .7, by = LK[0] - Math.cos(sw) * .225, bz = LK[1] + Math.sin(sw) * .225; o.link.position.set(s * .76, LK[0], LK[1]); o.link.rotation.x = -sw; aim(o.ecc, s * .8, ey, ez, by, bz);
    const v = -Math.sin(sw) * .06 + (C - AX[2] - ML) * .1, B = C + .29; o.valve.position.set(s * .76, VY, 1.56 + v); o.union.position.set(s * .79, AY - .14, C + .01); aim(o.comb, s * .8, VY, 1.58 + v, AY - .14, B); const q = .06 * Math.cos(t); aim(o.arm, s * .8, ey, ez, .72, -1.02 + q); aim(o.drop, s * .82, .72, -1.02 + q, .99, -1.04);
  } }; pose(HALF * 1.25);
  return { wheels, pose };
}

/* ---------- 駕駛艙 ----------
   內裝座標（掛在轉了 180° 的群組裡）：x 向右、z 向後遞增，前牆內面在 z = F，鍋爐的後端面在 z = H */
const F = -CZ1 + .001, H = 1.28, Y = DECK;
function interior(G, A, fire) {
  const T = tar('back', '#565a5e', .34, 0, 2600), W = tar('wall', '#56524e', .5, 0, 1500), K = mat('#3a3d41', { rough: .45, metal: .12 }), Kd = mat('#2a2b2d', { rough: .5 }), hole = mat('#08080a', { rough: .95 }), Wn = mat('#6f655c', { rough: .5, metal: .3 }), brass = mat('#5b5643', { rough: .45, metal: .4 }), day = mat('#dfe7ea', { rough: .9 }), Rv = [], bolts = [], add = (...o) => G.add(...o);
  const nut = (x, y, z, r = .017, d = .022) => bolts.push(hex(x, y, z, K, r, d), zcyl(r * .55, d * 1.9, K, x, y, z, 7)), wire = (p, q, m) => { const t = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(a => new THREE.Vector3(...a))), p.length * 5, q, 6), m); t.castShadow = false; t.receiveShadow = true; add(t); };

  /* 地板、內牆、車頂 */
  add(box(1.86, .012, 1.72, tar('floor', '#4a4f57', .6, 4, 2600), 0, Y + .002, F + .86), box(1.3, .003, .008, hole, .1, Y + .01, 1.62)); { const p = poly([[.08, 0], [.14, .018], [.27, .012], [.4, .03], [.28, .035], [.13, .03]]); const q = plate(p, [], .003, mat('#6d5f36', { rough: .9 })); q.rotation.x = HALF; q.position.set(0, Y + .012, 1.4); add(q); } // 地板銹破的裂口
  const wall = new THREE.Shape(); wall.moveTo(-.915, Y); for (let i = 0; i <= 16; i++) { const x = .915 * (i / 8 - 1); wall.lineTo(x, arcY(x) - .004); } wall.lineTo(.915, Y); const bore = new THREE.Path(); bore.absarc(0, 1.8, .47, 0, 6.2832, false); add(plate(wall, [rr(-.64, 2.56, .34, .47, .07), rr(.64, 2.56, .34, .47, .07), bore], .006, W, 0, 0, F));
  { const a = Math.asin(.95 / (ARC - .006)), q = new THREE.Mesh(new THREE.CylinderGeometry(ARC - .006, ARC - .006, CZ1 - CZ0, 18, 1, true, -a, a * 2), tar('roof', '#6a6055', .5, 120, 1600)); q.material.side = THREE.BackSide; q.receiveShadow = true; q.rotation.x = -HALF; q.position.set(0, EAVE + .2 - ARC, (F - CZ0) / 2); add(q); }
  for (const s of [-1, 1]) { add(box(.012, .6, .045, Kd, s * .4, 2.64, F + .02), box(.045, .6, .008, W, s * .425, 2.64, F + .01), box(.006, .8, .03, W, s * .9, 2.5, F + .02)); Rv.push(...line([s * .435, 2.38, F + .016], [s * .435, 2.9, F + .016], .085)); add(plate(rr(s * .64, 2.56, .4, .53, .09, THREE.Shape), [rr(s * .64, 2.56, .34, .47, .07)], .012, Kd, 0, 0, F + .007)); Rv.push(...[[-.18, .2], [.18, .2], [-.18, 0], [.18, 0], [-.18, -.2], [.18, -.2], [0, .245], [0, -.245]].map(([a, b]) => [s * .64 + a, 2.56 + b, F + .02])); add(box(.1, .035, .02, mat('#5a4236', { rough: .8 }), s * .64, 2.265, F + .018), box(.5, .03, .03, W, s * .68, 2.13, F + .02)); Rv.push(...line([s * .47, 2.13, F + .037], [s * .88, 2.13, F + .037], .08), ...line([s * .6, 1.2, F + .008], [s * .6, 2.05, F + .008], .075)); }
  for (let i = 0; i <= 20; i++) { const x = .86 * (i / 10 - 1); Rv.push([x, arcY(x) - .05, F + .01]); }
  for (const [x, y, r] of [[-.27, 2.77, .012], [-.28, 2.74, .006], [-.2, 2.7, .007], [.2, 2.77, .008], [-.13, 2.59, .005], [.13, 2.71, .009], [-.3, 2.4, .026], [-.16, 2.48, .015], [-.47, 2.36, .009], [.34, 2.73, .008]]) add(zcyl(r, .002, day, x, y, F + .0085, 10)); // 牆上的小破洞，光從外面透進來
  add(box(1.84, .3, .015, W, 0, Y + .15, F + .105), box(1.84, .015, .11, W, 0, Y + .3, F + .055)); // 牆腳：水櫃在這裡往下轉彎
  // 車頂掛下來的斜板與斷掉的燈線
  add(place(box(1.1, .012, .62, mat('#6b5f50', { pattern: 'plaster', rough: .75 })), -.02, 2.855, 1.78, .32), sph(.03, Kd, .1, 3.04, 1.12, 10)); for (let i = 0; i < 5; i++) wire([[.1, 3.03, 1.12], [.09 + i * .012, 2.99, 1.1 + i * .012], [.07 + i * .02, 2.95 - i % 2 * .03, 1.13], [.1, 2.93, 1.1 + i * .015]], .0035, Kd); { const xs = Array.from({ length: 9 }, (_, i) => .92 * (i / 4 - 1)); add(pipe(xs.map(x => [x, arcY(x) - .012, 1.42]), .008, W, 5)); xs.forEach(x => Rv.push([x * .97, arcY(x * .97) - .018, 1.45], [x * .97, arcY(x * .97) - .018, 1.39])); }

  /* 鍋爐後端：圓頂、圓角的黑色大鐵殼 */
  const casing = (w, y1) => { const s = new THREE.Shape(); s.moveTo(-w, Y + .06); s.lineTo(-w, y1); s.absarc(0, y1, w, Math.PI, 0, true); s.lineTo(w, Y + .06); return s; }; { const q = new THREE.ExtrudeGeometry(casing(.44, 1.8), { depth: H - F - .12, bevelEnabled: true, bevelThickness: .06, bevelSize: .06, bevelSegments: 5, curveSegments: 14 }), P = q.attributes.position, N = q.attributes.normal; for (let i = 0; i < P.count; i++) { const nz = N.getZ(i), y = P.getY(i) - 1.8, k = Math.sqrt(Math.max(0, 1 - nz * nz)), l = Math.hypot(P.getX(i), y) || 1; if (N.getY(i) < -.3 || k < .02) continue; y > 0 ? N.setXYZ(i, P.getX(i) / l * k, y / l * k, nz) : N.setXYZ(i, Math.sign(P.getX(i)) * k, 0, nz); } const m = new THREE.Mesh(q, T); m.castShadow = m.receiveShadow = true; m.position.z = F + .06; add(m); }
  { const up = new THREE.Shape(); up.moveTo(-.4, 1.855); up.lineTo(.4, 1.855); up.absarc(0, 1.8, .404, .137, Math.PI - .137, false); const h = new THREE.Path(); h.absellipse(.02, 1.95, .055, .1, 0, 6.2832, false, 0); add(plate(up, [h], .01, T, 0, 0, H), box(.12, .22, .002, hole, .02, 1.95, H + .001)); const lo = plate(poly([[-.4, 1.13], [.4, 1.13], [.4, 1.845], [-.4, 1.845]]), [rr(-.32, 1.64, .045, .11, .004), rr(-.3, 1.4, .035, .035, .017), rr(.27, 1.44, .035, .045, .017)], .01, T, 0, 0, H); add(lo); for (const [x, y, w, h2] of [[-.32, 1.64, .05, .12], [-.3, 1.4, .04, .04], [.27, 1.44, .04, .05]]) add(box(w, h2, .002, hole, x, y, H + .001)); }
  for (const x of [-.385, .385]) Rv.push(...line([x, 1.16, H + .014], [x, 1.82, H + .014], .11)); Rv.push(...line([-.33, 1.83, H + .014], [.33, 1.83, H + .014], .11), [-.24, 1.75, H + .014], [-.22, 1.72, H + .014], [-.26, 1.72, H + .014], [.27, 1.75, H + .014], [.29, 1.72, H + .014], [.24, 1.72, H + .014], [.2, 1.24, H + .014], [.22, 1.21, H + .014], [.18, 1.21, H + .014]); add(place(box(.03, .09, .012, K), -.315, 1.62, H + .016, .15));
  Rv.push(...ring(0, 1.8, H + .014, .375, 14, .25).filter(p => p[1] > 1.88)); add(box(.02, .075, .004, hole, -.17, 2.06, H + .011));
  // 鑿掉字的橢圓銘牌，貼在左肩上；旁邊是側面的圓形洗爐孔
  { const o = place(group(), -.33, 1.98, H + .012, 0, -.3); const e = OVAL.map(([a, b]) => [a * .062, b * .098]); o.add(plate(poly(e), [], .014, K), place(cut(A, 's_oval', OVAL, .124, .196, 0, 0, .0155, 0), 0, 0, .0155)); add(o); }
  for (const s of [-1, 1]) { const o = place(group(), s * .5, 1.66, 1.02, 0, s * HALF); o.add(zcyl(.12, .012, T, 0, 0, .004, 28), place(torus(.082, .01, hole, 0, 0, 0, 6.2832, 26), 0, 0, .011), zcyl(.074, .02, K, 0, 0, .012, 24), hex(0, 0, .04, K, .026, .05)); for (const p of ring(0, 0, .016, .104, 5)) o.add(hex(...p, K, .009, .01)); add(o); add(xcyl(.035, .05, K, s * .5, 1.2, 1.0, 10), xcyl(.045, .03, K, s * .505, 1.32, 1.1, 6)); }

  /* 爐門：厚圓環、可以掀開的圓門、四個透氣孔 */
  const dy = 1.61, dx = .02; add(zcyl(.185, .05, K, dx, dy, H + .035, 34, .195)); { const t = torus(.165, .028, K, 0, 0, 0, 6.2832, 34); add(place(t, dx, dy, H + .06)); } add(zcyl(.12, .03, T, dx + .025, dy, H + .085, 30), zcyl(.127, .01, K, dx + .025, dy, H + .072, 30)); for (const [a, b] of [[-.03, .04], [.035, .042], [-.03, -.045], [.035, -.045]]) { const c = zcyl(.0135, .004, fire, dx + .025 + a, dy + b, H + .1005, 14); c.castShadow = false; add(c); } nut(dx + .027, dy, H + .105, .011, .012); Rv.push(...ring(dx + .025, dy, H + .1, .1, 8, .2));
  add(xcyl(.013, .15, K, dx + .04, dy + .145, H + .115, 10)); for (const x of [-.03, .02, .1]) add(xcyl(.024, .024, K, dx + x, dy + .145, H + .115, 14)); add(box(.02, .06, .014, K, dx + .06, dy + .115, H + .105), rod([dx - .028, dy + .175, H + .115], [dx - .028, dy + .12, H + .115], .004, K, 5));
  for (const y of [.055, -.06]) add(box(.12, .035, .022, K, dx + .15, dy + y, H + .1), box(.045, .05, .05, K, dx + .2, dy + y, H + .09)); add(cyl(.013, .013, .23, K, dx + .2, dy, H + .09, 10), cyl(.02, .02, .025, K, dx + .2, dy + .11, H + .09, 6), cyl(.017, .017, .02, K, dx + .2, dy - .12, H + .09, 6)); nut(dx + .24, dy + .01, H + .07, .014);
  const latch = new THREE.Group(); latch.userData.dyn = true; latch.position.set(dx - .125, dy - .01, H + .1); latch.add(zcyl(.018, .05, K, 0, 0, 0, 12), pipe([[0, 0, .015], [-.018, -.05, .025], [.02, -.1, .03], [.05, -.15, .035]], .011, K, 8), place(box(.032, .1, .016, K), .072, -.195, .04, 0, 0, .42), place(box(.01, .05, .018, hole), .078, -.21, .041, 0, 0, .42)); add(latch);
  for (let i = 0; i < 4; i++) add(place(torus(i > 2 ? .02 : .012, .0032, K), dx + .09 + (i > 2 ? .012 : 0), dy - .14 - i * .026, H + .105, 0, i % 2 ? HALF : 0)); for (const [x, y] of [[-.09, .21], [.13, .2], [.12, -.19], [-.15, -.175]]) { add(place(box(.045, .045, .004, hole), dx + x, dy + y, H + .0115, 0, 0, .785)); nut(dx + x, dy + y, H + .02, .016, .022); }

  /* 爐門上方：玻璃水位計留下的底座與閥門孔 */
  const flange = (x, y, h, rz = 0) => { const o = place(group(), x, y, H + .012, 0, 0, rz); o.add(plate(rr(0, 0, .056, h, .026, THREE.Shape), [], .024, K)); for (const e of [-1, 1]) o.add(hex(0, e * (h / 2 - .028), .034, K, .017, .022), zcyl(.009, .05, K, 0, e * (h / 2 - .028), .04, 8)); add(o); }; flange(-.075, 1.97, .15); flange(.125, 1.945, .125); flange(.25, 1.905, .14, .2); add(sph(.012, K, -.06, 1.97, H + .035, 8), hex(.02, 1.945, H + .03, K, .038, .05), hex(.03, 1.945, H + .07, Wn, .022, .05), hex(.29, 1.9, H + .03, K, .02, .04));
  // 汽門把手（調節閥）：扇形底座、長柄與頂端的橫握把
  const vx = .16, vy = 2.16; add(zcyl(.085, .05, K, vx, vy, H - .005, 24), zcyl(.055, .09, K, vx, vy, H + .03, 20), plate(poly([[-.09, -.02], [.09, -.02], [.075, .055], [-.075, .055]]), [], .02, K, vx, vy + .03, H + .03)); for (const [a, b] of [[-.055, -.045], [.02, -.065], [.065, -.03], [-.06, .05]]) nut(vx + a, vy + b, H + .035, .015); { const c = new THREE.Mesh(new THREE.CylinderGeometry(.12, .12, .1, 14, 1, true, -1.1, 2.2), mat('#3a3d41', { rough: .35, side: 2 })); c.castShadow = true; add(place(c, vx - .12, vy + .0, H - .03, HALF)); } // 護罩翹起來的鐵皮
  const reg = new THREE.Group(); reg.userData.dyn = true; reg.position.set(vx, vy, H + .1); reg.add(zcyl(.034, .06, K, 0, 0, 0, 16), hex(0, 0, .045, K, .022, .03), zcyl(.012, .1, K, 0, 0, .03, 8), plate(poly([[-.022, -.02], [.022, -.02], [.014, .43], [-.014, .43]]), [], .014, K, 0, 0, -.005), rod([0, .42, -.03], [0, .42, .13], .014, Wn, 12)); add(reg);

  /* 前牆：壓力表 */
  const gy = 2.745; add(zcyl(.1, .03, Kd, -.012, gy, F + .02, 32), zcyl(.09, .05, Kd, 0, gy, F + .035, 34), place(torus(.087, .008, mat('#7d6146', { rough: .7 })), 0, gy, F + .062), disc(A, 's_dial', .083, 0, gy, F + .0625), cyl(.011, .011, .05, K, 0, gy - .115, F + .035, 8), cyl(.015, .015, .018, K, 0, gy - .1, F + .035, 6)); const nd = new THREE.Group(); nd.userData.dyn = true; nd.position.set(0, gy, F + .066); nd.add(nm(new THREE.Mesh(new THREE.ShapeGeometry(poly([[-.004, -.012], [-.013, -.03], [.013, -.03], [.004, -.012], [.0012, .07], [-.0012, .07]])), mat('#2f2a24', { rough: .5 }))), nm(zcyl(.006, .003, K, 0, 0, .001, 12))); add(nd); const press = v => { nd.rotation.z = (135 - 270 * clamp(v)) * Math.PI / 180; };

  /* 鍋爐頂上的蒸汽分配閥 */
  add(box(.24, .03, .1, K, 0, 2.31, .8), cyl(.03, .035, .08, K, .02, 2.35, .8, 12), plate(rr(0, 2.44, .23, .1, .012, THREE.Shape), [], .085, K, 0, 0, .755), plate(rr(.005, 2.435, .185, .06, .026, THREE.Shape), [], .012, K, 0, 0, .84), box(.17, .02, .06, K, .01, 2.495, .795), zcyl(.02, .015, K, .065, 2.437, .855, 14), zcyl(.011, .004, hole, .065, 2.437, .864, 10), xcyl(.027, .035, K, -.13, 2.44, .8, 6), xcyl(.02, .06, K, -.155, 2.44, .8, 10), xcyl(.03, .01, K, .12, 2.44, .8, 12), pipe([[-.055, 2.5, .8], [-.055, 2.535, .8], [-.075, 2.55, .8], [-.13, 2.55, .8]], .017, K, 10)); for (const x of [.07, .095]) add(cyl(.018, .018, .03, K, x, 2.34, .83, 6), cyl(.01, .003, .04, K, x, 2.37, .83, 8)); add(zcyl(.03, .012, K, .22, 2.355, F + .014, 16), zcyl(.02, .04, K, .22, 2.355, F + .03, 14), zcyl(.01, .004, hole, .22, 2.355, F + .052, 10), place(cyl(.025, .025, .09, K, 0, 0, 0, 12), -.36, 2.2, .82, 0, 0, .55), place(cyl(.018, .018, .07, K, 0, 0, 0, 6), -.4, 2.27, .82, 0, 0, .55));

  /* 右前方：長握把拉桿、閥門、換向把手與齒板 */
  add(plate(poly([[.42, 2.3], [.42, 2.42], [.47, 2.39], [.49, 2.37], [.49, 2.33]]), [], .012, K, 0, 0, F + .02), box(.012, .05, .2, K, .5, 2.345, F + .11)); const pull = new THREE.Group(); pull.userData.dyn = true; pull.position.set(.52, 2.345, F + .19); pull.add(box(.012, .44, .026, K, 0, -.06, 0), rod([0, .14, 0], [0, .37, 0], .017, K, 10), xcyl(.015, .04, K, 0, 0, 0, 6)); add(pull, box(.008, .03, .2, K, .51, 2.09, F + .1));
  { const o = place(group(), .47, 2.0, 1.24, 0, .25, -.08); o.add(cyl(.055, .06, .03, K, 0, 0, 0, 20)); const d = new THREE.Mesh(new THREE.SphereGeometry(.05, 18, 8, 0, 6.2832, 0, HALF), K); d.castShadow = true; o.add(at(d, 0, .015, 0), cyl(.022, .024, .05, K, 0, .075, 0, 12), cyl(.03, .03, .012, K, 0, .11, 0, 14), cyl(.013, .013, .05, K, 0, .14, 0, 8)); for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) o.add(cyl(.02, .02, .06, K, a * .055, -.005, b * .045, 10), cyl(.018, .018, .02, K, a * .055, .035, b * .045, 6)); for (const e of [-1, 1]) o.add(cyl(.021, .021, .1, K, e * .032, -.06, .01, 12), cyl(.017, .017, .03, brass, e * .032, -.12, .01, 10)); add(o); }
  // 換向把手：兩片有缺口的弧形齒板夾著長桿
  const qx = .7, qz = 1.14, qy = 1.16, qr = .66, quad = () => { const p = []; for (let i = 0; i <= 26; i++) { const a = -.5 + i / 26 * 1.0; p.push([qz + Math.sin(a) * (qr - (i % 2 ? .014 : 0)), qy + Math.cos(a) * (qr - (i % 2 ? .014 : 0))]); } return poly([...p, [qz + .29, 1.68], [qz + .15, 1.58], [qz + .1, 1.4], [qz + .1, Y], [qz - .16, Y], [qz - .17, 1.5], [qz - .3, 1.66]]); }; for (const x of [-.03, .018]) add(plate(quad(), [rr(qz - .06, 1.6, .12, .14, .055)], .012, K, qx + x + .012, 0, 0, -HALF)); for (const z of [-.31, .31]) add(xcyl(.018, .08, K, qx, 1.715, qz + z, 6)); add(box(.12, .012, .32, K, qx, Y + .012, qz - .03));
  const rev = new THREE.Group(); rev.userData.dyn = true; rev.position.set(qx, qy, qz); rev.add(box(.018, .92, .045, K, 0, .46, 0), rod([0, .92, 0], [0, 1.14, 0], .021, K, 12), rod([.0, .93, -.045], [0, 1.15, -.05], .012, K, 9), xcyl(.016, .07, K, 0, .92, -.02, 8), box(.05, .035, .07, K, 0, .9, -.015), rod([0, .9, -.045], [0, .68, -.034], .006, K, 6), box(.05, .06, .03, K, 0, .665, -.03)); for (const y of [.7, .75]) rev.add(xcyl(.012, .05, K, 0, y, 0, 6)); add(rev);
  add(pipe([[.55, Y + .06, .8], [.62, Y + .06, 1.3], [.68, Y + .06, 1.6]], .022, K, 9), cyl(.032, .032, .05, K, .68, Y + .09, 1.6, 12), cyl(.022, .022, .02, K, .68, Y + .125, 1.6, 10)); // 地上的水管接頭

  /* 左前方：手煞車、注油器、V 形鐵條 */
  const hx = -.68, hz = 1.2; add(box(.17, .025, .17, K, hx, Y + .02, hz), cyl(.045, .048, .46, K, hx, Y + .25, hz, 18), cyl(.058, .058, .022, K, hx, Y + .49, hz, 20), cyl(.027, .034, .76, K, hx, Y + .87, hz, 16)); for (const a of [-1, 1]) for (const b of [-1, 1]) add(cyl(.016, .016, .025, K, hx + a * .06, Y + .042, hz + b * .06, 6)); const hb = new THREE.Group(); hb.userData.dyn = true; hb.position.set(hx, 2.33, hz); hb.add(cyl(.043, .043, .07, K, 0, 0, 0, 18), cyl(.026, .026, .035, K, 0, .05, 0, 6), rod([0, 0, .02], [0, .015, .24], .019, Wn, 12), rod([0, 0, -.02], [0, .0, -.18], .018, K, 12), rod([0, 0, -.18], [0, .13, -.185], .017, K, 12)); hb.rotation.y = .85; add(hb);
  add(box(.25, .24, .2, Kd, -.7, 1.79, .78), box(.27, .015, .22, K, -.7, 1.915, .78), cyl(.078, .078, .025, K, -.7, 1.935, .8, 22), box(.03, .02, .1, Kd, -.7, 1.952, .8), cyl(.022, .022, .5, K, -.68, 1.42, .75, 10), cyl(.03, .03, .05, K, -.68, 1.5, .75, 12), cyl(.024, .024, .05, K, -.8, Y + .03, 1.05, 12), cyl(.016, .016, .004, hole, -.8, Y + .057, 1.05, 10)); for (let i = 0; i < 5; i++) add(cyl(.012, .012, .03, K, -.8 + i * .048, 1.94, .7, 6)); for (const i of [0, 1]) wire([[-.66 + i * .05, 1.95, .7], [-.64 + i * .05, 2.0, .7], [-.58 + i * .03, 2.05, .68], [-.55, 2.07, F + .02]], .0055, K); add(plate(rr(-.7, 1.44, .17, .2, .03, THREE.Shape), [], .003, day, 0, 0, F + .008));
  add(rod([-.5, 2.28, F + .02], [-.52, 2.06, F + .36], .011, K, 6), box(.012, .22, .035, K, -.52, 2.15, F + .37)); // 拉桿的 V 形鐵條
  // 牆上的燈座與斷線
  add(box(.012, .17, .1, Kd, .905, 2.62, .8), xcyl(.03, .06, mat('#a49b8c', { rough: .5 }), .88, 2.65, .8, 14)); wire([[.86, 2.64, .8], [.85, 2.58, .81], [.86, 2.55, .82], [.84, 2.47, .83]], .0035, Wn); wire([[.87, 2.64, .79], [.86, 2.6, .78], [.88, 2.57, .77]], .0035, Wn);

  /* 爐門下方：腳踏開關 */
  add(plate(poly([[-.09, 1.2], [.07, 1.2], [.07, 1.31], [.04, 1.33], [-.09, 1.31]]), [], .014, K, 0, 0, H + .01)); for (const [x, y] of [[-.055, 1.285], [.03, 1.29], [.04, 1.225]]) nut(x, y, H + .035, .022, .03); add(place(box(.06, .06, .12, K), .02, 1.2, H + .09, .3), xcyl(.022, .17, K, .02, 1.17, H + .16, 12), xcyl(.03, .03, K, -.08, 1.17, H + .16, 6), box(.05, .1, .045, K, .04, 1.13, H + .17)); const tr = new THREE.Group(); tr.userData.dyn = true; tr.position.set(.05, 1.18, H + .16); tr.add(box(.06, .05, .05, K, .03, 0, 0), plate(rr(.16, 0, .24, .05, .02, THREE.Shape), [], .016, K, 0, 0, .01), place(plate(rr(.17, 0, .22, .06, .025, THREE.Shape), [], .012, K), 0, .02, .03, -HALF + .35)); add(tr);
  add(place(box(.3, .012, .08, K), -.12, Y + .015, 1.4, 0, .3));

  /* 後方：左右煤水櫃的前板、收起來的座椅、中間鏟煤的凹處 */
  for (const s of [-1, 1]) { add(box(.5, BT - Y, .02, W, s * .69, (BT + Y) / 2, -BZ + .01), box(.02, BT - Y, .44, W, s * .43, (BT + Y) / 2, 2.09), box(.5, .02, .24, W, s * .69, BT - .01, 1.99)); Rv.push([s * .5, 2.2, -BZ - .002], [s * .7, 2.2, -BZ - .002], [s * .62, 1.2, -BZ - .002], [s * .88, 1.2, -BZ - .002]); for (const z of [.95]) add(box(.02, .9, .03, W, s * .905, 1.6, z)); }
  { const a = new THREE.Path(); a.moveTo(-.3, Y + .001); a.lineTo(-.3, Y + .2); a.quadraticCurveTo(-.3, Y + .27, -.23, Y + .27); a.lineTo(.23, Y + .27); a.quadraticCurveTo(.3, Y + .27, .3, Y + .2); a.lineTo(.3, Y + .001); add(plate(poly([[-.44, Y], [.44, Y], [.44, BT - .02], [-.44, BT - .02]]), [a], .015, W, 0, 0, 2.3), box(.7, .3, .01, hole, 0, Y + .15, 2.42), box(.86, .012, .5, Kd, 0, Y + .001, 2.1)); }
  { const L = new THREE.Mesh(new THREE.ExtrudeGeometry(rr(0, 0, .28, .3, .06, THREE.Shape), { depth: .045, bevelEnabled: true, bevelThickness: .02, bevelSize: .018, bevelSegments: 3, curveSegments: 6 }), mat('#1b1a1b', { rough: .25 })); L.castShadow = true; add(place(L, .7, 1.76, -BZ - .085), box(.3, .32, .015, Kd, .7, 1.76, -BZ - .02), plate(poly([[-.1, -.07], [-.02, -.05], [.03, -.08], [.06, -.12], [-.03, -.14], [-.09, -.13]]), [], .003, mat('#b98a6c', { rough: .9 }), .67, 1.74, -BZ - .108)); for (const y of [1.88, 1.63]) add(box(.06, .03, .03, K, .56, y, -BZ - .015)); } // 右邊的皮座墊，下角破了
  { const w = plate(rr(0, 0, .3, .42, .05, THREE.Shape), [], .03, Kd); add(place(w, -.72, 1.68, -BZ - .04)); for (const y of [.07, -.04]) add(box(.3, .004, .002, hole, -.72, 1.68 + y, -BZ - .0405)); add(pipe([[-.6, 1.5, -BZ - .015], [-.6, 1.3, -BZ - .015], [-.63, 1.26, -BZ - .015], [-.87, 1.2, -BZ - .015]], .011, K, 8)); } // 左邊的木板座椅
  add(...bolts, rivets(Rv, K, .008)); return { press, reg, rev, hb, pull, latch, tr };
}

/** 駕駛艙視角：[按鈕, 眼睛位置, 看向哪裡]，座標為車輛座標，車頭朝 +z */
export const STEAM_VIEW = { drive: ['司機站的位置', [-.42, 2.52, -2.02], [-.12, 2.2, -.9]], dash: ['壓力表', [0, 2.6, -1.5], [0, 2.58, -.6]], all: ['整個駕駛艙', [.6, 2.62, -1.86], [-.1, 1.82, -1.12]], fire: ['爐門', [.12, 1.86, -2.1], [-.03, 1.62, -1.25]], left: ['手煞車與注油器', [.2, 2.55, -1.75], [.72, 1.9, -.9]], right: ['換向把手', [-.2, 2.6, -1.75], [-.7, 1.75, -1.05]], under: ['腳踏開關', [.3, 1.75, -1.85], [-.02, 1.16, -1.35]], roof: ['車頂', [.25, 2.2, -2.0], [-.1, 3.0, -1.15]], back: ['往後看', [0, 2.62, -.95], [0, 2.1, -2.1]] };
/** 可以點選的零件：[名稱, 說明, 中心, 大小, 會不會鳴笛] */
const SEAT = '這張椅子可以收起來貼在牆上，不坐的時候就不會擋路。駕駛艙很窄，這樣才有地方鏟煤。';
export const STEAM_PARTS = [
  ['壓力表', '這是駕駛艙裡唯一的儀表，量的是鍋爐裡的蒸汽壓力。錶面已經褪色，看不清楚數字。試駕時，看看指針怎麼慢慢升高。', [0, 2.745, -(F + .04)], [.2, .2, .07]],
  ['汽門把手', '這支長把手叫汽門，又叫調節閥，用來控制多少蒸汽送進汽缸。它就像汽車的油門。', [-.16, 2.38, -(H + .11)], [.12, .46, .14]],
  ['汽門底座', '長把手鎖在這個圓形底座上。轉動把手，鍋爐裡的閥門就會打開或關小。', [-.16, 2.15, -(H + .05)], [.2, .13, .1]],
  ['爐門', '打開這扇圓圓的厚鐵門，就能把煤炭鏟進去燒。裡面是火室，燒起來非常燙。', [-.045, 1.61, -(H + .07)], [.26, .26, .07]],
  ['爐門的小圓孔', '爐門上有四個小圓孔，推測是讓空氣進去幫助燃燒，也能偷看火燒得旺不旺。試駕時的紅色火光是教學效果。', [-.047, 1.61, -(H + .105)], [.12, .13, .012]],
  ['爐門的鉸鏈', '這支直立的鐵軸是爐門的鉸鏈，跟家裡的門一樣，讓爐門可以往旁邊打開。', [-.22, 1.61, -(H + .09)], [.09, .26, .06]],
  ['爐門的把手', '扳起這支彎彎的把手，爐門就能打開。旁邊還掛著一小段鐵鍊。', [.09, 1.5, -(H + .125)], [.13, .28, .07]],
  ['水位計的底座', '這幾個有螺栓的底座，推測原本裝著玻璃水位計，用來看鍋爐裡還有多少水。水太少，鍋爐會有危險。玻璃管已經不見了。', [-.09, 1.94, -(H + .04)], [.42, .16, .07]],
  ['沒有字的銘牌', '這塊橢圓形銘牌上的字已經被鑿掉，只剩一道一道的鑿痕。它原本寫了什麼？可能是製造廠的名字，要再找資料才知道。', [.33, 1.98, -(H + .03)], [.14, .2, .05]],
  ['洗爐孔', '這個圓形塞子推測是洗爐孔。鍋爐用久了會有水垢，打開它就能把裡面沖洗乾淨。', [.53, 1.66, -1.02], [.07, .24, .24]],
  ['鍋爐', '這個圓頂的大鐵殼就是鍋爐的後端。水在裡面燒成蒸汽，所以司機面對著一個大火爐，又熱又窄。', [0, 2.0, -.98], [.98, .62, .5]],
  ['蒸汽分配閥', '鍋爐頂上這個方方的鐵塊，接了好幾個管子的接頭。推測是把蒸汽分送給汽笛、注水器和發電機。', [0, 2.44, -.8], [.36, .24, .13]],
  ['長握把拉桿', '這支拉桿握把很長，下面連著鐵條伸到前面去。照片看不出它連到哪裡，用途還要請教老司機。模型讓它鳴笛，是教學設計。', [-.52, 2.4, -(F + .19)], [.07, .62, .08], 1],
  ['四顆螺栓的閥門', '這個圓頂的閥門用四顆大螺栓鎖住，下面有兩個管子接頭。推測和加水或給油有關。', [-.47, 2.01, -1.24], [.18, .3, .16]],
  ['換向把手', '這支長桿是換向把手。推到前面，火車往前開；拉到後面，火車就倒退。握把旁邊有小桿，捏住才能移動。', [-.7, 2.07, -1.13], [.08, .5, .3]],
  ['齒板', '兩片弧形鐵板上有一格一格的缺口，把手可以卡在不同的位置。卡在中間時，用的蒸汽比較少，比較省煤。', [-.7, 1.72, -1.14], [.09, .22, .68]],
  ['手煞車', '轉動上面的 T 字把手，直立的螺桿就會拉緊煞車。停車的時候一定要轉緊。', [.68, 2.36, -1.2], [.34, .16, .34]],
  ['手煞車的立柱', '這根粗柱子從地板站起來，裡面的螺桿連到車底下的煞車。', [.68, 1.65, -1.2], [.13, 1.1, .13]],
  ['注油器', '這個有圓蓋的鐵箱推測是注油器，裡面裝機油，再用細管子送到汽缸，讓零件滑順不磨損。', [.7, 1.83, -.79], [.28, .3, .24]],
  ['腳踏開關', '爐門下面有一塊往旁邊伸出的鐵踏板。推測是用腳踩的，兩手拿著鏟子時，也能操作爐子。', [-.12, 1.2, -(H + .15)], [.38, .2, .12]],
  ['透光的小洞', '牆上這些亮亮的小點是破洞，陽光從外面照進來。有些是原本的螺絲孔，有些是生鏽造成的。', [.25, 2.72, -(F + .01)], [.14, .16, .02]],
  ['剝落的車頂', '黑漆一片一片翹起來，露出裡面的紅色底漆。紅色底漆可以防止鐵生鏽。', [0, 3.06, -.95], [1.3, .05, .5]],
  ['車頂的斜板', '車頂掛著一塊斜斜的大板子。推測是通風口的蓋子，它的用途還要到現場確認。', [.02, 2.85, -1.78], [1.1, .2, .6]],
  ['燈座', '牆上留下一個舊燈座，電線已經斷了。車外的小發電機用蒸汽轉動，推測就是供電給車燈用的。', [-.87, 2.6, -.8], [.08, .26, .12]],
  ['右邊的皮座椅', SEAT + '右邊這張是黑色皮墊，邊角已經破了。', [-.7, 1.76, BZ + .06], [.32, .34, .12]],
  ['左邊的木板座椅', SEAT + '左邊這張是木板做的。', [.72, 1.68, BZ + .04], [.32, .44, .09]],
  ['鏟煤的地方', '後面的鐵箱推測用來放煤炭。下面的拱形洞口讓煤炭自己滑出來，一轉身就能鏟進爐子。', [0, 1.6, -2.28], [.84, 1.0, .06]]
];

export function steamLoco() {
  const g = new THREE.Group(), A = texture(); shell(g, A); const run = running(g), fire = new THREE.MeshStandardMaterial({ color: '#0a0808', roughness: .9, emissive: '#ff5a12', emissiveIntensity: 0 });
  // 內裝單獨合批，鏡頭離遠時整組不畫
  const inn = new THREE.Group(), near = new THREE.LOD(); inn.rotation.y = Math.PI; const I = interior(inn, A, fire); inn.userData.dyn = inn.userData.keep = true; near.userData.dyn = near.userData.keep = true; near.addLevel(inn, 0); { const e = new THREE.Group(); e.userData.dyn = true; near.addLevel(e, 16); } g.add(near);
  g.userData.dyn = true; bake(g); bake(inn); let a = HALF * 1.25, tm = 0; const Z = { p: 0, th: 0, br: 0 };
  Object.assign(g, { wheels: run.wheels, rods: [], L: FRONT - REAR, r: WR, cab: [0, 2.42, -1.8], steam: true });
  g.roll = d => { a = (a + d / WR) % (Math.PI * 2); run.pose(a); };
  const pose = () => { I.press(Z.p); I.reg.rotation.z = .12 - Z.th * .75; I.rev.rotation.x = -.36 + Z.th * .2; I.hb.rotation.y = .85 + Z.br * 1.6; }; pose();
  /** 試駕時更新壓力表與把手：v 時速、th 汽門 0–1 */
  g.drive = (dt, v, th) => { tm += dt; const k = 1 - Math.exp(-dt * 3); Z.th += (th - Z.th) * k; Z.p += (.62 + Z.th * .1 + Math.sin(tm * .4) * .015 - Z.p) * (1 - Math.exp(-dt * .5)); Z.br += ((v < .3 && th < .02 ? 1 : 0) - Z.br) * k; pose(); fire.emissiveIntensity = 1.5 + Math.sin(tm * 9) * .3 + Math.sin(tm * 23) * .25; };
  return g;
}
