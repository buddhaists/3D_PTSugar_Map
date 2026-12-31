// 文物館一館、二館與連通廊的建築外殼：位置依正射影像，門窗、雨棚、立柱依 2018 年現場照片
// 各棟以自己的中心為原點；北＝-z、東＝+x（指畫面方位，真北偏左 18.5 度）
import { THREE, box, cyl, torus, plane, group, at, mat, M, sign, photo, roof, gableWall, wall, rod, KAI } from '../core/kit.js';
import { M1, M2, HALL, GAUGE } from '../data/campus.js';

const HALF = Math.PI / 2, H = 3.4;
const TEAL = () => mat('#3d8583', { rough: .65 }), TILE = () => mat('#565b67', { pattern: 'rooftile', scale: 2 });
/** 四面牆。窗位以場景座標表示：n、s 用 x，e、w 用 z */
function walls(w, d, h, m, o, { n = [], s = [], e = [], w: ww = [] }) {
  const flip = L => L.map(([c, ...r]) => [-c, ...r]);
  return group(at(wall(w, h, .2, m, s, o), 0, .1, d / 2), at(wall(w, h, .2, m, flip(n), o), 0, .1, -d / 2, Math.PI), at(wall(d, h, .2, m, flip(e), o), w / 2, .1, 0, HALF), at(wall(d, h, .2, m, ww, o), -w / 2, .1, 0, -HALF));
}
/** 中柱式屋架（真束小屋組） */
function truss(span, rise) { const W = M.wood, g = group(box(span, .16, .14, W, 0, .06, 0), box(.14, rise - .1, .14, W, 0, rise / 2, 0)); for (const s of [-1, 1]) g.add(rod([s * span / 2, .08, 0], [0, rise - .05, 0], .06, W, 6), rod([0, .25, 0], [s * span * .26, rise * .48, 0], .045, W, 6)); return g; }
/** 單斜雨棚：x 向長度 L，由牆邊 z=0 向外 D，z 向外為正 */
function leanTo(L, D, y0, y1, color, { rail = true, post = '#2c3644' } = {}) {
  const P = mat(post, { rough: .5 }), g = group(), a = Math.atan2(y0 - y1, D), r = box(L + .3, .05, Math.hypot(D, y0 - y1) + .3, mat(color, { pattern: 'corrugated', scale: 1.1 }), 0, (y0 + y1) / 2, D / 2); r.rotation.x = a; g.add(r); const n = Math.round(L / 2.4);
  for (let i = 0; i <= n; i++) { const x = -L / 2 + i * L / n; g.add(box(.08, y1, .08, P, x, y1 / 2, D - .1), rod([x, y0 - .75, .05], [x, y1 + .05, D - .15], .025, P, 6)); } g.add(box(L, .08, .08, P, 0, y1 - .03, D - .1)); if (rail) for (const y of [.55, 1.05]) g.add(box(L, .05, .05, P, 0, y, D - .1)); return g;
}

