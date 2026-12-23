// Bộ điều khiển nhạc: CrystalBellsV3 → Web Worker → AudioBuffer → AudioBufferSourceNode → Master Gain → loa. Không thêm hiệu ứng nào khác.
import { createCrystalBellsBuffer, sampleRate, duration } from './CrystalBellsV3.js';
export const MUSIC_VOLUME = 0.65;                          // âm lượng chung, chỉnh ở đây
const FADE_OUT = 0.12, FADE_IN = 0.1;

export function createMusic() {
  let ctx = null, master = null, buffer = null, channels = null, prep = null, worker = null;
  let src = null, fading = null, startedAt = 0, offset = 0, volume = MUSIC_VOLUME;
  let state = 'idle', want = false, autoPaused = false;    // state: idle | loading | playing | paused | ended
  const subs = new Set();
  const set = (s) => { if (s !== state) { state = s; subs.forEach((f) => f(s)); } };

  function kill(s) { if (!s) return; s.onended = null; try { s.stop(); } catch (e) {} s.disconnect(); }
  function ramp(to, sec) {
    const g = master.gain, t = ctx.currentTime, v = g.value;
    g.cancelScheduledValues(t); g.setValueAtTime(v, t);
    if (sec) g.linearRampToValueAtTime(to, t + sec); else g.setValueAtTime(to, t);
  }
  function start(from) {
    kill(src); kill(fading); src = fading = null;          // luôn chỉ có đúng một nguồn phát
    if (!buffer) { buffer = createCrystalBellsBuffer(ctx, channels); channels = null; }
    const s = ctx.createBufferSource();
    s.buffer = buffer; s.loop = false; s.connect(master);
    s.onended = () => { if (s !== src) return; s.disconnect(); src = null; offset = duration; want = false; set('ended'); };
    if (from > 0) { ramp(0, 0); ramp(volume, FADE_IN); } else ramp(volume, 0);
    s.start(0, from); src = s; startedAt = ctx.currentTime - from; offset = from;
    set('playing');
  }
  const now = () => (src ? Math.min(duration, Math.max(0, ctx.currentTime - startedAt)) : offset);

  const api = {
    get state() { return state; },
    get ready() { return !!(buffer || channels); },
    get running() { return state === 'playing' && ctx.state === 'running'; },
    get duration() { return duration; },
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
    async play() {
      api.initialize(); autoPaused = false;
      if (src) return true;
      if (state === 'paused') return api.resume();
      if (state === 'ended') offset = 0;
      want = true;
      if (!api.ready) {
        set('loading');
        try { await api.prepare(); } catch (e) { console.warn('Không tạo được nhạc', e); if (want) { want = false; set('idle'); } return false; }
      }
      if (!want || src) return !!src;                      // trong lúc chờ đã bị dừng, hoặc lần bấm khác đã phát rồi
      if (document.hidden) { want = false; autoPaused = true; set('paused'); return false; }
      start(offset >= duration ? 0 : offset);
      return true;
    },
    pause() {
      autoPaused = false;
      if (state === 'loading') { want = false; set(offset ? 'paused' : 'idle'); return; }
      if (!src) return;
      offset = now(); want = false;
      const s = src; src = null; kill(fading); fading = s;
      s.onended = () => { s.disconnect(); if (fading === s) fading = null; };
      ramp(0, FADE_OUT); s.stop(ctx.currentTime + FADE_OUT + 0.01);
      set('paused');
    },
    async resume() {
      api.initialize(); autoPaused = false;
      if (src) return true;
      if (state === 'paused' && api.ready) { want = true; start(offset); return true; }
      if (state === 'paused') state = 'idle';
      return api.play();
    },
    stop() { want = autoPaused = false; kill(src); kill(fading); src = fading = null; offset = 0; set('idle'); },
    replay() { kill(src); src = null; offset = 0; state = state === 'loading' ? state : 'idle'; return api.play(); },
    setVolume(v) { volume = Math.max(0, Math.min(1, v)); if (master && src) ramp(volume, 0.05); },
    getCurrentTime: now,
    dispose() {
      api.stop(); document.removeEventListener('visibilitychange', onHide); subs.clear();
      if (worker) worker.terminate(); worker = prep = buffer = channels = null;
      if (ctx) ctx.close().catch(() => {}); ctx = master = null;
    },
    debug: () => ({ ctx, buffer, src, gain: master && master.gain.value, offset, workerAlive: !!worker }),
  };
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
