// 離線快取：程式與模型函式庫先存好，照片在背景補存，地圖圖磚只快取看過的
// 換掉照片或 vendor 函式庫時，請把 VERSION 的數字加 1，使用者才會拿到新版
const VERSION = 'ptsugar-v23', TILES = 'ptsugar-tiles', TILE_MAX = 600;
const CORE = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "assets/css/style.css",
  "assets/icons/icon-192.png",
  "assets/icons/icon-512.png",
  "assets/icons/icon-maskable-512.png",
  "assets/plan/core.svg",
  "assets/plan/floors.svg",
  "assets/plan/seca.svg",
  "assets/plan/secb.svg",
  "assets/plan/site.svg",
  "src/core/audio.js",
  "src/core/engine.js",
  "src/core/kit.js",
  "src/core/plan.js",
  "src/core/progress.js",
  "src/core/share.js",
  "src/core/ui.js",
  "src/core/voice.js",
  "src/data/campus.js",
  "src/data/cycle.js",
  "src/data/machines.js",
  "src/data/quiz.js",
  "src/data/shanhua.js",
  "src/data/sites.js",
  "src/main.js",
  "src/scenes/campus.js",
  "src/scenes/campus-city.js",
  "src/scenes/campus-site.js",
  "src/scenes/estate.js",
  "src/scenes/campus-sky.js",
  "src/scenes/factory.js",
  "src/scenes/factory-land.js",
  "src/scenes/cycle.js",
  "src/scenes/farm.js",
  "src/scenes/farm-site.js",
  "src/scenes/farm-land.js",
  "src/data/wandan.js",
  "src/scenes/lobby.js",
  "src/scenes/loco-diema.js",
  "src/scenes/loco-hitachi.js",
  "src/scenes/loco-parts.js",
  "src/scenes/loco-steam.js",
  "src/scenes/loco-xizhou.js",
  "src/scenes/machines.js",
  "src/scenes/map.js",
  "src/scenes/museum-shell.js",
  "src/scenes/museum.js",
  "src/scenes/office.js",
  "src/scenes/office-b1.js",
  "src/scenes/office-b2.js",
  "src/scenes/office-b34.js",
  "src/scenes/office-b5.js",
  "src/scenes/office-shell.js",
  "src/scenes/park-items.js",
  "src/scenes/park.js",
  "src/scenes/quiz.js",
  "src/scenes/rolling.js",
  "src/scenes/yard.js",
  "vendor/gsap.min.js",
  "vendor/maplibre-gl-worker.mjs",
  "vendor/maplibre-gl.css",
  "vendor/maplibre-gl.mjs",
  "vendor/rapier.mjs",
  "vendor/three.min.js",
  "vendor/tone.min.js"
];
const PHOTOS = 'bomb_stele bombfish bombtext brown bu1915 bu_cart bu_in bu_iron bu_kiln cab_diema cab_hitachi cab_steam cab_xizhou ch1914 ch_air ch_base ch_cane ch_color ch_inside ch_modern ch_stele ch_two coupler cycle cycle_plant dawu_ridge dg_pier dg_tug diema donza1 donza4 dragon firebomb g1 g2 g3 g4 g5 g6 g7 gate gauge762 hitachi model_after model_before mus_banner mus_beam mus_callig mus_carve mus_flow mus_flowmap mus_insect mus_mach mus_map mus_model1 mus_model2 mus_music mus_paper mus_phone mus_plan mus_signs mus_soil mus_table mus_tools mus_trophy mus_truss mus_type museum1 museum2 of_1939 of_air of_beam of_corr of_lab of_lib of_old3 of_plan of_tile of_truss of_wood oldboard p01 p02 p03 p04 p05 p05b p06 p07 p08 p09 p10 p11 p11a p11b p12 p12b p12c p12d paint1 paint2 pano1 pano2 paper1 paper2 paper3 plates poems raid1 raid2 rl1 rl2 school seedpanel signboard soil steam stone sugar_family sugarhill thermo torii torii_text tr_113 tr_352 tr_352b tr_802 tr_802rod tr_933 turb1915 wan1939 wan_auricle wan_bench wan_box wan_bud wan_budcmp wan_bulb wan_cold wan_cross wan_dorm wan_field wan_floret wan_flower wan_gate wan_green wan_hangar wan_house wan_kinds wan_led wan_light wan_meet wan_mis wan_node wan_office wan_pair wan_parent wan_plate wan_pots1939 wan_ptoffice wan_rail wan_ratoon wan_ripe wan_rose1917 wan_seed wan_seedling wan_sett wan_sheath wan_show wan_side wan_sprout wan_store wan_tiller wan_tray wan_wildleaf wan_wildstem white xizhou'.split(' ').map(n => `assets/img/${n}.webp`);

self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('ptsugar-') && k !== VERSION && k !== TILES).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('message', e => { if (e.data === 'photos') e.waitUntil(savePhotos()); });

async function savePhotos() {
  const c = await caches.open(VERSION);
  for (const u of PHOTOS) { if (await c.match(u)) continue; try { await c.add(u); } catch { return; } }
}
async function trim(c) { const k = await c.keys(); for (let i = 0; i < k.length - TILE_MAX; i++) await c.delete(k[i]); }

self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET') return;
  if (u.origin === location.origin) {
    e.respondWith((async () => {
      const c = await caches.open(VERSION), page = r.mode === 'navigate', hit = await c.match(page ? 'index.html' : r, { ignoreSearch: true });
      // 網頁與程式：有網路就用新版，斷線才用快取；函式庫與照片：直接用快取
      if (page || /\/(src|assets\/css)\//.test(u.pathname)) { try { const n = await fetch(r, { cache: 'no-cache' }); if (n.ok) { if (!page) c.put(u.origin + u.pathname, n.clone()); return n; } } catch { } return hit || Response.error(); }
      if (hit) return hit;
      const n = await fetch(r); if (n.ok && n.status === 200) c.put(r, n.clone()); return n;
    })());
  } else if (/\.(png|jpe?g|webp|pbf)$|wmts|\/tiles?\//i.test(u.pathname + u.search)) {
    e.respondWith((async () => {
      const c = await caches.open(TILES), hit = await c.match(r); if (hit) return hit;
      const n = await fetch(r); if (n.ok) { c.put(r, n.clone()).then(() => trim(c)).catch(() => { }); } return n;
    })());
  }
});
