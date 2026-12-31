// 阿緱糖廠辦公廳舍的建築外觀：五棟房舍、門廊、迴廊、荷花池。辦公廳舍、園區全景、文物館、火車場景共用
// 五棟房舍依調查研究計畫的測繪圖，見 office-b1.js、office-b2.js、office-b34.js、office-b5.js；庭園與附屬物依 Google 地圖 360 照片（中庭、五號棟旁、東側廊道三處）與園區空拍照
// 座標以建築群中心為原點；放進園區時平移 OFFICE（見 data/campus.js）
import { building1 } from './office-b1.js';
import { building2 } from './office-b2.js';
import { building34 } from './office-b34.js';
import { building5 } from './office-b5.js';
import { THREE, leafBall, cone, box, cyl, plane, group, at, mat, M, sign, roof, gableWall, rod, palms, shrubs, instanced, rng, KAI } from '../core/kit.js';
export const T = { base: () => mat('#a9a59b', { pattern: 'terrazzo', scale: .8 }), tile: () => mat('#a98a63', { pattern: 'scratch', scale: .9 }), tileG: () => mat('#93a98c', { pattern: 'scratch', scale: .9 }), plaster: () => mat('#ece7da', { pattern: 'plaster', scale: 3 }), roof: () => mat('#625f5a', { pattern: 'rooftile', scale: 2 }) };
/** 露天迴廊：依平面圖。長廊到五號棟西門為止，往二號棟要從南側繞過去。木柱、Y 字撐木、混凝土柱腳與排水溝依 360 照片 */
function corridors(O) {
  const W = { r: { p: [], b: [], y: [] }, t: { p: [], b: [], y: [] } }, F = [], cr = T.roof(), cc = mat('#c4c1b8', { pattern: 'plaster', scale: 3 }), side = mat('#5f5d56', { pattern: 'concrete', scale: 3 }), pale = mat('#e3e6e2', { pattern: 'corrugated', scale: 2.4, rough: .55 }), wood = { r: mat('#54291f', { pattern: 'wood', scale: 1 }), t: mat('#9a7048', { pattern: 'wood', scale: 1 }) };
  const corr = (x0, z0, x1, z1, { w = 0, k = 'r', e0 = 0, e1 = 0 } = {}) => {
    const h = Math.abs(x1 - x0) > .1, L = h ? x1 - x0 : z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, g = at(group(), cx, 0, cz, h ? 0 : -Math.PI / 2), q = W[k], m = wood[k]; g.add(plane(L, 2.5, cc, 0, .43, 0), box(L, .44, 2.62, side, 0, .2, 0)); for (const s of [-1, 1]) g.add(box(L, .1, .1, M.concrete, 0, .05, s * 2.02), box(L, .02, .6, side, 0, .02, s * 1.65));
    const rf = at(roof('gable', L + e0 + e1, 2.5, .66, w ? pale : cr, { over: .4, thick: .05 }), (e1 - e0) / 2, 3.12, 0); g.add(rf, box(L, .16, .13, m, 0, 3.12, 1.1), box(L, .16, .13, m, 0, 3.12, -1.1), box(L, .16, .12, m, 0, 3.66, 0)); O.add(g);
    const n = Math.max(2, Math.round(L / 2.9) + 1), P = (l, u, s, y, o = {}) => l.push({ x: h ? cx + u : cx + s, y, z: h ? cz + s : cz + u, ry: h ? 0 : Math.PI / 2, ...o }); for (let i = 0; i < n; i++) { const u = -L / 2 + .35 + (L - .7) * i / (n - 1); P(q.b, u, 0, 3.06); for (const s of [-1.05, 1.05]) { P(q.p, u, s, 1.8); P(F, u, s, .52); for (const d of [-1, 1]) P(q.y, u + d * .3, s, 2.78, { rz: (h ? -1 : 1) * d * .78 }); } }
  };
  corr(-45, -4.95, -45, 12.6); corr(-15.35, -4.95, -15.35, 12.7); corr(-13.9, -6.3, -4.4, -6.3); corr(-45, 22.6, -45, 25.6); corr(-14.05, 14.1, 1.4, 14.1); corr(-3, 10.2, 14.15, 10.2, { e1: 1.2 }); corr(15.45, -4.95, 15.45, 15.4); O.add(box(3, .42, 1.6, side, -1.4, .22, 12.2), plane(3, 1.7, cc, -1.4, .435, 12.2));
  corr(16.75, 14.1, 29, 14.1); corr(29, 14.1, 76.4, 14.1, { w: 1, k: 't' }); corr(47.75, -4.95, 47.75, 12.8, { w: 1, k: 't' }); corr(75.1, -4.95, 75.1, 12.8, { k: 't' });
  for (const k in W) O.add(instanced(new THREE.BoxGeometry(.16, 2.75, .16), wood[k], W[k].p), instanced(new THREE.BoxGeometry(.1, .13, 2.5), wood[k], W[k].b, false), instanced(new THREE.BoxGeometry(.07, .84, .07), wood[k], W[k].y, false)); O.add(instanced(new THREE.CylinderGeometry(.16, .26, .24, 4, 1).rotateY(Math.PI / 4), M.concrete, F, false)); return pale;
}
/** 一號棟廊頂後加的金屬板，以及兩側廊邊的盆栽 */
function verandas(O, pale) {
  /* 測繪時一號棟廊道是混凝土平屋頂，空照可見後來加蓋了白色金屬板 */
  O.add(box(62.4, .1, 1.95, pale, -45, 4.6, -5.72)); const pot = [], leaf = [], r = rng(41);
  /* 廊邊的盆栽 */
  const bowl = (x, z) => { pot.push({ x, y: .6, z }); leaf.push({ x, y: 1.1, z, s: .34 + r() * .14, ry: r() * 6, c: ['#4a7a40', '#5d8a45', '#8a4f45'][r() * 3 | 0] }); }; for (let i = 0; i < 17; i++) { if (i % 3) bowl(-69 + i * 3.23, 13.5); if (i % 2) bowl(-73.9 + i * 3.4, -5.75); }
  O.add(instanced(new THREE.CylinderGeometry(.25, .15, .34, 14), mat('#dfe6e2', { rough: .4 }), pot, false), instanced(leafBall(.18, 1), mat('#ffffff', { rough: .95, pattern: 'leaf' }), leaf, false));
}
/** 西側：一號棟的金屬披檐與車棚、警衛室、兩間小屋、水塔。位置依 Google 空拍圖與園區空拍照 */
function westYard(O, pale) {
  const st = mat('#e8eae7', { rough: .5 }), blue = mat('#cfdde2', { pattern: 'plaster', scale: 3 }), wh = T.plaster();
  /* 一號棟西側：披檐在前、車棚在外，四根鋼柱 */
  const slope = (w, d, x, y, z, k) => { const p = box(w, .1, d, pale, x, y, z); p.rotation.z = k; return p; };
  O.add(slope(3, 12.6, -78, 4.28, -10.6, .14), box(.12, .8, 11.6, st, -78.9, 3.6, -10.6), slope(4, 11.8, -80.8, 3.3, -10.8, .05), box(.1, .34, 11.8, st, -82.75, 3.12, -10.8), plane(5.4, 12.4, mat('#9b988f', { pattern: 'concrete', scale: 3 }), -80.4, .05, -10.8));
  for (const z of [-16.3, -12.6, -8.9, -5.2]) O.add(cyl(.06, .06, 3.1, st, -82.4, 1.6, z, 10), rod([-82.4, 2.7, z], [-81.6, 3.2, z], .035, st, 6));
  /* 四號棟西側後加的披檐，測繪圖沒有，依空照保留 */
  O.add(slope(2, 7.4, -71.75, 3.95, 18.7, .13)); for (const z of [15.4, 18.7, 22]) O.add(cyl(.05, .05, 3.7, st, -72.6, 1.9, z, 8));
  /* 警衛室：淺藍白牆、雙坡白屋頂、三面開窗 */
  const gd = at(group(box(6.4, .16, 6, M.concrete, 0, .08, 0), box(5.4, 2.7, 4.8, blue, 0, 1.45, 0), at(roof('gable', 5.4, 4.8, 1.05, pale, { over: .75 }), 0, 2.8, 0), gableWall(4.8, .8, blue, 2.6, 2.8, 0), gableWall(4.8, .8, blue, -2.6, 2.8, 0)), -67.6, 0, -40.8); const gl = mat('#5f7f86', { rough: .15, metal: .3 }), win = (w, x, z, r) => at(group(box(w + .14, 1.24, .05, M.white, 0, 0, 0), box(w, 1.1, .07, gl, 0, 0, 0), box(.05, 1.1, .1, M.white, 0, 0, 0)), x, 1.75, z, r);
  gd.add(win(1.7, -1.3, 2.42, 0), win(1.7, 1.3, 2.42, 0), win(1.7, -1.3, -2.42, 0), win(3.2, -2.72, -.4, Math.PI / 2), box(.06, 2.05, .9, M.white, 2.72, 1.15, 1.2)); O.add(gd);
  O.add(box(.36, 1.05, .36, M.red, -71.8, .55, -40.6), box(7.6, .1, .08, M.white, -75.7, 1, -40.6)); for (let i = 0; i < 4; i++) O.add(box(.9, .11, .09, M.red, -73 - i * 1.8, 1, -40.6));
  /* 中庭西端：藍頂小屋與白色鐵皮屋 */
  const hut = (x, z, w, d, h, c, t) => { const g = at(group(box(w, h, d, c, 0, h / 2, 0), at(roof('gable', w, d, .55, t, { over: .3 }), 0, h, 0), gableWall(d, .5, c, w / 2 - .1, h, 0), gableWall(d, .5, c, -w / 2 + .1, h, 0), box(.06, 1.9, .85, mat('#8fa6ad'), -w / 2 - .02, .97, d * .18), box(.06, .8, 1, gl, -w / 2 - .02, 1.6, -d * .22)), x, 0, z); O.add(g); }; hut(-77.6, -2, 4, 3.4, 2.5, wh, mat('#8fc3cf', { pattern: 'corrugated', scale: 1.6, rough: .5 })); hut(-77.2, 13, 4.2, 4.6, 2.8, st, mat('#cfe0dc', { pattern: 'corrugated', scale: 1.6, rough: .5 }));
  /* 水塔：四腳鋼架、不鏽鋼水桶、爬梯 */
  const w = at(group(), -76.8, 0, 18.6), leg = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; leg.forEach(([a, b], i) => { const [c, d] = leg[(i + 1) % 4]; w.add(rod([a * 1.15, 0, b * 1.15], [a * .85, 6.4, b * .85], .07, st, 6)); for (let k = 0; k < 3; k++) { const y = k * 2.1 + .2, y2 = y + 2; w.add(rod([a * 1.1, y2, b * 1.1], [c * 1.1, y2, d * 1.1], .04, st, 6), rod([a * 1.1, y, b * 1.1], [c * 1.05, y2, d * 1.05], .03, st, 5)); } }); w.add(box(2.3, .12, 2.3, M.steel, 0, 6.5, 0), cyl(.85, .85, 1.9, M.stainless, 0, 7.5, 0, 20), cone(.87, .35, M.stainless, 0, 8.62, 0, 20)); for (const s of [-.2, .2]) w.add(rod([-1.3, .1, s], [-1.1, 6.6, s], .025, M.steel, 5)); for (let i = 0; i < 16; i++) w.add(box(.03, .03, .4, M.steel, -1.29 + i * .012, .4 + i * .4, 0)); O.add(w, cyl(1.1, 1.1, 1.5, mat('#b9b4a6', { pattern: 'concrete', scale: 2 }), -76, .75, 25, 24), cyl(1.18, 1.18, .1, M.concrete, -76, 1.55, 25, 24));
}
/** 庭園：中庭成排小樹、龍柏、棕櫚、圍籬與黃花。棵數與間距為示意 */
function gardens(O) {
  const r = rng(77), S = [], D = ['#3f6b38', '#4a7a40', '#35602f'], yard = (x0, x1, z0, z1, nx, nz, s) => { for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) if (r() > .1) { const k = s * (.75 + r() * .5); S.push({ x: x0 + (x1 - x0) * (i + .5) / nx + r() - .5, y: k * 1.15, z: z0 + (z1 - z0) * (j + .5) / nz + r() * .8 - .4, s: k, ry: r() * 6, c: D[r() * 3 | 0] }); } };
  yard(-73, -47.5, -2.4, 11, 5, 3, .72); yard(-42.5, -17, -2.4, 11, 5, 3, .72); yard(17.5, 45, -2.4, 11, 6, 3, .85); yard(50, 73, -2.4, 11, 5, 3, .85); yard(-71, -47, 29, 37, 5, 2, .6); yard(-42, -17, 29, 37, 5, 2, .6); O.add(instanced(leafBall(.12, 3), mat('#ffffff', { rough: .95, pattern: 'leaf' }), S), instanced(new THREE.CylinderGeometry(.06, .09, 1, 6), mat('#6a5444', { pattern: 'wood' }), S.map(p => ({ x: p.x, y: p.y * .4, z: p.z, s: 1, sy: p.y * .8 })), false));
  /* 圓環外側的龍柏與棕櫚 */
  const C = []; for (let i = 0; i < 22; i++) { const a = -.45 + i * .19; C.push({ x: -43.5 + Math.cos(a) * 19.4, y: 1.6, z: -31 + Math.sin(a) * 14.8, s: .95 + r() * .35, ry: r() * 6, c: D[r() * 3 | 0] }); } const cg = leafBall(.12); cg.scale(.85, 1.9, .85); O.add(instanced(cg, mat('#ffffff', { rough: .95, pattern: 'leaf' }), C.filter(p => p.z < -19 && !(Math.abs(p.x + 45) < 5 && p.z > -24))));
  O.add(palms(Array.from({ length: 9 }, (_, i) => { const a = 2.2 + i * .42; return [-43.5 + Math.cos(a) * 12, -31 + Math.sin(a) * 8.3, .5 + r() * .1]; }).concat([[-79.6, 6.2, .75]], Array.from({ length: 7 }, (_, i) => [36 + i * 5.2, -18.6, 1 + r() * .2]))));
  const hd = (x0, x1, z0, z1, h) => { const b = box(x1 - x0, h, z1 - z0, mat('#3f6b33', { pattern: 'leaf', scale: 1.4 }), (x0 + x1) / 2, h / 2, (z0 + z1) / 2); O.add(b); }; hd(-81.4, -80.5, 1, 32, .8); hd(-81.4, -80.5, -4.4, -1, .8); O.add(shrubs([[-78.6, 21.6, 1.5], [-77.6, 22.8, 1.7], [-78.8, 23.8, 1.4], [-77.4, 21.4, 1.3], [-79, 25, 1.3]], '#d9b62a'));
}
/** 建築群外觀。回傳 { g, b1, b2, b34, b5 }，屋頂（rf）可以掀開 */
export function officeShell() {
  const O = group();
    const b1 = at(building1(), -45, 0, -11.11), b2 = at(building2(), 45.42, 0, -9.94), b34 = at(building34(), -45, 0, 18.65), b5 = at(building5(), -.4, 0, -6.3); O.add(b1, b2, b34, b5); [b1, b2, b34, b5].forEach(b => b.rf.userData.dyn = true);
    /* 圓形車道：中央橢圓草地，依空照 */
    const oval = (a, b, c, d, m, y) => { const q = new THREE.RingGeometry(a, b, 56, 1); q.rotateX(-Math.PI / 2); const o = new THREE.Mesh(q, m); o.receiveShadow = true; o.scale.set(1, 1, c / d); o.position.set(-43.5, y, -31); O.add(o); }; oval(13, 17, 9.2, 13, mat('#8b8880', { pattern: 'soil', scale: 4 }), .02); oval(12.6, 13, 9.2, 13, M.white, .035);
    O.add(palms([[-46, -31.2, .95]]), shrubs(Array.from({ length: 26 }, (_, i) => [-43.5 + Math.cos(i / 26 * 6.283) * 11.6, -31 + Math.sin(i / 26 * 6.283) * 8, .75])));
    const pale = corridors(O);
    verandas(O, pale);
    O.add(box(41, .5, 5.6, M.concrete, 50.5, .2, -24.2), box(40.2, .06, 4.8, mat('#2f6670', { rough: .06, metal: .3 }), 50.5, .45, -24.2)); { const r = rng(6), L = [], F = []; for (let i = 0; i < 120; i++) L.push({ x: 31.4 + r() * 38, y: .5, z: -26.2 + r() * 4, s: .5 + r() * .8 }); for (let i = 0; i < 24; i++) F.push({ x: 32 + r() * 37, y: .72, z: -26 + r() * 3.6, s: .7 + r() * .5 }); const lp = new THREE.CircleGeometry(.42, 16, .2, 5.9); lp.rotateX(-Math.PI / 2); O.add(instanced(lp, mat('#4c8a45', { side: 1 }), L), instanced(new THREE.ConeGeometry(.17, .34, 7, 1, true).rotateX(Math.PI), mat('#eda3bd', { side: 1 }), F)); }
    O.add(at(group(box(1.3, 1.5, .3, mat('#8d8880', { pattern: 'granite' }), 0, 1.05, 0), box(1.7, .4, .8, M.concrete, 0, .2, 0), at(sign('屏東甘蔗育種場成立紀念\n民國五十六年', 1.15, 1.3, { vertical: true, bg: '#6f6a62', fg: '#f3e4b8', font: KAI }), 0, 1.05, -.17, Math.PI)), 27.5, 0, -25.8));
  westYard(O, pale); gardens(O);
  return { g: O, b1, b2, b34, b5 };
}
