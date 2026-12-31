// 五分車展示區的軌道、車輛、農機具與試駕環線。火車場景與園區全景共用，位置見 data/campus.js
import { THREE, box, mat, instanced, track, fuse, bake, rng, at, group } from '../core/kit.js';
import { steamLoco } from './loco-steam.js';
import { hitachiLoco } from './loco-hitachi.js';
import { xizhouLoco } from './loco-xizhou.js';
import { diemaLoco } from './loco-diema.js';
import { TRACKS, CARS, TOOLS, LOOP } from '../data/campus.js';
import { ribbon, curveOf, board } from './campus-site.js';
import { KIND, stamp, tool, numberPlates, openHood } from './rolling.js';
/** 車頭與車廂的零件合批：輪子、連動桿各自保留可動，其他併成少數網格 */
export const slim = o => { o.traverse(c => { if (c !== o && c.userData.dyn && !c.isInstancedMesh && c.children.length) { fuse(c); bake(c); } }); fuse(o); bake(o); return o; };
export const LOCO = {
  steam: { n: '蒸汽 352 號', f: steamLoco, kmh: 20 }, xizhou: { n: '溪州牌 933', f: xizhouLoco, kmh: 33.5 },
  hitachi: { n: '日立牌 802', f: hitachiLoco, kmh: 33.5 }, diema: { n: '德馬牌 113', f: diemaLoco, kmh: 40 }
};
export const CUR = Object.fromEntries(Object.entries(TRACKS).map(([k, p]) => [k, curveOf(p)]));
/** 軌道上最靠近 (x,z) 的位置；車頭朝北，也就是畫面右上方 */
const seat = (no, x, z) => { const c = CUR[no]; let b = 0, d = 1e9; for (let i = 0; i <= 400; i++) { const p = c.getPoint(i / 400), q = (p.x - x) ** 2 + (p.z - z) ** 2; if (q < d) { d = q; b = i / 400; } } const p = c.getPoint(b), t = c.getTangent(b); return { x: p.x, z: p.z, ry: Math.atan2(-t.x, -t.z) }; };
export const SEATS = CARS.map(([zone, k, x, z, say, o = {}]) => { const p = seat(zone, x, z); return { zone, k, say, ...o, ...p, ry: p.ry + (o.flip ? Math.PI : 0) }; });
/** 編號牌、打開的引擎蓋等只屬於某一輛車的零件 */
export const extras = list => group(numberPlates(list), list.filter(c => c.open).map(openHood));
export const SLOT = Object.fromEntries(SEATS.filter(c => LOCO[c.k]).map(c => [c.k, c]));
export const KNAME = { yellow: '黃色棚車', caboose: '黃色守車', peach: '粉橘守車', greentank: '綠色罐車', btank: '黑色罐車', ltank: '黑色長罐車', boxtank: '黑色水箱車', low: '黑色矮邊車', navy: '深藍矮邊車', high: '黑色高邊車', frame: '橘框工作車', crew: '橘框工作車（有屋頂）', cane: '開放車廂', loco: '內燃機車', flat: '平車', plain: '平車', blue: '深藍客車', mural: '彩繪客車', green: '淺綠客車', sky: '淺藍軌道車', slat: '土黃柵欄車', long: '長車廂' };
/** 第 4 區南段與第 5 區北段的水泥軌道座，兩側漆紅邊；長度依照片估計 */
const plinth = (add, no, a, b) => { const c = CUR[no], pts = []; for (let i = 0; i <= 14; i++) { const p = c.getPointAt(a + i / 14 * (b - a)); pts.push([p.x, p.z]); } add(ribbon(pts, 2.3, mat('#77736c', { pattern: 'plaster', rough: .9 }), .165)); for (const s of [-1, 1]) add(ribbon(pts, .12, mat('#a8443f', { rough: .8 }), .175, { off: s * 1.15 })); for (const u of [a, b]) { const e = c.getPointAt(u), t = c.getTangentAt(u); add(at(box(2.42, .17, .06, mat('#8d8980', { rough: .9 })), e.x, .085, e.z, Math.atan2(t.x, t.z))); } };
/** 建立展示區。onCar、onLoco、onTool 用來加上點擊行為。回傳試駕環線的曲線 */
export function buildYard(add, { mobile = false, onCar, onLoco, onTool } = {}) {
    /* ---------- 展示軌道與車輛 ---------- */
    const bal = [], r = rng(11), stone = (c, n, w = 1.9) => { for (let i = 0; i < n; i++) { const u = r(), p = c.getPointAt(u), t = c.getTangentAt(u), k = (r() - .5) * w; bal.push({ x: p.x + t.z * k, y: .03, z: p.z - t.x * k, s: .5 + r(), ry: r() * 6, c: ['#8d857a', '#a29a8d', '#776f66'][r() * 3 | 0] }); } }, bed = mat('#a0978a', { pattern: 'gravel', scale: 1.6 });
    for (const k in CUR) { const L = CUR[k].getLength(); add(track(CUR[k], L), ribbon(CUR[k], 2.1, bed, .02)); stone(CUR[k], Math.round(L * (mobile ? 4 : 9))); }
    const byKind = {}; for (const c of SEATS) if (!LOCO[c.k]) (byKind[c.k] ||= []).push(c); for (const k in byKind) { const g = stamp(KIND[k](), byKind[k]); add(g); onCar?.(g, byKind[k], KNAME[k]); } add(extras(SEATS)); plinth(add, 4, .3, 1); plinth(add, 5, 0, .5);
    for (const k in LOCO) { const o = LOCO[k].f(), c = SLOT[k]; let inn; o.traverse(p => { if (p !== o) p.userData.dyn = !!p.userData.keep; if (p.isLOD) inn = p.levels[0].object; }); if (inn) { fuse(inn); bake(inn); } fuse(o); bake(o); at(o, c.x, 0, c.z, c.ry); add(o); onLoco?.(o, k); }

    /* ---------- 農機具 ---------- */
    const tg = group(), hit = []; for (const [, k, x, z, deg, c, s = 1] of TOOLS) { const o = at(tool(k, c), x, 0, z, deg * Math.PI / 180); o.scale.setScalar(s); tg.add(o); hit.push({ x, y: 1.2 * s, z, sx: 2.2 * s, sy: 2.4 * s, sz: (k === 'boom' ? 11 : 4) * s, ry: deg * Math.PI / 180 }); } fuse(tg); add(tg);
    const hm = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false }), hb = instanced(new THREE.BoxGeometry(1, 1, 1), hm, hit, false); hb.receiveShadow = false; hb.computeBoundingSphere(); add(hb); onTool?.(hb);

    const curve = curveOf(LOOP, true); curve.arcLengthDivisions = 800; const LEN = curve.getLength(); add(track(curve, LEN), ribbon(curve, 2.1, bed, .015)); stone(curve, mobile ? 500 : 1500, 2.3); add(instanced(new THREE.IcosahedronGeometry(.11, 0), mat('#fff', { flat: true }), bal, false), board('試駕環線（教學設置，現場沒有）', -141.6, 55, -.75, 2.6));
  return { curve, LEN, bed };
}
