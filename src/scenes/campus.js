// 糖廠全景：文物館、五分車展示區、歷史公園、阿緱辦公廳舍依空照圖合成一座完整的園區
// 招牌內容：建築從空照圖長出來、開場飛行、日夜變化、日月格局、七十公尺大煙囪的光影復原、明信片
import { THREE, group, mat, instanced, smoke, fuse, bake, wagon, lerp, clamp } from '../core/kit.js';
import { OFFICE, STACK, AERIAL } from '../data/campus.js';
import { buildCampus, orthoLayer } from './campus-site.js';
import { museum1, museum2, hallway, forecourt } from './museum-shell.js';
import { buildYard, slim, LOCO } from './yard.js';
import { stoneMill, bombFish, peaceStele, toriiBust, parkSigns } from './park-items.js';
import { buildSky, lights, pools, fireflies, egrets, TOD } from './campus-sky.js';
import { buildCity, mountains } from './campus-city.js';
import { postcard, viewLink, copy } from '../core/share.js';
import { el } from '../core/ui.js';
let S = {};
const [OX, OZ] = OFFICE, HOME = AERIAL, still = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
/** 先俯衝過去，再切換到那個場景 */
const dive = (app, id, pos, tgt, stop) => { app.audio.play('click'); app.engine.fly(pos, tgt, 1.3); setTimeout(() => app.scene === 'campus' && app.go(id, stop), still() ? 0 : 1050); };

/* 開場飛行：[秒, 鏡頭, 目標, 時刻, 字幕]。時刻 1 白天、2 黃昏、3 夜晚、4 隔天清晨 */
const FILM = [
  [0, [-20, 330, 62], [-20, 0, 30], 1, '這是一張屏東糖廠的空照圖'],
  [5.5, [-20, 300, 92], [-20, 0, 30], 1, '如果，它可以長出來……'],
  [12, [44, 92, 142], [-14, 2, 22], 1.05, '1909 年，新式糖廠在阿緱啟用'],
  [18, [-20, 20, 66], [-29, 4, 22], 1.12, '屏東糖廠文物館，收藏機器、照片和一輩子的回憶'],
  [24.5, [-74, 13, -18], [-112, 1, 12], 1.28, '五條鐵軌斜斜排開，車頭還朝著北方'],
  [31, [-150, 10, 6], [-122, 2, 26], 1.5, '載了一輩子甘蔗的五分車，再跑一圈'],
  [38, [-112, 32, 96], [-60, 2, 44], 1.75, '夕陽落下，糖廠慢慢安靜下來'],
  [45, [14, 9, 63], [-2, 1.6, 45], 1.95, '歷史公園裡，炸彈變成一條魚，石轆記得牛的腳步'],
  [51.5, [44, 26, 92], [84, 3, 26], 2.15, '阿緱糖廠辦公廳舍，1938 年起陸續興建'],
  [58, [101, 138, 66], [101, 0, 31], 2.6, '點亮屋頂，你看見「日」和「月」了嗎？'],
  [63.5, [101, 150, 72], [101, 0, 31], 2.8, ''],
  [71, [-60, 74, 150], [-200, 22, 80], 2.95, '往西邊看，2003 年拆除的大煙囪'],
  [78, [-186, 15, 140], [-242, 38, 85], 3, '今晚，它用光重新站起來，七十公尺高'],
  [84.5, [-264, 20, 168], [-238, 40, 85], 3.15, ''],
  [92.5, [-326, 58, 128], [-70, 16, 32], 3.8, '天亮了。大武山還在，故事也還在'],
  [99.5, [-250, 96, 176], [-20, 0, 22], 4.05, '換你走進來，找到甜甜的秘密']
], END = 99.5, CUE = id => FILM.findIndex(f => f[4].includes(id)), AT = { rise: 2, horn: [4, 5], sun: CUE('點亮屋頂'), off: CUE('往西邊'), tower: CUE('今晚') };
/** 三次曲線：依時間通過每個關鍵點，速度連續 */
function track3(rows, i) { const n = rows.length; return t => { let k = 0; while (k < n - 2 && t > rows[k + 1][0]) k++; const g = j => rows[clamp(j, 0, n - 1)], a = g(k), b = g(k + 1), h = b[0] - a[0], u = clamp((t - a[0]) / h), v = (r, d) => Array.isArray(r[i]) ? r[i][d] : r[i], m = (j, d) => { const p = g(j - 1), q = g(j + 1); return j <= 0 || j >= n - 1 ? 0 : (v(q, d) - v(p, d)) / (q[0] - p[0]) * h; }, f = d => { const u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * v(a, d) + (u3 - 2 * u2 + u) * m(k, d) + (-2 * u3 + 3 * u2) * v(b, d) + (u3 - u2) * m(k + 1, d); }; return Array.isArray(a[i]) ? [f(0), f(1), f(2)] : lerp(v(a), v(b), u); }; }
const PATH = track3(FILM, 1), AIM = track3(FILM, 2), HOUR = track3(FILM, 3);

