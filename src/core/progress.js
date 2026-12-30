// 十大秘密徽章與測驗進度（只存在使用者自己的瀏覽器）
export const BADGES = [
  ['甜蜜的源頭', '屏東平原糖廍的歷史故事', '在大廳沙盤把時間軸切到 1700 年，或參觀舊式糖廍', 'lobby'],
  ['甜蜜的搖籃', '全台灣唯一的甘蔗育種場在屏東萬丹', '在育種場完成一次甘蔗授粉', 'farm'],
  ['甜蜜的身世', '千頃蔗田中的每一株甘蔗都是第一顆種子長成的', '在育種場走完 12 年選拔歷程', 'farm'],
  ['甜蜜的回憶', '日本老奶奶的眼淚', '把大煙囪復原到 70 公尺', 'office'],
  ['甜蜜的故事', '屏東糖廠文物館小故事', '在文物館看過 5 處展區', 'museum'],
  ['記憶的甜糖', '文物館裡的文物秘密', '用 3 頭水牛拉動 1,710 公斤的石轆', 'park'],
  ['甜甜的建築', '阿緱糖廠辦公廳舍是有甘蔗味道的建築', '找出「日月」格局', 'office'],
  ['甜甜的地圖', '在地圖上看見屏東糖業的歷史', '在據點地圖造訪 5 個地點', 'map'],
  ['甜甜的來源', '你吃的糖是台灣甘蔗作的嗎？', '完成砂糖產地分辨', 'farm'],
  ['甜蜜的一生', '記錄甘蔗成長縮時影像', '把甘蔗種到第 98 天', 'farm']
];
const KEY = 'ptsugar-progress'; let d; try { d = JSON.parse(localStorage[KEY]); } catch { } d = { b: [], q: {}, seen: {}, ...d };
const save = () => { try { localStorage[KEY] = JSON.stringify(d); } catch { } };
export const progress = { on: null, has: n => d.b.includes(n), get count() { return d.b.length; }, win(n) { if (d.b.includes(n)) return; d.b.push(n); save(); this.on?.(n); }, see(scene, id) { const a = d.seen[scene] || (d.seen[scene] = []); if (!a.includes(id)) { a.push(id); save(); } return a.length; }, seen: s => d.seen[s] || [], quiz: d.q, setQuiz(i, ok) { d.q[i] = ok; save(); }, reset() { d.b = []; d.seen = {}; for (const k in d.q) delete d.q[k]; save(); } };
