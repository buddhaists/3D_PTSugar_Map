// 屏東糖廠文物館園區：地面、道路、步道、周邊房舍、樹木與空照疊圖。1 單位＝1 公尺
// 文物館、火車公園、辦公廳舍、園區全景共用，位置見 data/campus.js
import { THREE, leafBall, box, cyl, group, at, place, mat, M, sign, roof, gableWall, trees, palms, shrubs, instanced, rod, rng, KAI } from '../core/kit.js';
import { ORIGIN, HEAD, TRACKS, OFFICE, STACK } from '../data/campus.js';
import { officeShell } from './office-shell.js';

export const flat = (x0, x1, z0, z1, m, y) => { const b = box(x1 - x0, .02, z1 - z0, m, (x0 + x1) / 2, y - .01, (z0 + z1) / 2); b.castShadow = false; return b; };
export const curveOf = (pts, closed = false) => new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), closed, 'centripetal');
/** 沿中心線鋪設的路面；off 為往左右的平移量 */
export function ribbon(pts, w, m, y, { off = 0, n } = {}) {
  const c = pts.getPointAt ? pts : curveOf(pts), L = c.getLength(), N = n || Math.max(8, Math.round(L / 1.5)), P = [], U = [], I = [], s = m.userData.scale || 1;
  for (let i = 0; i <= N; i++) { const p = c.getPointAt(i / N), t = c.getTangentAt(i / N), nx = t.z, nz = -t.x; for (const k of [-1, 1]) { const d = off + k * w / 2; P.push(p.x + nx * d, y, p.z + nz * d); U.push(d / s, i / N * L / s); } if (i < N) { const b = i * 2; I.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); const o = new THREE.Mesh(g, m); o.receiveShadow = true; return o;
}
/** 不規則鋪面：依序給外框的 x、z */
export function plaza(pts, m, y) { const h = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z))), g = new THREE.ShapeGeometry(h).rotateX(-Math.PI / 2), u = g.attributes.uv, k = m.userData.scale || 1; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) / k, u.getY(i) / k); const o = new THREE.Mesh(g, m); o.position.y = y; o.receiveShadow = true; return o; }
/** 房舍：外形簡化，屋頂顏色依空照 */
export function house(x0, x1, z0, z1, { h = 3.6, rise = 1.4, ridge = 'x', wall = '#ddd6c4', top = '#cfd6cf', tile = 'corrugated', type = 'gable' } = {}) {
  const w = x1 - x0, d = z1 - z0, g = at(group(), (x0 + x1) / 2, 0, (z0 + z1) / 2), wm = mat(wall, { pattern: 'plaster', scale: 4 }), W = Math.max(1, w - 1), D = Math.max(1, d - 1); g.add(box(W, h, D, wm, 0, h / 2, 0)); const gl = mat('#5f7f86', { rough: .2, metal: .2 });
  for (let i = 0; i < Math.floor(W / 4); i++) for (const s of [-1, 1]) g.add(box(1.5, 1.2, .06, gl, (i - (Math.floor(W / 4) - 1) / 2) * 4, h * .55, s * (D / 2 + .02)));
  const rm = mat(top, { pattern: tile, scale: tile === 'rooftile' ? 2.4 : 1.6, rough: .6 }); if (ridge === 'x') g.add(at(roof(type, W, D, rise, rm, { over: .5 }), 0, h, 0)); else g.add(at(roof(type, D, W, rise, rm, { over: .5 }), 0, h, 0, Math.PI / 2)); if (type === 'gable') for (const s of [-1, 1]) g.add(ridge === 'x' ? gableWall(D, rise * .94, wm, s * W / 2, h, 0) : gableWall(W, rise * .94, wm, 0, h, s * D / 2, 0)); return g;
}
/** 大樹冠：r 為空照量到的樹冠半徑 */
export function canopies(list, seed = 12, dense = 1) {
  const q = rng(seed), B = [], T = [], C = ['#3a6330', '#47753a', '#33592c', '#54823f']; for (const [x, z, r, h = 5 + r * .75] of list) { T.push({ x, y: h * .3, z, sx: .5 + r * .11, sy: h * .6, sz: .5 + r * .11 }); const n = Math.round((9 + r * 4) * dense); for (let i = 0; i < n; i++) { const a = i * 2.4, k = Math.sqrt(i / n), s = (r * .3 * (.8 + q() * .5) + .35) / Math.sqrt(dense); B.push({ x: x + Math.cos(a) * k * r * .82, y: h * (.62 + (1 - k * k) * .3) + q() * .8, z: z + Math.sin(a) * k * r * .82, s, sy: s * .72, ry: q() * 6, c: C[(q() * 4) | 0] }); } }
  const g = leafBall(.13); return group(instanced(g, mat('#ffffff', { rough: .95, pattern: 'leaf' }), B), instanced(new THREE.CylinderGeometry(.24, .4, 1, 9), mat('#6a5444', { pattern: 'wood' }), T));
}
const hedge = (x0, x1, z0, z1, h = .95) => box(x1 - x0, h, z1 - z0, mat('#3f6b33', { pattern: 'grass', scale: 1.1 }), (x0 + x1) / 2, h / 2, (z0 + z1) / 2);

