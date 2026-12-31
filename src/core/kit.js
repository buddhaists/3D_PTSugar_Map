// 模型工具庫：材質、貼圖、建築構件、人物、動植物、火車、煙霧與儀表
import * as THREE from '../../vendor/three.min.js';
const { Mesh, Group, Vector3, Color } = THREE;

/* ---------- 可重現的亂數 ---------- */
export function rng(seed = 1) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/* ---------- 程序貼圖 ---------- */
const texCache = new Map();
export function canvasTex(w, h, draw, { repeat = false, srgb = true } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
const shade = (hex, k) => { const c = new Color(hex); c.multiplyScalar(k); return '#' + c.getHexString(); };
function speckle(g, w, h, n, colors, r, max = 2.2) {
  for (let i = 0; i < n; i++) { g.fillStyle = colors[(r() * colors.length) | 0]; g.globalAlpha = .15 + r() * .5; g.fillRect(r() * w, r() * h, .6 + r() * max, .6 + r() * max); }
  g.globalAlpha = 1;
}
const PATTERN = {
  plaster(g, w, h, c, r) { g.fillStyle = c; g.fillRect(0, 0, w, h); speckle(g, w, h, 1600, [shade(c, .9), shade(c, 1.05), shade(c, .82)], r, 3); },
  concrete(g, w, h, c, r) { PATTERN.plaster(g, w, h, c, r); g.globalAlpha = .12; for (let i = 0; i < 24; i++) { g.fillStyle = r() > .5 ? '#000' : '#fff'; g.fillRect(r() * w, 0, 1 + r() * 7, h); } g.globalAlpha = 1; },
  granite(g, w, h, c, r) { g.fillStyle = c; g.fillRect(0, 0, w, h); speckle(g, w, h, 5200, ['#2e2c2a', '#b7aea2', '#8d8175', '#554c45', shade(c, 1.2)], r, 3); },
  grass(g, w, h, c, r) { g.fillStyle = c; g.fillRect(0, 0, w, h); for (let i = 0; i < 3600; i++) { g.strokeStyle = [shade(c, .75), shade(c, 1.18), shade(c, 1.32), shade(c, .9)][(r() * 4) | 0]; g.globalAlpha = .35; const x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + r() * 4 - 2, y - 2 - r() * 5); g.stroke(); } g.globalAlpha = 1; },
  soil(g, w, h, c, r) { g.fillStyle = c; g.fillRect(0, 0, w, h); speckle(g, w, h, 4200, [shade(c, .65), shade(c, 1.25), shade(c, .82)], r, 4); },
  gravel(g, w, h, c, r) { g.fillStyle = shade(c, .6); g.fillRect(0, 0, w, h); for (let i = 0; i < 1500; i++) { g.fillStyle = shade(c, .7 + r() * .6); g.beginPath(); g.ellipse(r() * w, r() * h, 2 + r() * 4, 1.5 + r() * 3, r() * 3, 0, 7); g.fill(); } },
  brick(g, w, h, c, r) { g.fillStyle = '#b8aea0'; g.fillRect(0, 0, w, h); const bw = w / 4, bh = h / 8; for (let y = 0; y < 8; y++) for (let x = -1; x < 4; x++) { g.fillStyle = shade(c, .78 + r() * .4); g.fillRect(x * bw + (y % 2 ? bw / 2 : 0) + 1.5, y * bh + 1.5, bw - 3, bh - 3); } speckle(g, w, h, 700, ['#000', '#fff'], r, 1.4); },
  // Scratch 刮紋磁磚：細橫磚＋爬梳直紋＋鐵鏽色差
  scratch(g, w, h, c, r) { g.fillStyle = '#c9c1ad'; g.fillRect(0, 0, w, h); const bw = w / 4, bh = h / 12; for (let y = 0; y < 12; y++) for (let x = -1; x < 4; x++) { const X = x * bw + (y % 2 ? bw / 2 : 0) + 1, Y = y * bh + 1, k = .8 + r() * .38; g.fillStyle = r() > .86 ? shade('#a98a55', k) : shade(c, k); g.fillRect(X, Y, bw - 2, bh - 2); g.strokeStyle = 'rgba(30,30,20,.28)'; g.lineWidth = .7; for (let i = 0; i < 13; i++) { const xx = X + 2 + r() * (bw - 5); g.beginPath(); g.moveTo(xx, Y); g.lineTo(xx + r() * 1.4 - .7, Y + bh - 2); g.stroke(); } } },
  rooftile(g, w, h, c, r) { const n = 6, m = 5, bw = w / n, bh = h / m; for (let y = 0; y < m; y++) for (let x = 0; x < n; x++) { const k = .82 + r() * .3, gr = g.createLinearGradient(x * bw, 0, (x + 1) * bw, 0); gr.addColorStop(0, shade(c, k * .55)); gr.addColorStop(.3, shade(c, k * 1.25)); gr.addColorStop(.75, shade(c, k)); gr.addColorStop(1, shade(c, k * .5)); g.fillStyle = gr; g.fillRect(x * bw, y * bh, bw, bh); g.fillStyle = 'rgba(0,0,0,.42)'; g.fillRect(x * bw, (y + 1) * bh - 3, bw, 3); } },
  wood(g, w, h, c, r) { g.fillStyle = c; g.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { g.strokeStyle = shade(c, .55 + r() * .75); g.globalAlpha = .32; g.lineWidth = .6 + r() * 2; const y = r() * h; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * .3, y + r() * 8 - 4, w * .7, y + r() * 8 - 4, w, y); g.stroke(); } g.globalAlpha = 1; },
  planks(g, w, h, c, r) { PATTERN.wood(g, w, h, c, r); g.fillStyle = 'rgba(0,0,0,.45)'; for (let i = 0; i < 6; i++) g.fillRect(0, i * h / 6, w, 2); },
  thatch(g, w, h, c, r) { g.fillStyle = shade(c, .6); g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { g.strokeStyle = shade(c, .6 + r() * .8); g.lineWidth = .8 + r(); const x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + r() * 6 - 3, y + 12 + r() * 22); g.stroke(); } },
  corrugated(g, w, h, c) { for (let i = 0; i < 16; i++) { const x = i * w / 16, gr = g.createLinearGradient(x, 0, x + w / 16, 0); gr.addColorStop(0, shade(c, .7)); gr.addColorStop(.5, shade(c, 1.15)); gr.addColorStop(1, shade(c, .7)); g.fillStyle = gr; g.fillRect(x, 0, w / 16 + 1, h); } },
  terrazzo(g, w, h, c, r) { g.fillStyle = c; g.fillRect(0, 0, w, h); speckle(g, w, h, 2600, ['#5b6b64', '#d9ddd6', '#93a199', '#efeee8'], r, 5); g.strokeStyle = 'rgba(40,50,45,.35)'; g.lineWidth = 2; g.strokeRect(0, 0, w, h); },
  louver(g, w, h, c) { g.fillStyle = shade(c, .45); g.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) { g.fillStyle = shade(c, 1.1); g.fillRect(4, 6 + i * (h - 8) / 9, w - 8, (h - 8) / 9 * .55); } },
  hazard(g, w, h) { g.fillStyle = '#f2a81d'; g.fillRect(0, 0, w, h); g.fillStyle = '#191512'; for (let i = -4; i < 8; i++) { g.beginPath(); g.moveTo(i * w / 4, h); g.lineTo(i * w / 4 + w / 8, h); g.lineTo(i * w / 4 + w / 8 + w / 2, 0); g.lineTo(i * w / 4 + w / 2, 0); g.fill(); } }
};
const matCache = new Map();
/** 取得材質。pattern 為上方貼圖名稱，scale 為一次重複代表的公尺數 */
export function mat(color, { rough = .85, metal = 0, pattern, scale = 1, emissive, ei = 1, opacity, side, flat } = {}) {
  const key = [color, rough, metal, pattern, scale, emissive, ei, opacity, side, flat].join('|');
  if (matCache.has(key)) return matCache.get(key);
  const o = { color, roughness: rough, metalness: metal };
  if (pattern) {
    const tk = pattern + color;
    if (!texCache.has(tk)) texCache.set(tk, canvasTex(256, 256, (g, w, h) => PATTERN[pattern](g, w, h, color, rng(7)), { repeat: true }));
    o.map = texCache.get(tk); o.color = 0xffffff;
  }
  if (emissive) { o.emissive = emissive; o.emissiveIntensity = ei; }
  if (opacity !== undefined) { o.transparent = true; o.opacity = opacity; o.depthWrite = opacity > .6; }
  if (side) o.side = THREE.DoubleSide;
  if (flat) o.flatShading = true;
  const m = new THREE.MeshStandardMaterial(o);
  m.userData.scale = pattern ? scale : 0; m.userData.shared = true;
  matCache.set(key, m); return m;
}
export const M = {
  get steel() { return mat('#9aa3a6', { rough: .35, metal: .8 }); }, get stainless() { return mat('#c9d0d2', { rough: .22, metal: .9 }); },
  get black() { return mat('#1b1c1e', { rough: .5, metal: .45 }); }, get iron() { return mat('#4b4a49', { rough: .6, metal: .55 }); },
  get red() { return mat('#b3262b', { rough: .6 }); }, get wood() { return mat('#7a4b2a', { pattern: 'wood' }); }, get darkwood() { return mat('#4c2c1c', { pattern: 'wood' }); },
  get white() { return mat('#f1efe8', { rough: .8 }); }, get glass() { return mat('#bfe0e6', { rough: .08, metal: .1, opacity: .26, side: 1 }); },
  get brass() { return mat('#c79a3e', { rough: .32, metal: .85 }); }, get concrete() { return mat('#a9a49a', { pattern: 'concrete', scale: 3 }); }
};

