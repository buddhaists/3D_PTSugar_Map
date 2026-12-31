// 車頭共用的造型工具：形狀、圓形零件、貼圖分格、儀表與操縱桿。四型車頭共用
import { THREE, box, cyl as cyl0, sph as ball, group, place, mat, M, rod as rod0, rng, clamp, canvasTex, fuse, bake, FONT } from '../core/kit.js';

export const HALF = Math.PI / 2, MAROON = '#6f2430', BROWN = '#77564a', TURQ = '#74b0a3', ORANGE = '#eda02a', EMBLEM = '#d5d7d3';

/* ---------- 形狀 ---------- */
export const poly = pts => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); return s; };
/** 圓角矩形；k 傳入 Shape 或 Path（開孔） */
export function rr(cx, cy, w, h, r, K = THREE.Path) { const s = new K(), a = cx - w / 2, b = cy - h / 2, c = a + w, d = b + h; s.moveTo(a + r, b); s.lineTo(c - r, b); s.quadraticCurveTo(c, b, c, b + r); s.lineTo(c, d - r); s.quadraticCurveTo(c, d, c - r, d); s.lineTo(a + r, d); s.quadraticCurveTo(a, d, a, d - r); s.lineTo(a, b + r); s.quadraticCurveTo(a, b, a + r, b); return s; }
export function plate(shape, holes, depth, m, x = 0, y = 0, z = 0, ry = 0) { shape.holes = holes; const o = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: LITE ? 3 : 7 }), m); o.castShadow = o.receiveShadow = true; return place(o, x, y, z, 0, ry); }
/** 側牆：形狀的橫軸是車長方向，x0 是靠車內或車外較小的 x */
export const side = (shape, holes, d, m, x0) => plate(shape, holes, d, m, x0 + d, 0, 0, -HALF);
export const xcyl = (r, w, m, x, y, z, seg = 18) => place(cyl(r, r, w, m, 0, 0, 0, seg), x, y, z, 0, 0, HALF);
export const zcyl = (r, w, m, x, y, z, seg = 18, r2 = r) => place(cyl(r, r2, w, m, 0, 0, 0, seg), x, y, z, HALF);
/** LITE：製作大量複製的簡化版時，降低圓形零件的面數，並省略螺栓 */
export let LITE = false; export const setLite = v => { LITE = v; }; const N = s => LITE ? Math.max(5, Math.round(s * .45)) : s;
export const cyl = (a, b, h, m, x = 0, y = 0, z = 0, s = 24) => cyl0(a, b, h, m, x, y, z, N(s)), rod = (a, b, r, m, s = 10) => rod0(a, b, r, m, N(s));
export const pipe = (p, r, m, s = 10) => group(p.slice(1).map((b, i) => rod(p[i], b, r, m, s)), LITE ? [] : p.slice(1, -1).map(q => ball(r * 1.05, m, ...q, Math.max(6, s))));
/** 小零件多，圓環依大小決定面數 */
export const torus = (R, r, m, x = 0, y = 0, z = 0, arc = 6.2832, seg = R < .035 ? 10 : R < .08 ? 20 : 34) => { const o = new THREE.Mesh(new THREE.TorusGeometry(R, r, LITE ? 4 : R < .02 ? 5 : 6, N(seg), arc), m); o.castShadow = o.receiveShadow = true; return place(o, x, y, z); };
export const sph = (r, m, x, y, z, seg = 14) => ball(r, m, x, y, z, N(seg));
export const bolt = (x, y, z, m, r = .014) => LITE ? group() : zcyl(r, .012, m, x, y, z, 6);