/** 一館：灰紫色牆、湖水綠門窗，東側是紅磚入口 */
export function museum1() {
  const g = at(group(), M1.x, 0, M1.z), { w, d } = M1, wm = mat('#a08f8c', { pattern: 'plaster', scale: 3 }), base = mat('#7a5f52', { pattern: 'plaster', scale: 2 }), T = TEAL(), rf = group();
  const o = { frame: T, glass: mat('#a9c4c0', { rough: .15, opacity: .55, side: 1 }), bars: [2, 2] };
  g.add(box(w + .5, .14, d + .4, mat('#aba69c', { pattern: 'plaster', scale: 3 }), 0, .02, 0), plane(w, d, mat('#9ba39b', { pattern: 'terrazzo', scale: 1.2 }), 0, .1, 0));
  const lo = z => [z, 1.5, 1.75, .45], hi = z => [z, 1.5, .5, 2.6];
  g.add(walls(w, d, H, wm, o, { e: [lo(-6.1), lo(-4), [-1.7, 1.6, 2.4, 0, 1], lo(3.4)], n: [[1.9, 1.5, 1.75, .45], [-1.9, 1.3, 1.5, .8]], s: [[-1.9, 1.5, 1.6, .75], [1.7, 1.5, 1.6, .75]], w: [[4.6, 1.6, 1.5, .8], [-.7, 1.7, 2.3, 0, 1], [-5, 1.3, 1.2, 1.1]] }));
  // 門窗下半是湖水綠實板，上方有一排氣窗
  for (const z of [-6.1, -4, 3.4]) g.add(box(.05, .72, 1.5, T, w / 2 + .1, .92, z), box(.05, .5, 1.6, T, w / 2 + .1, 2.98, z), box(.06, .36, 1.4, mat('#6b4a40'), w / 2 + .11, 2.98, z)); g.add(box(1.5, .72, .05, T, 1.9, .92, -d / 2 - .1)); for (const x of [-1.9, 0, 1.9]) g.add(box(1, .4, .05, T, x, 3, -d / 2 - .1), box(.86, .28, .06, mat('#4f4a4c'), x, 3, -d / 2 - .11), box(1, .4, .05, T, x, 3, d / 2 + .1));
  g.add(box(.04, .5, d, base, w / 2 + .09, .33, 0), box(w, .5, .04, base, 0, .33, -d / 2 - .09), box(w, .5, .04, base, 0, .33, d / 2 + .09));
  // 東北角磚紅色立柱：兩面都有館名
  const red = mat('#9a4e38', { pattern: 'plaster', scale: 1 }); g.add(box(.62, 3.7, .62, red, w / 2 - .02, 1.92, -d / 2 + .02), box(.74, .3, .74, mat('#aba69c', { pattern: 'plaster', scale: 3 }), w / 2 - .02, .15, -d / 2 + .02)); const nm = () => sign('屏東糖廠文物館', .5, 3, { vertical: true, bg: '#a2553d', fg: '#2a1712', font: KAI });
  g.add(at(nm(), w / 2 + .3, 2, -d / 2 + .02, HALF), at(nm(), w / 2 - .02, 2, -d / 2 - .3, Math.PI));
  g.add(at(photo('ch_color', .46, 1.75, { frame: '#5a4636' }), w / 2 + .14, 1.5, -5.05, HALF)); // 兩扇窗之間的老照片長板
  // 入口：深色弧形雨棚
  const aw = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 4.4, 14, 1, true, 0, 1.15), mat('#5c4a45', { rough: .5, side: 1 })); aw.rotation.x = -HALF; aw.position.set(w / 2 + .1, 1.72, -2.2); aw.castShadow = true; g.add(aw); for (const z of [-4.2, -.2]) g.add(rod([w / 2 + .1, 2.4, z], [w / 2 + 1.4, 2.4, z], .03, M.black, 6)); g.add(box(.95, .06, 7, mat('#a87a55', { pattern: 'planks', scale: 1.5 }), w / 2 + .58, .06, -3.9));
  rf.add(at(roof('gable', d, w, 2, TILE(), { over: .55 }), 0, 0, 0, HALF), gableWall(w, 1.85, wm, 0, 0, -d / 2, 0), gableWall(w, 1.85, wm, 0, 0, d / 2, 0)); for (const s of [-1, 1]) rf.add(box(.36, .5, .06, mat('#3f3a3c', { pattern: 'louver', scale: .5 }), 0, 1, s * (d / 2 + .12))); for (let i = -3; i <= 3; i++) rf.add(at(truss(w, 1.8), 0, 0, i * 2.15)); rf.position.y = H + .1; rf.userData.dyn = true; g.add(rf); return { g, rf, y: H + .1 };
}