/* ---------- 基本形體 ---------- */
export function place(m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { m.position.set(x, y, z); m.rotation.set(rx, ry, rz); return m; }
function mesh(geo, material, shadow = true) { const m = new Mesh(geo, material); m.castShadow = shadow; m.receiveShadow = true; return m; }
export function box(w, h, d, material, x = 0, y = 0, z = 0, ry = 0) {
  const g = new THREE.BoxGeometry(w, h, d), s = material.userData.scale;
  if (s) { const uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]; for (let i = 0; i < 24; i++) { const [a, b] = dims[(i / 4) | 0]; uv.setXY(i, uv.getX(i) * a / s, uv.getY(i) * b / s); } }
  return place(mesh(g, material), x, y, z, 0, ry);
}
export function cyl(r1, r2, h, material, x = 0, y = 0, z = 0, seg = 24, open = false) {
  const g = new THREE.CylinderGeometry(r1, r2, h, seg, 1, open), s = material.userData.scale;
  if (s) { const uv = g.attributes.uv; const n = (seg + 1) * 2; for (let i = 0; i < n; i++) uv.setXY(i, uv.getX(i) * Math.max(1, Math.round(6.283 * Math.max(r1, r2) / s)), uv.getY(i) * h / s); }
  return place(mesh(g, material), x, y, z);
}
export const sph = (r, material, x = 0, y = 0, z = 0, seg = 20) => place(mesh(new THREE.SphereGeometry(r, seg, Math.round(seg * .7)), material), x, y, z);
export const cone = (r, h, material, x = 0, y = 0, z = 0, seg = 20) => { const c = cyl(.001, r, h, material, x, y, z, seg); return c; };
export const torus = (R, r, material, x = 0, y = 0, z = 0, arc = 6.2832) => place(mesh(new THREE.TorusGeometry(R, r, 10, 36, arc), material), x, y, z);
export const cap = (r, h, material, x = 0, y = 0, z = 0) => place(mesh(new THREE.CapsuleGeometry(r, h, 5, 12), material), x, y, z);
/** 兩點之間的圓桿（管線、連桿、梁） */
export function rod(a, b, r, material, seg = 10) {
  const A = new Vector3(...a), B = new Vector3(...b), d = B.clone().sub(A), m = cyl(r, r, d.length(), material, 0, 0, 0, seg);
  m.position.copy(A).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), d.normalize()); return m;
}
export function pipe(points, r, material, radial = 10) {
  const path = new THREE.CurvePath(), v = points.map(p => new Vector3(...p));
  for (let i = 0; i < v.length - 1; i++) path.add(new THREE.LineCurve3(v[i], v[i + 1]));
  const g = new Group(); for (let i = 0; i < v.length - 1; i++) { g.add(rod(points[i], points[i + 1], r, material, radial)); if (i) g.add(sph(r * 1.12, material, ...points[i], 10)); }
  g.userData.path = path; return g;
}
export function plane(w, d, material, x = 0, y = 0, z = 0) { const m = box(w, .02, d, material, x, y, z); m.castShadow = false; return m; }
export const group = (...c) => { const g = new Group(); c.flat().forEach(o => o && g.add(o)); return g; };
export const at = (o, x, y, z, ry) => { o.position.set(x, y, z); if (ry !== undefined) o.rotation.y = ry; return o; };

