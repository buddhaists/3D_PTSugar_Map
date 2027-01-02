// 製糖工廠的廠外地景：椰林道路、樹林、樹籬、電桿與平原天際線
// 道路與植栽的樣子參考善化糖廠現場照片；道路在廠區的哪一側是推估，還沒有到現場確認
import { THREE, box, cyl, group, at, mat, M, rod, leafBall, instanced, rng, lerp } from '../core/kit.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
/** 道路中線的 x、南北兩端的 z、寬度（公尺） */
export const LANE = { x: -19, z0: 88, z1: 190, w: 7 };
/** 椰林道路的鏡頭：站在路上朝北看大煙囪 */
export const LANE_CAM = [[-16.8, 2.1, 148], [-20.6, 16.5, 100]];

/** 羽狀葉：一支彎曲的葉軸，兩側排滿下垂的小葉 */
function frond(L, droop) {
  const P = [], I = [], n = 15, pt = t => [0, L * (.52 * t - droop * t * t), L * (.98 * t - .16 * t * t)], tri = (...v) => { const b = P.length / 3; P.push(...v.flat()); I.push(b, b + 1, b + 2); };
  for (let i = 0; i < n; i++) {
    const t = i / n, a = pt(t), b = pt((i + 1) / n), w = .035 * (1 - t) + .01; tri([-w, a[1], a[2]], [w, a[1], a[2]], b);
    if (!i) continue; const l = L * .27 * Math.sin(Math.PI * Math.min(1, .2 + t * .74)), c = pt(t + .085);
    for (const s of [-1, 1]) tri(a, c, [s * l, a[1] - l * (.34 + .3 * (i % 3) / 2), a[2] + l * .62]);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(P.length / 3 * 2).fill(0), 2)); g.setIndex(I); g.computeVertexNormals();
  const N = g.attributes.normal; for (let i = 0; i < N.count; i++) { const v = V(N.getX(i), Math.abs(N.getY(i)) + .7, N.getZ(i)).normalize(); N.setXYZ(i, v.x, v.y, v.z); } return g;
}
/** 大王椰子：灰白色樹幹中段略粗，頂端有一截綠色葉鞘。list 為 [x, z, 樹幹高] */
export function royalPalms(list) {
  const r = rng(21), T = [], S = [], U = [], D = [];
  for (const [x, z, h] of list) {
    const q = .9 + r() * .2; T.push({ x, z, sx: q, sz: q, sy: h / 12, ry: r() * 6 }); S.push({ x, y: h + .9, z, s: q });
    for (let i = 0; i < 15; i++) (i % 3 === 2 ? D : U).push({ x, y: h + 1.7, z, ry: i / 15 * 6.283 * 2 + r() * .35, s: .88 + r() * .24, c: ['#4f8a35', '#5f9a3c', '#3f7a30'][(r() * 3) | 0] });
  }
  const trunk = new THREE.LatheGeometry([[.42, 0], [.36, .5], [.31, 2], [.35, 5], [.32, 8], [.24, 11], [.2, 12]].map(p => new THREE.Vector2(...p)), 12), uv = trunk.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * 3);
  const leaf = mat('#ffffff', { rough: .7, side: 1 });
  return group(instanced(trunk, mat('#aaa59a', { pattern: 'plaster' }), T), instanced(new THREE.CylinderGeometry(.13, .22, 1.9, 10), mat('#7fae3c', { rough: .5 }), S), instanced(frond(4.3, .42), leaf, U), instanced(frond(3.9, .98), leaf, D));
}
/** 南洋杉：一層一層往上縮小的枝條 */
function pines(list) { const C = [], T = []; for (const [x, z, h] of list) { T.push({ x, y: h / 2, z, sx: 1, sz: 1, sy: h }); for (let i = 0; i < 9; i++) { const k = i / 9, w = h * .24 * (1 - k * .86); C.push({ x, y: h * (.16 + k * .84), z, sx: w, sz: w, sy: h * .1, ry: i * 1.3 }); } } return group(instanced(new THREE.CylinderGeometry(.12, .24, 1, 8), mat('#6a5444', { pattern: 'wood' }), T), instanced(new THREE.ConeGeometry(1, 1, 9), mat('#3a6a3c', { rough: .95, pattern: 'leaf' }), C)); }