/** 二館：鵝黃牆、深灰瓦，西側木柱門廊，南北各有一道雨棚 */
export function museum2() {
  const g = at(group(), M2.x, 0, M2.z), { w, d } = M2, wm = mat('#eadfba', { pattern: 'plaster', scale: 3 }), W = mat('#efece0', { rough: .7 }), DW = M.darkwood, rf = group(), gr = mat('#b7b2a8', { pattern: 'granite', scale: 1 });
  const o = { frame: W, glass: mat('#b3cbcd', { rough: .12, opacity: .5, side: 1 }), bars: [2, 3] };
  g.add(box(w + .4, .14, d + .4, mat('#aba69c', { pattern: 'plaster', scale: 3 }), 0, .02, 0), plane(w, d, mat('#aab1a6', { pattern: 'terrazzo', scale: 1.2 }), 0, .1, 0));
  g.add(walls(w, d, H, wm, o, { w: [[-1.1, 1.6, 2.4, 0, 1], [3.6, 1.1, 1.6, .9]], s: [[-3.6, 1.1, 1.7, .85], [-1.2, 1.1, 1.7, .85], [1.4, 1.1, 1.7, .85], [3.4, .9, 1.7, .85]], n: [[4.6, 1, 2.3, 0], [1.6, 1.1, 1.7, .85], [-1.2, 1.1, 1.7, .85], [-3.8, 1.1, 1.7, .85]], e: [[1.1, 1.7, 2.3, 0, 1], [3.4, 1.2, .8, 2], [-3.4, 1.1, 1.6, .9]] }));
  g.add(box(.98, 2.28, .08, W, 4.6, 1.25, -d / 2 - .06));
  // 西側門廊：四根木柱、瓦頂、直條格柵，台階朝南
  const px = -w / 2 - 1.35, pz = 1.2; g.add(box(2.9, .42, 5.6, gr, px, .15, pz), box(2.9, .28, .4, gr, px, .1, pz + 3), box(2.9, .14, .4, gr, px, .05, pz + 3.4)); for (const z of [-1.5, 3.6]) for (const x of [-1.15, .95]) g.add(box(.18, 2.7, .18, DW, px + x, 1.7, z), box(.34, .22, .34, gr, px + x, .44, z)); g.add(box(.14, .2, 5.6, DW, px - 1.15, 3, pz), box(2.6, .2, .14, DW, px, 3, -1.5), box(2.6, .2, .14, DW, px, 3, 3.6)); for (let i = 0; i < 11; i++) g.add(box(.05, 2.4, .07, DW, px - 1.15, 1.6, -1.3 + i * .22)); for (let i = 0; i < 9; i++) g.add(box(.05, .06, 2.3, DW, px - 1.12, .7 + i * .26, -.2));
  rf.add(at(roof('gable', 5, 2.6, .75, TILE(), { over: .32 }), px, -.35, pz, HALF));
  // 南側雨棚：黑鐵櫃與欄杆；北側雨棚：牆上掛農具
  g.add(at(leanTo(w - 1, 2.3, 2.85, 2.2, '#d5d7cd'), .5, .1, d / 2)); for (const x of [-4.3, -3.2]) g.add(box(1, 1.35, .6, M.black, x, .75, d / 2 + .5)); g.add(cyl(.16, .2, .6, M.iron, -.2, .4, d / 2 + .5), cyl(.16, .2, .6, M.iron, 2.4, .4, d / 2 + .5));
  const nl = at(leanTo(w - 1, 2.5, 2.85, 2.2, '#cfd2c8'), .5, .1, -d / 2, Math.PI); g.add(nl, plane(w, 2.6, mat('#a85b43', { pattern: 'brick', scale: 1.4 }), 0, .1, -d / 2 - 1.3), box(1.6, .3, .6, mat('#b0603f', { pattern: 'brick', scale: 1 }), 4.6, .2, -d / 2 - .4));
  const nz = -d / 2 - .14; for (const [x, k] of [[3.4, 0], [2.7, 1], [.4, 0], [-.2, 2], [-2.4, 1], [-3, 0]]) { g.add(rod([x, .6, nz], [x, 1.7, nz], .02, M.wood, 6)); if (k === 0) g.add(box(.32, .1, .05, M.iron, x, 1.7, nz)); else if (k === 1) { const t = torus(.24, .022, M.iron, x + .2, 1.62, nz, 2.4); g.add(t); } else for (let i = -2; i < 3; i++) g.add(rod([x + i * .05, .6, nz], [x + i * .06, .28, nz], .009, M.iron, 4)); }
  for (const [x, z] of [[5.4, nz], [-5.2, nz], [-4.9, -nz]]) { const t = torus(.24, .045, DW, x, 2.05, z); t.scale.y = 1.35; g.add(t); for (let i = -2; i < 3; i++) g.add(box(.02, .56, .03, DW, x + i * .08, 2.05, z)); } // 橢圓木格窗飾
  rf.add(roof('gable', w, d, 2.5, TILE(), { over: .55 }), gableWall(d, 2.35, wm, w / 2, 0, 0), gableWall(d, 2.35, wm, -w / 2, 0, 0)); for (let i = -2; i <= 2; i++) rf.add(at(truss(d, 2.3), i * 2.5, 0, 0, HALF)); rf.position.y = H + .1; rf.userData.dyn = true; g.add(rf);
  // 館名塔：門廊右前方
  g.add(at(group(box(1.25, .62, .7, gr, 0, .31, 0), box(.12, 4.4, .16, DW, -.36, 2.7, 0), box(.12, 4.4, .16, DW, .36, 2.7, 0), box(1, .1, .18, DW, 0, 4.55, 0), box(1, .1, .18, DW, 0, 4.75, 0), at(sign('屏東糖廠文物館', .58, 3.7, { vertical: true, bg: '#3f2c26', fg: '#d9ab46', font: KAI, both: 1 }), 0, 2.55, 0)), -4.6, 0, d / 2 + 4.1, -.45));
  g.add(plane(4.6, 7.4, mat('#aba69c', { pattern: 'plaster', scale: 3 }), -6.4, -.02, 7.7)); return { g, rf, y: H + .1 };
}