/* ---------- 文字與圖片面板 ---------- */
export const FONT = '"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif', KAI = '"BiauKai","DFKai-SB","標楷體","Kaiti TC",serif';
/** 招牌：vertical 為直書 */
export function sign(text, w, h, { bg = '#6a1f2e', fg = '#fff', font = FONT, vertical = false, size, border, both = false, weight = 700 } = {}) {
  const R = 220 / Math.max(.35, Math.min(w, h, 1.4)), cw = Math.min(1400, Math.round(w * R)), ch = Math.min(1400, Math.round(h * R));
  const t = canvasTex(cw, ch, g => {
    if (bg) { g.fillStyle = bg; g.fillRect(0, 0, cw, ch); }
    if (border) { g.strokeStyle = border; g.lineWidth = Math.min(cw, ch) * .035; g.strokeRect(g.lineWidth, g.lineWidth, cw - g.lineWidth * 2, ch - g.lineWidth * 2); }
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    if (vertical) { const cols = text.split('\n'), n = Math.max(...cols.map(s => s.length)), s = size || Math.min(ch / (n + .8), cw / cols.length * .8); g.font = `${weight} ${s}px ${font}`; cols.forEach((cc, k) => [...cc].forEach((c, i) => g.fillText(c, cw * (cols.length - k - .5) / cols.length, (ch - s * 1.04 * (n - 1)) / 2 + i * s * 1.04))); }
    else { const L = text.split('\n'); let s = size || ch / (L.length * 1.45); g.font = `${weight} ${s}px ${font}`; const mw = Math.max(...L.map(l => g.measureText(l).width)); if (mw > cw * .92) { s *= cw * .92 / mw; g.font = `${weight} ${s}px ${font}`; } L.forEach((l, i) => g.fillText(l, cw / 2, ch / 2 + (i - (L.length - 1) / 2) * s * 1.36)); }
  });
  const m = new Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: .75, transparent: !bg, side: both ? THREE.DoubleSide : THREE.FrontSide }));
  return m;
}
const loader = new THREE.TextureLoader();
export const IMG = f => `assets/img/${f}.webp`;
export function photo(file, w, h, { frame = '#4c2c1c', fw = .05 } = {}) {
  const g = new Group(), m = new THREE.MeshStandardMaterial({ color: 0xdddddd, roughness: .7 });
  loader.load(IMG(file), t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const a = t.image.width / t.image.height, b = w / h; if (a > b) { t.repeat.x = b / a; t.offset.x = (1 - b / a) / 2; } else { t.repeat.y = a / b; t.offset.y = (1 - a / b) / 2; } m.map = t; m.color.set(0xffffff); m.needsUpdate = true; });
  const p = new Mesh(new THREE.PlaneGeometry(w, h), m); p.position.z = .028; g.add(p);
  if (frame) g.add(box(w + fw * 2, h + fw * 2, .05, mat(frame, { rough: .5 })));
  g.userData.photo = file; return g;
}
/** 可動態更新的顯示器 */
export function screen(w, h, draw, { px = 360, glow = .9, frame = '#23282b' } = {}) {
  const c = document.createElement('canvas'); c.width = px; c.height = Math.round(px * h / w); const g = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const face = new Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); face.material.color.setScalar(glow); face.position.z = .032;
  const o = group(box(w + .1, h + .1, .06, mat(frame, { rough: .4, metal: .3 })), face); let last;
  o.userData.dyn = true; o.set = v => { const k = JSON.stringify(v); if (k === last) return; last = k; g.clearRect(0, 0, c.width, c.height); draw(g, c.width, c.height, v); t.needsUpdate = true; }; return o;
}
/** 數位面板：rows = [[標題,數值,單位]…] */
export const lcd = (w, h, title, px = 420) => screen(w, h, (g, W, H, rows) => {
  g.fillStyle = '#0c1c17'; g.fillRect(0, 0, W, H); g.fillStyle = '#1d4a3a'; g.fillRect(0, 0, W, H * .2); g.fillStyle = '#d7fbe6'; g.textBaseline = 'middle'; g.font = `700 ${H * .115}px ${FONT}`; g.textAlign = 'left'; g.fillText(title, W * .04, H * .105);
  const n = rows.length, rh = H * .78 / n; rows.forEach(([a, b, u = ''], i) => { const y = H * .22 + rh * (i + .5), fs = Math.min(rh * .56, H * .17); g.font = `500 ${fs * .72}px ${FONT}`; g.fillStyle = '#7fc7a4'; g.textAlign = 'left'; g.fillText(a, W * .04, y); g.textAlign = 'right'; g.font = `700 ${fs}px Consolas,${FONT}`; g.fillStyle = '#c9ffde'; g.fillText(`${b}${u ? ' ' + u : ''}`, W * .96, y); });
}, { px });
/** 立體指針儀表 */
export function dial(r, { label = '', min = 0, max = 100, unit = '', face = '#f4f1e6', redFrom } = {}) {
  const t = canvasTex(256, 256, g => {
    g.fillStyle = face; g.beginPath(); g.arc(128, 128, 127, 0, 7); g.fill(); g.strokeStyle = '#222'; g.fillStyle = '#222'; g.textAlign = 'center'; g.textBaseline = 'middle';
    if (redFrom !== undefined) { g.strokeStyle = '#c62f2f'; g.lineWidth = 9; g.beginPath(); g.arc(128, 128, 112, Math.PI * (.75 + 1.5 * (redFrom - min) / (max - min)), Math.PI * 2.25); g.stroke(); g.strokeStyle = '#222'; }
    for (let i = 0; i <= 20; i++) { const a = Math.PI * (.75 + 1.5 * i / 20), L = i % 4 ? 8 : 16; g.lineWidth = i % 4 ? 2 : 4; g.beginPath(); g.moveTo(128 + Math.cos(a) * 118, 128 + Math.sin(a) * 118); g.lineTo(128 + Math.cos(a) * (118 - L), 128 + Math.sin(a) * (118 - L)); g.stroke(); if (!(i % 4)) { g.font = '700 24px Arial'; g.fillText(Math.round(min + (max - min) * i / 20), 128 + Math.cos(a) * 82, 128 + Math.sin(a) * 82); } }
    g.font = `700 24px ${FONT}`; g.fillText(label, 128, 176); g.font = `500 20px ${FONT}`; g.fillText(unit, 128, 206);
  });
  const f = new Mesh(new THREE.CircleGeometry(r, 32), new THREE.MeshStandardMaterial({ map: t, roughness: .5 })); f.position.z = .03 * r / .2;
  const needle = group(place(mesh(new THREE.BoxGeometry(r * .05, r * .78, r * .03), mat('#c62f2f', { rough: .4 }), false), 0, r * .3, 0)); needle.position.z = f.position.z + r * .06;
  const rim = cyl(r * 1.1, r * 1.1, r * .22, M.brass, 0, 0, 0, 32); rim.rotation.x = Math.PI / 2; const o = group(rim, f, needle, place(sph(r * .08, M.black, 0, 0, needle.position.z, 10)).translateZ(0)); o.children[3].position.z = needle.position.z;
  f.position.z = r * .12; o.userData.dyn = true; needle.position.z = r * .17; o.children[3].position.z = r * .17;
  o.set = v => { needle.rotation.z = -Math.PI * (-.75 + 1.5 * clamp((v - min) / (max - min))); }; o.set(min); return o;
}

/* ---------- 屋頂：gable 切妻／hip 寄棟 ---------- */
export function roof(type, w, d, h, material, { over = .8, thick = .12 } = {}) {
  const W = w / 2 + over, D = d / 2 + over, hip = type === 'hip' ? Math.min(D, W * .9) : 0, s = material.userData.scale || 1, pos = [], uv = [], idx = [];
  const face = (pts, uDir) => { const b = pos.length / 3; pts.forEach(p => { pos.push(...p); const sl = Math.hypot(uDir ? p[0] - Math.sign(pts[0][0]) * W : p[2] - Math.sign(pts[0][2]) * D, p[1]); uv.push((uDir ? p[2] : p[0]) / s, sl / s); }); for (let i = 1; i < pts.length - 1; i++) idx.push(b, b + i, b + i + 1); };
  const R = W - hip;
  face([[-W, 0, D], [W, 0, D], [R, h, 0], [-R, h, 0]]); face([[W, 0, -D], [-W, 0, -D], [-R, h, 0], [R, h, 0]]);
  if (hip) { face([[W, 0, D], [W, 0, -D], [R, h, 0]], 1); face([[-W, 0, -D], [-W, 0, D], [-R, h, 0]], 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const m2 = material.clone(); m2.side = THREE.DoubleSide; m2.userData = { ...material.userData, shared: false };
  const o = group(mesh(g, m2)); o.userData = { W, D, R, h, type };
  const ridge = cyl(.14, .14, R * 2 + .1, m2, 0, h + .05, 0, 10); ridge.rotation.z = Math.PI / 2; o.add(ridge);
  if (hip) for (const sx of [1, -1]) for (const sz of [1, -1]) o.add(rod([sx * R, h + .03, 0], [sx * W, .03, sz * D], .1, m2, 8));
  else for (const sx of [1, -1]) for (const sz of [1, -1]) o.add(rod([sx * W, h, 0], [sx * W, 0, sz * D], thick, M.darkwood, 6));
  return o;
}
/** 切妻屋頂山牆三角 */
export function gableWall(d, h, material, x, y, z, ry = Math.PI / 2, t = .2) { const s = new THREE.Shape(); s.moveTo(-d / 2, 0); s.lineTo(d / 2, 0); s.lineTo(0, h); const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false }); g.translate(0, 0, -t / 2); return place(mesh(g, material), x, y, z, 0, ry); }
/** 長牆附窗：沿 x 方向。wins=[中心x,寬,高,底高] */
export function wall(w, h, t, material, wins = [], { frame = mat('#ece8db'), glass = mat('#5f7f86', { rough: .15, metal: .3 }), bars = [2, 3] } = {}) {
  const g = new Group(); let x0 = -w / 2; const sorted = [...wins].sort((a, b) => a[0] - b[0]);
  for (const [cx, ww, wh, by, door] of sorted) {
    const l = cx - ww / 2; if (l > x0 + .01) g.add(box(l - x0, h, t, material, (l + x0) / 2, h / 2));
    if (by > .01) g.add(box(ww, by, t, material, cx, by / 2)); const top = h - by - wh; if (top > .01) g.add(box(ww, top, t, material, cx, h - top / 2));
    if (!door) { g.add(box(ww, wh, .03, glass, cx, by + wh / 2)); for (let i = 0; i <= bars[0]; i++) g.add(box(.055, wh, t * .55, frame, cx - ww / 2 + ww * i / bars[0], by + wh / 2)); for (let i = 0; i <= bars[1]; i++) g.add(box(ww, .055, t * .5, frame, cx, by + wh * i / bars[1])); g.add(box(ww + .2, .08, t + .16, frame, cx, by - .04)); }
    else { g.add(box(.08, wh, t * 1.15, frame, cx - ww / 2, by + wh / 2), box(.08, wh, t * 1.15, frame, cx + ww / 2, by + wh / 2), box(ww, .1, t * 1.15, frame, cx, by + wh)); }
    x0 = cx + ww / 2;
  }
  if (x0 < w / 2 - .01) g.add(box(w / 2 - x0, h, t, material, (w / 2 + x0) / 2, h / 2)); return g;
}

