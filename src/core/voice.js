// 語音導覽：Web Speech API，優先使用台灣華語（zh-TW）語音；沒有語音時以字幕計時播放
const DIGIT = '〇一二三四五六七八九';
/** 「長」念ㄓㄤˇ的語境：生長（長出來、長大、越長越高）與職稱（場長、車長）。其餘念ㄔㄤˊ，不處理 */
const grow = s => s.replace(/長(?=出|大(?!約)|成|得|回|在|了|相|勢|葉|高|最快|三根)/g, '掌').replace(/(越)長(?=越)|(月)長(?=的)|([生成場廠])長(?![廊排約度長])|(車)長(?=和|推算)/g, m => m[0] + '掌');
/** 讀音修正：「長」念ㄓㄤˇ時換成同音的「掌」、年份逐字念、「廍」念ㄅㄨˋ、單位念成中文 */
export function speakable(s) {
  return grow(s.replace(/<[^>]+>/g, '')).replace(/(\d{4})(?=\s*年|到|至)/g, m => [...m].map(d => DIGIT[d]).join('')).replace(/ROC\s*(\d+)/g, 'R O C $1').replace(/廍/g, '部').replace(/緱/g, '勾').replace(/轆/g, '鹿').replace(/㎡|m²/g, '平方公尺').replace(/°C/g, '度').replace(/kg/g, '公斤').replace(/mm/g, '毫米').replace(/km\/h/g, '公里').replace(/[「」『』（）()《》〈〉]/g, ' ').replace(/[–—～]/g, '到').replace(/＝|=/g, '等於').replace(/×/g, '乘以');
}
export const sentences = s => s.replace(/<[^>]+>/g, '').match(/[^。！？\n]+[。！？]*[」』）]*/g)?.map(x => x.trim()).filter(Boolean) || [];
class Voice {
  constructor() { this.ok = 'speechSynthesis' in window; this.rate = +(localStorage.ptRate || 1); this.muted = localStorage.ptMute === '1'; this.list = []; this.token = 0; if (this.ok) { const f = () => { this.list = speechSynthesis.getVoices().filter(v => /^(zh|cmn|nan)/i.test(v.lang)); this.choose(); this.onlist?.(); }; f(); speechSynthesis.addEventListener?.('voiceschanged', f); } }
  static tw(v) { return /zh[-_]TW|zh[-_]Hant[-_]TW|cmn[-_]Hant[-_]TW/i.test(v.lang); }
  choose(name) { if (name) { localStorage.ptVoice = name; } const want = localStorage.ptVoice; const tw = this.list.filter(Voice.tw), q = v => (/natural|neural|online/i.test(v.name) ? 4 : 0) + (/hsiao|yating|meijia|美佳|hanhan|google/i.test(v.name) ? 2 : 0); this.v = this.list.find(v => v.name === want) || tw.sort((a, b) => q(b) - q(a))[0] || null; }
  get taiwanese() { return !!this.v && Voice.tw(this.v); }
  get options() { return [...this.list].sort((a, b) => Voice.tw(b) - Voice.tw(a)); }
  stop() { this.token++; if (this.ok) speechSynthesis.cancel(); clearTimeout(this.tm); this.speaking = false; this.onsub?.(''); }
  /** 逐句播放並回報字幕；播完 resolve(true)，被中斷 resolve(false) */
  async say(text) {
    this.stop(); const k = this.token; this.speaking = true;
    for (const s of Array.isArray(text) ? text.flatMap(sentences) : sentences(text)) { if (k !== this.token) return false; this.onsub?.(s); const ok = !this.muted && this.v ? await this.utter(s, k) : await this.wait(s, k); if (!ok || k !== this.token) return false; }
    if (k !== this.token) return false; this.speaking = false; this.onsub?.(''); return true;
  }
  wait(s, k) { return new Promise(r => { const t0 = Date.now(), ms = 900 + s.length * 185 / this.rate; const f = () => k !== this.token ? r(false) : Date.now() - t0 > ms ? r(true) : this.tm = setTimeout(f, 80); f(); }); }
  utter(s, k) { return new Promise(r => { const u = this.u = new SpeechSynthesisUtterance(speakable(s)); u.voice = this.v; u.lang = this.v.lang; u.rate = this.rate; u.pitch = 1.03; let done = 0; const end = ok => { if (done) return; done = 1; clearInterval(g); r(ok); }; const lim = 6000 + s.length * 520 / this.rate, t0 = Date.now(); let began = false; u.onstart = () => { began = true; }; /* 有些環境會不發聲就回報結束，這時改用字幕計時，避免導覽一路跳過 */ u.onend = () => { if (!began && Date.now() - t0 < 300) this.wait(s, k).then(end); else end(true); }; u.onerror = e => { if (e.error === 'canceled' || e.error === 'interrupted') end(false); else this.wait(s, k).then(end); }; const g = setInterval(() => { if (k !== this.token) end(false); else if (Date.now() - t0 > lim) { speechSynthesis.cancel(); end(true); } }, 150); speechSynthesis.speak(u); }); }
  /** 在點擊當下先送出一句無聲語音；iOS 要這樣才允許稍後自動發聲 */
  prime() { if (!this.ok || !this.v || this.muted) return; const u = new SpeechSynthesisUtterance('。'); u.voice = this.v; u.lang = this.v.lang; u.volume = 0; speechSynthesis.speak(u); }
  setMuted(m) { this.muted = m; localStorage.ptMute = m ? '1' : '0'; if (m && this.ok) speechSynthesis.cancel(); }
  setRate(r) { this.rate = r; localStorage.ptRate = r; }
}
export const voice = new Voice();