/* ---------- 貼圖：每輛車一張，R 記錄每一格的位置（名稱不能重複） ---------- */
export const AW = 2048, AH = 1024, R = {};
export function face(g, [x, y, w], { bg, fg, min, max, step, unit = '', title = '', minor = 5, red, num = 27, fmt = v => v }) {
  const c = w / 2; g.save(); g.translate(x + c, y + c); g.scale(w / 232, w / 232); g.fillStyle = '#141414'; g.beginPath(); g.arc(0, 0, 115, 0, 7); g.fill(); g.fillStyle = bg; g.beginPath(); g.arc(0, 0, 108, 0, 7); g.fill();
  const r = rng(w + x); for (let i = 0; i < 120; i++) { g.fillStyle = `rgba(70,45,20,${r() * .07})`; const a = r() * 6.3, q = 60 + r() * 45; g.beginPath(); g.arc(Math.cos(a) * q, Math.sin(a) * q, 2 + r() * 9, 0, 7); g.fill(); } // 錶面泛黃的斑點
  const A = v => Math.PI * (.75 + 1.5 * (v - min) / (max - min)); g.textAlign = 'center'; g.textBaseline = 'middle'; if (red) { g.strokeStyle = red[2] || '#d9a521'; g.lineWidth = 9; g.beginPath(); g.arc(0, 0, 97, A(red[0]), A(red[1])); g.stroke(); }
  g.strokeStyle = g.fillStyle = fg; const n = Math.round((max - min) / step) * minor; for (let i = 0; i <= n; i++) { const v = min + i * step / minor, a = A(v), big = i % minor === 0; g.lineWidth = big ? 4 : 1.8; g.beginPath(); g.moveTo(Math.cos(a) * 103, Math.sin(a) * 103); g.lineTo(Math.cos(a) * (big ? 86 : 94), Math.sin(a) * (big ? 86 : 94)); g.stroke(); if (big) { g.font = `600 ${num}px Arial`; g.fillText(fmt(v), Math.cos(a) * 66, Math.sin(a) * 66); } }
  g.font = `600 ${title.length > 6 ? 11 : 14}px Arial`; g.fillText(title, 0, -28); g.font = '600 19px Arial'; g.fillText(unit, 0, 60); g.restore();
}
/** 把平面的 UV 對到貼圖上的一格 */
export function uvTo(geo, k, box2) { const [x, y, w, h] = R[k], uv = geo.attributes.uv, p = geo.attributes.position; for (let i = 0; i < uv.count; i++) { const u = box2 ? (p.getX(i) - box2[0]) / box2[2] : uv.getX(i), v = box2 ? (p.getY(i) - box2[1]) / box2[3] : uv.getY(i); uv.setXY(i, (x + 1 + u * (w - 2)) / AW, 1 - (y + h - 1 - v * (h - 2)) / AH); } return geo; }
export const nm = o => { o.castShadow = false; o.receiveShadow = true; return o; };
export const decal = (A, k, w, h, x, y, z, ry = 0) => place(nm(new THREE.Mesh(uvTo(new THREE.PlaneGeometry(w, h), k), A)), x, y, z, 0, ry);
export const disc = (A, k, r, x = 0, y = 0, z = 0) => place(nm(new THREE.Mesh(uvTo(new THREE.CircleGeometry(r, 28), k), A)), x, y, z);
/** 沿外框剪出形狀的銘牌（飛翼、橢圓） */
export const cut = (A, k, pts, w, h, x, y, z, ry) => { const g = new THREE.ShapeGeometry(poly(pts.map(([a, b]) => [a * w / 2, b * h / 2]))); return place(nm(new THREE.Mesh(uvTo(g, k, [-w / 2, -h / 2, w, h]), A)), x, y, z, 0, ry); };
export const OVAL = Array.from({ length: 24 }, (_, i) => [Math.cos(i * Math.PI / 12) * .98, Math.sin(i * Math.PI / 12) * .97]), WING = [[-.95, .6], [-.25, .62], [0, .66], [.25, .62], [.95, .6], [.4, -.45], [.18, -.6], [0, -.65], [-.18, -.6], [-.4, -.45]];

let tread; export const treadMat = () => tread ||= (() => { const m = new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, g => { g.fillStyle = '#5d8a82'; g.fillRect(0, 0, 256, 256); const r = rng(8); for (let i = 0; i < 420; i++) { g.fillStyle = r() > .5 ? 'rgba(72,48,46,.22)' : 'rgba(110,180,168,.16)'; g.beginPath(); g.arc(r() * 256, r() * 256, 3 + r() * 13, 0, 7); g.fill(); } g.lineCap = 'round'; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const k = (x + y) % 2 ? 1 : -1; for (const [o, c] of [[2, 'rgba(20,35,33,.6)'], [0, '#86bdb2']]) { g.strokeStyle = c; g.lineWidth = 5; g.beginPath(); g.moveTo(x * 32 + 16 - 9, y * 32 + 16 - 9 * k + o); g.lineTo(x * 32 + 16 + 9, y * 32 + 16 + 9 * k + o); g.stroke(); } } }, { repeat: true }), roughness: .6, metalness: .1 }); m.userData = { scale: .36, shared: true }; return m; })();