/** 連通廊：白色鋼窗、紅磚地、黑色鋼架屋頂 */
export function hallway() {
  const { x0, x1, z0, z1 } = HALL, L = x1 - x0, D = z1 - z0, g = at(group(), (x0 + x1) / 2, 0, (z0 + z1) / 2), W = mat('#eef0ec', { rough: .6 }), K = M.black, rf = group();
  g.add(box(L, .1, D, mat('#a4543c', { pattern: 'brick', scale: 1.3 }), 0, .06, 0), box(L, .8, .1, W, 0, .5, D / 2), box(L, 2.6, .12, W, 0, 1.4, -D / 2), box(L, .08, .1, W, 0, 2.62, D / 2), box(L, .05, .08, W, 0, 1.75, D / 2)); for (let i = 0; i <= 10; i++) g.add(box(.06, 1.8, .08, W, -L / 2 + i * L / 10, 1.72, D / 2)); const gl = box(L, 1.75, .02, M.glass, 0, 1.75, D / 2); gl.castShadow = false; g.add(gl);
  for (const s of [-1, 1]) { const p = box(L, .04, D / 2 + .25, mat('#dfe3df', { rough: .6 }), 0, .28, s * (D / 4 + .04)); p.rotation.x = s * .34; rf.add(p); } for (let i = 0; i <= 5; i++) { const x = -L / 2 + i * L / 5; rf.add(rod([x, 0, -D / 2], [x, .55, 0], .035, K, 6), rod([x, 0, D / 2], [x, .55, 0], .035, K, 6), rod([x, 0, -D / 2], [x, 0, D / 2], .03, K, 6)); } rf.position.y = 2.7; rf.userData.dyn = true; g.add(rf); return { g, rf, y: 2.7 };
}

/** 一館東側的紅磚入口：沿革石碑、長凳、三種軌距的地面軌道 */
export function forecourt() {
  const { x, z } = GAUGE, g = group(), L = 7, brick = mat('#a86a52', { pattern: 'brick', scale: 1.2 }); g.add(plane(4.6, 10.4, brick, -12.1, .02, 15.2));
  // 軌道沿建物方向；共用西側第一條鋼軌，往東依序是 762、1067、1435 公釐
  const r0 = -13.5, rail = (rx, c = M.iron) => box(.07, .1, L, c, rx, .07, z); g.add(rail(r0 - .035)); const G = [[.762, '#d43b2f', '五分車 762'], [1.067, '#2f77b8', '台鐵 1067'], [1.435, '#d99a1c', '標準軌 1435']];
  G.forEach(([k, c, t], i) => { const zz = z - 2.2 + i * 2.2; g.add(rail(r0 + k + .035), box(k, .015, .07, mat(c), r0 + k / 2, .13, zz), box(.03, .05, .22, mat(c), r0, .14, zz), box(.03, .05, .22, mat(c), r0 + k, .14, zz)); const s = sign(t + ' mm', 1.15, .2, { bg: c }); s.rotation.set(-HALF, 0, Math.PI); s.position.set(r0 + 2.25, .06, zz); g.add(s); });
  for (const zz of [12.6, 16.6]) g.add(at(group(box(2.2, .1, .55, mat('#8d8a86', { pattern: 'planks', scale: 1 }), 0, .5, 0), box(.4, .45, .5, mat('#aba69c', { pattern: 'plaster', scale: 3 }), -.75, .23, 0), box(.4, .45, .5, mat('#aba69c', { pattern: 'plaster', scale: 3 }), .75, .23, 0)), -10.1, 0, zz, HALF));
  const st = at(group(box(1.7, 1.45, .1, M.black, 0, 1.25, 0), box(.1, 2, .14, M.stainless, -.9, 1, 0), box(.1, 2, .14, M.stainless, .9, 1, 0), box(1.9, .1, .14, M.stainless, 0, 2.02, 0), at(sign('台糖公司屏東區處沿革\n1909 阿緱製糖所\n1946 屏東總廠\n1997 停止製糖\n2005 屏東區處', 1.6, 1.36, { bg: '#151515', fg: '#e8e4d8', font: KAI, weight: 400 }), 0, 1.25, .06)), -8.6, 0, 10.6, 2.6); g.add(st); return g;
}