/** 建立場區。wide=false 時（文物館場景）略過西半部的細節。回傳 { veg, near }：near 是貼近文物館、會擋住俯視的樹 */
export function buildCampus(add, { mobile = false, wide = true, office = true, stack = wide } = {}) {
  const grass = mat('#678a4a', { pattern: 'grass', scale: 6 }), asphalt = mat('#74736d', { pattern: 'soil', scale: 5 }), dark = mat('#58585c', { pattern: 'soil', scale: 5 }), conc = mat('#aaa79e', { pattern: 'soil', scale: 6 }), gravel = mat('#9c968a', { pattern: 'gravel', scale: 1.8 }), white = mat('#e4e2da', { rough: .8 }), red = mat('#a07f6c', { pattern: 'granite', scale: 1.6 }), soil = mat('#93805f', { pattern: 'soil', scale: 3 });
  add(flat(-420, 260, -190, 250, grass, -.12));
  /* 門前大馬路：雙向車道、中央棕櫚分隔島 */
  add(flat(-420, 260, -34, -24, asphalt, -.03), flat(-420, 260, -49, -40, asphalt, -.03), flat(-420, 260, -40, -34, grass, -.02), flat(-420, 260, -24, -17, conc, -.04)); const dash = []; for (let i = -40; i < 26; i++) dash.push({ x: i * 10, y: 0, z: -29 }, { x: i * 10, y: 0, z: -44.5 }); add(instanced(new THREE.BoxGeometry(4, .01, .16), M.white, dash, false));
  add(flat(13.6, 19, -24, 112, asphalt, -.01), flat(19, 27, -24, -4, asphalt, -.015)); for (const x of [13.6, 19]) add(flat(x - .12, x + .12, 38, 100, white, .01));
  add(ribbon([[14, 34.2], [-20, 34.2], [-45, 34.4], [-56, 34.6], [-66, 38], [-76, 42], [-86, 47], [-96, 53], [-102, 61], [-105, 70], [-107, 78]], 4.6, asphalt, -.012)); add(ribbon([[-262, 13], [-245, 21], [-226, 33], [-205, 42.5], [-185, 46.5], [-165, 50], [-150, 55], [-139, 61.5], [-131, 69], [-122, 74.5], [-108, 76.5], [-92, 77.5], [-79, 78]], 6.4, conc, -.02)); add(ribbon([[-109, 76], [-109.5, 95], [-110, 120]], 4.2, asphalt, -.025));
  add(flat(-14, 13.6, 5.6, 14, dark, -.02), flat(-14.4, -4, 14, 20.6, dark, -.022), flat(-28, -14, 8.2, 14, conc, -.03)); // 文物館北側車道與小院
  add(flat(-26.5, 13.6, 52, 81, dark, -.01)); const bay = []; for (let i = 0; i < 12; i++) for (const z of [54.7, 66]) bay.push({ x: -16.4 + i * 2.54, y: .01, z }); add(instanced(new THREE.BoxGeometry(.14, .01, 5.6), M.white, bay, false), flat(-16.5, 11.6, 57.4, 57.6, white, .01), flat(-16.5, 11.6, 68.7, 68.9, white, .01));
  add(flat(-78.5, -48, 44.5, 92, conc, -.02)); // 籃球場
  const ln = (x0, x1, z0, z1) => add(flat(x0, x1, z0, z1, white, .005)); for (const z of [50, 72]) { ln(-76, -61, z, z + .12); ln(-76, -61, z + 15.4, z + 15.52); ln(-76.1, -76, z, z + 15.5); ln(-61.1, -61, z, z + 15.5); ln(-76, -70.3, z + 5.4, z + 5.5); ln(-76, -70.3, z + 10, z + 10.1); const p = at(group(cyl(.09, .11, 3.6, M.steel, 0, 1.8, 0), box(.06, 1.1, 1.8, M.white, .9, 3.2, 0), box(1, .08, .08, M.steel, .45, 3.3, 0)), -77.4, 0, z + 7.7); add(p); }
  /* 步道：礫石鋪面、兩側白色收邊 */
  const walk = (pts, w = 2.5) => { const c = curveOf(pts); add(ribbon(c, w, gravel, .0), ribbon(c, .2, white, .03, { off: w / 2 }), ribbon(c, .2, white, .03, { off: -w / 2 })); };
  walk([[-125, -4.9], [-95, -4.9], [-64.5, -4.9]]); walk([[-64, -5.2], [-52, 3], [-40.2, 10.6]]);
  const side = (no, d, a, b) => { const c = curveOf(TRACKS[no]), P = []; for (let i = 0; i <= 14; i++) { const u = a + (b - a) * i / 14, p = c.getPointAt(u), t = c.getTangentAt(u); P.push([p.x + t.z * -d, p.z + t.x * d]); } return P; }; walk(side(4, 3.4, .03, 1)); walk(side(3, 3.7, .03, .97)); walk([...side(2, 4, .16, 1), [-114, 58], [-118.2, 64.6]]);
  if (wide) {
    add(ribbon([[-176, -8], [-173, 6], [-170, 20], [-168, 30], [-166, 40]], 27, conc, -.045, { off: 9 }), ribbon([[-161.5, 5], [-159.5, 18], [-156.5, 30], [-152.5, 40], [-147.5, 52]], 4, dark, -.028), flat(-212, -200.5, -8, 6, dark, -.03)); // 第 5 區水泥廣場
    const pink = mat('#b7a088', { pattern: 'plaster', scale: 2 }); add(ribbon([[-83, 49.6], [-89, 52.6], [-93.2, 56], [-94.2, 61], [-94.8, 66.2], [-91.6, 68.4], [-89, 70.4], [-87.3, 74.8]], 1.1, pink, .0), ribbon([[-94.6, 66.4], [-96.4, 69.4], [-98.6, 71.2], [-103.4, 71.2]], 1, pink, .0), ribbon([[-103.8, 71], [-102.4, 75.6], [-97, 76.2], [-87, 75], [-79, 73.6]], .22, white, .06), hedge(-81.4, -79.4, 50, 73, 1.4)); // 第 7 區步道
    add(at(group(box(4, 2.5, 2.6, mat('#d8d3c4')), at(roof('gable', 4, 2.6, .7, mat('#dfe2de', { pattern: 'corrugated', scale: 1 }), { over: .3 }), 0, 1.25, 0)), -234, 1.25, 21.6, .15)); // 小屋
    const ring = []; for (let i = 0; i < 76; i++) { const a = i / 76 * 6.283; if (Math.abs(a - .9) > .22) ring.push([-243 + Math.cos(a) * 20.5, 2 + Math.sin(a) * 13, 1]); } add(shrubs(ring, '#3f6b33')); // 橢圓樹籬
    add(at(group(box(2.6, .1, 3, conc, 0, .06, 0), box(1.6, 1.3, 1.6, mat('#c9c4b6'), 0, .7, 0), box(2.1, .1, 2.1, mat('#aba69c', { pattern: 'plaster', scale: 3 }), 0, 1.4, 0)), -147.6, 0, 37, -.7));
  }
  /* 周邊房舍 */
  add(house(-12.9, -3.8, 21.6, 29.6, { h: 3.2, rise: 1.1, wall: '#e2ddcf', top: '#3f7a70' }), house(-3.4, 7.3, 14, 30, { h: 4.2, rise: 1.2, ridge: 'z', wall: '#d6dcd2', top: '#a9cbb9' }), house(-10, 12.6, -7.4, -1.6, { h: 3, rise: .9, top: '#c9d2cd' }), house(-10, 11.6, 1, 5.4, { h: 2.8, rise: .7, top: '#b6c6c0' }));
  add(box(9, .05, 1.7, mat('#3f7a70', { pattern: 'corrugated', scale: 1 }), -8.4, 2.75, 20.8)); for (const x of [-12.6, -8.4, -4.2]) add(box(.08, 2.7, .08, M.steel, x, 1.35, 20.1));
  { const g = at(house(-9.4, 9.4, -5.6, 5.6, { h: 4, rise: 1.5, wall: '#d9d2bd', top: '#b9c7bd' }), -74.6, 0, 29.4, .33); add(g); }
  add(box(9.4, 3, 10.6, mat('#c9bda9', { pattern: 'plaster', scale: 4 }), -32.6, 1.5, 47.4), box(10, .16, 11.2, mat('#7b6f69', { pattern: 'concrete', scale: 3 }), -32.6, 3.05, 47.4), house(-45, -28.4, 54.4, 81, { h: 5, rise: 1.8, ridge: 'z', top: '#cfd0c0' }), house(-49, 7, 82.6, 91.6, { h: 4, rise: 1.2, top: '#c3cbc4' }), flat(-27.2, -23, 37, 53, conc, .0));
  /* 辦公廳舍周圍：北側長屋、南側庫房、白色遮棚與車道 */
  const T = '#6a6668', pale = mat('#dfe2dc', { rough: .6 }); if (office) add(at(officeShell().g, OFFICE[0], 0, OFFICE[1]));
  add(house(85.5, 96.1, -12, 12, { h: 3.8, rise: 2.4, ridge: 'z', wall: '#d9d3c0', top: T, tile: 'rooftile', type: 'hip' }), box(1.6, .1, 23, pale, 96.6, 3.3, 0), house(90, 98, 48, 54, { h: 2.8, rise: .9, top: T, tile: 'rooftile' }), house(104, 115, 46.9, 53, { h: 2.9, rise: .7, wall: '#8a4b3c', top: '#d9dcd6' }), house(88, 110.6, 58.4, 65, { h: 3.8, rise: 1.1, top: '#8fa79c' }), house(88, 110.6, 65, 71.6, { h: 3.6, rise: 1, top: '#d6d2ca' }), house(18.8, 37.4, 69.6, 80.4, { h: 3.6, top: '#bfd0c8' }), house(57, 85, 71.4, 80.4, { h: 3.6, top: '#c9d2cc' }));
  add(box(3, .1, 13.6, pale, 58, 3.2, 64.4)); for (const z of [58.5, 62, 65.5, 69.5]) for (const x of [56.7, 59.3]) add(box(.12, 3.1, .12, pale, x, 1.6, z));
  add(plaza([[19, -20], [31, -20], [31, -6], [39, -6], [43.4, -1], [42, 3.4], [33, 1.2], [26, 3.6], [21.6, 8.4], [19, 13]], asphalt, -.008), plaza([[19, 14], [24.8, 12], [25.4, 27], [22.6, 28], [19, 34]], asphalt, -.009), ribbon([[38, -15.4], [58, -15.6], [80, -15.4], [98, -12], [112, -7], [128, -3.4], [150, -3.2], [159, -8], [160.5, -18]], 3, gravel, -.008), ribbon([[160, -12], [168, -5], [176, 0], [180, 12], [181.5, 40], [181, 70], [180, 98]], 3.4, conc, -.01), flat(129.5, 130.7, 45, 96, white, -.01), flat(177, 179.4, 9, 36, conc, .0));
  /* 大門 */
  add(box(.7, 3.4, .7, mat('#aba69c', { pattern: 'plaster', scale: 3 }), 14.2, 1.7, -13), box(.7, 3.4, .7, mat('#aba69c', { pattern: 'plaster', scale: 3 }), 27, 1.7, -13));

  /* ---------- 歷史公園：步道、樹籬、圓球灌木 ---------- */
  add(flat(-23, 13.4, 36.8, 51.6, mat('#86a058', { pattern: 'grass', scale: 3 }), -.03), flat(-2.6, -.8, 37, 50.6, red, .0), flat(-11, 5.4, 43.4, 45, red, .005), flat(-11.1, -9.9, 39.2, 50, red, .0));
  add(hedge(-11.6, -2.8, 36.4, 37.3), hedge(-.4, 8, 36.4, 37.3), hedge(-20, -.6, 50.5, 51.5), hedge(.2, 10, 50.4, 51.4)); const hd = box(6, .95, .9, mat('#3f6b33', { pattern: 'grass', scale: 1.1 }), 10.6, .47, 38, -.45); add(hd);
  const ball = [[-7, 41.5, 1.35], [-4.3, 41.3, 1.35], [-7, 45.9, 1.25], [-5, 46.1, 1.25], [-19.5, 38.4, 1.1], [2, 48.6, 1]]; add(instanced(new THREE.IcosahedronGeometry(.62, 2), mat('#3b6a30', { rough: .95, flat: true }), ball.map(([x, z, s]) => ({ x, y: .72 * s, z, s }))), instanced(new THREE.CylinderGeometry(.07, .09, .5, 7), M.darkwood, ball.map(([x, z]) => ({ x, y: .2, z }))));
  const cy = [[-15.6, 47.2, 1.25], [-12.4, 46.6, 1.15]]; for (let i = 0; i < 8; i++) cy.push([-21.3 - (i % 2) * .7, 38.6 + i * 1.55, 1.35 + (i % 3) * .15]); const cg = new THREE.LatheGeometry([[.05, -1.7], [.62, -1.62], [.92, -1.2], [1, -.6], [.9, .1], [.68, .8], [.38, 1.4], [.02, 1.8]].map(p => new THREE.Vector2(...p)), 14), cp = cg.attributes.position; for (let i = 0; i < cp.count; i++) { const k = 1 + Math.sin(cp.getX(i) * 13 + cp.getY(i) * 7.3) * Math.sin(cp.getZ(i) * 11 + cp.getY(i) * 5.1) * .16; cp.setXYZ(i, cp.getX(i) * k, cp.getY(i) + (k - 1) * .5, cp.getZ(i) * k); } add(instanced(cg, mat('#35613a', { pattern: 'grass', scale: 1, rough: .95, flat: true }), cy.map(([x, z, s]) => ({ x, y: 1.95 * s, z, s, ry: x + z }))), instanced(new THREE.CylinderGeometry(.09, .12, .6, 6), M.darkwood, cy.map(([x, z]) => ({ x, y: .25, z }))));
  const q = rng(17), rock = []; const pile = (a, b, n, h) => { for (let i = 0; i < n; i++) { const t = q(); rock.push({ x: a[0] + (b[0] - a[0]) * t + (q() - .5) * .7, y: .12 + q() * h, z: a[1] + (b[1] - a[1]) * t + (q() - .5) * .7, s: .7 + q() * .9, ry: q() * 6, rx: q() * 3, c: ['#87817a', '#6e6a64', '#9b958a'][(q() * 3) | 0] }); } }; pile([-15, 39.4], [-11.6, 43], 70, .75); pile([-16.2, 47.6], [-14.4, 49.6], 26, .5); pile([9, 40.6], [9.4, 49.4], 130, 1); add(instanced(new THREE.IcosahedronGeometry(.25, 0), mat('#ffffff', { flat: true, rough: .95 }), rock));
  add(shrubs([[10.4, 41.5, 1.6], [10.8, 43.2, 1.5], [10.6, 45, 1.7], [10.9, 46.8, 1.5], [10.5, 48.6, 1.6]], '#8a8a35'), shrubs([[12.6, 43.5, 1], [12.7, 45, 1], [12.6, 46.4, 1]], '#a8553d'));

  /* ---------- 樹 ---------- */
  const near = canopies([[-32.6, 30.4, 3.6, 6.5], [-24, 18.2, 1.9, 4.4], [-19.6, 34.2, 1.6, 5]]);
  const big = [[-156.5, -8, 13.5, 14], [-98.5, 41, 9.5, 12], [-104.5, 38, 5.5, 10], [-94, 47, 6, 10], [-87.4, 31.5, 4, 8], [-77, 9.5, 4.6, 9], [-75.6, 18.6, 5.4, 9.5], [-76.6, -4.8, 3.2, 7.5], [-57.5, 38.2, 6.5, 8], [-38.6, 2.4, 5.2, 8.5], [-37.6, -7.6, 5, 9], [-27.6, -7.6, 4.8, 8.5], [-18, .6, 5, 8.5], [-43.4, 42.4, 3.6, 5.6], [-43.8, 50.6, 3.8, 5.6], [1.4, 74, 4.4, 8], [28, 7.4, 4.6, 7.5], [35.5, 6.4, 4.6, 7], [42.4, 9.2, 3, 5.2], [47, -9, 3.6, 6.5], [77, -11, 5, 8], [80.6, -4.4, 4.2, 7], [84, 6, 3.8, 6.5], [94.2, 15, 5, 9.5], [104, 8.6, 4.6, 8], [95.4, 38, 3.2, 6.5], [113, 19.4, 6.4, 11.5], [111.6, 31, 3.4, 7], [24, 32.4, 3.8, 7], [24, 51.8, 2.6, 5], [108, -3, 4.8, 8], [113, 5.4, 4, 7], [103, 1.4, 4, 7], [128, -19, 5, 8], [141, -18, 4.4, 7], [168, -15, 6.6, 10], [183, -9, 6.4, 10], [188, 5, 5.4, 9], [189, 21, 4.4, 8], [63, 87, 6, 9], [73.5, 89, 6, 9], [84.6, 86.6, 7, 10], [96, 84.6, 7, 10], [107, 82, 5.4, 8.5], [135, 60, 5, 8], [139, 85, 7, 10], [151, 80, 7, 10], [158, 67, 8, 11], [171.5, 64, 8.4, 11], [185, 68, 7, 10], [175.5, 82, 8, 10.5], [191, 82, 7, 10], [163, 91, 6.4, 9]]; if (wide) big.push([-258, 44, 8], [-247, 60, 7], [-262, 74, 7], [-258, 98, 7], [-232, 104, 6], [-172, 62, 6], [-186, 88, 7], [-208, 94, 7], [-92, 100, 8], [-125, 92, 6], [-70, 104, 7]);
  const st = []; const r = rng(8); for (let i = 0; i < (mobile ? 22 : 44); i++) { const x = -250 + i * (mobile ? 13 : 6.7); if (Math.abs(x - 20) > 9 && Math.abs(x + 156) > 13) st.push([x + r() * 2, -20.6 + r(), 1 + r() * .35]); } if (wide) for (let i = 0; i < (mobile ? 14 : 34); i++) st.push([-270 + r() * 330, 108 + r() * 40, 1.6 + r() * .7]); const pm = []; for (let i = 0; i < (mobile ? 14 : 27); i++) pm.push([-245 + i * (mobile ? 18 : 9.6), -37, .85 + r() * .15]);
  if (stack) add(stackBase());
  const veg = group(canopies(big), trees(st), palms([...pm, [-228, 16.6, .5]])), hg = hedge(-230, -42, -15.4, -14.2, 1.3); veg.userData.dyn = near.userData.dyn = true; add(veg, near, hg); return { veg, near };
}

