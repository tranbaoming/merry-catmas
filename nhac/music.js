// Bộ điều khiển nhạc: CrystalBellsV3 → Web Worker → AudioBuffer → AudioBufferSourceNode → Master Gain → loa. Không thêm hiệu ứng nào khác.
// Màn năm mới dùng tệp happy-new-year.mp3, chung nút nhạc, chung AudioContext: AudioBufferSourceNode → env (vào êm, tắt êm) → duck (nhỏ lại lúc đọc lời chúc) → Master Gain.
import { createCrystalBellsBuffer, sampleRate, duration } from './CrystalBellsV3.js';
export const MUSIC_VOLUME = 0.65;                          // âm lượng chung, chỉnh ở đây
const FADE_OUT = 0.12, FADE_IN = 0.1;
const NY = { url: new URL('./happy-new-year.mp3?v=1', import.meta.url).href, end: 24.6, fadeIn: 0.6, fadeOut: 2 };   // end: tiếng nhạc trong tệp ngân hết ở giây 24,6, phần còn lại là khoảng lặng

export function createMusic() {
  let ctx = null, master = null, buffer = null, channels = null, prep = null, worker = null;
  let src = null, fading = null, startedAt = 0, offset = 0, volume = MUSIC_VOLUME;
  let state = 'idle', want = false, autoPaused = false;    // state: idle | loading | playing | paused | ended
  let ny = false, nyBuffer = null, nyBytes = null, nyLoad = null, nyFrom = null, nyHold = false, duckNode = null, duckTo = 1, duckEnd = 0;   // ny: đang ở bài năm mới; nyFrom: hàm cho biết lần phát đầu bắt đầu ở giây nào của bài; nyHold: chưa tới mốc vào nhạc, bật nút cũng chỉ là hẹn trước
  const len = () => (ny ? NY.end : duration), loaded = () => (ny ? !!nyBuffer : !!(buffer || channels));
  const subs = new Set();
  const set = (s) => { if (s !== state) { state = s; subs.forEach((f) => f(s)); } };

  function kill(s) { if (!s) return; s.onended = null; try { s.stop(); } catch (e) {} drop(s); }
  function drop(s) { s.disconnect(); if (s.env) s.env.disconnect(); }
  function ramp(to, sec) {
    const g = master.gain, t = ctx.currentTime, v = g.value;
    g.cancelScheduledValues(t); g.setValueAtTime(v, t);
    if (sec) g.linearRampToValueAtTime(to, t + sec); else g.setValueAtTime(to, t);
  }
  function start(from) {
    kill(src); kill(fading); src = fading = null;          // luôn chỉ có đúng một nguồn phát
    if (!ny && !buffer) { buffer = createCrystalBellsBuffer(ctx, channels); channels = null; }
    const s = ctx.createBufferSource();
    s.buffer = ny ? nyBuffer : buffer; s.loop = false; s.connect(ny ? envelope(s, from) : master);
    s.onended = () => { if (s !== src) return; drop(s); src = null; offset = len(); want = false; set('ended'); };
    if (from > 0) { ramp(0, 0); ramp(volume, FADE_IN); } else ramp(volume, 0);
    s.start(0, from); if (ny) s.stop(ctx.currentTime + NY.end - from); src = s; startedAt = ctx.currentTime - from; offset = from;
    set('playing');
  }
  // Âm lượng riêng của bài năm mới. Vào êm và tắt êm nằm ở env, nhỏ lại lúc đọc nằm ở duck: hai nút nhân với nhau nên không tranh nhau
  function envelope(s, from) {
    if (!duckNode) { duckNode = ctx.createGain(); duckNode.gain.value = duckTo; duckNode.connect(master); }
    else if (ctx.currentTime >= duckEnd) { duckNode.gain.cancelScheduledValues(0); duckNode.gain.setValueAtTime(duckTo, ctx.currentTime); }   // lúc tắt nhạc trình duyệt không chạy tiếp đường cong, nên đặt lại cho chắc
    const env = s.env = ctx.createGain(), g = env.gain, t = ctx.currentTime, out = Math.max(0, NY.end - NY.fadeOut - from), top = Math.min(1, (NY.end - from) / NY.fadeOut), up = Math.min(NY.fadeIn, out);
    g.setValueAtTime(up ? 0 : top, t);
    if (up) { g.linearRampToValueAtTime(1, t + up); g.setValueAtTime(1, t + out); }
    g.linearRampToValueAtTime(0, t + NY.end - from);
    env.connect(duckNode); return env;
  }
  const now = () => (src ? Math.min(len(), Math.max(0, ctx.currentTime - startedAt)) : offset);

  const api = {
    get state() { return state; },
    get ready() { return loaded(); },
    get running() { return state === 'playing' && ctx.state === 'running'; },
    get duration() { return len(); },
    onChange(f) { subs.add(f); return () => subs.delete(f); },
    // Phải gọi trong thao tác bấm/chạm của người dùng. Để cùng 44100 Hz với bản nhạc cho khỏi phải đổi tần số lấy mẫu
    initialize() {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        try { ctx = new AC({ sampleRate }); } catch (e) { ctx = new AC(); }
        master = ctx.createGain(); master.gain.value = volume; master.connect(ctx.destination);
      }
      if (ctx.state !== 'running') ctx.resume().catch(() => {});
      return ctx;
    },
    // Tổng hợp nhạc trong worker, mỗi lần tải trang chỉ một lần; lỗi thì lần gọi sau được thử lại
    prepare() {
      if (prep) return prep;
      prep = new Promise((ok, no) => {
        const fail = (m) => { if (worker) worker.terminate(); worker = null; prep = null; no(new Error(m)); };
        try { worker = new Worker(new URL('./worker.js?v=1', import.meta.url), { type: 'module' }); } catch (e) { fail(String(e)); return; }
        worker.onerror = (e) => fail(e.message || 'worker lỗi');
        worker.onmessage = ({ data }) => {
          if (data.type === 'ready') { channels = data.channels; api.cached = data.cached; ok(); }
          else if (data.type === 'done') { worker.terminate(); worker = null; }
          else fail(data.message);
        };
        worker.postMessage('render');
      });
      return prep;
    },
    // Tải và giải mã bài năm mới, mỗi lần tải trang chỉ một lần. Gọi lúc lá thư đang hiện; chưa có AudioContext thì mới tải về, để dành giải mã sau
    preloadNewYear() {
      if (nyBuffer) return Promise.resolve();
      if (nyLoad) return nyLoad;
      return (nyLoad = (async () => {
        if (!nyBytes) { const r = await fetch(NY.url); if (!r.ok) throw new Error('happy-new-year.mp3 ' + r.status); nyBytes = await r.arrayBuffer(); }
        if (ctx) { const b = nyBytes; nyBytes = null; nyBuffer = await new Promise((ok, no) => { const p = ctx.decodeAudioData(b, ok, no); if (p) p.catch(no); }); }
      })().finally(() => { nyLoad = null; }));
    },
    // Sang bài năm mới: nhạc Giáng sinh nhỏ dần trong sec giây. Trả về true nếu tới lúc thì được phát (người xem không tự tắt nhạc);
    // khi đó trạng thái là 'loading' cho tới lúc gọi startNewYear(), bấm nút nhạc trong lúc này là tắt, bấm lần nữa là hẹn lại
    enterNewYear(sec, from) {
      const heard = state === 'playing' || state === 'loading' || state === 'ended' || (state === 'paused' && autoPaused);
      if (state === 'loading') { want = false; set('idle'); }
      if (state === 'playing') api.pause(sec);
      ny = nyHold = true; nyFrom = from; offset = 0; autoPaused = false; api.duck(1);
      if (heard) { api.initialize(); set('loading'); api.preloadNewYear().catch(() => {}); }
      return heard;
    },
    // Tới mốc vào nhạc: phát nếu người xem đang bật nhạc
    startNewYear() { if (!ny || !nyHold) return; nyHold = false; if (state === 'loading') api.play().catch(() => {}); },
    arm() { set('loading'); api.preloadNewYear().catch(() => {}); return true; },
    // Trở lại nhạc Giáng sinh. Người xem đang tự tắt nhạc thì vẫn để tắt
    leaveNewYear() {
      if (!ny) return;
      want = autoPaused = false; kill(src); kill(fading); src = fading = null; ny = nyHold = false; nyFrom = null; offset = 0; api.duck(1);
      if (state !== 'paused') set('idle');
    },
    // Đưa âm lượng bài năm mới tới to (0–1, so với MUSIC_VOLUME) trong sec giây, theo đường cong êm hai đầu
    duck(to, sec = 0) {
      const from = duckTo; duckTo = to; duckEnd = 0; if (!duckNode) return;
      const g = duckNode.gain, t = ctx.currentTime; g.cancelScheduledValues(0);
      if (!sec) { g.setValueAtTime(to, t); return; }
      const c = new Float32Array(33); for (let i = 0; i < 33; i++) { const u = i / 32; c[i] = from + (to - from) * u * u * (3 - 2 * u); }
      g.setValueCurveAtTime(c, t, sec); duckEnd = t + sec;
    },
    async play() {
      api.initialize(); autoPaused = false;
      if (src) return true;
      if (nyHold) return api.arm();
      if (state === 'paused') return api.resume();
      if (state === 'ended') offset = 0;
      const mine = ny; want = true;
      if (!api.ready) {
        set('loading');
        try { await (ny ? api.preloadNewYear().then(() => nyBuffer || api.preloadNewYear()) : api.prepare()); } catch (e) { console.warn('Không tạo được nhạc', e); if (want && mine === ny) { want = false; set('idle'); } return false; }
      }
      if (mine !== ny) return false;                       // trong lúc chờ đã đổi sang bài kia
      if (!want || src) return !!src;                      // trong lúc chờ đã bị dừng, hoặc lần bấm khác đã phát rồi
      if (document.hidden) { want = false; autoPaused = true; set('paused'); return false; }
      start(first(offset >= len() ? 0 : offset));
      return true;
    },
    pause(sec = FADE_OUT) {
      autoPaused = false;
      if (state === 'loading') { want = false; if (fading) ramp(0, FADE_OUT); set(offset || ny ? 'paused' : 'idle'); return; }
      if (!src) return;
      offset = now(); want = false;
      const s = src; src = null; kill(fading); fading = s;
      s.onended = () => { drop(s); if (fading === s) fading = null; };
      ramp(0, sec); s.stop(ctx.currentTime + sec + 0.01);
      set('paused');
    },
    async resume() {
      api.initialize(); autoPaused = false;
      if (src) return true;
      if (nyHold) return api.arm();
      if (state === 'paused' && api.ready) { want = true; start(first(offset)); return true; }
      if (state === 'paused') state = 'idle';
      return api.play();
    },
    stop() { want = autoPaused = false; kill(src); kill(fading); src = fading = null; offset = 0; set('idle'); },
    replay() { kill(src); src = null; offset = 0; state = state === 'loading' ? state : 'idle'; return api.play(); },
    setVolume(v) { volume = Math.max(0, Math.min(1, v)); if (master && src) ramp(volume, 0.05); },
    getCurrentTime: now,
    dispose() {
      api.stop(); document.removeEventListener('visibilitychange', onHide); subs.clear();
      if (worker) worker.terminate(); worker = prep = buffer = channels = nyBuffer = nyBytes = duckNode = null;
      if (ctx) ctx.close().catch(() => {}); ctx = master = null;
    },
    debug: () => ({ ctx, buffer, src, gain: master && master.gain.value, env: src && src.env ? src.env.gain.value : 1, duck: duckNode ? duckNode.gain.value : duckTo, ny, fading: !!fading, offset, workerAlive: !!worker }),
  };
  // Lần phát đầu của bài năm mới: vào đúng chỗ khớp với hình lúc này
  function first(at) { if (!ny || !nyFrom) return at; const f = nyFrom(); nyFrom = null; return f; }
  // Chuyển tab thì tạm dừng; quay lại chỉ phát tiếp nếu chính mình đã dừng, không phải người dùng
  function onHide() {
    if (document.hidden) { if (state === 'playing') { api.pause(); autoPaused = true; } }
    else if (autoPaused) { api.resume(); }
  }
  document.addEventListener('visibilitychange', onHide);
  return api;
}
export const music = createMusic();