/* ---------- 人物 ---------- */
export function person({ shirt = '#2f6db0', pants = '#33363d', skin = '#d9a679', hair = '#221a16', hat, h = 1.65, skirt, apron, glasses } = {}) {
  const g = new Group(), S = mat(skin, { rough: .7 }), Sh = mat(shirt, { rough: .9 }), P = mat(pants, { rough: .9 }), H = mat(hair, { rough: .95 });
  const body = new Group(); g.add(body);
  body.add(cap(.17, .32, Sh, 0, 1.13, 0), box(.36, .2, .22, P, 0, .86, 0)); body.children[0].scale.set(1.12, 1, .74);
  if (skirt) body.add(cyl(.17, .27, .34, P, 0, .74, 0, 16)); if (apron) body.add(box(.3, .5, .02, mat(apron), 0, 1, .15));
  const head = new Group(); head.position.y = 1.5; head.add(cyl(.055, .06, .1, S, 0, -.08, 0, 10), sph(.125, S, 0, .06, 0)); head.children[1].scale.set(.92, 1.12, .98);
  const hr = sph(.133, H, 0, .1, -.018); hr.scale.set(.96, .98, .98); head.add(hr); const face = sph(.118, S, 0, .035, .022); head.add(face);
  const eye = mat('#1b1512', { rough: .3 }); for (const s of [-1, 1]) { head.add(sph(.013, eye, s * .043, .06, .137, 8), box(.036, .007, .008, H, s * .043, .092, .134), sph(.02, S, s * .118, .045, 0, 8)); } head.add(sph(.015, S, 0, .028, .146, 8), box(.042, .008, .006, mat('#a4574d'), 0, -.018, .134));
  if (glasses) for (const s of [-1, 1]) head.add(place(torus(.027, .004, M.black), s * .043, .06, .148));
  if (hat === 'straw') head.add(place(cone(.29, .15, mat('#d8b766', { pattern: 'thatch' })), 0, .22, 0)); if (hat === 'cap') head.add(place(sph(.138, mat('#c9a227')), 0, .115, 0), box(.17, .015, .12, mat('#c9a227'), 0, .125, .15)); if (hat === 'helmet') head.add(place(sph(.15, mat('#f2c21d', { rough: .4 })), 0, .12, 0), cyl(.175, .175, .015, mat('#f2c21d', { rough: .4 }), 0, .12, 0));
  body.add(head); const arm = s => { const a = new Group(); a.position.set(s * .235, 1.33, 0); a.add(cap(.052, .2, Sh, 0, -.12, 0), cap(.042, .22, S, 0, -.38, 0), sph(.05, S, 0, -.54, 0, 10)); a.rotation.z = s * .1; body.add(a); return a; };
  const leg = s => { const l = new Group(); l.position.set(s * .095, .82, 0); l.add(cap(.072, .58, P, 0, -.38, 0), box(.1, .07, .23, mat('#2a2421'), 0, -.785, .04)); g.add(l); return l; };
  const aL = arm(-1), aR = arm(1), lL = leg(-1), lR = leg(1); g.scale.setScalar(h / 1.72);
  g.userData.dyn = true; let wave = 0, ph = Math.random() * 6; Object.assign(g, { head, aL, aR, lL, lR, pose: null, walking: 0, waveNow() { wave = 2.2; } });
  g.tick = (dt, t) => { body.position.y = Math.sin(t * 1.8 + ph) * .006; head.rotation.y = Math.sin(t * .5 + ph) * .22; if (g.walking) { const s = Math.sin(t * 7 * g.walking + ph) * .55; lL.rotation.x = s; lR.rotation.x = -s; aL.rotation.x = -s * .8; aR.rotation.x = s * .8; } else if (g.pose) g.pose(g, t); else { aL.rotation.x = Math.sin(t * 1.1 + ph) * .05; aR.rotation.x = -aL.rotation.x; lL.rotation.x = lR.rotation.x = 0; } if (wave > 0) { wave -= dt; aR.rotation.x = 0; aR.rotation.z = 2.5 + Math.sin(t * 11) * .3; } else if (!g.pose) aR.rotation.z = .1; };
  return g;
}
export function buffalo() {
  const g = new Group(), c = mat('#4a4440', { rough: .9 }), d = mat('#2d2826'), horn = mat('#8b7f6e', { rough: .5 }), B = sph(.55, c, 0, 1.12, 0); B.scale.set(.82, .86, 1.65); const rump = sph(.44, c, 0, 1.14, -.62); rump.scale.set(.95, .95, .9);
  const head = new Group(); head.position.set(0, 1.28, 1.02); const sk = sph(.24, c, 0, 0, .15); sk.scale.set(.86, .95, 1.55); head.add(sk, sph(.13, d, 0, -.09, .47)); for (const s of [-1, 1]) { const hn = torus(.34, .042, horn, s * .22, .27, -.12, 2.1); hn.rotation.set(-1.15, s > 0 ? .1 : Math.PI - .1, s > 0 ? -.6 : -.6); head.add(hn, sph(.025, d, s * .175, .07, .3, 8), place(cap(.05, .13, c), s * .3, .02, 0, 0, 0, s * 1.2)); } const legs = [[-.27, .62], [.27, .62], [-.27, -.66], [.27, -.66]].map(([x, z]) => { const l = new Group(); l.position.set(x, .92, z); l.add(cyl(.12, .075, .84, c, 0, -.44, 0, 10), cyl(.085, .09, .1, d, 0, -.87, 0, 10)); g.add(l); return l; }); const tail = rod([0, 1.4, -1.02], [0, .72, -1.18], .025, d); g.add(B, rump, head, tail);
  g.userData.dyn = true; g.speed = 0; g.tick = (dt, t) => { const k = Math.min(1, g.speed); legs.forEach((l, i) => l.rotation.x = Math.sin(t * 5 * (.4 + k) + (i % 3 ? Math.PI : 0)) * .42 * k); head.rotation.x = Math.sin(t * 2) * .05 + .1; tail.rotation.z = Math.sin(t * 2.4) * .2; }; return g;
}

