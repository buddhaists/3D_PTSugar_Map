// 全景場景的天空與日夜變化：清晨、白天、黃昏、夜晚連續變化，含雲、星星、月亮與路燈
import { THREE, canvasTex, instanced, mat, group, rng, lerp, clamp } from '../core/kit.js';
const C = h => new THREE.Color(h), V = (x, y, z) => new THREE.Vector3(x, y, z).normalize();
/* 太陽方位依真實方向換算：東在畫面右上、西在左下、南在下方偏右 */
const KEY = [
  { a: '#4a76b4', b: '#ffd3a6', g: '#ff9d57', c: '#ffd9c0', fog: '#eccdb2', d: V(.93, .2, -.31), sun: '#ffc48c', I: 2.3, hs: '#c4d2f0', H: .85, env: .26, ex: .95, n: .12 },
  { a: '#2b78c8', b: '#cfe6f0', g: '#fff1cf', c: '#ffffff', fog: '#cfe3ea', d: V(-.3, .78, .55), sun: '#fff3da', I: 2.8, hs: '#cfe6ff', H: 1.15, env: .32, ex: .92, n: 0 },
  { a: '#39488c', b: '#ff9c5e', g: '#ff6a2c', c: '#ff9c7a', fog: '#d99474', d: V(-.93, .17, .31), sun: '#ff9d58', I: 2.5, hs: '#a9a5d8', H: .72, env: .22, ex: 1, n: .45 },
  { a: '#050a1f', b: '#1d2f57', g: '#8fb0ff', c: '#28365c', fog: '#141f3a', d: V(.35, .62, .5), sun: '#9fbaff', I: .62, hs: '#5f7bc4', H: .34, env: .09, ex: 1.08, n: 1 }
].map(k => Object.fromEntries(Object.entries(k).map(([n, v]) => [n, typeof v === 'string' ? C(v) : v])));
export const TOD = ['清晨', '白天', '黃昏', '夜晚'];

const FRAG = `varying vec3 p;uniform vec3 a,b,g,cc,sd,sc;uniform float n,t;
float h3(vec3 q){return fract(sin(dot(q,vec3(127.1,311.7,74.7)))*43758.5453);}
float h2(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
float ns(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 q){float s=0.,w=.5;for(int i=0;i<OCT;i++){s+=w*ns(q);q=q*2.03+7.1;w*=.5;}return s;}
void main(){vec3 d=normalize(p);float h=max(d.y,0.),m=max(dot(d,sd),0.);vec3 c=mix(b,a,pow(h,.52));
c+=g*(pow(m,5.)*.42*(1.-h)*(1.-h)+pow(m,70.)*.45)*(1.-n*.72);
if(n>.02){vec3 q=d*190.;float r=h3(floor(q));float s=step(.9925,r)*smoothstep(.46,.0,length(fract(q)-.5))*(.6+.4*sin(t*1.7+r*900.));c+=vec3(.85,.92,1.)*s*n*n*smoothstep(.02,.22,h)*1.9;}
c+=sc*smoothstep(mix(.99955,.9991,n),mix(.9998,.99935,n),m)*mix(3.,1.5,n);
vec2 u=d.xz/(d.y+.16)*1.5+vec2(t*.006,t*.002);float k=smoothstep(.5,.82,fbm(u))*smoothstep(.0,.2,h)*(.85-n*.35);c=mix(c,cc+g*pow(m,3.)*.4,k);
gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`;

let gt; export const glowTex = () => gt || (gt = canvasTex(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.25, 'rgba(255,255,255,.42)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }));
const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false };
/** 一群光點，亮度跟著夜晚變化 */
export function lights(list, color, size) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(list.flat(), 3)); const p = new THREE.Points(g, new THREE.PointsMaterial({ map: glowTex(), color, size, opacity: 0, ...add })); p.userData.dyn = true; p.frustumCulled = false; return p; }
/** 地上的光暈 */
export function pools(list, color, r) { const g = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), m = instanced(g, new THREE.MeshBasicMaterial({ map: glowTex(), color, opacity: 0, ...add, polygonOffset: true, polygonOffsetFactor: -4 }), list.map(([x, z]) => ({ x, y: .09, z, s: r })), false); m.receiveShadow = false; m.userData.dyn = true; return m; }

