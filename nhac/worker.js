// Tổng hợp Crystal Bells V3 ngoài luồng chính. Lần đầu tốn vài giây nên giữ kết quả (đúng từng mẫu 16-bit) trong IndexedDB cho lần mở sau.
import { renderCrystalBellsV3, sampleRate, duration } from './CrystalBellsV3.js';
const KEY = 'crystal-bells-v3', FRAMES = sampleRate * duration;
const db = () => new Promise((ok, no) => {
  const r = indexedDB.open('merry-catmas-nhac', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('pcm'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
});
async function saved() {
  try {
    const d = await db(), v = await new Promise((ok, no) => { const q = d.transaction('pcm').objectStore('pcm').get(KEY); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
    d.close();
    if (!v || v.length !== 2 || v.some((c) => c.length !== FRAMES)) return null;
    return v.map((c) => { const f = new Float32Array(FRAMES); for (let i = 0; i < FRAMES; i++) f[i] = c[i] / 32768; return f; });
  } catch (e) { return null; }
}
async function save(pcm) {
  try {
    const d = await db();
    await new Promise((ok, no) => { const t = d.transaction('pcm', 'readwrite'); t.objectStore('pcm').put(pcm, KEY); t.oncomplete = ok; t.onerror = t.onabort = () => no(t.error); });
    d.close();
  } catch (e) { /* trình duyệt không cho lưu: lần sau tổng hợp lại */ }
}
self.onmessage = async () => {
  try {
    const old = await saved(), channels = old || renderCrystalBellsV3();
    const pcm = old ? null : channels.map((c) => { const s = new Int16Array(c.length); for (let i = 0; i < s.length; i++) s[i] = Math.round(c[i] * 32768); return s; });
    self.postMessage({ type: 'ready', channels, cached: !!old }, channels.map((c) => c.buffer));
    if (pcm) await save(pcm);
    self.postMessage({ type: 'done' });
  } catch (error) { self.postMessage({ type: 'error', message: String(error) }); }
};