/* ---------- 植物（大量使用 InstancedMesh） ---------- */
export function instanced(geo, material, list, shadow = true) { const m = new THREE.InstancedMesh(geo, material, list.length), o = new THREE.Object3D(); list.forEach((p, i) => { o.position.set(p.x, p.y || 0, p.z); o.rotation.set(p.rx || 0, p.ry || 0, p.rz || 0); const s = p.s ?? 1; o.scale.set(p.sx ?? s, p.sy ?? s, p.sz ?? s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); if (p.c) m.setColorAt(i, new Color(p.c)); }); m.castShadow = shadow; m.receiveShadow = true; m.frustumCulled = false; return m; }
function leafBlade(L, W, bend, n = 5) { const pos = [], idx = []; for (let i = 0; i <= n; i++) { const t = i / n, w = W * Math.sin(Math.PI * Math.min(1, .22 + t * .78)) * .5, y = L * (t - bend * t * t), z = L * bend * t * t * 1.05; pos.push(-w, y, z, w, y, z); if (i < n) { const b = i * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(pos.length / 3 * 2).fill(0), 2)); g.setIndex(idx); g.computeVertexNormals(); return g; }
let caneGeo;
export function caneGeometry() {
  if (caneGeo) return caneGeo; const parts = []; const r = rng(3), add = (g, col) => { g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, c = new Color(col), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); parts.push(g); };
  for (let s = 0; s < 4; s++) { const x = (r() - .5) * .34, z = (r() - .5) * .34, h = 1.5 + r() * .5; for (let k = 0; k < 4; k++) { const g = new THREE.CylinderGeometry(.021, .021, h / 4 * .94, 5); g.translate(x, h * (k + .5) / 4, z); add(g, ['#a8a254', '#8d9a46', '#9a8c4a', '#b0a45c'][(k + s) % 4]); } for (let k = 0; k < 7; k++) { const g = leafBlade(1.05 + r() * .5, .05, .42 + r() * .32); g.rotateY(r() * 6.28); g.translate(x, h * (.62 + .06 * k), z); add(g, ['#4c8a34', '#5f9d3d', '#3f7a30', '#79ad49'][(r() * 4) | 0]); } }
  caneGeo = THREE.mergeGeometries(parts); return caneGeo;
}
const caneMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: THREE.DoubleSide }); caneMat.userData.shared = true;
export function caneField(w, d, step = 1, seed = 1, hs = 1.15) { const r = rng(seed), L = []; for (let x = -w / 2; x <= w / 2; x += step) for (let z = -d / 2; z <= d / 2; z += step * .8) L.push({ x: x + (r() - .5) * .3, z: z + (r() - .5) * .3, ry: r() * 6.28, s: hs * (.85 + r() * .35) }); return instanced(caneGeometry(), caneMat, L, false); }
export function trees(list, { trunk = '#6a5444', leaf = ['#3f6b33', '#4d7d3a', '#35602f'] } = {}) { const r = rng(9), g = new Group(), T = [], B = []; for (const [x, z, s = 1] of list) { T.push({ x, y: 1.3 * s, z, sx: s, sy: s, sz: s }); for (let i = 0; i < 9; i++) { const a = r() * 6.28, q = r() * 1.5 * s; B.push({ x: x + Math.cos(a) * q, y: (2.9 + r() * 2.1) * s, z: z + Math.sin(a) * q, s: (.85 + r() * .7) * s, ry: r() * 6, c: leaf[(r() * leaf.length) | 0] }); } } const geo = new THREE.IcosahedronGeometry(1, 1), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const k = .86 + ((Math.sin(p.getX(i) * 9.1 + p.getY(i) * 7.7 + p.getZ(i) * 5.3) + 1) / 2) * .26; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * .86, p.getZ(i) * k); } geo.computeVertexNormals(); g.add(instanced(new THREE.CylinderGeometry(.13, .22, 2.8, 8), mat(trunk, { pattern: 'wood' }), T), instanced(geo, mat('#ffffff', { rough: .95, flat: true }), B)); return g; }
export function palms(list) { const T = [], L = [], r = rng(4); for (const [x, z, s = 1] of list) { T.push({ x, y: 4 * s, z, s }); for (let i = 0; i < 13; i++) L.push({ x, y: 7.9 * s, z, ry: i / 13 * 6.28 + r() * .3, s: s * (.9 + r() * .25) }); } const g = leafBlade(3, .75, .62, 7); g.rotateX(.45); return group(instanced(new THREE.CylinderGeometry(.13, .21, 8, 9), mat('#9a9186', { pattern: 'concrete' }), T), instanced(g, mat('#4f8238', { rough: .8, side: 1 }), L)); }
export function shrubs(list, c = '#47763a') { return instanced(new THREE.IcosahedronGeometry(.6, 1), mat(c, { rough: .95, flat: true }), list.map(([x, z, s = 1]) => ({ x, y: .38 * s, z, s, sy: s * .8, ry: x * 3 + z }))); }

/* ---------- 粒子：煙、蒸汽、水滴 ---------- */
let puff; const puffTex = () => puff || (puff = canvasTex(64, 64, g => { const r = g.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, 'rgba(255,255,255,.95)'); r.addColorStop(.45, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }));
export function smoke({ n = 46, color = '#555', rise = 3, spread = .5, size = 2, grow = 3, life = 4, wind = [1, 0, 0], opacity = .5, rate = 1 } = {}) {
  const o = new Group(), P = []; o.userData.dyn = true; for (let i = 0; i < n; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex(), color, transparent: true, opacity: 0, depthWrite: false })); s.visible = false; o.add(s); P.push({ s, t: life * i / n, r: Math.random(), q: Math.random() }); }
  Object.assign(o, { color, rate, opacity, on: true }); o.setColor = c => P.forEach(p => p.s.material.color.set(c));
  o.tick = dt => { for (const p of P) { p.t += dt * o.rate; if (p.t > life) { p.t -= life; p.live = o.on; p.r = Math.random(); p.q = Math.random(); } const k = p.t / life; p.s.visible = !!p.live; if (!p.live) continue; const a = p.r * 6.28; p.s.position.set(Math.cos(a) * spread * (.3 + k) + wind[0] * k * k * life, rise * k * life * .8, Math.sin(a) * spread * (.3 + k) + wind[2] * k * k * life); p.s.scale.setScalar(size * (1 + grow * k) * (.8 + p.q * .4)); p.s.material.opacity = o.opacity * Math.min(1, k * 8) * (1 - k); } }; return o;
}
/** 沿路徑流動的物件（管內液體、輸送帶甘蔗） */
export function flow(curve, geo, material, n, { spin = 0, jitter = 0, scale = 1 } = {}) { const m = new THREE.InstancedMesh(geo, material, n), o = new THREE.Object3D(), r = rng(n + 5), J = Array.from({ length: n }, () => [(r() - .5) * jitter, (r() - .5) * jitter * .5, (r() - .5) * jitter, r() * 6.28]); m.frustumCulled = false; m.castShadow = false; m.userData.dyn = true; let u = 0; m.speed = .08; m.fill = 1; m.tick = dt => { u += dt * m.speed; for (let i = 0; i < n; i++) { const t = (i / n + u) % 1, p = curve.getPointAt(t < 0 ? t + 1 : t); o.position.set(p.x + J[i][0], p.y + J[i][1], p.z + J[i][2]); o.rotation.set(J[i][3], J[i][3] * 2 + u * spin, J[i][3] * .5); o.scale.setScalar(i / n < m.fill ? scale : .0001); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } m.instanceMatrix.needsUpdate = true; }; m.tick(0); return m; }