const def = {
  id: 'campus', code: 'PT-0', home: HOME, walk: [17, 1.65, 58],
  env: { fog: ['#cfe3ea', 900, 13000], range: 230, max: 420, min: 1.5, bounds: [-262, 184, -14, 98], center: [-30, 0, 34] },
  stops: [
    { id: 'air', name: '空照圖長成 3D', title: '屏東糖廠全景', era: '空拍視角：高 56 公尺，朝東看', cam: HOME, text: ['這裡是屏東糖廠留存下來的老園區。文物館、五分車、歷史公園和辦公廳舍，原來都是鄰居。', '我們停在五十六公尺高的天空，朝著東邊看。最靠近的是文物館和歷史公園；過了小路，一排排灰色長屋頂就是阿緱糖廠辦公廳舍。再過去是紅土球場，最遠的那道山脈是大武山。', '每一棟房子、每一條鐵軌，都放在空照圖量到的真正位置。按下按鈕，看建築從空照圖裡長出來。'],
      panel(c, app) { c.btn('▶ 讓建築從空照圖長出來', () => S.grow(), 1); S.gseg = c.seg('地面', [[false, '3D 模型'], [true, '疊上空照圖']], S.orthoOn, v => S.ortho(v)); c.slider('時刻', 0, 3, .05, Math.min(3, S.sky.tod % 4), v => TOD[Math.round(v)], v => S.hour(S.base = v, 0)); c.row(['▶ 飛越糖廠', () => S.film(), 1], ['拍明信片', () => postcard(app)]); }, enter(app, auto) { const t = auto && setTimeout(() => S.grow(), 14500); return () => { clearTimeout(t); S.ortho(false); }; }, src: '內政部國土測繪中心正射影像（2024）；空拍視角與稜線對照 Google 地圖' },
    { id: 'museum', name: '屏東糖廠文物館', title: '屏東糖廠文物館', era: '2010 年 6 月 18 日成立', cam: [[-52, 17, 52], [-27, 2, 22]], text: ['文物館有兩棟。左邊鵝黃色牆的是二館，右邊是一館，中間用連通廊接起來。', '一館大約二十八坪，二館三十九坪，裡面收藏糖廠的老機器、書法和照片。'], panel(c, app) { c.row(['走進文物館', () => dive(app, 'museum', [-41, 5, 32], [-33, 2, 22]), 1]); }, photos: [['museum1', '文物館一館'], ['museum2', '文物館二館']], place: { at: '園區中央，小路的西側', s: 'pm' } },
    { id: 'yard', name: '五分車展示區', title: '五分車展示區', cam: [[-150, 24, 62], [-122, 0, 14]], text: ['五條短鐵軌斜斜排開，停著四十二輛車頭和車廂。最搶眼的，是比利時製的蒸汽機車三五二號。', '正在繞圈的這列火車是教學設置，讓你看看五分車跑起來的樣子。想自己當司機，就按下操作台的按鈕。'], panel(c, app) { c.row(['我要試駕五分車', () => dive(app, 'park', [-136, 9, 40], [-122, 1, 20], 'train'), 1], ['逛五分車展示區', () => dive(app, 'park', [-136, 9, 40], [-122, 1, 20])]); c.row(['鳴汽笛', () => app.audio.play('whistle')], [S.trainOn ? '讓火車停下' : '讓火車開動', b => { S.trainOn = !S.trainOn; b.textContent = S.trainOn ? '讓火車停下' : '讓火車開動'; }]); }, place: { at: '文物館西側的草地', s: 'pm' } },
    { id: 'park', name: '屏東糖廠歷史公園', title: '屏東糖廠歷史公園', cam: [[6, 12, 66], [-4, 1, 44]], text: ['文物館南邊的小草地，是糖廠歷史公園。', '這裡有兩顆石轆、一顆變成魚的炸彈殼，還有設計二峰圳的鳥居信平銅像。入夜以後，草地上會亮起點點螢光，那是我們加上去的想像。'], panel(c, app) { c.row(['走進歷史公園', () => dive(app, 'park', [2.5, 3, 48], [6, 1, 45], 'mill'), 1], ['看炸彈魚', () => dive(app, 'park', [2, 3, 43], [3.6, 1, 46.7], 'fish')]); }, place: { at: '文物館南側', s: 'pm' } },
    { id: 'office', name: '阿緱糖廠辦公廳舍', title: '阿緱糖廠辦公廳舍', era: '1938 年起興建', cam: [[70, 36, 104], [94, 1, 26]], text: ['小路的另一邊，就是阿緱糖廠辦公廳舍，和文物館只隔著幾步路。', '五棟建築用長長的迴廊串在一起，最長的一段有一百四十六公尺，下雨天也不會淋濕。'], panel(c, app) { c.row(['走進辦公廳舍', () => dive(app, 'office', [58, 9, -14], [56, 3, 18]), 1]); }, photos: [['of_air', '辦公廳舍空拍']], place: { at: '小路東側，與文物館相鄰', s: 'pm' } },
    { id: 'sunmoon', name: '日月格局', title: '夜裡看見「日」與「月」', cam: [[101, 142, 70], [101, 0, 31]], text: ['從空中往下看，辦公廳舍的屋頂藏著兩個字。右邊是「日」，左邊是「月」。', '建築學者賴福林教授導覽時，提到了這個日月格局。天黑以後點亮屋頂，看得更清楚。'], panel(c) { S.ls = c.seg('點亮格局', [['', '關閉'], ['sun', '日'], ['moon', '月'], ['both', '日月同時']], S.glow, v => S.light(v)); S.ls.set(S.glow, false); }, enter() { S.hour(2.8, 2.5); const t = setTimeout(() => S.ls.set('both'), 1500); return () => { clearTimeout(t); S.light(''); S.hour(S.base, 2); }; }, src: '建築學者賴福林教授導覽內容，復興國小甜甜秘密小隊整理', place: { at: '阿緱糖廠辦公廳舍的屋頂', s: 'pm' } },
    { id: 'stack', name: '大煙囪光影復原', title: '大煙囪：用光重新站起來', era: '石碑記載 1937 年興建｜2003 年拆除', cam: [[-166, 30, 186], [-240, 35, 85]], text: ['文物館的正西方，有一座九公尺高的圓形基座，頂上還長了樹。它是屏東糖廠大煙囪留下來的部分。', '這根煙囪原來高七十公尺，二〇〇三年拆除。現在，我們用光把它補回原來的高度。', '拉動高度，看看它有多高。'], panel(c, app) { S.hs = c.slider('光影高度', 9, 70, 1, Math.round(S.hol.h), v => v + ' 公尺', (v, user) => { S.hol.to(v, .3); if (user && v === 70) app.progress.win(3); }); c.table([['現況', '基座 9 公尺'], ['原高', '70 公尺，約 23 層樓'], ['直徑', '底部約 6 公尺']]); c.row(['看基座與內部構造', () => dive(app, 'office', [-222, 12, 104], [-242, 8, 85], 'stack')]); }, enter() { S.hour(3, 2.5); S.hol.put(9); S.hol.to(70, 5); return () => { S.hol.to(70, .4); S.hour(S.base, 2); }; }, photos: [['ch_base', '現存的煙囪基座'], ['ch_two', '糖廠與紙漿廠的兩根煙囪']], place: { at: '文物館正西方約 220 公尺的圓形紅磚地，依空照推定', s: 'pq' } },
    { id: 'around', name: '糖廠的四周', title: '今天，糖廠的四周', cam: [[-210, 150, 250], [40, 0, -10]], text: ['往北走過大馬路，是屏東市公所和台糖冰店。往東是紅土內野的球場，東南邊的大屋頂，是舊紙漿廠一帶的庫房。', '屏東平原的東邊，就是大武山。清晨的時候，太陽會從那個方向升起。', '四周的街屋、田塊和山形，是簡化過的示意。'], panel(c) { c.row(['看大武山的日出', () => { S.hour(4.15, 3); S.base = 0; S.e.fly([-330, 40, 118], [-20, 34, 14], 3); }, 1], ['回到白天', () => S.hour(S.base = 1, 2)]); }, src: '位置依內政部國土測繪中心正射影像（2024）；地名對照 Google 地球' }
  ],
  build(app) {
    const { engine, audio, voice } = app, mobile = engine.mobile, root = group(), G = {}, all = []; S = { e: engine, glow: '', orthoOn: false, trainOn: true, k: {} };
    const sky = S.sky = buildSky(engine); root.add(sky.dome); const mt = mountains(sky); root.add(mt);
    /* 依高度與位置分組：平面留在地上，其他的分區長高 */
    for (const n of ['flat', 'core', 'yard', 'office', 'ctx', 'veg']) { G[n] = group(); G[n].userData.dyn = true; root.add(G[n]); }
    const B = new THREE.Box3(), put = (o, force) => { B.setFromObject(o); const x = (B.min.x + B.max.x) / 2, z = (B.min.z + B.max.z) / 2, n = force || (B.max.y < .36 ? 'flat' : x > 19 || z > 84 ? x < 184 && z < 84 ? 'office' : 'ctx' : x < -56 ? 'yard' : 'core'); G[n].add(o); }, add = (...o) => o.forEach(x => put(x)), veg = (...o) => o.forEach(x => put(x, 'veg'));
    const site = []; const { veg: v1, near } = buildCampus((...o) => site.push(...o), { mobile }); site.forEach(o => put(o, o === v1 || o === near ? 'veg' : 0));
    for (const f of [museum1, museum2, hallway]) put(f().g, 'core'); add(forecourt()); const { curve, LEN } = buildYard((...o) => o.forEach(x => put(x, 0)), { mobile });
    const T = toriiBust({ compass: false }); add(stoneMill(), bombFish(app).g, peaceStele(), T.g, parkSigns()); engine.pick = [];
    const { trees, city } = buildCity((...o) => o.forEach(x => put(x, 'ctx')), (...o) => o.forEach(x => put(x, 'flat')), mobile); veg(trees);
    /* 夜裡會亮的窗戶 */
    const lit = (hex, I) => { const m = new THREE.MeshStandardMaterial({ color: hex, roughness: .3, metalness: .1, emissive: '#ffb04a', emissiveIntensity: 0 }); sky.windows.push([m, I]); return m; }, on = lit('#5f7f86', 1.5), dim = lit('#5f7f86', .22), mus = lit('#a9c4c0', 1.5), key = new Set(['5f7f86']), key2 = new Set(['a9c4c0', 'b3cbcd', 'bfe0e6']); let w = 0;
    root.traverse(o => { o.userData.dyn = o.userData.dyn && (Object.values(G).includes(o) || o === sky.dome || o === mt || o.isInstancedMesh && o.userData.dyn); const m = o.material; if (o.isMesh && m?.isMeshStandardMaterial) { const h = m.color.getHexString(); if (key.has(h)) o.material = w++ % 5 ? on : dim; else if (key2.has(h)) o.material = mus; } });
    for (const n in G) { fuse(G[n]); bake(G[n]); } G.flat.traverse(o => o.castShadow = false);

    /* ---------- 燈光 ---------- */
    const road = [], lane = [], hall = []; for (let x = -245; x <= 250; x += 27) road.push([x, -21.6], [x + 13, -50.6]); for (let z = -4; z <= 98; z += 17) lane.push([12.4, z]); for (const [x, z] of [[-14, 36], [-2, 51.6], [-22, 48], [6, 38], [-46, 38], [-48, 60], [-62, -7], [-95, -7], [-124, -7], [-152, 34], [-101, 60], [-84, 45], [-242, 97], [-230, 78], [43, -14], [71, -14], [57, 11]]) lane.push([x, z]);
    const oc = (x0, z0, x1, z1, s = 5.8) => { const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / s)); for (let i = 0; i <= n; i++) hall.push([OX + lerp(x0, x1, i / n), 2.75, OZ + lerp(z0, z1, i / n)]); }; oc(-72, -6.3, -17, -6.3); oc(18, -6.3, 73, -6.3); oc(-45, 0, -45, 11); oc(-15.35, 0, -15.35, 22); oc(15.45, 0, 15.45, 9); oc(-2, 10.2, 13, 10.2); oc(-70, 14.1, 0, 14.1); oc(19, 14.1, 75, 14.1); oc(47.75, 0, 47.75, 10); oc(75.1, 0, 75.1, 10); hall.push([-27.9, 2.4, 24], [-21.7, 2.4, 24], [-40.8, 2.7, 22], [-18, 3, 14]);
    const pole = instanced(new THREE.CylinderGeometry(.06, .1, 1, 7), mat('#3b4642', { rough: .5, metal: .5 }), [...road.map(([x, z]) => ({ x, y: 3.6, z, s: 1, sy: 7.2 })), ...lane.map(([x, z]) => ({ x, y: 1.8, z, s: .8, sy: 3.6 }))], false); G.ctx.add(pole);
    const glow = (o, k) => { root.add(o); sky.glow.push([o.material, k]); return o; }; glow(lights(road.map(([x, z]) => [x, 7.3, z]), '#ffd9a0', 7), .95); glow(lights(lane.map(([x, z]) => [x, 3.7, z]), '#ffc070', 4.2), .95); glow(lights(hall, '#ffae52', 2.6), .85); glow(lights(city, '#ffc98a', 6), .7); glow(pools(road, '#ffb765', 11), .34); glow(pools(lane, '#ffa850', 7.5), .4); glow(pools(hall.filter((_, i) => i % 2 === 0).map(p => [p[0], p[2]]), '#ff9a3c', 5), .3);
    const fly = glow(fireflies(mobile ? 40 : 90, [-24, 13, 37, 51]), 1); const birds = egrets(); root.add(birds); sky.birds = birds;

    /* ---------- 日月格局 ---------- */
    const gm = c => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, fog: false }), sunM = gm('#ffb01f'), moonM = gm('#8fd4ff'), bar = (m, x, z, a, d) => { const b = new THREE.Mesh(new THREE.BoxGeometry(a, .5, d), m); b.position.set(OX + x, 8.4, OZ + z); b.userData.dyn = true; root.add(b); };
    [[45.4, -9.9, 63, 9], [45.4, 14.1, 63, 3], [15.45, 4, 3, 21], [47.75, 4, 3, 21], [75.1, 4, 3, 21]].forEach(b => bar(sunM, ...b)); [[-45, -11.1, 60, 8], [-42.4, 18.7, 57, 9], [-45, 4, 3, 21], [-15.35, 4, 3, 21], [-.4, -6.3, 8, 14.4]].forEach(b => bar(moonM, ...b)); sunM.visible = moonM.visible = false;
    S.light = (k, win = true) => { S.glow = k; for (const [m, n] of [[sunM, 'sun'], [moonM, 'moon']]) { const v = k === n || k === 'both'; if (v) m.visible = true; gsap.to(m, { opacity: v ? .88 : 0, duration: 1.4, overwrite: true, onComplete: () => m.visible = v }); } if (k && win) app.progress.win(6); };

    /* ---------- 大煙囪的光影 ---------- */
    const U = { h: { value: 9 }, t: { value: 0 }, n: { value: 0 } }, hm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, uniforms: U, vertexShader: 'varying vec3 q,nn,vv;void main(){q=position;vec4 w=modelMatrix*vec4(position,1.);nn=normalize(mat3(modelMatrix)*normal);vv=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: 'varying vec3 q,nn,vv;uniform float h,t,n;void main(){if(q.y>h)discard;float f=pow(clamp(1.-abs(dot(nn,vv)),0.,1.),1.6),l=smoothstep(.86,1.,sin(q.y*6.283*.8)*.5+.5),s=smoothstep(.93,1.,sin(q.y*.32-t*2.2)*.5+.5),e=smoothstep(h-1.6,h,q.y)*step(h,69.7);vec3 c=mix(vec3(.10,.45,.72),vec3(.45,.9,1.),f);c=mix(c,vec3(1.,.72,.3),s*.75+e);gl_FragColor=vec4(c*(1.+n*.5),clamp(.16+f*.62+l*.22+s*.4+e,0.,.92));\n#include <colorspace_fragment>\n}' });
    const prof = []; for (let i = 0; i <= 30; i++) { const y = 9 + i / 30 * 61; prof.push(new THREE.Vector2(lerp(2.72, 1.72, i / 30) + (i > 28 ? .22 : 0), y)); } const tower = new THREE.Mesh(new THREE.LatheGeometry(prof, 40), hm); tower.position.set(STACK[0], 0, STACK[1]); tower.rotation.y = Math.PI; tower.userData.dyn = true; tower.renderOrder = 3; root.add(tower);
    const halo = lights([[STACK[0], 71, STACK[1]]], '#ff5b3a', 9); root.add(halo); const puff = smoke({ n: mobile ? 20 : 38, color: '#f4f1ea', rise: 3.2, spread: 1.2, size: 4.6, grow: 3.4, life: 8, wind: [2.4, 0, 1.2], opacity: 0 }); puff.position.set(STACK[0], 70, STACK[1]); root.add(puff); const lab = engine.label('9 公尺', [STACK[0], 12, STACK[1]], { cls: 'tag', far: 260 });
    S.hol = { h: 9, to(v, d = 2) { const o = { v: S.hol.h }; S.hol.tw?.kill(); S.hol.tw = gsap.to(o, { v, duration: d, ease: 'power1.inOut', onUpdate: () => S.hol.put(o.v) }); }, put(v) { S.hol.h = U.h.value = v; tower.visible = v > 9.2; lab.p.y = v + 3.5; lab.el.textContent = v > 9.2 ? `${Math.round(v)} 公尺${v > 69.5 ? '（原高）' : ''}` : '基座 9 公尺（現況）'; puff.opacity = v > 69.5 ? .3 : 0; } }; S.hol.put(9);

    /* ---------- 繞圈的蒸汽火車（教學設置） ---------- */
    const L = slim(LOCO.steam.f()); root.add(L); const W = Array.from({ length: mobile ? 4 : 7 }, () => { const w = slim(wagon('cane')); root.add(w); return w; }), steam = smoke({ n: 26, color: '#f1efea', rise: 2.4, spread: .15, size: .7, life: 2.8, wind: [0, 0, 0], opacity: .55 }); root.add(steam); [L, ...W].forEach(o => { o.userData.dyn = true; o.traverse(c => c.castShadow = false); });
    const shade = instanced(new THREE.PlaneGeometry(2.3, 4.6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: .26, depthWrite: false }), Array.from({ length: W.length + 1 }, () => ({ x: 0, z: 0 })), false); shade.userData.dyn = true; root.add(shade); const head = glow(lights([[0, 0, 0]], '#ffe9b8', 5), 1), beam = glow(pools([[0, 0]], '#ffdf9c', 6), .7);
    const v = new THREE.Vector3(), q = new THREE.Vector3(), O = new THREE.Object3D(), run = (o, s, i) => { const u = ((s / LEN) % 1 + 1) % 1, half = (o.L || 4) * .3 / LEN; curve.getPointAt((u + half) % 1, v); curve.getPointAt((u - half + 1) % 1, q); o.position.set((v.x + q.x) / 2, 0, (v.z + q.z) / 2); o.rotation.y = Math.atan2(v.x - q.x, v.z - q.z); O.position.set(o.position.x, .06, o.position.z); O.rotation.y = o.rotation.y; O.updateMatrix(); shade.setMatrixAt(i, O.matrix); };
    const click = () => { audio.play('whistle'); app.visit(def.stops.findIndex(s => s.id === 'yard')); }; engine.onClick(L, click, '蒸汽五分車');

    /* ---------- 區域名牌與點擊 ---------- */
    const go = id => () => app.visit(def.stops.findIndex(s => s.id === id)); [['museum', '文物館', [-27, 13, 22]], ['yard', '五分車展示區', [-118, 13, 14]], ['park', '歷史公園', [-3, 8, 45]], ['office', '阿緱辦公廳舍', [96, 15, 24]]].forEach(([id, n, p]) => engine.label(n, p, { click: go(id), cls: 'door zone' })); [['stack', '大煙囪', [STACK[0], 18, STACK[1]]]].forEach(([id, n, p]) => { const l = engine.label(n, p, { click: go(id), cls: 'door zone' }); l.p = lab.p.clone(); lab.p.y = 0; const put0 = S.hol.put; S.hol.put = h => { put0(h); l.p.set(STACK[0], h + 8, STACK[1]); }; S.hol.put(9); });
    for (const [t, p] of [['屏東市公所', [-161, 34, -89]], ['球場', [240, 9, 30]], ['往屏東市區', [16, 9, -130]], ['舊紙漿廠庫房', [366, 20, 130]], ['大武山', [760, 118, -92]]]) engine.label(t, p, { cls: 'tag', far: 1400 });

    /* ---------- 從空照圖長出來 ---------- */
    const order = ['core', 'yard', 'office', 'veg', 'ctx'], sc = (n, k) => { G[n].visible = k > .004; G[n].scale.y = Math.max(.004, k); G[n].updateMatrixWorld(); }; let photo, got = 0;
    const fade = o => photo?.children.forEach(m => { m.material.transparent = o < 1; m.material.opacity = m.material.map ? o : 0; m.visible = o > .01 && !!m.material.map; });
    const plate = () => { if (!photo) { photo = orthoLayer(app, { x0: -300, x1: 262, z0: -150, z1: 190, y: .1, zoom: 18, onLoad: ok => { if (ok) { got++; if (S.pv > 0) fade(S.pv); } } }); root.add(photo); photo.visible = false; } return photo; };
    S.pv = 0; S.photo = o => { S.pv = o; if (o > 0) plate(); if (photo) { photo.visible = o > .01; fade(o); } };
    S.ortho = on => { S.orthoOn = on; S.gt?.kill(); const o = { v: S.pv }; S.pt?.kill(); S.pt = gsap.to(o, { v: on ? 1 : 0, duration: .8, onUpdate: () => S.photo(o.v) }); S.gseg?.set(on, false); if (on) setTimeout(() => { if (S.orthoOn && !got) app.toast('<b>空照影像還沒載入</b>需要網路才能對照'); }, 6000); };
    S.rise = t => order.forEach((n, i) => { const u = clamp((t - i * .75) / 2.4), e = u >= 1 ? 1 : 1 - Math.pow(1 - u, 3) * Math.cos(u * 5.2); sc(n, e); }); S.riseEnd = 5.6; L.scale.setScalar(1);
    S.train = k => { [L, ...W, shade, steam].forEach(o => o.visible = k); };
    S.grow = () => { S.pt?.kill(); S.gt?.kill(); S.orthoOn = false; S.gseg?.set(false, false); audio.play('rise'); engine.fly([-20, 250, 112], [-20, 0, 26], 1.6); S.photo(1); S.rise(0); S.train(false); S.busy = 1; const o = { t: -1.8 }; let back = 0; S.gt = gsap.to(o, { t: S.riseEnd, duration: S.riseEnd + 1.8, ease: 'none', onUpdate: () => { S.rise(o.t); S.photo(1 - clamp((o.t - 2.2) / 2.4)); sky.dirty = 1; if (!back && o.t > .3) { back = 1; if (!engine.rideFn) engine.fly(HOME[0], HOME[1], 5.5, HOME[2]); } }, onComplete: () => { S.rise(99); S.photo(0); S.train(true); S.busy = 0; sky.dirty = 1; } }); };

    /* ---------- 時刻 ---------- */
    S.hour = (h, d = 1.6) => { S.ht?.kill(); if (h > 3.5 && sky.tod < 2) h -= 4; if (sky.tod > 3 && h < 3) sky.set(sky.tod - 4); if (!d) return sky.set(h); const o = { v: sky.tod }; S.ht = gsap.to(o, { v: h, duration: d, ease: 'sine.inOut', onUpdate: () => sky.set(o.v), onComplete: () => paint() }); paint(h); };
    let paint = () => { };

    /* ---------- 開場飛行 ---------- */
    const bar2 = el('div', { id: 'cine', hidden: true }, el('i'), el('div', { className: 'cap', role: 'status' }, el('p')), el('div', { className: 'ctl' }, el('button', { type: 'button', className: 'vo', onclick: () => { voice.setMuted(!voice.muted); if (voice.muted) hush(); else narrate(); paintVo(); } }), el('button', { type: 'button', textContent: '跳過飛行 ✕', onclick: () => S.cut() }))), cap = bar2.querySelector('p'), vo = bar2.querySelector('.vo'); document.body.append(bar2); const esc = e => { if (S.flying && e.code === 'Escape') S.cut(); }; addEventListener('keydown', esc);
    const camAt = (cam, t, k) => { const p = PATH(t), a = AIM(t); v.set(...p); q.set(...a); if (k > 1) v.sub(q).multiplyScalar(k).add(q); if (v.y < 2) v.y = 2; cam.position.copy(v); cam.up.set(0, 1, 0); cam.lookAt(q); };
    /* 旁白：念出畫面上的字幕。沒有台灣語音或靜音時只顯示字幕 */
    const paintVo = () => { vo.hidden = !voice.v; vo.textContent = voice.muted ? '旁白：關' : '旁白：開'; vo.setAttribute('aria-pressed', !voice.muted); };
    const hush = () => { S.talk = 0; voice.stop(); };
    const narrate = () => { const s = cap.textContent; if (!S.flying || !s || !voice.v || voice.muted) { S.talk = 0; return; } const my = S.talk = {}; S.over = 0; voice.say(s).then(() => { if (S.talk === my) S.talk = 0; }); };
    /* 旁白還沒念完就放慢鏡頭，不讓下一句打斷；最多等 8 秒 */
    const pace = dt => { const i = FILM.findIndex((f, k) => k > S.fi && f[4]), left = (i < 0 ? END + 3 : FILM[i][0] - 2.4) - S.ft, slow = S.talk && S.fi >= 0 ? clamp(left / .8) : 1; if (slow < 1 && (S.over += dt) > 8) S.talk = 0; return S.pace = Math.min(slow, S.pace + dt * 1.5); };
    S.film = () => {
      if (S.flying) return; app.stopTour?.(); voice.prime(); S.talk = 0; S.pace = 1; S.over = 0; paintVo(); S.release(); document.querySelector('#card').hidden = true; S.gt?.kill(); S.pt?.kill(); S.ht?.kill(); S.flying = 1; S.ft = -1.2; S.fi = -1; S.light(''); S.hol.put(9); S.hol.tw?.kill(); document.body.classList.add('cine'); bar2.hidden = false; cap.textContent = ''; plate(); S.photo(1); S.rise(0); S.train(false); sky.set(1); audio.music?.(true); engine.ride(cam => camAt(cam, Math.max(0, S.ft), cam.aspect < .8 ? 1.32 : 1));
    };
    const filmTick = dt => {
      if (S.ft < 0 && got < 6 && (S.wait = (S.wait || 0) + dt) < 4) return; const t = S.ft += dt * pace(dt), i = FILM.findLastIndex(f => t >= f[0] - (f[0] ? 2.4 : 0)); if (i !== S.fi && i >= 0) { S.fi = i; if (FILM[i][4]) { cap.classList.remove('on'); setTimeout(() => { if (!S.flying) return; cap.textContent = FILM[i][4]; cap.classList.add('on'); paintVo(); narrate(); }, 420); } if (i === AT.rise) audio.play('rise'); if (AT.horn.includes(i)) audio.play('whistle'); if (i === AT.sun) S.light('both', false); if (i === AT.off) S.light(''); if (i === AT.tower) S.hol.to(70, 6.5); }
      const r = t - 5.6; if (r < S.riseEnd + .4) { S.rise(r); S.photo(1 - clamp((r - 2.4) / 2.6)); sky.dirty = 1; if (r > 4.4) S.train(true); } else { if (S.pv) S.photo(0); if (!L.visible) { S.rise(99); S.train(true); } }
      sky.set(HOUR(clamp(t, 0, END))); if (t > END + 3) S.cut(1);
    };
    S.cut = done => {
      if (!S.flying) return; S.flying = 0; hush(); S.wait = 0; document.body.classList.remove('cine'); bar2.hidden = true; cap.classList.remove('on'); S.rise(99); S.photo(0); S.train(true); S.light(''); S.hol.to(70, .5); audio.music?.(false); const c = engine.cam.position.toArray(), a = AIM(clamp(S.ft, 0, END)); engine.ride(null); engine.cam.position.set(...c); engine.ctl.target.set(...a); S.hour(S.base = done || sky.tod < 1.5 ? 1 : sky.tod % 4, 2.5); engine.fly(HOME[0], HOME[1], 3.2, HOME[2]);
      if (done) app.modal('歡迎來到屏東糖廠', el('p', { textContent: '剛才飛過的每一個地方，都可以走進去看。想先做什麼？' }), el('div', { className: 'shr' }, [['走進文物館', () => app.go('museum')], ['試駕五分車', () => app.go('park', 'train')], ['拍一張明信片', () => postcard(app)], ['自己逛', () => { }]].map(([t, f]) => el('button', { type: 'button', className: 'act', textContent: t, onclick: () => { document.querySelector('#dlg').close(); f(); } }))));
    };
    /* 封面後方：沿著空拍視角左右慢慢擺動 */
    S.idle = () => { let a = .1; const [p, q] = HOME, d = [p[0] - q[0], p[2] - q[2]]; engine.ride(cam => { a += still() ? 0 : .0011; const k = cam.aspect < .8 ? 1.42 : 1, w = Math.sin(a) * .2, c = Math.cos(w), s = Math.sin(w); cam.position.set(q[0] + (d[0] * c - d[1] * s) * k, p[1] * k, q[2] + (d[0] * s + d[1] * c) * k); cam.lookAt(...q); }); engine.setLens(HOME[2]); S.idling = 1; };
    S.release = () => { if (S.idling) { S.idling = 0; engine.ride(null); S.hour(S.base = 1, 2); } };

    let sh = 0, u = 40; const f = new THREE.Vector3();
    return {
      root, sky, state: S, film: () => S.film(),
      mounted() {
        sky.attach(); engine.cam.far = 14000; engine.cam.updateProjectionMatrix(); S.rise(99); S.hol.put(70); paint = h => S.tb?.forEach((b, i) => b.setAttribute('aria-pressed', Math.round((h ?? sky.tod) % 4) % 4 === i));
      },
      /* 畫面定位之後：封面環繞，或回到朋友分享的視角 */
      ready() { const v = app.view, I = document.querySelector('#intro'); app.view = null; if (v) { sky.set(v.tod); engine.cam.position.set(...v.pos); engine.ctl.target.set(...v.tgt); engine.setLens(v.lens); engine.ctl.update(); } else if (!I.hidden && !I.classList.contains('bye')) { sky.set(1.82); S.idle(); } else sky.set(1); S.base = sky.tod; paint(); },
      tools() {
        S.tb = TOD.map((t, i) => el('button', { type: 'button', textContent: t, onclick: () => { audio.play('click'); S.hour(S.base = i); } })); paint(); const b = (t, fn, cls = '') => el('button', { type: 'button', className: cls, textContent: t, onclick: () => { audio.play('click'); fn(); } });
        return [el('div', { className: 'grp', role: 'group', ariaLabel: '時刻' }, S.tb), el('div', { className: 'grp' }, b('▶ 飛越糖廠', () => S.film(), 'main'), b('拍明信片', () => postcard(app)), b('分享連結', async () => { const url = viewLink(app); if (navigator.share && mobile) try { return await navigator.share({ title: '屏糖找甜頭｜屏東糖廠 3D 實境', url }); } catch (e) { if (e.name === 'AbortError') return; } copy(url); }))];
      },
      update(dt, t) {
        if (S.flying) filmTick(dt); const cam = engine.cam, nr = clamp(cam.position.y * .05, .08, 4); if (Math.abs(nr - cam.near) > cam.near * .2) { cam.near = nr; cam.updateProjectionMatrix(); } /* 高空時拉遠近平面，地面才不會閃爍 */ const day = 1 - sky.night; birds.visible = day > .35; mt.follow(cam.position); mt.setNight(sky.night); U.t.value = t; U.n.value = sky.night; halo.material.opacity = S.hol.h > 69.5 ? (Math.sin(t * 3) > 0 ? .9 : .15) * clamp(sky.night * 1.4) : 0;
        if (S.trainOn && L.visible) { const d = 4.6 * dt; u += d; run(L, u, 0); L.roll(d); let s = u - (L.L / 2 + 2.45); W.forEach((w, i) => { run(w, s, i + 1); w.roll(d); s -= 4.55; }); shade.instanceMatrix.needsUpdate = true; L.stack.getWorldPosition(steam.position); f.set(Math.sin(L.rotation.y), 0, Math.cos(L.rotation.y)); head.position.copy(L.position).addScaledVector(f, L.L / 2 + .3).setY(2); beam.position.copy(L.position).addScaledVector(f, L.L / 2 + 5); } steam.on = S.trainOn; head.visible = beam.visible = L.visible;
        // 陰影只在日照改變時重算，平常不占用效能
        if (sky.dirty && ++sh > (S.flying || S.busy ? 7 : 2)) { sh = 0; sky.dirty = 0; engine.r.shadowMap.needsUpdate = true; }
      },
      release() { S.cut?.(); S.release(); },
      dispose() { S.cut?.(); ['gt', 'pt', 'ht'].forEach(k => S[k]?.kill()); S.hol.tw?.kill(); removeEventListener('keydown', esc); bar2.remove(); engine.ride(null); engine.cam.near = .08; engine.cam.far = 1600; engine.cam.updateProjectionMatrix(); sky.detach(); audio.music?.(false); }
    };
  }
};
export default def;