/** 樹林：樹冠由許多小葉團組成，樹幹微微傾斜。list 為 [x, z, 樹高] */
function grove(list, balls) {
  const r = rng(35), T = [], B = [], G = ['#7da23c', '#5c9138', '#96ad42', '#4a7f36', '#6b9a3a'];
  for (const [x, z, h] of list) { T.push({ x, y: h * .3, z, sx: 1, sz: 1, sy: h * .62, rx: (r() - .5) * .16, rz: (r() - .5) * .16, ry: r() * 6 }); const c = (r() * G.length) | 0; for (let i = 0; i < balls; i++) { const k = (i + .5) / balls, a = i * 2.4 + r(), q = h * .3 * Math.sin(Math.PI * (.2 + k * .72)), s = h * (.1 + r() * .055) * (balls < 16 ? 1.25 : 1); B.push({ x: x + Math.cos(a) * q, y: h * (.44 + k * .5), z: z + Math.sin(a) * q, sx: s, sz: s, sy: s * .78, ry: r() * 6, c: G[(c + ((r() * 2) | 0)) % G.length] }); } }
  return group(instanced(new THREE.CylinderGeometry(.13, .24, 1, 8), mat('#8a7458', { pattern: 'wood' }), T), instanced(leafBall(.24), mat('#ffffff', { rough: .95, pattern: 'leaf' }), B));
}
/** 遠方平原的樹影：兩圈低矮起伏的帶子，由霧氣淡化 */
function horizon() {
  return [[540, 11, '#6f9168', 3], [690, 17, '#7d9a8c', 8]].map(([R, H, c, sd]) => {
    const n = 420, P = [], I = []; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, h = H * (.5 + .2 * Math.sin(a * 23 + sd) + .16 * Math.sin(a * 61 + sd * 2) + .12 * Math.abs(Math.sin(a * 140))); P.push(Math.cos(a) * R, -1, Math.sin(a) * R, Math.cos(a) * R, h, Math.sin(a) * R); if (i < n) { const b = i * 2; I.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); m.userData.dyn = true; return m;
  });
}

export function buildLane({ root, engine }) {
  const { x: X, z0, z1, w } = LANE, few = engine.mobile, r = rng(77), add = (...o) => root.add(...o), L = z1 - z0, cz = (z0 + z1) / 2;
  const slab = (x0, x1, a, b, m, y) => { const o = box(x1 - x0, .02, b - a, m, (x0 + x1) / 2, y, (a + b) / 2); o.castShadow = false; return o; };
  const red = mat('#c9473f', { rough: .8 }), curb = mat('#d6c98f', { pattern: 'plaster', scale: 2 }), W = X - w / 2, E = X + w / 2;
  // 柏油路、紅邊線、左側花台與樹林地面
  add(slab(W, E, z0, z1, mat('#62656a', { pattern: 'plaster', scale: 3 }), .05), ...[W + .3, E - .3].map(x => slab(x - .06, x + .06, 111, z1 - 2, red, .07)));
  add(slab(W - 26, W - .5, 113, z1, mat('#8b7350', { pattern: 'soil', scale: 5 }), -.02), box(.35, .4, z1 - 113, curb, W - .4, .2, (z1 + 113) / 2), box(26, .4, .35, curb, W - 13.4, .2, 113));
  // 大王椰子：西側一整排，東側只留一株在遠處
  const P = []; for (let z = 115, i = 0; z < z1 - 1; z += 6.2, i++) P.push([W - 1.7 + (r() - .5) * .5, z, 12.2 + r() * 3.4]); add(royalPalms([...P, [E + 7, 103, 11.5]]));
  // 樹林：只種在道路西側，不擋廠房與教學展示
  const T = []; for (let x = W - 6; x > W - 25; x -= few ? 7 : 5.6) for (let z = 117; z < z1 - 2; z += few ? 8 : 6) T.push([x + (r() - .5) * 2, z + (r() - .5) * 2.4, 9 + r() * 3.5]); add(grove(T, few ? 13 : 22));
  add(pines([[E + 5, 110, 13], [E + 9.5, 112, 10.5]]));
  // 修剪過的樹籬
  const lf = mat('#5d9a35', { rough: .95, pattern: 'leaf', scale: 2 }); for (let z = 114; z < z1 - 4; z += 11) add(box(1.2, 1.05, 9.6, lf, E + 1.2, .52, z + 4.8));
  // 水泥電桿：底部黃黑警示，電線自然下垂
  const pz = [112, 138, 164, 188], px = E + 2.5; for (const z of pz) add(cyl(.13, .2, 9, M.concrete, px, 4.5, z, 12), cyl(.215, .225, 1.9, mat('#f2a81d', { pattern: 'hazard', scale: 1.4 }), px, 1.05, z, 14), box(1.7, .12, .12, M.iron, px, 8.4, z), rod([px, 7.3, z], [px - 1.9, 7.7, z], .04, M.iron, 6), box(.6, .12, .24, M.white, px - 2, 7.7, z));
  for (let i = 0; i < pz.length - 1; i++) for (const d of [-.75, 0, .75]) { const c = new THREE.QuadraticBezierCurve3(V(px + d, 8.5, pz[i]), V(px + d, 6.9, (pz[i] + pz[i + 1]) / 2), V(px + d, 8.5, pz[i + 1])); const o = new THREE.Mesh(new THREE.TubeGeometry(c, 12, .025, 4), M.black); add(o); }
  // 廠區白色柵門，開著一半
  const gate = group(); for (const y of [.25, 1.7]) gate.add(box(3.4, .08, .08, M.white, 0, y, 0)); for (let i = 0; i <= 12; i++) gate.add(box(.05, 1.5, .05, M.white, lerp(-1.66, 1.66, i / 12), .97, 0)); add(at(gate, W + 1.8, 0, 110.6), ...[W, E].map(x => box(.3, 2, .3, M.white, x, 1, 110.6)));
  add(...horizon()); engine.label('椰林道路（位置推估）', [X, 3.4, 150], { cls: 'tag', far: 75 });
}