/* ---------- 鐵道 ---------- */
export function track(curve, length, gauge = .762) { const n = Math.max(2, Math.round(length / .62)), S = [], g = new Group(); for (let i = 0; i < n; i++) { const p = curve.getPointAt(i / n), t = curve.getTangentAt(i / n); S.push({ x: p.x, y: .1, z: p.z, ry: Math.atan2(t.x, t.z) }); } g.add(instanced(new THREE.BoxGeometry(1.42, .11, .2), mat('#4e3d31', { pattern: 'wood' }), S, false)); const N = Math.max(8, Math.round(length / .8)); for (const s of [-1, 1]) { const pts = []; for (let i = 0; i <= N; i++) { const u = i / N, p = curve.getPointAt(u), t = curve.getTangentAt(u); pts.push(new Vector3(p.x + t.z * s * gauge / 2, .2, p.z - t.x * s * gauge / 2)); } const c = new THREE.CatmullRomCurve3(pts, !!curve.closed); const sh = new THREE.Shape(); sh.moveTo(-.045, -.03); sh.lineTo(.045, -.03); sh.lineTo(.045, .03); sh.lineTo(-.045, .03); const e = new THREE.ExtrudeGeometry(sh, { steps: N * 2, extrudePath: c, bevelEnabled: false }); g.add(mesh(e, M.iron, false)); } return g; }
const wheel = (r, c = M.black, sp = 0) => { const w = new Group(), a = cyl(r, r, .09, c, 0, 0, 0, 22), b = cyl(r * 1.12, r * 1.12, .03, M.iron, 0, .05, 0, 22); w.add(a, b); if (sp) w.add(box(r * 1.7, .1, .07, M.red), box(.07, .1, r * 1.7, M.red)); w.rotation.z = Math.PI / 2; const h = group(w); h.userData.dyn = true; return h; };
export const wheelset = (g, zs, r, sp) => { const W = []; for (const z of zs) for (const s of [-1, 1]) { const w = wheel(r, M.black, sp); w.position.set(s * .42, r + .22, z); if (s > 0) w.children[0].rotation.z = -Math.PI / 2; g.add(w); W.push(w); } return W; };
export function coupler(g, z, dir) { g.add(box(.3, .24, .22, M.black, 0, .62, z), box(.13, .12, .34, M.black, 0, .62, z + dir * .24)); const t = torus(.1, .03, M.iron, 0, .62, z + dir * .45); t.rotation.x = Math.PI / 2; g.add(t); }
function plateNo(n, w = .42, h = .17) { return sign(n, w, h, { bg: '#7b1f28', fg: '#f7efdc', border: '#f7efdc' }); }
/** 比利時蒸汽火車頭 352 號 */
export function steamLoco() {
  const g = new Group(), B = M.black, R = M.red, L = 4.7; g.add(box(1.5, .16, L, B, 0, .78, 0)); g.add(box(1.7, .46, .16, R, 0, .66, L / 2 + .02), box(1.7, .4, .14, R, 0, .66, -L / 2));
  const boil = cyl(.52, .52, 2.5, B, 0, 1.6, .75, 30); boil.rotation.x = Math.PI / 2; const box0 = cyl(.56, .56, .55, B, 0, 1.6, 2, 30); box0.rotation.x = Math.PI / 2; const door = cyl(.48, .5, .08, M.iron, 0, 1.6, 2.32, 30); door.rotation.x = Math.PI / 2; g.add(boil, box0, door, box(.7, .05, .05, B, 0, 1.6, 2.39), box(.05, .7, .05, B, 0, 1.6, 2.39));
  g.add(cyl(.15, .2, .78, B, 0, 2.42, 2, 20), cyl(.27, .15, .22, B, 0, 2.88, 2, 20), cyl(.27, .27, .3, B, 0, 3.13, 2, 20), cyl(.22, .27, .05, B, 0, 3.3, 2, 20)); const stack = new THREE.Object3D(); stack.position.set(0, 3.35, 2); g.add(stack);
  g.add(cyl(.27, .3, .52, B, 0, 2.28, 1.12), sph(.27, B, 0, 2.54, 1.12), cyl(.2, .22, .36, B, 0, 2.2, .3), sph(.2, B, 0, 2.38, .3), cyl(.05, .05, .26, M.brass, 0, 2.9, 1.12, 10));
  // 兩側長水櫃一路接到駕駛室，上下各有一道紅線
  for (const s of [-1, 1]) { g.add(box(.36, .8, 2.5, B, s * .64, 1.5, .55), box(.38, .04, 2.52, R, s * .64, 1.91, .55), box(.38, .05, 2.52, R, s * .64, 1.09, .55), box(.34, .44, .62, B, s * .72, .74, 1.7), place(cyl(.17, .17, .66, B), s * .72, .72, 1.72, Math.PI / 2), rod([s * .74, .72, 1.4], [s * .66, .56, .2], .025, mat('#ddd8c8', { rough: .3, metal: .7 }), 6)); const p = plateNo('352'); p.position.set(s * .824, 1.55, .75); p.rotation.y = s * Math.PI / 2; g.add(p); }
  // 駕駛室：弧形車頂，側面是上下車的開口，後方兩窗，正前方是鍋爐
  g.add(box(1.62, .08, 1.7, B, 0, .92, -1.5), box(1.64, .9, .05, B, 0, 1.42, -.72), box(1.64, .16, .05, B, 0, 2.44, -.72), box(.46, .56, .05, B, 0, 2.1, -.72), box(1.64, 1, .05, B, 0, 1.44, -2.32), box(1.64, .16, .05, B, 0, 2.44, -2.32)); for (const s of [-1, 1]) g.add(box(.05, 1.6, .56, B, s * .8, 1.72, -.98), box(.05, 1, .66, B, s * .8, 1.44, -2), box(.05, .7, .1, B, s * .8, 2.2, -2.28), box(.05, .12, 1.65, B, s * .8, 2.47, -1.5), box(.2, .56, .05, B, s * .72, 2.1, -.72), box(.12, .56, .05, B, s * .76, 2.14, -2.32), box(.1, .56, .05, B, s * .3, 2.14, -2.32), box(.07, .05, 1.66, R, s * .8, .95, -1.5), box(.1, .4, .42, R, s * .7, .68, -1.9), rod([s * .84, 1.2, -1.28], [s * .84, 2.1, -1.28], .016, M.steel, 6));
  const ra = Math.asin(.92 / 2.725), rf = new Mesh(new THREE.CylinderGeometry(2.725, 2.725, 1.95, 14, 1, true, -ra, ra * 2), mat('#1b1c1e', { rough: .5, metal: .45, side: 1 })); rf.rotation.x = -Math.PI / 2; rf.position.set(0, -.045, -1.52); rf.castShadow = true; g.add(rf); const bp = plateNo('352', .36, .17); bp.position.set(0, 1.78, -2.352); bp.rotation.y = Math.PI; g.add(bp, rod([-.3, 2, 2.2], [-.3, 2.34, 2.34], .025, M.iron, 6), rod([-.52, 2.28, 2.3], [-.1, 2.28, 2.3], .02, M.iron, 6));
  const fire = group(cyl(.16, .16, .05, mat('#ff7a1a', { emissive: '#ff5a00', ei: 2.4 }), 0, 0, 0)); fire.position.set(0, 1.18, -.83); fire.children[0].rotation.x = Math.PI / 2; g.add(fire);
  for (const s of [-1, 1]) g.add(place(cyl(.1, .1, .1, M.brass), s * .3 - .5, 2.28, 2.36, Math.PI / 2)); const f = plateNo('352', .36, .2); f.position.set(-.3, 2.12, 2.42); g.add(f); coupler(g, L / 2 + .1, 1); coupler(g, -L / 2 - .1, -1);
  const wheels = wheelset(g, [1.05, .2, -.65, -1.5], .31, 1), rods = [-1, 1].map(s => { const r = box(.05, .09, 2.65, mat('#ddd8c8', { rough: .3, metal: .7 }), s * .53, .53, -.22); r.userData.dyn = true; g.add(r); return r; });
  return finishLoco(g, { wheels, rods, stack, r: .31, L, cab: [0, 2, -1.75], steam: true });
}
function dieselBody({ body, hood, band, hazard, no, chimney, frame, twoLamp, exposedTank, name, grille, rods }) {
  const g = new Group(), L = 5.3, B = mat(body, { rough: .5 }), H = mat(hood, { rough: .55 }), F = mat(frame, { rough: .5 }), W = M.white; g.add(box(2, .14, L, mat(hazard ? '#7b2530' : frame), 0, .98, 0)); for (const s of [-1, 1]) g.add(box(.08, .16, L, F, s * 1, .9, 0)); for (const s of [-1, 1]) g.add(box(2.05, .62, .1, hazard ? mat('#f2a81d', { pattern: 'hazard', scale: 1 }) : M.red, 0, .68, s * (L / 2 + .02)));
  const hl = 3.25, z0 = .95; g.add(box(1.5, .95, hl, B, 0, 1.52, z0), box(1.52, .1, hl + .02, band ? W : mat('#2a2220'), 0, 1.92, z0), box(1.48, .22, hl, H, 0, 2.08, z0)); const v = sign('', 1.3, 1.02, { bg: '#5b1c26' });
  v.material = new THREE.MeshStandardMaterial({ map: canvasTex(256, 200, c => { c.fillStyle = band ? '#77303a' : '#1f1c1a'; c.fillRect(0, 0, 256, 200); c.fillStyle = band ? 'rgba(0,0,0,.35)' : '#d98f1e'; for (let i = 0; i < 9; i++) c.fillRect(8, 10 + i * 21, 240, band ? 5 : 6); if (band) { c.strokeStyle = '#f1efe8'; c.lineWidth = 24; c.beginPath(); c.moveTo(4, 6); c.quadraticCurveTo(80, 60, 128, 178); c.quadraticCurveTo(176, 60, 252, 6); c.stroke(); } }), roughness: .6 }); v.position.set(0, 1.56, z0 + hl / 2 + .006); g.add(v);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { g.add(box(.02, .62, .62, mat(body, { pattern: 'louver', scale: .62 }), s * .755, 1.46, z0 + 1.1 - i * .74)); }
  // 駕駛室
  const cz = -1.42, cl = 1.5, C = B, T = mat(name === 'DIEMA' ? '#c65f1d' : '#2f7f70', { rough: .7 }); g.add(box(1.84, .06, cl, T, 0, 1.08, cz)); for (const s of [-1, 1]) { g.add(box(.05, .95, cl, C, s * .92, 1.55, cz), box(.05, .85, .1, C, s * .92, 2.42, cz + cl / 2 - .05), box(.05, .85, .1, C, s * .92, 2.42, cz), box(.05, .85, .1, C, s * .92, 2.42, cz - cl / 2 + .05), box(.03, .8, cl - .1, M.glass, s * .92, 2.42, cz)); } g.add(box(1.84, .95, .05, C, 0, 1.55, cz - cl / 2), box(1.84, 1.1, .05, C, 0, 1.62, cz + cl / 2)); for (const z of [cz - cl / 2, cz + cl / 2]) g.add(box(.09, .75, .06, C, 0, 2.45, z), box(.09, .75, .06, C, .88, 2.45, z), box(.09, .75, .06, C, -.88, 2.45, z), box(1.7, .66, .02, M.glass, 0, 2.45, z)); g.add(box(1.98, .1, cl + .3, H, 0, 2.88, cz), box(1.6, .08, cl + .1, H, 0, 2.96, cz));
  if (chimney === 'rear') g.add(cyl(.09, .09, .06, M.black, 0, 3.03, cz, 14), cyl(.08, .08, .14, mat('#d8412c', { rough: .3 }), 0, 3.13, cz, 14)); // 駕駛室上的紅色警示燈
  if (name === 'DIEMA') for (const s of [-1, 1]) for (const y of [1.88, 1.95]) g.add(box(.012, .03, cl, M.black, s * .95, y, cz), box(.012, .03, hl, M.black, s * .762, y, z0));
  const n = plateNo(no); n.position.set(.95, 1.72, cz + .1); n.rotation.y = Math.PI / 2; const n2 = plateNo(no); n2.position.set(-.95, 1.72, cz + .1); n2.rotation.y = -Math.PI / 2; g.add(n, n2);
  const stack = new THREE.Object3D(); if (chimney === 'mid') { g.add(cyl(.12, .12, 1.15, mat('#6b4334', { rough: .6 }), 0, 2.74, -.1, 16)); stack.position.set(0, 3.35, -.1); } else if (chimney === 'rear') { g.add(cyl(.06, .06, .8, mat('#6b4334'), .3, 2.6, -.5, 12), cyl(.09, .12, .14, H, 0, 2.27, 2, 14), sph(.14, H, 0, 2.36, 2)); stack.position.set(.3, 3.02, -.5); } else { stack.position.set(.4, 2.25, .1); g.add(cyl(.05, .05, .08, M.black, .4, 2.22, .1)); }
  const lamps = twoLamp ? [[-.18, 2.42], [.18, 2.42]] : [[-.14, 2.36], [.14, 2.36], [0, 2.6]]; for (const [x, y] of lamps) { const l = place(cyl(.11, .09, .13, mat('#fff3c4', { emissive: '#ffd970', ei: .7 })), x, y, z0 + hl / 2 - .12, Math.PI / 2); g.add(l); } g.add(cyl(.03, .03, .2, M.iron, 0, 2.25, z0 + hl / 2 - .14));
  if (exposedTank) for (const s of [-1, 1]) g.add(place(cap(.16, .55, M.red), s * .9, .68, -.1, Math.PI / 2)); if (name === 'DIEMA') { const d = sign('DIEMA', .4, .13, { bg: '#222', fg: '#eee' }); d.position.set(0, 2.1, z0 + hl / 2 + .012); g.add(d); } for (const s of [-1, 1]) g.add(rod([s * .8, 1.1, 2.5], [s * .8, 2.15, 2.5], .02, W, 6), rod([s * .98, 1.1, -.62], [s * .98, 2.3, -.62], .02, W, 6)); coupler(g, L / 2 + .12, 1); coupler(g, -L / 2 - .12, -1);
  const wheels = wheelset(g, [1.2, 0, -1.2], .32), R = rods ? [-1, 1].map(s => { const r = box(.05, .09, 2.5, mat('#ddd8c8', { rough: .3, metal: .7 }), s * .54, .54, 0); r.userData.dyn = true; g.add(r); return r; }) : []; return finishLoco(g, { wheels, rods: R, stack, r: .32, L, cab: [0, 2.42, -1.7] });
}
export const xizhouLoco = () => dieselBody({ body: '#6f2430', hood: '#7a5143', band: 1, hazard: 1, no: '933', chimney: 'mid', frame: '#f2a81d', twoLamp: 1 });
export const hitachiLoco = (no = '802') => dieselBody({ body: '#762a35', hood: '#80594b', band: 1, hazard: 1, no, chimney: 'rear', frame: '#f2a81d', rods: 1 });
export const diemaLoco = (no = '113') => dieselBody({ body: '#f09a1c', hood: '#f0a02a', band: 0, hazard: 0, no, chimney: '', frame: '#b3262b', exposedTank: 1, name: 'DIEMA' });
function finishLoco(g, o) { g.userData.dyn = true; let a = 0; Object.assign(g, o); bake(g); g.roll = d => { a += d / o.r; o.wheels.forEach(w => w.rotation.x = a); o.rods.forEach((r, i) => { const b = a + i * Math.PI / 2; r.position.y = .53 + Math.sin(-b) * .13; r.position.z = -.22 * (o.steam ? 1 : 0) + Math.cos(b) * .13; }); }; return g; }
export function wagon(kind = 'cane') {
  const g = new Group(), L = 3.6, F = M.black; g.add(box(1.4, .14, L, F, 0, .72, 0)); coupler(g, L / 2 + .05, 1); coupler(g, -L / 2 - .05, -1); const wheels = wheelset(g, [1.05, -1.05], .24); let load;
  if (kind === 'cane') { for (const z of [-1.7, -.57, .57, 1.7]) for (const s of [-1, 1]) g.add(rod([s * .66, .78, z], [s * .76, 2.05, z], .035, F, 6)); for (const y of [1.2, 1.7]) for (const s of [-1, 1]) g.add(rod([s * .72, y, -1.75], [s * .72, y, 1.75], .02, F, 6)); const r = rng(5), C = []; for (let i = 0; i < 90; i++) C.push({ x: (r() - .5) * 1.18, y: .86 + r() * 1.2, z: (r() - .5) * .35, rx: Math.PI / 2 + (r() - .5) * .08, rz: (r() - .5) * .12, c: ['#a8a254', '#8d9a46', '#b89d5a', '#c0ad69'][(r() * 4) | 0] }); load = instanced(new THREE.CylinderGeometry(.045, .045, 3.3, 6), mat('#ffffff', { rough: .8 }), C); load.userData.dyn = true; g.add(load); }
  else if (kind === 'sugar') { // 移倉糖車：平台加兩端圓角欄框，依善化糖廠影片畫面
    g.add(box(1.5, .06, L, mat('#4a4f4c', { rough: .85 }), 0, .82, 0)); for (const s of [-1, 1]) { const z = s * (L / 2 - .06); g.add(box(1.5, .55, .05, F, 0, 1.12, z), pipe([[-.74, .8, z], [-.74, 2, z], [-.66, 2.14, z], [-.5, 2.2, z], [.5, 2.2, z], [.66, 2.14, z], [.74, 2, z], [.74, .8, z]], .04, F), box(1.46, .05, .05, F, 0, 1.72, z), box(.05, 1.4, .05, F, -.25, 1.5, z), box(.05, 1.4, .05, F, .25, 1.5, z)); } }
  else if (kind === 'tank') { const t = place(cap(.62, 2.1, mat('#b9bec2', { rough: .4, metal: .5 })), 0, 1.55, 0, Math.PI / 2); g.add(t, cyl(.2, .2, .22, M.steel, 0, 2.22, 0), box(.1, .5, .3, F, 0, .95, 1), box(.1, .5, .3, F, 0, .95, -1)); }
  else { const c = mat(kind === 'blue' ? '#2456a5' : kind === 'yellow' ? '#eab020' : '#6fbf93', { rough: .5 }); g.add(box(1.5, .75, .06, c, 0, 1.2, L / 2 - .1), box(1.5, .75, .06, c, 0, 1.2, -L / 2 + .1)); for (const s of [-1, 1]) { g.add(box(.05, .7, L - .2, c, s * .73, 1.18, 0)); for (let i = 0; i < 5; i++) g.add(box(.06, 1.05, .06, c, s * .73, 2, -L / 2 + .15 + i * (L - .3) / 4)); } g.add(box(1.75, .08, L, c, 0, 2.55, 0)); for (let i = -1; i < 2; i++) g.add(box(1.2, .08, .4, M.wood, 0, 1.2, i), box(1.2, .4, .05, M.wood, 0, 1.45, i - .2)); }
  bake(g); let a = 0; g.userData.dyn = true; g.L = L; g.load = load; g.roll = d => { a += d / .24; wheels.forEach(w => w.rotation.x = a); }; return g;
}