/* ---------- 儀表與操縱桿 ---------- */
const needleGeo = (l, w) => { const g = new THREE.ShapeGeometry(poly([[-w, -l * .25], [w, -l * .25], [w * .35, l], [-w * .35, l]])); return g; };
export function gaugeOf(A, G, live, key, r, x, y, z, { min, max, v0 = min, light, tilt = 0, plateOf = true }) {
  const T = mat(TURQ, { rough: .55 }), o = place(group(), x, y, z, tilt); if (plateOf) o.add(box(r * 2.5, r * 2.5, .004, mat('#7ab8ab', { rough: .5 }), 0, 0, .002)); o.add(disc(A, key, r, 0, 0, .0055), place(torus(r * 1.02, r * .09, T, 0, 0, 0, 6.2832, 30), 0, 0, .006));
  const n = new THREE.Group(); n.userData.dyn = true; n.add(nm(new THREE.Mesh(needleGeo(r * .78, r * .05), mat(light ? '#f3efdd' : '#1d1a17', { rough: .5 })))); const hub = zcyl(r * .1, .003, M.black, 0, 0, .001, 12); hub.castShadow = false; n.add(hub); n.position.z = .0085; o.add(n); G.add(o);
  let cur = v0; const set = v => { cur = v; n.rotation.z = -Math.PI * (-.75 + 1.5 * clamp((v - min) / (max - min))); }; set(v0); live[key] = { set, get v() { return cur; } };
}
/** 球頭操縱桿：以底部為轉軸 */
export const ballLever = (h, m, r = .024) => { const o = group(rod([0, 0, 0], [0, h * .35, 0], .013, m, 8), rod([0, h * .35, 0], [.0, h, 0], .008, m, 8), sph(r, mat('#17131a', { rough: .15 }), 0, h + r * .6, 0, 18)); o.userData.dyn = true; return o; };

/* ---------- 各型車頭共用的繪圖與零件 ---------- */
/** 端梁警示條紋：左右對稱，由中央往下斜開 */
export function drawHazard(g, [x0, y0]) { g.fillStyle = ORANGE; g.fillRect(x0, y0, 1024, 360); g.fillStyle = '#17171a'; for (const s of [-1, 1]) { g.save(); g.beginPath(); g.rect(x0 + (s < 0 ? 0 : 512), y0, 512, 360); g.clip(); for (let i = -1; i < 9; i++) { const x = x0 + 512 + s * (i * 104 - 40); g.beginPath(); g.moveTo(x, y0); g.lineTo(x + s * 52, y0); g.lineTo(x + s * 262, y0 + 360); g.lineTo(x + s * 210, y0 + 360); g.fill(); } g.restore(); } }
export function drawNo(g, [nx, ny, nw, nh], no, bg = MAROON) { g.fillStyle = bg; g.fillRect(nx, ny, nw, nh); g.strokeStyle = EMBLEM; g.lineWidth = 12; g.strokeRect(nx + 6, ny + 6, nw - 12, nh - 12); g.fillStyle = '#eeeee8'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 112px Arial'; g.fillText([...no].join('\u200a'), nx + nw / 2, ny + nh / 2 + 6); for (const a of [20, nw - 20]) for (const b of [20, nh - 20]) { g.beginPath(); g.arc(nx + a, ny + b, 5, 0, 7); g.fill(); } }
/** 台糖飛翼 */
export function drawWing(g, [wx, wy, ww], bg = MAROON) { const wc = wx + ww / 2; g.fillStyle = EMBLEM; for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(wc + s * 30, wy + 30 + i * 22); g.lineTo(wc + s * (140 - i * 24), wy + 30 + i * 22); g.lineTo(wc + s * (126 - i * 24), wy + 46 + i * 22); g.lineTo(wc + s * 30, wy + 46 + i * 22); g.fill(); }
    g.beginPath(); g.arc(wc, wy + 75, 48, 0, 7); g.fill(); g.fillStyle = bg; g.beginPath(); g.arc(wc, wy + 75, 39, 0, 7); g.fill(); g.fillStyle = EMBLEM; g.font = `900 50px ${FONT}`; g.fillText('糖', wc, wy + 77); }