// Nút nhạc trong nhóm nút góc phải
const I = {
  note: '<svg viewBox="0 0 24 24"><path d="M9 17.500V5.800l10-2v11.700"/><ellipse cx="6.500" cy="17.500" rx="2.600" ry="2.100"/><ellipse cx="16.500" cy="15.500" rx="2.600" ry="2.100"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path class="f" d="M8 5.200v13.600a.6.6 0 0 0 .9.500l10.600-6.800a.6.6 0 0 0 0-1L8.900 4.700a.6.6 0 0 0-.9.500z"/></svg>',
  again: '<svg viewBox="0 0 24 24"><path d="M5 12a7.500 7.500 0 1 0 2.600-5.700M7.300 2.800v3.900h3.900"/><path d="M11 15.200V9.600l4-.9v5.500"/><circle class="f" cx="9.900" cy="15.200" r="1.300"/><circle class="f" cx="13.900" cy="14.200" r="1.300"/></svg>',
  eq: '<span class="eq"><i></i><i></i><i></i><i></i></span>',
};
const LOOK = { idle: [I.note, 'Bật nhạc'], loading: [I.eq, 'Đang chuẩn bị nhạc…'], playing: [I.eq, 'Tạm dừng nhạc'], paused: [I.play, 'Tiếp tục phát nhạc'], ended: [I.again, 'Phát lại nhạc'] };
export function bindMusicButton(btn, onFail) {
  const show = (s) => { const [html, tip] = LOOK[s]; btn.innerHTML = html; btn.title = tip; btn.setAttribute('aria-label', tip); btn.dataset.state = s; };
  music.onChange(show); show(music.state);
  btn.onclick = async () => {
    const s = music.state;
    if (s === 'playing' || s === 'loading') { music.pause(); return; }
    const ok = await (s === 'paused' ? music.resume() : s === 'ended' ? music.replay() : music.play());
    if (!ok && music.state === 'idle' && !music.ready && onFail) onFail();
  };
}