/** 把素色零件改用少數幾種共用材質，顏色寫進頂點；之後再 bake，每台機具只剩幾次繪製 */
const FUSE = new Map();
export function fuse(root) {
  const walk = o => { for (const c of o.children) { if (c.userData.dyn) continue; walk(c); const m = c.material; if (!c.isMesh || c.isInstancedMesh || Array.isArray(m) || !m.isMeshStandardMaterial || m.map || m.normalMap || m.bumpMap || m.transparent || m.vertexColors || m.side !== THREE.FrontSide || m.emissive.getHex()) continue;
    const ro = m.roughness < .42 ? .32 : m.roughness < .68 ? .54 : .82, me = m.metalness > .2 ? .42 : 0, k = ro + '|' + me; let q = FUSE.get(k); if (!q) { q = new THREE.MeshStandardMaterial({ roughness: ro, metalness: me, vertexColors: true }); q.userData.shared = true; FUSE.set(k, q); }
    const g = c.geometry.clone(), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) m.color.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); c.geometry = g; c.material = q; } }; walk(root); return root;
}

/* ---------- 靜態合批：同材質合併，大幅減少 draw call ---------- */
export function bake(root) {
  root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), by = new Map(), rm = [];
  const walk = o => { for (const c of o.children) { if (c.userData.dyn) continue; if (c.isMesh && !c.isInstancedMesh && !Array.isArray(c.material) && c.geometry.attributes.uv && !c.morphTargetInfluences) { const k = c.material.uuid + (c.castShadow ? 1 : 0); (by.get(k) || by.set(k, { m: c.material, s: c.castShadow, l: [] }).get(k)).l.push(c); } walk(c); } }; walk(root);
  for (const { m, s, l } of by.values()) { if (l.length < 2) continue; const gs = l.map(c => { let g = c.geometry.index ? c.geometry.toNonIndexed() : c.geometry.clone(); for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', ...(m.vertexColors ? ['color'] : [])].includes(n)) g.deleteAttribute(n); g.morphAttributes = {}; g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, c.matrixWorld)); return g; }); const g = THREE.mergeGeometries(gs); if (!g) continue; const M0 = new Mesh(g, m); M0.castShadow = s; M0.receiveShadow = true; M0.userData.baked = true; rm.push(...l); root.add(M0); }
  for (const c of rm) { if (c.children.length) { const p = c.parent, h = new Group(); h.position.copy(c.position); h.quaternion.copy(c.quaternion); h.scale.copy(c.scale); [...c.children].forEach(k => h.add(k)); p.add(h); } c.parent.remove(c); c.geometry.dispose(); } return root;
}
export { THREE };