/** 大煙囪基座：現況 9 公尺，頂上長了樹。plaza=false 時只做地面（辦公廳舍場景另有可復原的煙囪） */
export function stackBase({ tower = true } = {}) {
  const g = at(group(), STACK[0], 0, STACK[1]), brick = mat('#8d5a4a', { pattern: 'brick', scale: 1.6 }), wall = mat('#7a675a', { pattern: 'soil', scale: 3 }), dk = mat('#3a2c25', { rough: .9 }), gn = mat('#3f6b33', { pattern: 'grass', scale: 1.1 });
  const pl = new THREE.Mesh(new THREE.CircleGeometry(10.6, 40).rotateX(-Math.PI / 2), brick); pl.position.y = .02; pl.receiveShadow = true; g.add(pl);
  for (const [a, n] of [[2.45, 9], [-.75, 9]]) for (let i = 0; i < n; i++) { const t = a + i * .16; g.add(box(1.75, 1, .9, gn, Math.cos(t) * 10.9, .5, Math.sin(t) * 10.9, -t + Math.PI / 2)); }
  g.add(at(group(box(1.9, .5, 1.3, mat('#8d8880', { pattern: 'granite' }), 0, .25, 0), box(1.7, .06, 1.1, M.black, 0, .53, 0)), 5.6, 0, 6.4, -.5));
  if (tower) { const P = []; for (let i = 0; i <= 9; i++) P.push(new THREE.Vector2(3.05 - i * .035 + (i ? 0 : .2), i)); const o = new THREE.Mesh(new THREE.LatheGeometry(P, 40), wall); o.castShadow = o.receiveShadow = true; g.add(o, cyl(2.75, 2.75, .1, mat('#5b4a3a', { pattern: 'soil' }), 0, 8.8, 0, 32)); g.add(box(1.7, 5.4, 1.5, wall, 0, 2.7, 3), box(.95, 3, .3, dk, 0, 1.5, 3.68)); const c = canopies([[0, 0, 2.2, 3.4]], 4); c.position.y = 8.4; g.add(c); }
  return g;
}

