// 3D 引擎：渲染、鏡頭、環繞／步行操作、點擊與拖曳、場景切換
import * as THREE from '../../vendor/three.min.js';
import { bake, clamp } from './kit.js';
const V = (...a) => new THREE.Vector3(...a);

export class Engine {
  constructor(canvas, labelLayer) {
    this.canvas = canvas; this.labelLayer = labelLayer;
    this.mobile = matchMedia('(pointer:coarse)').matches || innerWidth < 760;
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFShadowMap; this.r.toneMapping = THREE.ACESFilmicToneMapping; this.r.toneMappingExposure = .92;
    this.pr = Math.min(devicePixelRatio || 1, this.mobile ? 1.5 : 2); this.r.setPixelRatio(this.pr);
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(50, 1, .08, 1600);
    this.ctl = new THREE.OrbitControls(this.cam, canvas); Object.assign(this.ctl, { enableDamping: true, dampingFactor: .08, minDistance: 1, maxDistance: 260, maxPolarAngle: Math.PI * .495, zoomToCursor: false, rotateSpeed: .75 });
    this.ctl.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
    const pm = new THREE.PMREMGenerator(this.r); this.scene.environment = pm.fromScene(new THREE.RoomEnvironment(), .04).texture; this.scene.environmentIntensity = .32; pm.dispose();
    this.sun = new THREE.DirectionalLight('#fff3da', 2.6); this.sun.castShadow = true; this.sun.shadow.mapSize.setScalar(this.mobile ? 1024 : 2048); this.sun.shadow.bias = -.0004; this.sun.shadow.normalBias = .04;
    this.hemi = new THREE.HemisphereLight('#cfe6ff', '#7f8a5b', 1.1); this.scene.add(this.sun, this.sun.target, this.hemi);
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new THREE.Color() }, b: { value: new THREE.Color() } }, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;uniform vec3 a,b;void main(){float h=clamp(p.y,0.,1.);gl_FragColor=vec4(mix(b,a,pow(h,.55)),1.);\n#include <colorspace_fragment>\n}' })); this.sky.renderOrder = -10; this.scene.add(this.sky);
    this.ray = new THREE.Raycaster(); this.timer = new THREE.Timer(); this.time = 0; this.root = null; this.solo = null; this.pick = []; this.labels = []; this.ticks = []; this.keys = {}; this.walk = false; this.joy = [0, 0]; this.off = { x: 0, y: 0 }; this.slow = 0;
    this.bind(); addEventListener('resize', () => this.resize()); this.resize(); this.running = true; this.r.setAnimationLoop(() => this.frame());
  }
  resize() { const w = this.canvas.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight; this.r.setSize(w, h, false); this.cam.aspect = w / h; const a = w / h, k = this.lensK || 0, b = a < .8 ? 64 : a < 1.2 ? 56 : 50; this.cam.fov = b + (this.wide || 0) + (k && a >= 1.2 ? (2 * Math.atan(Math.tan(this.lens * Math.PI / 360) / a) * 180 / Math.PI - b) * k : 0); this.applyOffset(); }
  /** 指定水平視角（度），用來重現空拍照的鏡頭；0 表示回到預設。直式螢幕維持預設視角 */
  setLens(h = 0, dur = 0) { if (h) this.lens = h; const to = h ? 1 : 0; gsap.killTweensOf(this, 'lensK'); if ((this.lensK || 0) === to) return this.resize(); if (!dur) { this.lensK = to; return this.resize(); } this.lensK ||= 0; gsap.to(this, { lensK: to, duration: dur, ease: 'power2.inOut', onUpdate: () => this.resize() }); }
  /** 加寬視角（車頭駕駛艙這類狹窄空間使用），單位為度 */
  setWide(v) { if ((this.wide || 0) === v) return; this.wide = v; this.resize(); }
  /** 導覽卡打開時把畫面中心移到沒被遮住的區域 */
  setOffset(x, y) { const o = this.off; if (o.tx === x && o.ty === y) return; o.tx = x; o.ty = y; gsap.killTweensOf(o); gsap.to(o, { x, y, duration: .7, ease: 'power2.out', onUpdate: () => this.applyOffset() }); }
  applyOffset() { const w = this.canvas.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight; this.cam.setViewOffset(w, h, this.off.x, this.off.y, w, h); this.cam.updateProjectionMatrix(); }
  /** 直式螢幕把鏡頭往後拉，避免主體被裁切 */
  fit(pos, tgt) { const k = this.cam.aspect < .8 ? 1.42 : this.cam.aspect < 1.2 ? 1.16 : 1, p = V(...pos), t = V(...tgt); return p.sub(t).multiplyScalar(k).add(t); }

  clear() {
    gsap.killTweensOf([this.cam.position, this.ctl.target]); this.setWalk(false); this.rideFn = null; this.setWide(0); this.setLens(0); this.ctl.enabled = true;
    if (this.root) { this.scene.remove(this.root); this.root.traverse(o => { if (o.isInstancedMesh) o.dispose(); if (o.geometry) o.geometry.dispose(); const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach(m => { if (m && !m.userData.shared) { m.map?.dispose(); m.dispose(); } }); }); }
    this.root = null; this.solo = null; this.pick = []; this.ticks = []; this.labels.forEach(l => l.el.remove()); this.labels = [];
  }
  /** 建立場景；def.build(ctx) 需回傳 {root, update} */
  mount(root, env = {}) {
    const e = { sky: ['#4d8fcc', '#dcebf2'], fog: ['#dcebf2', 120, 520], sun: [40, 60, 30], sunI: 2.6, hemi: 1.1, ground: '#7f8a5b', range: 60, max: 180, min: 1, envI: .32, ...env };
    this.sky.material.uniforms.a.value.set(e.sky[0]); this.sky.material.uniforms.b.value.set(e.sky[1]); this.scene.fog = e.fog ? new THREE.Fog(...e.fog) : null; this.scene.environmentIntensity = e.envI;
    this.sun.position.set(...e.sun); this.sun.intensity = e.sunI; this.hemi.intensity = e.hemi; this.hemi.groundColor.set(e.ground); const c = this.sun.shadow.camera; c.left = c.bottom = -e.range; c.right = c.top = e.range; c.near = 1; c.far = 260; c.updateProjectionMatrix(); this.sunOff = V(...e.sun); this.sunRange = e.range; this.sun.target.position.set(...(e.center || [0, 0, 0])); this.sun.position.add(this.sun.target.position); this.sun.shadow.needsUpdate = true;
    this.ctl.maxDistance = e.max; this.ctl.minDistance = e.min; this.lookUp = !!e.lookUp; this.bounds = e.bounds || [-60, 60, -60, 60]; this.root = root; bake(root); this.scene.add(root);
    root.traverse(o => { if (typeof o.tick === 'function') this.ticks.push(o); });
  }
  addTick(o) { this.ticks.push(typeof o === 'function' ? { tick: o } : o); }
  onClick(o, fn, tip) { o.userData.dyn = true; o.userData.click = fn; o.userData.tip = tip; this.pick.push(o); return o; }
  onDrag(o, h, tip) { o.userData.dyn = true; o.userData.drag = h; o.userData.tip = tip; this.pick.push(o); return o; }
  label(text, pos, { click, cls = '', far = 1e9, obj } = {}) { const el = document.createElement(click ? 'button' : 'div'); el.className = 'lbl ' + cls; el.innerHTML = text; if (click) el.onclick = e => { e.stopPropagation(); click(); }; this.labelLayer.append(el); const l = { el, p: Array.isArray(pos) ? V(...pos) : pos, far, obj, cls, on: true }; this.labels.push(l); return l; }

  fly(pos, tgt, dur = 2, lens = 0) { this.rideFn = null; this.setWide(0); this.setLens(lens, matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : dur); this.setWalk(false); const p = this.fit(pos, tgt); gsap.killTweensOf([this.cam.position, this.ctl.target]); const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches; if (!dur || reduce) { this.cam.position.copy(p); this.ctl.target.set(...tgt); this.tilt(); this.ctl.update(); return; } gsap.to(this.cam.position, { x: p.x, y: p.y, z: p.z, duration: dur, ease: 'power2.inOut' }); gsap.to(this.ctl.target, { x: tgt[0], y: tgt[1], z: tgt[2], duration: dur, ease: 'power2.inOut' }); }
  /** 場景設定 lookUp 時可以仰望高處，但鏡頭不會低於地面 1.2 公尺 */
  tilt() { const c = this.ctl, d = this.lookUp ? this.cam.position.distanceTo(c.target) : 0; c.maxPolarAngle = Math.max(Math.PI * .495, d ? Math.acos(clamp((1.2 - c.target.y) / d, -.9, 1)) : 0); }
  focus(o, k = 2.6) { const b = new THREE.Box3().setFromObject(o), c = b.getCenter(V()), r = b.getSize(V()).length() / 2 || 1, d = this.cam.position.clone().sub(c).normalize(); d.y = clamp(d.y, .18, .7); d.normalize().multiplyScalar(r * k); this.fly(c.clone().add(d).toArray(), c.toArray(), 1.3); }

  /* ---- 步行模式：WASD／方向鍵／虛擬搖桿，拖曳轉頭 ---- */
  setWalk(on, start) { if (this.walk === on) return; this.walk = on; this.ctl.enabled = !on; if (on) { gsap.killTweensOf([this.cam.position, this.ctl.target]); const d = this.ctl.target.clone().sub(this.cam.position); if (start) this.cam.position.set(...start); this.cam.position.y = 1.65; const [a, b, c, e] = this.bounds; this.cam.position.x = clamp(this.cam.position.x, a, b); this.cam.position.z = clamp(this.cam.position.z, c, e); this.yaw = Math.atan2(-d.x, -d.z); this.pitch = 0; } else { const d = V(0, 0, -1).applyQuaternion(this.cam.quaternion); this.ctl.target.copy(this.cam.position).addScaledVector(d, 6); if (this.ctl.target.y < .5) this.ctl.target.y = .5; } this.onWalk?.(on); }
  ride(fn, wide = 0) { this.rideFn = fn; this.setWide(fn ? wide : 0); if (fn) this.setLens(0); this.ctl.enabled = !fn; this.yaw = this.pitch = 0; if (!fn) this.cam.up.set(0, 1, 0); }

  bind() {
    const c = this.canvas, P = new THREE.Vector2(); let down = null, drag = null, look = null;
    const cast = e => { const b = c.getBoundingClientRect(); P.set((e.clientX - b.left) / b.width * 2 - 1, -(e.clientY - b.top) / b.height * 2 + 1); this.ray.setFromCamera(P, this.cam); const h = this.ray.intersectObjects(this.pick, true).find(i => { for (let o = i.object; o; o = o.parent) if (!o.visible) return false; return true; }); if (!h) return null; let o = h.object; while (o && !o.userData.click && !o.userData.drag) o = o.parent; return o ? { o, point: h.point, inst: h.instanceId } : null; };
    c.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId, multi: down && down.id !== e.pointerId }; const h = cast(e); this.onTouch?.(); if (h?.o.userData.drag) { drag = h.o; this.ctl.enabled = false; c.setPointerCapture(e.pointerId); h.o.userData.drag.start?.(h.point, this.ray); return; } if (this.walk || this.rideFn) look = { x: e.clientX, y: e.clientY }; }, true);
    c.addEventListener('pointermove', e => { if (drag) { cast(e); drag.userData.drag.move?.(this.ray); return; } if (look) { this.yaw += (e.clientX - look.x) * .0042; this.pitch = clamp(this.pitch + (e.clientY - look.y) * .0035, -1.1, 1.1); look = { x: e.clientX, y: e.clientY }; return; } if (e.pointerType === 'mouse' && !e.buttons) { const h = cast(e); c.style.cursor = h ? (h.o.userData.drag ? 'grab' : 'pointer') : ''; this.onHover?.(h?.o.userData.tip, e); } });
    const up = e => { if (drag) { drag.userData.drag.end?.(); const o = drag; drag = null; this.ctl.enabled = !this.walk && !this.rideFn; if (o.userData.click && down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6) o.userData.click(); down = null; return; } look = null; if (down && !down.multi && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 7 && performance.now() - down.t < 500) { const h = cast(e); if (h?.o.userData.click) h.o.userData.click(h); } down = null; };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', () => { if (drag) { drag.userData.drag.end?.(); drag = null; this.ctl.enabled = !this.walk && !this.rideFn; } look = down = null; });
    const K = { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r' };
    addEventListener('keydown', e => { if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; if (K[e.code]) { this.keys[K[e.code]] = 1; if (this.walk) e.preventDefault(); } }); addEventListener('keyup', e => { if (K[e.code]) this.keys[K[e.code]] = 0; }); addEventListener('blur', () => this.keys = {});
    this.timer.connect?.(document);
  }
  frame() {
    this.timer.update(); const dt = Math.min(.05, this.timer.getDelta()); if (!this.running) return; this.time += dt; const t = this.time;
    if (this.walk) { const k = this.keys, f = (k.f || 0) - (k.b || 0) - this.joy[1], s = (k.r || 0) - (k.l || 0) + this.joy[0], sp = 4.2 * dt, sy = Math.sin(this.yaw), cy = Math.cos(this.yaw), [a, b, c, e] = this.bounds; this.cam.position.x = clamp(this.cam.position.x + (-sy * f + cy * s) * sp, a, b); this.cam.position.z = clamp(this.cam.position.z + (-cy * f - sy * s) * sp, c, e); this.cam.position.y = 1.65 + (f || s ? Math.sin(t * 9) * .022 : 0); this.cam.rotation.set(this.pitch, this.yaw, 0, 'YXZ'); }
    else if (!this.rideFn) { this.tilt(); this.ctl.update(); }
    for (const o of this.ticks) o.tick(dt, t); this.update?.(dt, t); if (this.rideFn) this.rideFn(this.cam, this.yaw, this.pitch);
    // 陰影範圍跟著視線焦點移動
    if (this.root && this.sunRange < 200) { const g = this.walk || this.rideFn ? this.cam.position : this.ctl.target, q = 4; const x = Math.round(g.x / q) * q, z = Math.round(g.z / q) * q; if (x !== this.sun.target.position.x || z !== this.sun.target.position.z) { this.sun.target.position.set(x, 0, z); this.sun.position.set(x, 0, z).add(this.sunOff); } }
    this.sky.position.copy(this.cam.position); this.r.render(this.scene, this.cam); this.drawLabels(); this.adapt(dt);
  }
  /** 以指定大小重畫一格並取回影像（明信片用） */
  capture(w, h) { const c = document.createElement('canvas'), { cam, r } = this, fov = cam.fov; c.width = w; c.height = h; r.setPixelRatio(1); r.setSize(w, h, false); cam.clearViewOffset(); cam.aspect = w / h; cam.fov = fov > 52 ? 46 : fov; cam.updateProjectionMatrix(); r.render(this.scene, cam); c.getContext('2d').drawImage(r.domElement, 0, 0, w, h); r.setPixelRatio(this.pr); this.resize(); r.render(this.scene, cam); return c; }
  adapt(dt) { if (document.hidden) return; this.slow = dt > .034 ? this.slow + 1 : Math.max(0, this.slow - .5); if (this.slow > 90 && this.pr > 1) { this.pr = Math.max(1, this.pr - .25); this.r.setPixelRatio(this.pr); this.resize(); this.slow = 0; } }
  /** 零件標籤排在機具兩側，用細線連到零件上，彼此不重疊 */
  spread(L) { if (!L.length) return; const m = L.reduce((s, l) => s + l.sx, 0) / L.length, x0 = Math.min(...L.map(l => l.sx)), x1 = Math.max(...L.map(l => l.sx)), H = this.canvas.clientHeight; L.sort((a, b) => a.sx - b.sx); const half = Math.ceil(L.length / 2);
    for (const [side, G] of [[-1, L.slice(0, half)], [1, L.slice(half)]]) { G.sort((a, b) => a.sy - b.sy); let y = -1e9; G.forEach(l => { y = l.ty = Math.max(l.sy, y + 29); }); const over = G.length ? Math.max(0, (y - G.at(-1).sy) / 2) : 0; for (const l of G) { const X = side < 0 ? Math.max(this.off.x < 0 ? -2 * this.off.x + 130 : 130, Math.min(x0 - 26, m - 70)) : Math.min(this.canvas.clientWidth - 2 * Math.max(0, this.off.x) - 130, Math.max(x1 + 26, m + 70)), Y = l.ty - over; l.el.style.transform = `translate(${side < 0 ? '-100%' : '0'},-50%) translate(${X.toFixed(1)}px,${Y.toFixed(1)}px)`; const i = l.line ||= l.el.appendChild(document.createElement('i')), dx = l.sx - X, dy = l.sy - Y; i.style.cssText = `${side < 0 ? 'left:100%' : 'left:0'};width:${Math.hypot(dx, dy).toFixed(1)}px;transform:rotate(${Math.atan2(dy, dx).toFixed(4)}rad)`; } } }
  drawLabels() { const parts = []; const w = this.canvas.clientWidth, h = this.canvas.clientHeight, v = this._v || (this._v = V()); for (const l of this.labels) { if (l.obj) l.obj.getWorldPosition(v).add(l.p); else v.copy(l.p); const d = v.distanceTo(this.cam.position); v.project(this.cam); const vis = l.on && (!this.solo || this.solo === l.cls) && v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05 && d < l.far && !this.rideFn; if (vis !== l.vis) { l.vis = vis; l.el.style.display = vis ? '' : 'none'; } if (vis && l.cls === 'part') { l.sx = (v.x + 1) / 2 * w; l.sy = (1 - v.y) / 2 * h; parts.push(l); } else if (vis) { l.el.style.transform = `translate(-50%,-50%) translate(${((v.x + 1) / 2 * w).toFixed(1)}px,${((1 - v.y) / 2 * h).toFixed(1)}px)`; l.el.style.zIndex = 1000 - Math.min(999, d | 0); } } this.spread(parts); }
}