export function drawLens(g, [lx, ly, lw]) { g.fillStyle = '#e9eef0'; g.fillRect(lx, ly, lw, lw); for (let i = 0; i < 22; i++) { g.fillStyle = i % 2 ? '#c3ccd0' : '#fbfdfd'; g.fillRect(lx + i * 10, ly, 10, lw); } const gr = g.createRadialGradient(lx + 110, ly + 110, 5, lx + 110, ly + 110, 110); gr.addColorStop(0, 'rgba(255,250,225,.95)'); gr.addColorStop(.4, 'rgba(255,255,255,.1)'); gr.addColorStop(1, 'rgba(70,80,85,.6)'); g.fillStyle = gr; g.fillRect(lx, ly, lw, lw); }
/** 頭燈：d 是朝向（1 向前、-1 向後），m 可換成別種顏色的燈面 */
export function headlamp(g, A, H, key, x, y, z, r, d, m) { const K = M.black, c = new THREE.Mesh(new THREE.SphereGeometry(r, 22, 9, 0, 6.2832, 0, HALF), H); c.castShadow = true; c.scale.y = 1.05; g.add(place(c, x, y, z, -d * HALF), place(torus(r * .97, r * .09, K), x, y, z + d * .004)); const l = disc(A, key, r * .93, x, y, z + d * .012); if (m) l.material = m; if (d < 0) l.rotation.y = Math.PI; g.add(l);  }
/** 車頭百葉上的白色 V 字：每片葉片依 V 字的斜邊裁切。y0 是尖端高度、h0 是 V 字高度、e 越大彎得越明顯 */
export function louverV(g, zf, gw, { B, W, H }, y0 = 1.2, h0 = .86, e = 1.45) { const f = y => gw * Math.pow(clamp((y - y0) / h0), e); for (let i = 0; i < 14; i++) { const y = 1.145 + i * .07, h = .034, xo = k => Math.min(gw, f(y + k + .13)), xi = k => f(y + k - .05), q = (a, b, m) => { if (Math.abs(b(h) - a(h)) + Math.abs(b(-h) - a(-h)) < .004) return; const o = plate(poly([[a(-h), -h], [b(-h), -h], [b(h), h], [a(h), h]]), [], .008, m); g.add(place(o, 0, y, zf + .045, -.4)); }; q(() => -gw, k => -xo(k), B); q(xo, () => gw, B); q(k => -xo(k), k => -xi(k), W); q(xi, xo, W); q(k => -xi(k), xi, H); } }
/** 自動連結器鈎頭：頸部、鈎舌與插銷；d 是朝向 */
export function knuckle(g, z, d) { const K = M.black; const c = new THREE.Group(), jaw = poly([[-.13, 0], [.12, 0], [.15, .1], [.15, .2], [.09, .24], [.05, .17], [-.01, .13], [-.06, .17], [-.06, .25], [-.13, .28], [-.17, .2], [-.17, .08]]), kn = poly([[.02, .13], [.14, .17], [.13, .27], [.04, .3], [-.01, .26], [.05, .22]]), J = plate(jaw, [], .2, K), Q = plate(kn, [], .17, M.iron); place(J, 0, .84, 0, HALF); place(Q, 0, .825, 0, HALF); c.add(box(.15, .15, .24, K, 0, .74, -.08), J, Q, cyl(.022, .022, .26, M.iron, .1, .75, .2, 12), cyl(.034, .034, .02, K, .1, .885, .2, 12), rod([-.1, .88, .05], [-.42, .9, .02], .01, K, 6)); place(c, 0, 0, z, 0, d > 0 ? 0 : Math.PI); g.add(c); }
/** 司機座椅，y0 是地板高度 */
export function driverSeat(y0) { const g = group(); const V = mat('#6fbdb0', { rough: .38 }), seat = rr(0, 0, .4, .38, .13, THREE.Shape), sg = new THREE.ExtrudeGeometry(seat, { depth: .07, bevelEnabled: true, bevelThickness: .025, bevelSize: .02, bevelSegments: 4, curveSegments: 8 }), st = new THREE.Mesh(sg, V); st.castShadow = st.receiveShadow = true; g.add(place(st, 0, 1.56, 0, -HALF)); const bk = new THREE.Mesh(new THREE.ExtrudeGeometry(rr(0, 0, .36, .26, .07, THREE.Shape), { depth: .035, bevelEnabled: true, bevelThickness: .014, bevelSize: .014, bevelSegments: 3, curveSegments: 6 }), V); bk.castShadow = true; g.add(place(bk, 0, 1.88, .26, -.1)); for (const s of [-1, 1]) g.add(pipe([[s * .1, 1.53, .13], [s * .1, 1.52, .28], [s * .1, 1.6, .34], [s * .1, 1.86, .31]], .012, mat(TURQ, { rough: .55 }), 8)); g.add(cyl(.03, .03, .4, mat('#609b8f', { rough: .6 }), 0, 1.33, 0, 16), cyl(.045, .05, .05, mat(TURQ, { rough: .55 }), 0, 1.49, 0, 16)); for (let i = 0; i < 4; i++) g.add(place(box(.045, .025, .24, mat(TURQ, { rough: .55 })), Math.sin(i * HALF + .4) * .12, y0 + .02, Math.cos(i * HALF + .4) * .12, 0, i * HALF + .4)); return g; }