/** 建立天空。windows 是夜裡會亮的窗戶材質；set(t)：0 清晨、1 白天、2 黃昏、3 夜晚，4 等於下一個清晨 */
export function buildSky(engine) {
  const U = { a: { value: C(0) }, b: { value: C(0) }, g: { value: C(0) }, cc: { value: C(0) }, sc: { value: C(0) }, sd: { value: V(0, 1, 0) }, n: { value: 0 }, t: { value: 0 } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(880, 40, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: U, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: FRAG.replace('OCT', engine.mobile ? 3 : 5) })); dome.userData.dyn = true; dome.frustumCulled = false; dome.renderOrder = -10;
  const s = { dome, tod: 1, night: 0, dirty: 1, glow: [], windows: [], tint: [], U }, c1 = C(0), dir = V(0, 1, 0), D = [170, 40, 40], L = 300;
  s.set = v => {
    s.tod = v; const w = ((v % 4) + 4) % 4, i = Math.floor(w), k0 = w - i, k = k0 * k0 * (3 - 2 * k0), A = KEY[i], B = KEY[(i + 1) % 4], { scene, sun, hemi, r } = engine, mix = (n, o) => o.copy(A[n]).lerp(B[n], k), num = n => lerp(A[n], B[n], k);
    mix('a', U.a.value); mix('b', U.b.value); mix('g', U.g.value); mix('c', U.cc.value); mix('sun', U.sc.value); mix('hs', hemi.color); hemi.intensity = num('H'); scene.environmentIntensity = num('env'); r.toneMappingExposure = num('ex'); if (scene.fog) mix('fog', scene.fog.color);
    // 日夜交接時，光源沉到地平線下再換成月亮，不讓太陽橫越天空
    const swap = i === 2 || i === 3; let I = num('I'); if (swap) { const f = k < .5 ? A : B, q = Math.abs(k - .5) * 2; dir.copy(f.d); dir.y = lerp(-.02, f.d.y, q); dir.normalize(); I = f.I * q; sun.color.copy(f.sun); U.sc.value.copy(f.sun); } else { dir.copy(A.d).lerp(B.d, k).normalize(); mix('sun', sun.color); }
    U.sd.value.copy(dir); sun.intensity = I; const t = sun.target.position; sun.position.set(t.x + dir.x * L, Math.max(.05, dir.y) * L, t.z + dir.z * L); (engine.sunOff ||= new THREE.Vector3()).set(dir.x * L, Math.max(.05, dir.y) * L, dir.z * L);
    const n = s.night = num('n'); U.n.value = clamp((n - .3) / .7); const lit = clamp((n - .08) / .5); s.glow.forEach(([m, o]) => { m.opacity = o * lit; m.visible = lit > .01; }); s.windows.forEach(([m, o]) => m.emissiveIntensity = o * lit); s.tint.forEach(([m, h, z]) => m.color.copy(U.b.value).lerp(U.a.value, h).lerp(c1.set(z), .22 * (1 - n))); s.dirty = 1;
  };
  s.tick = (dt, t) => { U.t.value = t; dome.position.copy(engine.cam.position); };
  s.attach = () => {
    const sh = engine.sun.shadow, sc = sh.camera, z = engine.mobile ? 2048 : 4096; engine.sky.visible = false; sc.left = -230; sc.right = 230; sc.top = 200; sc.bottom = -200; sc.near = 10; sc.far = 700; sc.updateProjectionMatrix(); sh.map?.dispose(); sh.map = null; s.ms = sh.mapSize.x; sh.mapSize.setScalar(z); s.nb = sh.normalBias; s.bi = sh.bias; sh.normalBias = .16; sh.bias = 0; /* 光源距離長，用預設偏移會吃掉矮房子的影子 */ engine.r.shadowMap.autoUpdate = false;
  };
  s.detach = () => { const sh = engine.sun.shadow; engine.sky.visible = true; sh.map?.dispose(); sh.map = null; sh.mapSize.setScalar(s.ms || 2048); sh.normalBias = s.nb ?? .04; sh.bias = s.bi ?? -.0004; engine.r.shadowMap.autoUpdate = true; engine.sun.color.set('#fff3da'); engine.hemi.color.set('#cfe6ff'); engine.r.toneMappingExposure = .92; };
  s.set(1); return s;
}
/** 螢火蟲：在範圍內慢慢飄 */
export function fireflies(n, [x0, x1, z0, z1]) { const r = rng(31), B = Array.from({ length: n }, () => [lerp(x0, x1, r()), .5 + r() * 1.8, lerp(z0, z1, r()), r() * 6.3]), p = lights(B.map(b => b.slice(0, 3)), '#c8ff5e', .55), a = p.geometry.attributes.position; p.tick = (dt, t) => { if (!p.material.visible) return; B.forEach((b, i) => a.setXYZ(i, b[0] + Math.sin(t * .5 + b[3]) * 2.2, b[1] + Math.sin(t * .9 + b[3] * 2) * .5 - (Math.sin(t * 1.6 + b[3] * 5) < -.2 ? 60 : 0), b[2] + Math.cos(t * .4 + b[3]) * 2.2)); a.needsUpdate = true; }; return p; }
/** 白鷺群：白天在田野上空盤旋 */
export function egrets(n = 13) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, .5, -1, .55, -.1, 0, 0, -.25, 0, 0, .5, 0, 0, -.25, 1, .55, -.1, 0, .02, .85, -.1, 0, 0, .1, 0, 0, 0, 0, -.7, .1, 0, 0, -.1, 0, 0], 3)); g.computeVertexNormals(); const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: '#fbfbf6', side: 2, roughness: .8, emissive: '#8f9190', emissiveIntensity: .5 }), n), o = new THREE.Object3D(); m.frustumCulled = false; m.userData.dyn = true;
  m.tick = (dt, t) => { const a = t * .085; for (let i = 0; i < n; i++) { const row = Math.ceil(i / 2), s = i % 2 ? 1 : -1, q = a - row * .022, R = 150 + s * row * 2.6; o.position.set(-60 + Math.cos(q) * R * 1.2, 33 + Math.sin(t * .5 + i) * .8, 45 + Math.sin(q) * R * .7); o.rotation.y = Math.atan2(-Math.sin(q) * 1.2, Math.cos(q) * .7); o.scale.set(1.1, 1.1 * Math.sin(t * 6.4 + i * .9), 1.1); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } m.instanceMatrix.needsUpdate = true; }; return m;
}
