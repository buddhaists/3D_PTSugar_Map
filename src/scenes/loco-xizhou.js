// 溪州牌內燃機車 933 號：外形、駕駛艙與儀表板
// 依據：933 號側面近照（車身、銘牌、走行部）、網站原有的車頭斜面照與「溪州牌駕駛室」照片（橫式儀表板）
// 儀表箱斜面、座椅、手煞車輪與窗邊齒條參考同型車的駕駛室照片；車尾與儀表用途是推測，見 README「資料的限制」
// 座標：車頭（引擎蓋）朝 +z，軌面高 .23，車架上緣 1.05
import { THREE, box, group, place, at, mat, M, canvasTex, rng, clamp, bake, FONT } from '../core/kit.js';
import { HALF, MAROON, BROWN, TURQ, ORANGE, EMBLEM, AW, AH, R, poly, rr, plate, side, xcyl, zcyl, cyl, rod, pipe, torus, sph, bolt, face, uvTo, nm, decal, disc, cut, WING, treadMat, gaugeOf, ballLever, drawHazard, drawNo, drawWing, drawLens, headlamp, louverV } from './loco-parts.js';

const L = 5.07, FRONT = L / 2, REAR = -L / 2;
const DECK = 1.05, HOOD = 2.22, HZ0 = -.68, HZ1 = 2.28, HW = .78, CW = .92, CZ0 = -2.46, CZ1 = HZ0;
const BAND0 = 1.77, BAND1 = 1.89, WZ = -1.295, DZ = -2.165; // 白線、側窗與車門的位置