/* ---------- 可以開關的門窗 ----------
   每輛車的門窗列在 g.wins：kind 是 front、side、back、door，v 是打開的程度（0 關、1 全開），set(v) 改變位置 */
/** 可動的零件組；keep 讓展示中的車頭合批時也保留它 */
const live = (...c) => { const o = group(...c); o.userData.dyn = o.userData.keep = true; return o; };
/** 撐桿、旋鈕和推拉窗很細，不投影，省下陰影的繪製次數 */
const thin = o => { o.traverse(c => { c.castShadow = false; }); return o; };
/** hit 是點選範圍 [中心, 大小]；move 裡的零件都會動，也都可以點 */
export function addWin(g, { kind, name, say, hit, v, move, set }) { for (const o of move) { o.traverse(c => { if (c.userData.keep) { fuse(c); bake(c); } }); g.add(o); } const w = { kind, name, say, hit, move, v, set(q) { w.v = q; set(q); } }; (g.wins ||= []).push(w); w.set(v); return w; }
/** 上掀窗：F 的原點在上緣鉸鏈，d 是車頭（1）或車尾（-1）方向。撐桿下端固定在窗框 [離中心, 高度, 前後]，上端接在離鉸鏈 len 的地方 */
export function hungWin(g, F, { x, y, z, d, max, open, w, h, m, foot: [fx, fy, fz], len, r = .01, sleeve = [.5, .014], knob, at: kn = .5 }) {
  const [sl, sr] = sleeve, W = live(...F.children), P = live(), S = live(...[-1, 1].flatMap(e => [rod([e * fx, 0, 0], [e * fx, 1, 0], r, m, 7), rod([e * fx, 0, 0], [e * fx, sl, 0], sr, m, 8)])), K = live(...(knob ? [-1, 1].flatMap(knob) : [])); W.position.set(x, y, z); P.position.set(x, fy, fz); P.add(S); if (knob) P.add(K);
  thin(P); return addWin(g, { kind: d > 0 ? 'front' : 'back', name: d > 0 ? '前窗' : '後窗', say: ['窗戶關起來了，風和雨就進不來。', '窗戶往外掀開了。鉸鏈在上面，兩邊的撐桿把窗戶撐住，涼風就能吹進駕駛艙。'], hit: [[x, y - h / 2, z - d * .02], [w, h, .07]], v: open / max, move: [W, P], set(v) { const a = max * v, dy = y - Math.cos(a) * len - fy, dz = z + d * Math.sin(a) * len - fz, L = Math.hypot(dy, dz); W.rotation.x = -d * a; P.rotation.x = Math.atan2(dz, dy); S.scale.y = L; K.position.y = L * kn; } });
}
/** 側面推拉窗：pane 沿車長方向從 z0（關）滑到 z1（開） */
export function slideWin(g, pane, { x, y, z, w, h, z0, z1, v }) { const o = thin(live(...pane)); return addWin(g, { kind: 'side', name: '側窗', say: ['側窗關起來了。', '側窗往後推開了。這種窗戶在軌道上左右滑動，不會伸到車外，經過樹木或月台也不會撞到。'], hit: [[x, y, z], [.08, h, w]], v, move: [o], set: q => { o.position.z = z0 + (z1 - z0) * q; } }); }
/** 側面滑門：門在側牆內側，先往車內讓開一點，再往前滑 len，停在側窗後面。s 是左（1）右（-1） */
export function slideDoor(g, parts, { s, x, y, z, w, h, len, v }) { const o = live(...parts); return addWin(g, { kind: 'door', name: '車門', say: ['車門關起來了。開車的時候，門一定要關好。', '車門往前滑開了，停在側窗的後面。滑門不用往外推，駕駛艙再小也不會卡到人。'], hit: [[x, y, z], [.08, h, w]], v, move: [o], set: q => o.position.set(-s * .016 * Math.min(1, q * 8), 0, len * q) }); }
/** 往內開的車門：door 以中心為原點、朝 +z，鉸鏈在後緣，全開時靠在後牆上 */
export function swingDoor(g, door, { s, x, y, z, w, h, back, v }) { const o = live(...door.children); o.children.forEach(c => { c.position.x -= s * w / 2; }); return addWin(g, { kind: 'door', name: '車門', say: ['車門關起來了。開車的時候，門一定要關好。', '車門往裡面推開了，靠在後面的牆上。門往內開，就不會打到站在外面的人。'], hit: [[s * x, y, z], [.08, h, w]], v, move: [o], set: q => { o.position.set(s * x, 0, z - w / 2 + (back - z + w / 2) * q); o.rotation.y = s * HALF * (1 - q); } }); }
