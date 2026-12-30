// 據點地圖：MapLibre GL JS，古今底圖＋立體地形
import { SITES, BU } from '../data/sites.js';
const sinica = (id, ext) => `https://gis.sinica.edu.tw/tileserver/file-exists.php?img=${id}-${ext}-{z}-{x}-{y}`, nlsc = l => `https://wmts.nlsc.gov.tw/wmts/${l}/default/GoogleMapsCompatible/{z}/{y}/{x}`;
const BASE = { emap: ['現代地圖', nlsc('EMAP'), '國土測繪中心', 19], photo: ['空照影像', nlsc('PHOTO2'), '國土測繪中心', 19], old: ['1904 堡圖', sinica('JM20K_1904', 'jpg'), '中央研究院人社中心 GIS 專題中心', 16], old2: ['1921 地形圖', sinica('JM25K_1921', 'png'), '中央研究院人社中心 GIS 專題中心', 16] };
const ERA = { qing: '清領以前', jp: '日治時期', ro: '民國時期' };
let map, gl, marks = [], bus = [], cur = 'emap', app0, tilt = true, note;
const setBase = k => { cur = k; for (const b in BASE) map.setLayoutProperty(b, 'visibility', b === k ? 'visible' : 'none'); };
const setTilt = v => { tilt = v; map.setTerrain(v ? { source: 'dem', exaggeration: 1.5 } : null); map.easeTo({ pitch: v ? 58 : 0, duration: 900 }); };
const panel = c => { c.seg('底圖', Object.entries(BASE).map(([k, v]) => [k, v[0]]), cur, setBase); c.seg('視角', [[true, '立體地形'], [false, '平面']], tilt, setTilt); };
const fly = (p, zoom, dur = 3600) => { const m = innerWidth <= 860; map.flyTo({ center: p, zoom, pitch: tilt ? 58 : 0, bearing: tilt ? -18 : 0, duration: matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : dur, padding: m ? { top: 70, bottom: innerHeight * .46, left: 0, right: 0 } : { top: 60, bottom: 80, left: 220, right: 420 }, essential: true }); };
const HOME = [120.53, 22.6];
export default {
  id: 'map', code: 'PT-B', type: 'map', sound: 'indoor', home: true,
  stops: [
    { id: 'all', name: '全圖與 1904 古地圖', title: '屏東平原糖業據點地圖', era: '1700–2019', text: ['這張地圖標出十四個屏東糖業的重要據點。每一個座標，都來自甜甜秘密小隊整理的公開地圖。', '綠色編號是清領以前，橘色是日治時期，藍色是民國時期。', '試著把底圖換成一九〇四年的臺灣堡圖。那一年，阿緱製糖所還沒有誕生，看看糖廠的位置原本是什麼樣子。'], panel, go: () => fly(HOME, innerWidth < 860 ? 9.3 : 10.3), src: '復興國小「屏東平原糖業文化發展地圖」；底圖：國土測繪中心、中央研究院' },
    { id: 'bu', name: '20 個「廍」字地名', title: '地名裡的糖廍', era: '清代以後', text: ['「廍」就是傳統的製糖場。糖廍消失了，地名卻留了下來。', '學生從地名資料裡找到二十個帶有廍字的地方，像是萬丹的興化廍、九如的王厝廍，還有里港的三張廍。', '點一下綠色小圓點，就能看到它的名字。你家附近也有這樣的地名嗎？'], panel(c) { panel(c); c.note(BU.map(b => `${b[0]}（${b[1]}）`).join('、')); }, go: () => { fly([120.51, 22.63], innerWidth < 860 ? 9.6 : 10.8); } },
    ...SITES.map(s => ({ id: s.id, name: s.name, era: `${s.y} 年｜${ERA[s.era]}`, text: s.t, photos: s.ph, panel, go: () => fly(s.p, s.id === 'hengchun' || s.id === 'lili' ? 12 : s.id === 'erfeng' ? 13.2 : 15) }))
  ],
  async build(app) {
    app0 = app; if (!gl) { if (!document.querySelector('#mlcss')) document.head.append(app.el('link', { rel: 'stylesheet', href: 'vendor/maplibre-gl.css', id: 'mlcss' })); gl = await import('../../vendor/maplibre-gl.mjs'); }
    const el = document.querySelector('#map'); el.hidden = false; if (map) { map.resize(); return api(); }
    const sources = { dem: { type: 'raster-dem', tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'], encoding: 'terrarium', tileSize: 256, maxzoom: 13, attribution: '地形：Mapzen／AWS Terrain Tiles' } }, layers = [{ id: 'bg', type: 'background', paint: { 'background-color': '#cfdcc2' } }]; for (const k in BASE) { sources[k] = { type: 'raster', tiles: [BASE[k][1]], tileSize: 256, maxzoom: BASE[k][3], attribution: BASE[k][2] }; layers.push({ id: k, type: 'raster', source: k, layout: { visibility: k === cur ? 'visible' : 'none' } }); }
    // 離線時仍看得到的簡易河流，以及原尺寸 70 公尺煙囪（位置示意）
    const ln = c => ({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: c } }); sources.river = { type: 'geojson', data: { type: 'FeatureCollection', features: [ln([[120.52, 22.822], [120.49, 22.785], [120.462, 22.745], [120.443, 22.70], [120.439, 22.66], [120.43, 22.60], [120.418, 22.55], [120.42, 22.50], [120.424, 22.47]]), ln([[120.6, 22.635], [120.565, 22.60], [120.535, 22.565], [120.505, 22.525], [120.478, 22.49], [120.462, 22.462]]), ln([[120.68, 22.535], [120.65, 22.527], [120.605, 22.485], [120.565, 22.462], [120.53, 22.435], [120.512, 22.414]])] } }; layers.splice(1, 0, { id: 'river', type: 'line', source: 'river', paint: { 'line-color': '#6fb0c4', 'line-width': 5 } });
    const c0 = [120.490173, 22.66134], r = 2.7 / 111000, ring = Array.from({ length: 25 }, (_, i) => [c0[0] + Math.cos(i / 24 * 6.2832) * r * 1.083, c0[1] + Math.sin(i / 24 * 6.2832) * r]); sources.ch = { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [ring] } } }; layers.push({ id: 'ch', type: 'fill-extrusion', source: 'ch', paint: { 'fill-extrusion-color': '#9c4a38', 'fill-extrusion-height': 70, 'fill-extrusion-base': 0 } });
    map = new gl.Map({ container: el, style: { version: 8, sources, layers, sky: { 'sky-color': '#7fb0d6', 'horizon-color': '#dcebf2', 'fog-color': '#dcebf2', 'sky-horizon-blend': .6 } }, center: HOME, zoom: innerWidth < 860 ? 9.2 : 10.2, pitch: 0, maxPitch: 75, attributionControl: { compact: true }, maxBounds: [[119.6, 21.5], [121.6, 23.4]] });
    map.addControl(new gl.ScaleControl({ unit: 'metric' }), 'bottom-left');
    SITES.forEach((s, i) => { const e = app.el('button', { className: `mk2 ${s.era === 'qing' ? '' : s.era}${s.era === 'qing' ? 'qing' : ''}`, textContent: s.y, title: s.name, ariaLabel: `${s.y} 年 ${s.name}` }); e.onclick = v => { v.stopPropagation(); app0.showStop(i + 2); }; marks.push(new gl.Marker({ element: e }).setLngLat(s.p).addTo(map)); });
    BU.forEach(b => { const e = app.el('div', { className: 'mk3', title: b[0] }); bus.push(new gl.Marker({ element: e }).setLngLat([b[2], b[3]]).setPopup(new gl.Popup({ offset: 10 }).setHTML(`<b>${b[0]}</b><br>屏東縣${b[1]}`)).addTo(map)); });
    let told = 0; map.on('error', () => { if (!navigator.onLine && !told) { told = 1; app.toast('<b>目前離線</b>底圖需要網路，據點位置與說明仍可使用'); } });
    await Promise.race([new Promise(r => map.once('load', r)), new Promise(r => setTimeout(r, 6000))]); if (map.isStyleLoaded()) setTilt(tilt); else map.once('styledata', () => setTilt(tilt)); return api();
  }
};
function api() { return { home: () => fly(HOME, innerWidth < 860 ? 9.3 : 10.3, 1800) }; }