/* ---------- 貼圖 ---------- */
const SMALL = ['water', 'oil', 'amp', 'volt', 'temp', 'fuel'];
Object.assign(R, { x_hazard: [0, 0, 1024, 360], x_no: [1040, 0, 320, 150], x_wing: [1370, 0, 290, 150], x_name: [1040, 160, 640, 138], x_lens: [1700, 0, 220, 220], x_warn: [1040, 310, 330, 190], x_paint: [1390, 310, 330, 170], x_rpm: [0, 380, 300, 300], x_air: [310, 380, 300, 300], x_speed: [620, 380, 300, 300] });
SMALL.forEach((k, i) => R['x_' + k] = [i * 240, 700, 232, 232]);
let atlas; const texture = () => atlas ||= (() => {
  const t = canvasTex(AW, AH, g => {
    drawHazard(g, R.x_hazard); drawNo(g, R.x_no, '933'); g.fillStyle = MAROON; g.fillRect(...R.x_wing); drawWing(g, R.x_wing); drawLens(g, R.x_lens);
    // 製造銘牌：照原樣由右往左讀「溪州牌柴油機車」
    { const [x, y, w, h] = R.x_name; g.fillStyle = MAROON; g.fillRect(x, y, w, h); g.strokeStyle = EMBLEM; g.lineWidth = 12; g.strokeRect(x + 6, y + 6, w - 12, h - 12); g.fillStyle = EMBLEM; for (const [a, b] of [[20, 20], [w - 20, 20], [20, h - 20], [w - 20, h - 20], [w / 2, 12], [w / 2, h - 12]]) { g.beginPath(); g.arc(x + a, y + b, 11, 0, 7); g.fill(); } g.fillStyle = '#f0f0ea'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 72px ${FONT}`; [...'車機油柴牌州溪'].forEach((c, i) => g.fillText(c, x + 71 + i * 83, y + h / 2 + 4)); }
    { const [x, y, w, h] = R.x_warn; g.fillStyle = '#e4e2da'; g.fillRect(x, y, w, h); g.strokeStyle = '#a9a69c'; g.lineWidth = 5; g.strokeRect(x + 4, y + 4, w - 8, h - 8); g.fillStyle = '#b5563f'; g.font = `700 50px ${FONT}`; g.fillText('請勿攀爬', x + 130, y + 55); g.fillText('以策安全', x + 200, y + 118); g.fillStyle = 'rgba(181,86,63,.55)'; g.fillRect(x + 120, y + 160, 170, 7); }
    { const [x, y, w, h] = R.x_paint; g.fillStyle = MAROON; g.fillRect(x, y, w, h); g.fillStyle = '#dcdad2'; g.font = `900 62px ${FONT}`; g.fillText('請勿攀爬', x + w / 2, y + 48); g.fillText('以策安全', x + w / 2, y + 124); }
    const D = (k, o) => face(g, R['x_' + k], o), dark = { bg: '#17191a', fg: '#e9e4d2' }, old = { bg: '#8d6f58', fg: '#241a14' };
    D('rpm', { ...dark, min: 0, max: 2500, step: 500, unit: 'r/min', num: 21 }); D('air', { ...old, min: 0, max: 10, step: 2, unit: 'kg/cm²' }); D('speed', { ...old, min: 0, max: 50, step: 10, unit: 'km/h' });
    D('water', { ...dark, min: 40, max: 120, step: 20, unit: '°C' }); D('oil', { ...dark, min: 0, max: 8, step: 2, unit: 'kg/cm²' }); D('amp', { ...dark, min: -60, max: 60, step: 30, unit: 'A', num: 24 }); D('volt', { ...dark, min: 16, max: 32, step: 4, unit: 'V' }); D('temp', { ...dark, bg: '#4b3627', min: 40, max: 140, step: 20, unit: '°C', num: 23 }); D('fuel', { ...dark, bg: '#5d4a2c', min: 0, max: 4, step: 1, unit: '', fmt: v => ['E', '', '½', '', 'F'][v] });
  });
  t.anisotropy = 8; const m = new THREE.MeshStandardMaterial({ map: t, roughness: .55, metalness: .05 }); m.userData.shared = true; return m;
})();

/* ---------- 車身 ---------- */
function shell(g, A) {
  const B = mat(MAROON, { rough: .5 }), H = mat(BROWN, { rough: .55 }), W = mat('#e9e8e2', { rough: .6 }), O = mat(ORANGE, { rough: .5 }), K = M.black, D = mat('#35171b', { rough: .7 }), T = mat(TURQ, { rough: .55 }), RB = mat('#1d1c1c', { rough: .75 }), AL = mat('#c6cbcb', { rough: .35, metal: .5 });
  const lamp = (...q) => headlamp(g, A, H, 'x_lens', ...q);

  /* 車架：橘色側梁和方框踏板 */
  g.add(box(2.04, .05, L, mat('#69303a', { rough: .75 }), 0, DECK - .025, 0), box(1.3, .2, L - .1, K, 0, .9, 0));
  for (const s of [-1, 1]) {
    g.add(box(.06, .13, L, O, s * 1.02, .975, 0));
    for (const [e, d, w, y] of [[FRONT, -1, .67, .52], [REAR, 1, .84, .46]]) g.add(box(.07, .98 - y, .14, O, s * 1.018, (.98 + y) / 2, e + d * .07), box(.06, .93 - y, .08, O, s * 1.02, (.93 + y) / 2 + .03, e + d * (w - .04)), box(.06, .08, w - .05, O, s * 1.02, y + .04, e + d * (w / 2 - .02)), xcyl(.04, .06, O, s * 1.02, y + .04, e + d * (w - .04), 14), box(.34, .025, w - .16, mat('#34383a', { rough: .6, metal: .3 }), s * .84, y + .09, e + d * w / 2), box(.025, .44, w - .1, K, s * .67, .75, e + d * w / 2), box(.34, .4, .02, K, s * .84, .74, e + d * (w - .02)));
  }

  /* 引擎蓋 */
  const hl = HZ1 - HZ0, hz = (HZ0 + HZ1) / 2, cap = poly([[-HW, BAND1], [HW, BAND1]]); cap.lineTo(HW, HOOD - .1); cap.quadraticCurveTo(HW, HOOD - .01, HW - .1, HOOD); cap.quadraticCurveTo(0, HOOD + .05, -HW + .1, HOOD); cap.quadraticCurveTo(-HW, HOOD - .01, -HW, HOOD - .1);
  g.add(box(HW * 2, BAND0 - DECK, hl, B, 0, (BAND0 + DECK) / 2, hz), box(HW * 2 + .004, BAND1 - BAND0, hl + .004, W, 0, (BAND0 + BAND1) / 2, hz), plate(cap, [], hl, H, 0, 0, HZ0), box(HW * 2 + .012, .02, .02, D, 0, HOOD - .13, 1.68));
  for (const s of [-1, 1]) {
    const X = s * HW, col = y => y > BAND1 ? H : y > BAND0 ? W : B;
    for (const z of [1.68, 1.07, .5, -.08, -.65]) g.add(box(.006, HOOD - DECK - .13, .012, D, X, (HOOD + DECK) / 2 - .05, z)); g.add(box(.006, .012, 2.33, D, X, 2.11, .515), box(.006, .012, 2.33, D, X, DECK + .06, .515));
    for (const z of [1.353, .811, .205, -.317]) for (let i = 0; i < 13; i++) { const y = 1.55 + i * .0375; if (Math.abs(y - BAND0) < .009 || Math.abs(y - BAND1) < .009) continue; g.add(place(box(.03, .009, .4, col(y), 0, 0, 0), X + s * .008, y, z, 0, 0, s * -.75), box(.005, .013, .38, D, X, y - .012, z)); } // 四片側門的百葉窗
    for (const z of [1.09, -.05]) g.add(pipe([[X, 1.59, z], [X + s * .035, 1.59, z], [X + s * .035, 1.7, z], [X, 1.7, z]], .008, B, 6)); for (const z of [1.07, -.08]) g.add(zcyl(.016, .02, H, X + s * .012, 2.13, z, 10), torus(.014, .004, M.brass, X + s * .02, 2.09, z)); // 門把與吊扣
    for (const z of [1.65, .5, -.61]) for (const [y, m] of [[2.02, H], [1.27, B]]) { g.add(box(.02, .085, .035, D, X + s * .01, y, z)); for (const e of [-1, 1]) g.add(pipe([[X, y + .04, z + e * .045], [X + s * .03, y + .04, z + e * .045], [X + s * .03, y - .04, z + e * .045], [X, y - .04, z + e * .045]], .005, m, 5)); } // 扣鎖
    for (const z of [2.24, 1.74]) g.add(pipe([[X, 2.06, z], [X + s * .07, 2.06, z], [X + s * .07, 1.22, z], [X, 1.22, z]], .016, W, 8)); for (const y of [1.8, 1.39]) g.add(rod([X + s * .07, y, 2.27], [X + s * .07, y, 1.71], .014, W, 8)); // 兩橫桿的白色爬梯
    const tx = s * .68; g.add(pipe([[tx, 2.17, 1.62], [tx, 2.27, 1.58], [tx, 2.27, -.44], [tx, 2.17, -.48]], .014, W, 8), pipe([[tx, 2.17, 2.2], [tx, 2.29, 2.16], [tx, 2.29, 1.78], [tx, 2.17, 1.73]], .014, W, 8), pipe([[s * .22, 2.2, 2.22], [s * .24, 2.33, 2.22], [s * .66, 2.32, 2.22], [s * .68, 2.17, 2.22]], .014, W, 8)); for (const z of [.95, .2]) g.add(rod([tx, 2.18, z], [tx, 2.27, z], .012, W, 6));
    for (const [a, b, m] of [[DECK, BAND0, B], [BAND0, BAND1, W]]) g.add(box(CW - HW, b - a, .006, m, s * (CW + HW) / 2, (a + b) / 2, CZ1 + .002)); g.add(box(.012, .3, .05, B, s * (HW + .01), 1.55, -.665));
  }
  // 中型煙囪：立在引擎蓋中段，是溪州牌最好認的特徵
  const pipeM = mat('#7d5344', { rough: .6 }); g.add(cyl(.087, .087, .82, pipeM, 0, 2.63, .78, 26), cyl(.09, .09, .02, H, 0, 3.0, .78, 26), cyl(.078, .078, .006, K, 0, 3.041, .78, 22), cyl(.12, .125, .02, H, 0, 2.245, .78, 24)); const stack = new THREE.Object3D(); stack.position.set(0, 3.06, .78); g.add(stack); g.stack = stack;
  g.add(cyl(.085, .125, .035, mat('#4a322b', { rough: .5 }), 0, 2.285, -.155, 26), cyl(.12, .12, .03, H, 0, 2.255, -.155, 26), cyl(.045, .05, .04, H, 0, 2.26, 1.47, 14), cyl(.06, .05, .014, K, 0, 2.285, 1.47, 14)); // 低矮的圓蓋與加注口

  /* 車頭正面 */
  const zf = HZ1 + .004, gw = .56; g.add(box(gw * 2, .98, .012, mat('#141314', { rough: .9 }), 0, 1.6, zf)); louverV(g, zf, gw, { B, W, H }, 1.15, .72, 2);
  for (const s of [-1, 1]) g.add(box(.035, 1.04, .075, B, s * (gw + .012), 1.6, zf + .03)); g.add(box(gw * 2 + .06, .03, .075, H, 0, 2.11, zf + .03), box(gw * 2 + .06, .03, .075, B, 0, 1.09, zf + .03)); for (const x of [-.7, -.35, 0, .35, .7]) g.add(bolt(x, 2.165, HZ1 + .006, H));
  // 兩顆並排的大頭燈
  for (const s of [-1, 1]) { lamp(s * .17, 2.42, 2.06, .125, 1); g.add(cyl(.02, .026, .12, H, s * .17, 2.27, 2.0, 12), box(.09, .012, .1, H, s * .17, 2.235, 2.0)); } g.add(box(.3, .025, .03, H, 0, 2.31, 2.0));
  // 踏板前緣的彎管
  g.add(pipe([[-.98, 1.07, FRONT - .05], [-.9, 1.13, FRONT - .03], [.9, 1.13, FRONT - .03], [1.0, 1.07, FRONT - .08], [1.06, 1.02, FRONT - .2]], .014, AL, 8), cyl(.03, .036, .13, K, -.93, 1.13, FRONT - .12, 12), sph(.03, K, -.93, 1.2, FRONT - .12, 12));

  /* 駕駛室：正面兩扇上掀窗，沒有儀表塔 */
  const Tp = mat(TURQ, { pattern: 'plaster', scale: .8, rough: .6 }), end = () => { const s = poly([[-CW, DECK], [CW, DECK], [CW, 2.92]]); s.quadraticCurveTo(0, 3.24, -CW, 2.92); s.lineTo(-CW, DECK); return s; };
  const FX = [-.46, .46], win = () => FX.map(x => rr(x, 2.57, .74, .55, .1)), rw = () => [-1, 1].map(s => rr(s * .45, 2.57, .72, .55, .1));
  g.add(plate(end(), win(), .02, H, 0, 0, CZ1 - .02), plate(end(), win(), .015, Tp, 0, 0, CZ1 - .036), plate(end(), rw(), .02, H, 0, 0, CZ0), plate(end(), rw(), .015, Tp, 0, 0, CZ0 + .021), box(CW * 2, BAND0 - DECK, .006, B, 0, (BAND0 + DECK) / 2, CZ0 - .002), box(CW * 2, BAND1 - BAND0, .008, W, 0, (BAND0 + BAND1) / 2, CZ0 - .003), pipe([[-.72, 2.17, CZ0], [-.72, 2.17, CZ0 - .06], [.72, 2.17, CZ0 - .06], [.72, 2.17, CZ0]], .014, W, 8));
  const wall = () => poly([[CZ0, DECK], [CZ1, DECK], [CZ1, 2.93], [CZ0, 2.93]]), holes = () => [rr(WZ, 2.505, .98, .78, .015), rr(DZ, 1.955, .54, 1.79, .03)];
  for (const s of [-1, 1]) {
    const X = s * CW, o = d => s > 0 ? CW - d : -CW, ry = s * HALF; g.add(side(wall(), holes(), .02, H, o(.02)), side(wall(), holes(), .015, Tp, s > 0 ? CW - .036 : -CW + .021));
    for (const [z, w] of [[(CZ1 - 1.895) / 2, 1.215], [(CZ0 - 2.435) / 2, .025]]) g.add(box(.006, BAND0 - DECK, w, B, X + s * .002, (BAND0 + DECK) / 2, z), box(.008, BAND1 - BAND0, w, W, X + s * .003, (BAND0 + BAND1) / 2, z));
    // 推拉窗：前半打開，兩片玻璃疊在後半
    g.add(box(.03, .03, 1.04, AL, X + s * .006, 2.9, WZ), box(.03, .03, 1.04, AL, X + s * .006, 2.11, WZ)); for (const e of [-1, 1]) g.add(box(.03, .82, .03, AL, X + s * .006, 2.505, WZ + e * .505));
    for (const [z, k] of [[-1.53, .004], [-1.5, -.014]]) { g.add(box(.008, .7, .45, M.glass, X - s * .012 + s * k, 2.505, z)); for (const e of [-1, 1]) g.add(box(.015, .75, .026, AL, X - s * .012 + s * k, 2.505, z + e * .237), box(.015, .026, .5, AL, X - s * .012 + s * k, 2.505 + e * .362, z)); }
    for (const z of [-1.85, -2.445]) g.add(pipe([[X, 2.58, z], [X + s * .06, 2.58, z], [X + s * .06, 1.48, z], [X, 1.48, z]], .016, W, 8));
    // 車門退縮在門框裡，圓角大窗有黑色膠條
    const q = s * .845, dz = z => rr(z, 2.42, .4, .64, .09), door = () => poly([[-2.43, DECK + .03], [-1.9, DECK + .03], [-1.9, 2.84], [-2.43, 2.84]]); g.add(side(door(), [dz(DZ)], .014, H, q - .007), side(door(), [dz(DZ)], .008, T, q - s * .011 - .004), side(rr(DZ, 2.42, .43, .67, .1, THREE.Shape), [rr(DZ, 2.42, .37, .61, .08)], .026, RB, q - .013), box(.008, .64, .4, M.glass, q, 2.42, DZ), box(.006, BAND0 - DECK - .03, .53, B, q + s * .009, (BAND0 + DECK) / 2 + .015, DZ), box(.008, BAND1 - BAND0, .53, W, q + s * .009, (BAND0 + BAND1) / 2, DZ), box(.09, .02, .54, treadMat(), s * .885, DECK + .012, DZ), box(.02, .1, .02, K, q + s * .02, 1.97, DZ + .22), decal(A, 'x_warn', .3, .17, q + s * .012, 1.985, DZ - .02, ry), decal(A, 'x_paint', .31, .16, q + s * .0135, 1.62, DZ, ry));
    for (const z of [-2.428, -1.902]) for (const [a, b, m] of [[DECK, BAND0, B], [BAND0, BAND1, W], [BAND1, 2.85, H]]) g.add(box(.07, b - a, .016, m, s * .886, (a + b) / 2, z)); g.add(box(.07, .016, .54, H, s * .886, 2.843, DZ));
    g.add(box(.012, .17, .34, K, X + s * .003, 1.64, -1.278), decal(A, 'x_no', .33, .155, X + s * .0105, 1.64, -1.278, ry), cut(A, 'x_wing', WING, .28, .145, X + s * .009, 1.465, -1.268, ry), box(.01, .12, .54, K, X + s * .003, 1.2, -1.29), decal(A, 'x_name', .53, .114, X + s * .0095, 1.2, -1.29, ry));
  }

  /* 車頂：弧形，前後都伸出屋簷 */
  const roof = (w, y, t) => { const s = poly([[-w, y - .1], [-w + .015, y + .02]]); s.quadraticCurveTo(-w + .03, y + .07, -w + .12, y + .09); s.quadraticCurveTo(0, y + .32, w - .12, y + .09); s.quadraticCurveTo(w - .03, y + .07, w - .015, y + .02); s.lineTo(w, y - .1); s.lineTo(w - .02, y - .1); s.lineTo(w - .04, y); s.quadraticCurveTo(0, y + .32 - t * 2, -w + .04, y); s.lineTo(-w + .02, y - .1); return s; };
  g.add(plate(roof(1.05, 2.97, .02), [], 2.16, H, 0, 0, -2.73), box(1.86, .02, 1.74, T, 0, 2.925, -1.57), box(.02, .03, 2.16, H, 1.045, 2.88, -1.65), box(.02, .03, 2.16, H, -1.045, 2.88, -1.65));
  // 屋簷前方：雙喇叭、護網裡的警示燈座、兩顆小圓燈
  const bz = -.68; g.add(cyl(.085, .09, .025, K, .24, 3.16, bz, 18)); for (let i = 0; i < 6; i++) { const c = .24 + Math.cos(i * 1.047) * .08, d = bz + Math.sin(i * 1.047) * .08; g.add(rod([c, 3.16, d], [c, 3.33, d], .005, H, 5)); } for (const y of [3.25, 3.33]) { const t = torus(.08, .005, H, .24, y, bz); t.rotation.x = HALF; g.add(t); }
  for (const [x, l] of [[-.14, .3], [-.3, .22]]) g.add(zcyl(.016, l, H, x, 3.2, -.8 + l / 2, 12), place(cyl(.055, .016, .1, H, 0, 0, 0, 20), x, 3.2, -.76 + l, HALF), place(torus(.055, .005, H), x, 3.2, -.71 + l), zcyl(.034, .03, K, x, 3.2, -.8, 14), box(.03, .07, .04, H, x, 3.155, -.78));
  for (const x of [-.1, .1]) { lamp(x, 2.965, -.63, .05, 1); }
  /* 上掀窗與撐桿：前後各兩扇 */
  for (const [d, xs, w] of [[1, FX, .4], [-1, [-.45, .45], .37]]) for (const x of xs) {
    const z = d > 0 ? CZ1 : CZ0, open = d > 0 ? 1.06 : .5, F = new THREE.Group(), fr = () => poly([[-w, 0], [w, 0], [w, -.46], [w - .07, -.58], [-w + .07, -.58], [-w, -.46]]), h = () => [rr(0, -.3, w * 2 - .13, .43, .07)];
    F.add(plate(fr(), h(), .014, H, 0, 0, d > 0 ? 0 : -.014), plate(fr(), h(), .012, T, 0, 0, d > 0 ? -.013 : .001), plate(rr(0, -.3, w * 2 - .1, .46, .08, THREE.Shape), [rr(0, -.3, w * 2 - .16, .4, .06)], .03, RB, 0, 0, -.015)); const gl = box(w * 2 - .14, .42, .008, mat('#c6d6d4', { rough: .2, opacity: .34, side: 1 }), 0, -.3, 0); gl.castShadow = false; F.add(gl);
    for (const e of [-1, 1]) F.add(box(.05, .025, .03, H, e * w * .65, .01, 0), torus(.018, .006, T, e * w * .5, -.57, -d * .03), box(.03, .04, .035, T, e * w * .5, -.54, -d * .02)); place(F, x, 2.87, z + d * .012, -d * open); g.add(F);
    const y1 = Math.cos(open) * .4, z1 = Math.sin(open) * .4; for (const e of [-1, 1]) { const a = [x + e * (w - .01), 2.34, z - d * .02], b = [x + e * (w - .02), 2.87 - y1, z + d * z1]; g.add(rod(a, b, .01, T, 7), rod(a, a.map((v, i) => v + (b[i] - v) * .5), .014, T, 8)); }
  }

  /* 端梁與自動連結器 */
  for (const d of [1, -1]) {
    const z = d * (FRONT + .012), pts = [[-1.05, 1.04], [1.05, 1.04], [1.05, .5], [.78, .3], [.36, .3], [.24, .5], [-.24, .5], [-.36, .3], [-.78, .3], [-1.05, .5]], pg = uvTo(new THREE.ShapeGeometry(poly(pts)), 'x_hazard', [-1.05, .3, 2.1, .74]); g.add(plate(poly(pts), [], .045, K, 0, 0, d > 0 ? FRONT - .035 : -FRONT - .01), place(nm(new THREE.Mesh(pg, A)), 0, 0, z, 0, d > 0 ? 0 : Math.PI)); for (const s of [-1, 1]) for (const y of [.55, .92]) g.add(bolt(s * .9, y, z + d * .005, O)); 
    // 緩衝箱：兩側厚鐵板，下方有層層鐵片
    g.add(box(.5, .34, .1, K, 0, .8, z + d * .05), box(.36, .22, .22, K, 0, .74, z + d * .12)); for (const s of [-1, 1]) g.add(box(.045, .52, .16, K, s * .21, .7, z + d * .09)); for (let i = 0; i < 5; i++) g.add(box(.4, .02, .16, M.iron, 0, .44 + i * .035, z + d * .08));
    // 連結器鈎頭：頸部、鈎舌與插銷
    const c = new THREE.Group(), jaw = poly([[-.13, 0], [.12, 0], [.15, .1], [.15, .2], [.09, .24], [.05, .17], [-.01, .13], [-.06, .17], [-.06, .25], [-.13, .28], [-.17, .2], [-.17, .08]]), kn = poly([[.02, .13], [.14, .17], [.13, .27], [.04, .3], [-.01, .26], [.05, .22]]), J = plate(jaw, [], .2, K), Q = plate(kn, [], .17, M.iron); place(J, 0, .84, 0, HALF); place(Q, 0, .825, 0, HALF); c.add(box(.15, .15, .24, K, 0, .74, -.08), J, Q, cyl(.022, .022, .26, M.iron, .1, .75, .2, 12), cyl(.034, .034, .02, K, .1, .885, .2, 12), rod([-.1, .88, .05], [-.42, .9, .02], .01, K, 6)); at(c, 0, 0, z + d * .22, d > 0 ? 0 : Math.PI); g.add(c);
    g.add(pipe([[.5, .86, z], [.5, .84, z + d * .08], [.5, .7, z + d * .12], [.47, .5, z + d * .1]], .022, K, 10), zcyl(.035, .03, K, .5, .86, z + d * .02, 12)); // 煞車軟管
  }
}

/* ---------- 走行部：車輪藏在外側車架裡，沒有連動桿 ---------- */
const AX = [.9, -.1, -1.08], WR = .32, WY = .55;
function running(g) {
  const K = M.black, I = M.iron, dk = mat('#2b2a2a', { rough: .65, metal: .3 }), wheels = [];
  for (const s of [-1, 1]) {
    const X = s * .72; g.add(box(.05, .15, 3.7, dk, s * .68, .885, -.09), box(.07, .035, 3.7, K, s * .7, .8, -.09), box(.03, .05, 2.75, K, X, .37, -.09));
    for (const z of AX) {
      g.add(box(.1, .25, .25, dk, X, WY + .02, z), box(.03, .19, .19, K, X + s * .06, WY + .02, z), xcyl(.088, .06, dk, X + s * .08, WY, z, 22), xcyl(.07, .05, I, X + s * .12, WY, z, 20), xcyl(.022, .02, K, X + s * .15, WY, z, 6)); for (const a of [-1, 1]) for (const b of [-1, 1]) g.add(xcyl(.014, .03, I, X + s * .085, WY + .02 + a * .1, z + b * .1, 6)); // 軸箱與軸端圓蓋
      for (const e of [-1, 1]) { const q = z + e * .2; g.add(box(.12, .44, .035, K, X, .6, q), box(.12, .03, .15, K, X, .4, z + e * .27), box(.1, .03, .13, K, X, .8, z + e * .27)); for (let i = 0; i < 5; i++) { const t = torus(.036, .011, I, X, .47 + i * .055, z + e * .28); t.rotation.x = HALF; g.add(t); } g.add(cyl(.014, .014, .42, dk, X, .6, z + e * .28, 8), xcyl(.02, .03, I, X + s * .05, .52, z + e * .155, 8), xcyl(.02, .03, I, X + s * .05, .66, z + e * .155, 8)); } // 導框與圈狀彈簧
    }
    for (const z of [.4, -.59]) g.add(box(.05, .1, .34, dk, s * .68, .72, z), place(box(.04, .4, .04, K), s * .6, .6, z, .15), rod([s * .6, .42, z - .3], [s * .6, .42, z + .3], .013, K, 6)); g.add(rod([s * .74, .94, 1.72], [s * .66, .48, 1.48], .02, K, 8), zcyl(.11, .5, dk, s * .5, .68, -1.62, 20), rod([s * .66, .7, 1.8], [s * .66, .7, 1.3], .016, K, 6));
  }
  for (const z of AX) { const w = new THREE.Group(); w.userData.dyn = true; w.position.set(0, WY, z); w.add(xcyl(.05, 1.3, I, 0, 0, 0, 12)); for (const s of [-1, 1]) w.add(xcyl(WR, .09, K, s * .43, 0, 0, 30), xcyl(WR + .035, .025, I, s * .375, 0, 0, 30), xcyl(WR - .05, .1, dk, s * .43, 0, 0, 30), box(.02, .1, .1, I, s * .485, .19, 0)); g.add(w); wheels.push(w); }
  return wheels;
}

/* ---------- 駕駛艙 ----------
   內裝座標（掛在轉了 180° 的群組裡）：x 向右、z 向後遞增，前牆在 z = F */
const Y0 = DECK + .02, F = .716;
/** 五輻條小手輪閥，面向 +z */
const handwheel = (r, m, a = 0) => { const o = group(torus(r, r * .14, m), zcyl(r * .3, .03, m, 0, 0, 0, 12)); for (let i = 0; i < 5; i++) { const q = a + i * 1.2566; o.add(rod([0, 0, 0], [Math.cos(q) * r, Math.sin(q) * r, 0], r * .1, m, 5)); } return o; };

function interior(g, A) {
  const G = new THREE.Group(); G.rotation.y = Math.PI; g.add(G); const T = mat(TURQ, { rough: .55 }), Td = mat('#609b8f', { rough: .6 }), Tl = mat('#88c0b4', { rough: .5 }), Tp = mat(TURQ, { pattern: 'plaster', scale: .8, rough: .6 }), K = mat('#15141a', { rough: .25 }), hole = mat('#0e1716', { rough: .95 }), rust = mat('#5b4438', { rough: .9 }), P = treadMat(), live = {}, r = rng(33), add = (...o) => G.add(...o);
  const wire = (p, q, m) => { const t = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(a => new THREE.Vector3(...a))), p.length * 5, q, 5), m); t.castShadow = false; t.receiveShadow = true; add(t); };

  /* 地板與落葉 */
  add(box(1.78, .025, 1.72, P, 0, DECK + .008, F + .86)); for (const x of [-.36, .3]) add(box(.006, .004, 1.7, mat('#1f3431'), x, Y0 + .001, F + .86)); for (const z of [1.45, 2.0]) add(box(1.74, .004, .006, mat('#1f3431'), 0, Y0 + .001, z)); for (let i = 0; i < 30; i++) { const l = box(.022, .002, .013, mat(['#8a4a2c', '#a9673a', '#6d4630'][i % 3]), (r() - .5) * 1.6, Y0 + .003, F + .1 + r() * 1.5, r() * 6); l.castShadow = false; add(l); }

  /* 前牆：窗下的長檯面與內縮的牆板 */
  add(box(1.76, .05, .27, Tp, 0, 2.055, F + .135), box(1.76, .09, .02, T, 0, 2.025, F + .27), box(1.76, .05, .03, T, 0, 2.27, F + .012), box(1.76, .9, .02, Td, 0, 1.52, F + .03)); for (const x of [-.82, .82]) add(box(.05, .96, .22, T, x, 1.55, F + .12)); for (const [x, w] of [[-.6, .34], [.62, .34]]) add(plate(rr(x, 1.5, w, .56, .02, THREE.Shape), [], .008, T, 0, 0, F + .04)); for (let i = 0; i < 9; i++) for (const y of [2.08]) add(cyl(.007, .007, .006, Tl, -.84 + i * .21, y + .002, F + .24, 6));

  /* 橫式儀表箱：九個圓表排成一列 */
  const bz = F + .27, tl = -.477, FC = place(group(), 0, 2.215, F + .197, tl), prof = poly([[.02, 2.07], [.27, 2.07], [.12, 2.36], [.02, 2.36]]); G.add(FC);
  { const m = plate(prof, [], 1, Tp); m.rotation.y = -HALF; m.position.set(.5, 0, F); add(m); } for (const s of [-1, 1]) FC.add(box(.012, .33, .008, T, s * .496, 0, .003)); FC.add(box(1, .008, .008, Tl, 0, .163, .001));
  for (const x of [-.47, -.24, 0, .24, .47]) for (const y of [-.14, .14]) FC.add(zcyl(.006, .005, Td, x, y, .001, 8)); add(box(.13, .012, .03, Td, -.36, 2.366, F + .07), cyl(.016, .02, .03, Td, -.36, 2.38, F + .07, 10));
  const Q = (k, rad, x, o) => { gaugeOf(A, FC, live, 'x_' + k, rad, x, 0, 0, { plateOf: false, ...o }); FC.add(place(torus(rad * 1.09, rad * .11, Tl, 0, 0, 0, 6.2832, 30), x, 0, .003), zcyl(.0045, .005, Td, x, rad * 1.3, .001, 6)); };
  Q('air', .056, -.396, { min: 0, max: 10 }); Q('water', .028, -.288, { min: 40, max: 120, light: 1, v0: 42 }); Q('oil', .028, -.208, { min: 0, max: 8, light: 1 }); Q('amp', .028, -.125, { min: -60, max: 60, light: 1, v0: 0 }); Q('rpm', .056, -.017, { min: 0, max: 2500, light: 1 }); Q('volt', .028, .09, { min: 16, max: 32, light: 1, v0: 24 }); Q('temp', .029, .175, { min: 40, max: 140, light: 1, v0: 42 }); Q('fuel', .029, .256, { min: 0, max: 4, light: 1, v0: 2.8 }); Q('speed', .06, .384, { min: 0, max: 50 });

  /* 斜桌面：形狀座標 y 向下是靠近司機，z 向上 */
  const S = place(group(), 0, 2.06, bz, -(HALF - .12)), dk = poly([[-.5, 0], [.5, 0], [.58, -.38], [-.58, -.38]]), hx = .145, hy = -.17; const oval = new THREE.Path(); oval.absarc(hx, hy, .088, 0, Math.PI * 2); G.add(S);
  S.add(plate(dk, [oval], .014, Tp), place(torus(.09, .005, T), hx, hy, .014), box(1.16, .012, .075, T, 0, -.381, -.02)); for (const s of [-1, 1]) S.add(place(box(.012, .39, .07, T), s * .54, -.19, -.02, 0, 0, s * .207));
  const hub = zcyl(.11, .1, hole, hx, hy, -.09, 28); S.add(hub); for (let i = 0; i < 11; i++) { const a = r() * 6.3, b = a + 2 + r() * 2, t = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[hx + Math.cos(a) * .085, hy + Math.sin(a) * .085, -.03], [hx + (r() - .5) * .07, hy + (r() - .5) * .07, -.012 - r() * .02], [hx + Math.cos(b) * .085, hy + Math.sin(b) * .085, -.035]].map(p => new THREE.Vector3(...p))), 8, .0032, 5), i % 3 ? K : mat(['#7a6a3a', '#5a3230'][i % 2])); t.castShadow = false; S.add(t); } // 缺了儀器的圓洞，看得到電線
  const knob = (x, y) => S.add(zcyl(.008, .04, Td, x, y, .03, 8), zcyl(.017, .016, Tl, x, y, .054, 16), zcyl(.02, .005, Td, x, y, .017, 6)), tog = (x, y, h = .034) => S.add(zcyl(.011, .009, Td, x, y, .018, 6), rod([x, y, .018], [x + .003, y + .007, .018 + h], .0045, Tl, 6));
  for (const [x, y] of [[-.47, -.045], [-.4, -.04], [-.305, -.042], [.115, -.05], [.165, -.045], [.25, -.05], [.34, -.05], [.425, -.045]]) knob(x, y); for (const [x, y, h] of [[-.215, -.055], [-.12, -.06], [-.075, -.045, .05], [-.03, -.06], [-.03, -.125], [.04, -.03, .06], [.07, -.05]]) tog(x, y, h);
  for (const x of [-.25, .285]) { const d = new THREE.Mesh(new THREE.SphereGeometry(.045, 20, 8, 0, 6.2832, 0, HALF), T); d.castShadow = true; d.scale.set(1.1, .6, .75); S.add(place(d, x, -.018, .014, HALF), box(.07, .006, .012, K, x, -.055, .02)); } // 半圓形的小燈罩
  S.add(zcyl(.02, .035, Tl, -.03, -.255, .03, 16, .036), box(.075, .012, .022, Tl, -.03, -.255, .05), sph(.014, Tl, -.03, -.255, .056, 12), zcyl(.04, .006, Td, -.03, -.255, .016, 6)); for (const [x, y] of [[-.46, -.34], [-.2, -.345], [.12, -.345], [.5, -.33], [-.44, -.1], [.46, -.12]]) S.add(zcyl(.006, .004, Td, x, y, .015, 6));
  // 桌面下的托架
  for (const s of [-1, 1]) { const c = plate(poly([[-.2, 2.05], [.37, 2.0], [.37, 1.86], [.1, 1.7], [-.2, 1.7]]), [], .02, Tp); c.rotation.y = -HALF - s * .207 * .6; c.position.set(s * .5 + (s > 0 ? .02 : 0), 0, bz); add(c); } add(rod([-.46, 1.93, bz + .33], [.46, 1.93, bz + .33], .014, T, 8), box(.9, .012, .3, Td, 0, 1.99, bz + .15));

  /* 桌邊垂下的兩支把手：左邊握把是黑色 */
  const grips = [[-.5, K], [.5, Tl]].map(([x, m]) => { const o = new THREE.Group(); o.userData.dyn = true; o.position.set(x, 1.9, bz + .33); const s = Math.sign(x); o.add(xcyl(.024, .06, Td, 0, 0, 0, 14), rod([0, 0, 0], [s * .025, -.05, .05], .015, T, 10), rod([s * .025, -.05, .05], [s * .07, -.15, .12], .02, m, 14), sph(.027, m, s * .073, -.157, .125, 14)); G.add(o); return o; });

  /* 左側：檯面上的煞車閥、直管、手輪閥 */
  const vx = -.7, vy = 2.08, vz = F + .16; add(box(.2, .014, .15, Td, vx, vy + .006, vz), box(.13, .05, .09, T, vx, vy + .04, vz), cyl(.038, .044, .06, T, vx - .03, vy + .09, vz, 18), cyl(.026, .03, .05, Tl, vx + .045, vy + .085, vz, 6), xcyl(.022, .22, T, vx, vy + .05, vz + .02, 14), xcyl(.03, .03, Tl, vx - .1, vy + .05, vz + .02, 6), xcyl(.03, .03, Tl, vx + .1, vy + .05, vz + .02, 6)); for (const a of [-1, 1]) for (const b of [-1, 1]) add(cyl(.009, .009, .03, Tl, vx + a * .055, vy + .07, vz + b * .035, 6));
  const bv = new THREE.Group(); bv.userData.dyn = true; bv.position.set(vx - .03, vy + .125, vz); bv.add(cyl(.018, .018, .02, Td, 0, 0, 0, 12), rod([0, .004, 0], [.11, .02, .035], .008, Tl, 8), sph(.022, Tl, .115, .022, .037, 16)); G.add(bv);
  for (const [i, x] of [-.8, -.735, -.67, -.6].entries()) add(pipe([[x, 2.04, F + .26], [x, 1.96, F + .31], [x + .03, 1.4, F + .34], [x + .05, Y0, F + .36]], [.017, .013, .017, .012][i], T, 10), cyl(.024, .024, .035, Td, x + .008, 1.88, F + .313, 6), cyl(.024, .024, .035, Td, x + .036, 1.34, F + .343, 6)); add(box(.26, .02, .03, Td, -.68, 1.62, F + .32));
  add(rod([-.67, 1.79, F + .32], [-.5, 1.79, F + .32], .014, T, 10), xcyl(.024, .035, Td, -.6, 1.79, F + .32, 6), cyl(.02, .02, .07, T, -.54, 1.8, F + .32, 12), at(handwheel(.036, Tl), -.54, 1.86, F + .37), zcyl(.009, .06, Td, -.54, 1.86, F + .34, 8), at(handwheel(.036, Tl, .4), -.66, 1.58, F + .39), zcyl(.009, .06, Td, -.66, 1.58, F + .36, 8), pipe([[-.54, 1.79, F + .32], [-.54, 1.5, F + .33], [-.52, Y0, F + .36]], .011, T, 8)); wire([[-.86, 1.7, F + .2], [-.8, 1.4, F + .36], [-.6, 1.22, F + .42], [-.42, 1.18, F + .36]], .005, Tl);

  /* 球頭操縱桿：左右各一支，從檯面下伸出 */
  const levers = [[-.6, .34], [.62, .38]].map(([x, h]) => { const o = group(rod([0, 0, 0], [0, h, 0], .011, T, 8), sph(.024, Tl, 0, h + .012, 0, 18), xcyl(.026, .05, Td, 0, 0, 0, 14)); o.userData.dyn = true; at(o, x, 1.82, F + .42); add(o, box(.07, .06, .09, T, x * .94, 1.82, F + .42)); return o; });

  /* 右側：ㄇ字形水管與手輪閥 */
  add(pipe([[.66, 1.68, F + .2], [.66, 2, F + .31], [.83, 2, F + .31], [.83, 1.68, F + .31], [.62, 1.68, F + .31], [.62, 1.68, F + .05]], .016, T, 12)); for (const p of [[.66, 1.9], [.83, 1.76]]) add(cyl(.024, .024, .035, Td, p[0], p[1], F + .31, 6)); for (const x of [.7, .79]) add(xcyl(.024, .035, Td, x, 2, F + .31, 6)); add(cyl(.024, .024, .07, T, .83, 1.88, F + .33, 12), zcyl(.01, .07, Td, .83, 1.88, F + .36, 8), at(handwheel(.045, Tl, .3), .83, 1.88, F + .4)); wire([[.86, 1.75, F + .15], [.84, 1.5, F + .2], [.78, 1.36, F + .12], [.7, 1.34, F + .05]], .007, mat('#8a5b42', { rough: .8 }));

  /* 桌面下方：煞車閥體與管群、馬達盒 */
  const ux = -.27, uz = F + .4; add(box(.22, .16, .2, T, ux, 1.79, uz), place(cyl(.07, .085, .14, T, 0, 0, 0, 22), ux + .02, 1.76, uz + .13, 1.1), place(cyl(.05, .05, .03, Tl, 0, 0, 0, 8), ux + .02, 1.8, uz + .2, 1.1), place(xcyl(.042, .16, Tl, 0, 0, 0, 18), ux + .13, 1.83, uz + .08, 0, .5), box(.17, .52, .13, Td, ux + .05, 1.42, uz - .02)); for (let i = 0; i < 5; i++) add(place(cyl(.012, .012, .03, Tl, 0, 0, 0, 6), ux + .02 + Math.cos(i * 1.257) * .062, 1.79 + Math.sin(i * 1.257) * .055, uz + .19, 1.1));
  for (const [x, z, q] of [[-.34, .12, .018], [-.29, .15, .018], [-.23, .15, .015], [-.15, .1, .02], [-.11, .06, .014]]) add(pipe([[x, 1.72, uz + z * .6], [x - .01, 1.5, uz + z], [x + .02, 1.24, uz + z], [x + .07, 1.14, uz + z + .04], [x + .07, Y0, uz + z + .05]], q, T, 10), cyl(q * 1.4, q * 1.4, .035, Tl, x, 1.55, uz + z * .93, 6)); wire([[-.2, 1.76, uz + .12], [-.05, 1.68, uz + .17], [-.06, 1.5, uz + .15], [-.2, 1.46, uz + .13], [-.3, 1.52, uz + .15]], .01, Tl);
  add(box(.13, .12, .1, T, .16, 1.77, F + .36), zcyl(.05, .1, T, .16, 1.68, F + .4, 20), zcyl(.034, .05, Td, .16, 1.68, F + .47, 18), rod([-.1, 1.6, F + .3], [.12, 1.64, F + .34], .014, T, 8), rod([.21, 1.64, F + .34], [.5, 1.62, F + .3], .014, T, 8)); wire([[.12, 1.66, F + .4], [-.02, 1.58, F + .5], [-.1, 1.3, F + .56], [-.02, Y0, F + .62]], .007, T); wire([[-.38, 1.86, F + .4], [-.2, 1.68, F + .56], [.02, 1.7, F + .52], [.14, 1.76, F + .42]], .004, Tl);

  /* 地板：彈簧立柱、長握把、圓孔、鐵桶 */
  const sx = .33, sz = F + .55; add(box(.18, .05, .2, Td, sx, Y0 + .03, sz), box(.13, .06, .11, T, sx, 1.6, sz), zcyl(.045, .13, Tl, sx, 1.65, sz, 18), cyl(.02, .02, .5, Td, sx, 1.33, sz, 12)); for (const s of [-1, 1]) add(box(.018, .56, .06, T, sx + s * .068, 1.36, sz)); for (let i = 0; i < 15; i++) { const t = torus(.036, .008, Tl, sx, 1.13 + i * .029, sz); t.rotation.x = HALF + .08; add(t); }
  const hb = new THREE.Group(); hb.userData.dyn = true; hb.position.set(.02, Y0 + .02, F + .72); hb.add(rod([0, 0, 0], [0, .42, .06], .014, T, 10), rod([0, .42, .06], [0, .56, .08], .024, Tl, 14), sph(.026, Tl, 0, .57, .081, 14)); hb.rotation.z = -.16; add(hb, box(.08, .03, .16, Td, .02, Y0 + .015, F + .72));
  { const t = torus(.085, .009, T, .55, Y0 + .008, F + .68); t.rotation.x = HALF; add(t, cyl(.08, .08, .004, rust, .55, Y0 + .003, F + .68, 24)); } add(cyl(.12, .095, .22, Tl, .7, Y0 + .11, F + .95, 26, true), cyl(.112, .09, .2, hole, .7, Y0 + .122, F + .95, 24)); { const t = torus(.12, .006, T, .7, Y0 + .22, F + .95); t.rotation.x = HALF; add(t); }
  for (const s of [-1, 1]) add(rod([s * .86, 1.62, F + .22], [s * .6, Y0, F + .85], .017, T, 8)); // 兩側斜撐

  /* 小椅、手煞車輪、長桿、窗邊齒條：參考同型車的照片 */
  const wood = mat('#4a2b22', { rough: .6 }), st = at(group(), -.56, 0, F + 1.12), cu = new THREE.Mesh(new THREE.ExtrudeGeometry(rr(0, 0, .34, .34, .08, THREE.Shape), { depth: .045, bevelEnabled: true, bevelThickness: .015, bevelSize: .015, bevelSegments: 3, curveSegments: 6 }), wood); cu.castShadow = true; st.add(place(cu, 0, 1.57, 0, -HALF), cyl(.035, .1, .44, Td, 0, Y0 + .22, 0, 20), cyl(.075, .05, .05, Td, 0, 1.535, 0, 18), pipe([[0, 1.55, .12], [0, 1.54, .25], [0, 1.6, .3], [0, 1.86, .29]], .014, K, 8)); { const bk = new THREE.Mesh(new THREE.ExtrudeGeometry(rr(0, 0, .3, .2, .07, THREE.Shape), { depth: .025, bevelEnabled: true, bevelThickness: .012, bevelSize: .012, bevelSegments: 3, curveSegments: 6 }), wood); bk.castShadow = true; st.add(place(bk, 0, 1.87, .245, -.08)); } add(st);
  const hw = new THREE.Group(); hw.userData.dyn = true; hw.position.set(.1, 1.66, F + .86); { const t = torus(.15, .014, T); t.rotation.x = HALF; hw.add(t, cyl(.03, .034, .05, Tl, 0, 0, 0, 16), cyl(.014, .014, .03, Td, 0, .035, 0, 6)); for (let i = 0; i < 4; i++) { const q = i * HALF + .5; hw.add(rod([0, 0, 0], [Math.cos(q) * .148, 0, Math.sin(q) * .148], .011, T, 8)); } } add(hw, cyl(.02, .024, .58, Td, .1, Y0 + .29, F + .86, 14), cyl(.06, .07, .03, T, .1, Y0 + .015, F + .86, 18));
  add(pipe([[.8, Y0, F + .62], [.8, 1.4, F + .66], [.79, 1.62, F + .6], [.79, 1.86, F + .62]], .014, K, 8), box(.06, .03, .14, K, .8, Y0 + .015, F + .62));
  for (const x of [-.86, -.035, .035, .86]) { const e = F + .012; add(box(.02, .4, .018, K, x, 2.56, e)); for (let i = 0; i < 4; i++) add(box(.02, .022, .03, K, x, 2.42 + i * .095, e + .018)); }
  for (const x of [-.46, .46]) add(cyl(.045, .04, .06, Tl, x, 2.86, F + .05, 16), box(.1, .012, .07, T, x, 2.892, F + .05)); add(pipe([[0, 2.88, F + .05], [0, 2.95, F + .06], [-.16, 2.93, F + .1]], .012, Td, 8), box(.05, .75, .03, T, 0, 2.6, F + .008)); wire([[0, 2.9, F + .06], [-.05, 2.8, F + .09], [-.02, 2.7, F + .05], [-.012, 2.62, F + .03]], .004, K);
  add(box(.02, .1, 1.3, T, .872, 2.02, 1.3), box(.02, .1, 1.3, T, -.872, 2.02, 1.3)); for (const s of [-1, 1]) add(pipe([[s * .85, 2.88, F + .1], [s * .85, 2.88, 2.38]], .012, Td, 8)); add(pipe([[-.84, 2.89, F + .07], [.84, 2.89, F + .07]], .012, Td, 8), cyl(.055, .055, .03, Tl, 0, 2.9, 1.5, 20), sph(.04, mat('#efe9d0', { emissive: '#ffe9b0', ei: .35 }), 0, 2.885, 1.5, 14));
  return { live, grips, bv, levers, hw };
}

/** 駕駛艙視角：[按鈕, 眼睛位置, 看向哪裡]，座標為車輛座標，車頭朝 +z */
export const XIZHOU_VIEW = { drive: ['司機座位', [.5, 2.56, -1.92], [.28, 2.3, -.8]], dash: ['儀表板', [.02, 2.62, -1.62], [0, 2.12, -.98]], all: ['整個駕駛艙', [-.1, 2.72, -2.34], [.04, 1.92, -1]], left: ['煞車閥與管線', [.3, 2.5, -1.72], [.62, 1.78, -.98]], right: ['水管與手輪閥', [-.3, 2.48, -1.75], [-.62, 1.76, -1]], under: ['桌子下面', [0, 1.92, -2.05], [0, 1.5, -1]], back: ['往後看', [.45, 2.52, -1.4], [.36, 2.46, -3]] };
/** 可以點選的零件：[名稱, 說明, 中心, 大小, 會不會鳴笛, 前後傾斜角度] */
const TILT = .477;
export const XIZHOU_PARTS = [
  ['橫式儀表板', '溪州牌的儀表板是橫的，微微往後斜，九個圓形儀表排成一列。日立牌的儀表板是直立的，像一座小塔，兩種車頭可以互相比一比。', [0, 2.22, -.922], [1, .32, .02], 0, TILT],
  ['左邊的大圓表', '左邊這個大圓表的玻璃已經變成褐色，看不清楚了。模型先當作氣壓表，正確名稱要問老司機。', [.396, 2.224, -.931], [.13, .13, .03], 0, TILT],
  ['左邊三個小圓表', '這三個小圓表的刻度照片上看不清楚。模型先當作水溫、油壓和電流，這是推測。', [.207, 2.224, -.931], [.23, .08, .03], 0, TILT],
  ['中央的黑色圓表', '正中央的大圓表是黑底白指針，看得最清楚。模型先當作引擎轉速表，油門開越大，指針轉越多。', [.017, 2.224, -.931], [.13, .13, .03], 0, TILT],
  ['右邊三個小圓表', '右邊也有三個小圓表，其中兩個已經生鏽變黃。模型先當作電壓、油溫和油量，這是推測。', [-.173, 2.224, -.931], [.23, .08, .03], 0, TILT],
  ['右邊的大圓表', '右邊的大圓表也看不清楚了。模型裝上時速表，是教學用的推測。', [-.384, 2.224, -.931], [.14, .14, .03], 0, TILT],
  ['拉鈕與開關', '桌面上有一排圓頭拉鈕和小小的扳動開關，用來控制車燈等電器。按這裡會鳴笛，是教學設計。', [0, 2.075, -1.045], [.98, .05, .08], 1],
  ['桌面上的圓洞', '這裡本來裝著一個儀器，現在不見了，只留下一個大圓洞，看得到裡面的電線。是什麼儀器呢？等你來調查。', [-.145, 2.05, -1.16], [.19, .05, .17]],
  ['桌面上的小旋鈕', '這個旋鈕兩邊有小耳朵，方便手指轉動。它的用途還不知道。', [.03, 2.06, -1.24], [.1, .08, .06]],
  ['左邊的煞車閥', '窗邊的檯面上有一組閥門，下面接著好幾根管子，推測是控制煞車的空氣閥。', [.7, 2.15, -.88], [.26, .16, .18]],
  ['直立的管線', '這些管子從檯面一直通到地板下面。火車用壓縮空氣煞車，空氣就在管子裡流動。', [.7, 1.6, -1.05], [.3, .8, .1]],
  ['左邊的球頭操縱桿', '儀表板左邊有一支圓頭的長桿，推測是用來切換前進和後退。', [.6, 2, -1.13], [.07, .4, .12]],
  ['右邊的球頭操縱桿', '右邊這支圓頭長桿，模型先當作油門桿。試駕時拉動油門，看看它會不會動。', [-.62, 2.02, -1.13], [.07, .44, .16]],
  ['桌邊的兩支把手', '桌子兩邊各垂下一支把手，左邊的握把是黑色的。推測和煞車有關，兩邊的人都拉得到。', [.55, 1.82, -1.4], [.14, .22, .2]],
  ['桌邊的兩支把手', '桌子兩邊各垂下一支把手，左邊的握把是黑色的。推測和煞車有關，兩邊的人都拉得到。', [-.55, 1.82, -1.4], [.14, .22, .2]],
  ['手輪閥與水管', '這組管子彎成一個方框，旁邊有一個像花朵的小手輪。轉動手輪，就能打開或關上管子。', [-.76, 1.84, -1.06], [.26, .42, .12]],
  ['桌下的閥體', '桌子下面藏著一大團鐵管和閥體，維修師傅要蹲下來才修得到。', [.25, 1.55, -1.22], [.34, .6, .3]],
  ['彈簧立柱', '這根立柱外面繞著一圈一圈的粗彈簧，用途還要請教老司機。', [-.33, 1.36, -1.266], [.2, .62, .2]],
  ['地板上的長桿', '地板中間立著一支長桿，上面有粗粗的握把，推測是手煞車或換檔桿。', [-.06, 1.36, -1.48], [.16, .6, .16]],
  ['手煞車輪', '這個橫放的轉輪推測是手煞車，停車以後要把它轉緊。溪州牌的老照片裡沒有看到輪子，這裡參考同型車補上去。', [-.1, 1.66, -1.576], [.32, .08, .32]],
  ['黑色長桿', '牆邊立著一支黑色長桿，參考同型車的照片製作，用途還要請教老司機。', [-.8, 1.5, -1.34], [.1, .8, .14]],
  ['窗邊的齒條', '窗框旁邊有黑色的齒條，一格一格的。推測可以卡住窗戶，調整打開的大小。', [0, 2.56, -.75], [.12, .42, .05]],
  ['司機座椅', '這是一張可以轉動的小椅子，椅背用一根彎鐵條撐著，參考同型車的照片製作。', [.56, 1.6, -1.84], [.38, .12, .38]]
];

export function xizhouLoco() {
  const g = new THREE.Group(), A = texture(); shell(g, A); const wheels = running(g), I = interior(g, A);
  const bm = new THREE.MeshStandardMaterial({ color: '#e8dcc8', roughness: .2, emissive: '#ff9a2a', emissiveIntensity: .1 }), beacon = cyl(.05, .056, .13, bm, .24, 3.235, -.68, 18); beacon.userData.dyn = true; g.add(beacon);
  g.userData.dyn = true; bake(g); let a = 0, tm = 0; const Z = { rpm: 0, warm: 0, th: 0, br: 0 };
  Object.assign(g, { wheels, rods: [], L, r: WR, beacon, cab: [0, 2.42, -1.6] });
  g.roll = d => { a = (a + d / WR) % (Math.PI * 2); wheels.forEach(w => w.rotation.x = a); };
  const pose = () => { I.levers[1].rotation.x = .2 - Z.th * .5; I.levers[0].rotation.x = -.08; I.grips.forEach(o => o.rotation.x = -Z.br * .5); I.bv.rotation.y = Z.br * .8; I.hw.rotation.y = -Z.br * .5; }; pose();
  /** 試駕時更新儀表與操縱桿：v 時速、th 油門 0–1 */
  g.drive = (dt, v, th) => { tm += dt; const k = 1 - Math.exp(-dt * 3), q = I.live; Z.th += (th - Z.th) * k; Z.rpm += (550 + Z.th * 1350 - Z.rpm) * k; Z.warm += ((v > .5 || th > 0 ? 1 : .4) - Z.warm) * dt * .12; Z.br += ((v > .8 && th < .02 ? 1 : 0) - Z.br) * k; const j = Math.sin(tm * 23) * .5 + Math.sin(tm * 37) * .5;
    q.x_speed.set(v + j * .06); q.x_rpm.set(Z.rpm + j * 9); q.x_water.set(44 + Z.warm * 38); q.x_temp.set(44 + Z.warm * (22 + Z.th * 34)); q.x_amp.set(6 + Z.th * 16 + j * .6); q.x_volt.set(24 + Z.th * 3.4); q.x_oil.set(1.6 + Z.rpm / 420 + j * .03); q.x_air.set(7 - Z.br * .8 + Math.sin(tm * .3) * .15);
    pose(); bm.emissiveIntensity = v > .3 ? .2 + 2.2 * Math.pow(Math.max(0, Math.sin(tm * 5)), 3) : .1; };
  return g;
}
