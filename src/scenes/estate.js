// 完整園區：文物館、五分車展示區、歷史公園、阿緱辦公廳舍與四周市街、田野、大武山
// 糖廠全景、文物館、火車、辦公廳舍四個場景都從這裡取得地景，所以從哪一個場景看出去都一樣。修改地景只要改一個地方
import { group, clamp, fuse, bake } from '../core/kit.js';
import { SIGNS, overview } from '../data/campus.js';
import { buildCampus } from './campus-site.js';
import { buildCity, mountains } from './campus-city.js';
import { buildSky } from './campus-sky.js';
import { museum1, museum2, hallway, forecourt } from './museum-shell.js';
import { buildYard, LOCO } from './yard.js';
import { stoneMill, bombFish, peaceStele, toriiBust, parkSigns } from './park-items.js';
import { el } from '../core/ui.js';

/** 四個場景共用的霧、可視範圍；各場景再加上自己的陰影範圍與步行範圍 */
export const ESTATE_ENV = { fog: ['#cfe3ea', 900, 13000], max: 520, sun: [-90, 234, 165], sunI: 2.8, hemi: 1.15 };

/** 收起導覽卡，飛到全貌視角 */
export function seeWhole(app, origin) { app.stopTour(); app.leave?.(); app.leave = null; app.inst.release?.(); document.querySelector('#card').hidden = true; app.engine.fly(...overview(origin), 2.4); }

/** 建立整座園區。add(物件, 分類) 收下每一件物件，分類是 core、ctx、flat、veg 或空白。
 *  museum、office、stack 設為 false 時不建那一部分，由場景自己放上可以掀屋頂、可以操作的版本 */
export function buildEstate(app, add, { museum = true, office = true, stack = true, compass = false, onCar, onLoco, onTool } = {}) {
  const { engine, audio } = app, mobile = engine.mobile, still = o => { o.traverse(c => c.userData.dyn = false); return o; };
  const site = [], { veg, near } = buildCampus((...o) => site.push(...o), { mobile, office, stack }); site.forEach(o => add(o, o === veg || o === near ? 'veg' : ''));
  if (museum) for (const f of [museum1, museum2, hallway]) add(still(f().g), 'core'); add(forecourt());
  const yard = buildYard((...o) => o.forEach(x => add(x)), { mobile, onTool,
    onCar: onCar || ((g, L, n) => engine.onClick(g, h => { audio.play('click'); app.say(L[h.inst].say); }, n)),
    onLoco: onLoco || ((o, k) => engine.onClick(o, () => { audio.play('click'); app.go('park', k); }, '去看' + LOCO[k].n)) });
  const fish = bombFish(app), bust = toriiBust({ compass }); [stoneMill(), fish.g, peaceStele(), bust.g, parkSigns()].forEach(o => add(o));
  const { trees, city } = buildCity((...o) => o.forEach(x => add(x, 'ctx')), (...o) => o.forEach(x => add(x, 'flat')), mobile); add(trees, 'veg');
  return { ...yard, veg, near, trees, city, fish, bust };
}

/** 把整座園區放進一個群組並合批，給文物館、火車、辦公廳舍使用 */
export function estateLand(app, opt) { const land = group(), e = buildEstate(app, o => land.add(o), opt); fuse(land); bake(land); return { ...e, land }; }

/** 園區的天空、遠山、日照、遠近平面與陰影範圍。near 是近看時的陰影半徑（公尺），拉遠時自動放大到涵蓋整座園區。
 *  origin 是場景原點在園區座標的位置；own 是這個場景自己的區域。要在場景的 mounted 與 dispose 裡呼叫同名函式 */
export function estateView(app, root, { near = 62, origin = [0, 0], own = [], hemi = 1 } = {}) {
  const { engine } = app, { cam, ctl, sun, r } = engine, sky = buildSky(engine), mt = mountains(sky), rig = group(), [ox, oz] = origin; rig.userData.dyn = true; root.add(sky.dome, mt, rig); let R = 0, n = 0;
  const signs = SIGNS.map(([id, t, p, scene, stop]) => { const mine = own.includes(id), l = engine.label(t, [p[0] - ox, p[1], p[2] - oz], { cls: 'door zone', click: () => { app.audio.play('click'); const i = app.stops.findIndex(s => s.id === stop); !mine ? app.go(scene, stop) : i < 0 ? engine.fly(app.def.home[0], app.def.home[1], 1.8, app.def.home[2]) : app.visit(i); } }); l.mine = mine; return l; });
  const shade = v => { const s = sun.shadow, c = s.camera; R = v; c.left = c.bottom = -v; c.right = c.top = v; c.near = 10; c.far = 700; c.updateProjectionMatrix(); s.normalBias = .04 * Math.max(1, v / 62); };
  rig.tick = (dt, t) => {
    sky.tick(dt, t); mt.follow(cam.position); mt.setNight(sky.night);
    const ride = engine.walk || engine.rideFn, y = cam.position.y, nr = ride ? .08 : clamp(y * .05, .08, 4); if (Math.abs(nr - cam.near) > cam.near * .2) { cam.near = nr; cam.updateProjectionMatrix(); } // 高空時拉遠近平面，地面才不會閃爍
    const d = ride ? 0 : cam.position.distanceTo(ctl.target), want = near * 1.5 ** clamp(Math.ceil(Math.log(Math.max(1, d * .95 / near)) / Math.log(1.5)), 0, 9), to = Math.min(260, want); if (to !== R) { shade(to); n = 0; }
    if (n++ % (R > 100 ? 4 : 2) === 0) r.shadowMap.needsUpdate = true; // 整座園區的影子不必每格重算
    const far = !ride && d > 230; if (far !== rig.far) { rig.far = far; for (const l of engine.labels) if (l.cls === 'pin') l.on = !far; } // 看全貌時只留區域名牌，不讓編號牌擠在一起
    for (const l of signs) l.on = y > 14 && (!l.mine || l.p.distanceTo(cam.position) > 130);
  };
  return {
    sky, mounted() { sky.ms = sun.shadow.mapSize.x; cam.far = 14000; cam.updateProjectionMatrix(); sky.set(1); engine.hemi.intensity *= hemi; engine.sky.visible = false; r.shadowMap.autoUpdate = false; shade(near); },
    /** 左上角的按鈕：飛到看得到四個區域的高度 */
    tools: () => [el('div', { className: 'grp' }, el('button', { type: 'button', className: 'main', textContent: '看園區全貌', onclick: () => { app.audio.play('click'); seeWhole(app, origin); } }))],
    dispose() { cam.near = .08; cam.far = 1600; cam.updateProjectionMatrix(); sky.detach(); sun.shadow.normalBias = .04; }
  };
}