/** 空照疊圖：國土測繪中心正射影像，轉到場景方位。需要網路 */
export function orthoLayer(app, { x0 = -262, x1 = 45, z0 = -30, z1 = 98, y = .2, zoom, onLoad } = {}) {
  const g = group(); g.userData.dyn = true; g.rotation.y = HEAD; g.position.y = y; const Z = zoom || (app.engine.mobile ? 18 : 19), n = 2 ** Z * 256, la = ORIGIN.lat * Math.PI / 180, px = (ORIGIN.lon + 180) / 360 * n, py = (1 - Math.log(Math.tan(la) + 1 / Math.cos(la)) / Math.PI) / 2 * n, m = 156543.03392 * Math.cos(la) / 2 ** Z, S = 256 * m, C = Math.cos(HEAD), N = Math.sin(HEAD), ld = new THREE.TextureLoader(); ld.setCrossOrigin('anonymous'); let bad = 0;
  const pts = [[x0, z0], [x1, z0], [x0, z1], [x1, z1]].map(([x, z]) => [x * C - z * N, x * N + z * C]), E = pts.map(p => p[0]), Q = pts.map(p => p[1]);
  for (let tx = Math.floor((px + Math.min(...E) / m) / 256); tx <= (px + Math.max(...E) / m) / 256; tx++) for (let ty = Math.floor((py + Math.min(...Q) / m) / 256); ty <= (py + Math.max(...Q) / m) / 256; ty++) {
    const e = ((tx + .5) * 256 - px) * m, s = ((ty + .5) * 256 - py) * m, X = e * C + s * N, W = -e * N + s * C; if (X < x0 - S * .7 || X > x1 + S * .7 || W < z0 - S * .7 || W > z1 + S * .7) continue;
    const q = place(new THREE.Mesh(new THREE.PlaneGeometry(S, S), new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false, transparent: true, opacity: 0 })), e, 0, s, -Math.PI / 2); g.add(q);
    ld.load(`https://wmts.nlsc.gov.tw/wmts/PHOTO2/default/GoogleMapsCompatible/${Z}/${ty}/${tx}`, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; q.material.map = t; q.material.opacity = 1; q.material.transparent = false; q.material.needsUpdate = true; onLoad?.(true); }, undefined, () => { q.visible = false; onLoad?.(false); if (!bad++ && !onLoad) app.toast('<b>空照影像載入失敗</b>需要網路才能對照'); });
  } return g;
}
/** 立地說明牌 */
export const board = (t, x, z, ry, w = 1.5) => at(group(at(sign(t, w, w * .24, { bg: '#6b1f2c', fg: '#fff4dc', font: KAI }), 0, .72, .03), box(w + .06, w * .24 + .06, .04, M.iron, 0, .72, 0), box(.05, .7, .05, M.iron, -w * .35, .35, -.03), box(.05, .7, .05, M.iron, w * .35, .35, -.03)), x, 0, z, ry);
