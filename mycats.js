// 🐱 Thêm mèo của bạn: chọn ảnh trên trang → xử lý ngay trong trình duyệt của bạn → tạo hoa ảnh và mặt mèo bằng cánh hoa
// Ảnh không bị tải lên: việc xử lý dùng sức máy của bạn, kết quả chỉ lưu trong trình duyệt này (IndexedDB) và có thể xoá bất cứ lúc nào.

import { BREEDS, EYES, makeSpec, drawCat } from './qcat.js?v=6';
import { analyzeCat } from './analyze.js?v=6';

// ================= Thống kê sử dụng: chỉ gửi con số (lượt mở, lượt tạo, số mèo và số ảnh), không gửi tên hay ảnh =================
const STATS = '';   // để trống = tắt thống kê; muốn bật thì điền địa chỉ /hit của stats-worker do bạn tự triển khai
export function track(e, extra = {}) {
  if (!STATS) return;
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return;        // chạy thử trên máy thì không đếm
  try { fetch(STATS, { method: 'POST', mode: 'cors', keepalive: true, headers: { 'content-type': 'text/plain' }, body: JSON.stringify({ e, ...extra }) }).catch(() => {}); } catch (err) {}
}

// ================= Lưu trữ (IndexedDB, cơ sở dữ liệu cục bộ có sẵn của trình duyệt) =================
const DB = 'merry-catmas', STORE = 'cats';
function db() {
  return new Promise((ok, fail) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => ok(r.result);
    r.onerror = () => fail(r.error);
  });
}
async function dbDo(mode, fn) {
  const d = await db();
  return new Promise((ok, fail) => {
    const tx = d.transaction(STORE, mode), st = tx.objectStore(STORE);
    const req = fn(st);
    tx.oncomplete = () => ok(req && req.result);
    tx.onerror = () => fail(tx.error);
  });
}
const saveAll = (cats) => dbDo('readwrite', (st) => st.put(cats, 'all'));
const readAll = () => dbDo('readonly', (st) => st.get('all'));
export const clearMyCats = () => dbDo('readwrite', (st) => st.delete('all'));
async function removeMyCat(k) { const all = (await readAll()) || []; all.splice(k, 1); await saveAll(all); }

// Đọc các bé mèo đã lưu, chuyển thành định dạng trang web dùng được ngay
export async function loadMyCats() {
  let saved;
  try { saved = await readAll(); } catch (e) { return []; }
  if (!saved || !saved.length) return [];
  return saved.map((c) => ({
    name: c.name, local: true, facePhoto: c.facePhoto, faceData: c.face, q: c.q,
    photos: c.photos.map((p) => ({ t: URL.createObjectURL(p.t), l: URL.createObjectURL(p.l) })),
  }));
}

// ================= Luồng xử lý nền =================
let worker = null, ready = null, seq = 0;
const waiting = new Map();
function startWorker() {
  if (ready) return ready;
  worker = new Worker('./photo-worker.js?v=6');
  worker.onmessage = (e) => { const w = waiting.get(e.data.id); if (w) { waiting.delete(e.data.id); e.data.error ? w.fail(new Error(e.data.error)) : w.ok(e.data); } };
  ready = call({ type: 'init' });
  return ready;
}
function call(msg, transfer = []) {
  const id = ++seq;
  return new Promise((ok, fail) => { waiting.set(id, { ok, fail }); worker.postMessage({ ...msg, id }, transfer); });
}
const detectCat = async (bmp) => (await call({ type: 'detect', bitmap: bmp }, [bmp])).box;
const segmentCat = async (bmp) => call({ type: 'segment', bitmap: bmp }, [bmp]);

// ================= Công cụ xử lý ảnh =================
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const toBlob = (c, q = 0.85) => new Promise((ok) => c.toBlob(ok, 'image/jpeg', q));   // mã hoá lại: các thông tin ẩn trong ảnh như địa điểm chụp sẽ bị loại bỏ
async function decode(file) {
  try { return await createImageBitmap(file, { imageOrientation: 'from-image' }); }
  catch (e) { throw new Error(`${file.name} không mở được (nếu là ảnh HEIC của iPhone, hãy chuyển sang JPG trước)`); }
}
function crop(img, x, y, side, size) {
  const c = canvas(size, size), g = c.getContext('2d');
  g.imageSmoothingQuality = 'high';
  g.fillStyle = '#f6e3e6'; g.fillRect(0, 0, size, size);
  g.drawImage(img, x, y, side, side, 0, 0, size, size);
  return c;
}
// Cắt thành hình vuông lấy mèo làm tâm, hơi lệch lên trên (không tìm thấy mèo thì lấy phần giữa hơi lệch lên)
function catSquare(img, box) {
  const W = img.width, H = img.height;
  let side = Math.min(W, H), cx = W / 2, cy = H * 0.45;
  if (box) {
    const [bx, by, bw, bh] = box;
    side = Math.min(W, H, Math.max(bw, bh) * 1.1);
    cx = bx + bw / 2; cy = by + Math.min(bh, bw) * 0.45;
  }
  return [Math.min(Math.max(cx - side / 2, 0), W - side), Math.min(Math.max(cy - side / 2, 0), H - side), side];
}

// ================= Mặt mèo bằng cánh hoa: tách đầu mèo → lấy màu → tính độ nổi =================
async function makeFace(img, box) {
  const W = img.width, H = img.height;
  // 1. Trước tiên cắt vùng quanh đầu mèo: phần trên của khung bao mèo
  let side, x0, y0;
  if (box) {
    const [bx, by, bw, bh] = box;
    side = Math.min(W, H, Math.min(bw * 1.08, bh * 1.15));
    x0 = bx + bw / 2 - side / 2; y0 = by - side * 0.06;
  } else { side = Math.min(W, H) * 0.8; x0 = (W - side) / 2; y0 = H * 0.45 - side / 2; }
  x0 = Math.min(Math.max(x0, 0), W - side); y0 = Math.min(Math.max(y0, 0), H - side);
  const S = 512, cimg = crop(img, x0, y0, side, S);
  // 2. Tách các điểm ảnh của mèo
  const seg = await segmentCat(await createImageBitmap(cimg));
  let mask = seg.mask, mw = seg.w, mh = seg.h;
  let count = 0; for (let i = 0; i < mask.length; i++) count += mask[i];
  if (count < mask.length * 0.06) {           // không tách được: dùng hình đầu mèo chung
    mask = new Uint8Array(S * S); mw = mh = S;
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const x = i / S * 2 - 1, y = 1 - j / S * 2;
      const head = (x / 0.8) ** 2 + ((y + 0.15) / 0.7) ** 2 < 1;
      const ear = (sx) => { const u = sx * x; return y > 0.25 && y < 0.95 && u > 0.25 && u < 0.8 && (y - 0.25) < 2.8 * Math.min(u - 0.25, 0.8 - u); };
      mask[j * S + i] = head || ear(1) || ear(-1) ? 1 : 0;
    }
  }
  // 3. Thu về lưới 120×120
  const G = 120;
  const small = canvas(G, G).getContext('2d');
  small.imageSmoothingQuality = 'high';
  small.drawImage(cimg, 0, 0, G, G);
  const px = small.getImageData(0, 0, G, G).data;
  const m = new Uint8Array(G * G);
  for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) {
    let s = 0, n = 0;
    const ya = Math.floor(j * mh / G), yb = Math.floor((j + 1) * mh / G), xa = Math.floor(i * mw / G), xb = Math.floor((i + 1) * mw / G);
    for (let y = ya; y < yb; y++) for (let x = xa; x < xb; x++) { s += mask[y * mw + x]; n++; }
    m[j * G + i] = s > n * 0.5 ? 1 : 0;
  }
  // 4. Chỉ giữ mảng lớn nhất
  keepLargest(m, G);
  // 5. Cắt phần thân dưới cằm: độ rộng đầu ≈ độ rộng ở mấy hàng phía trên, độ cao đầu xấp xỉ độ rộng đầu
  let top = G, bottom = -1;
  for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) if (m[j * G + i]) { top = Math.min(top, j); bottom = Math.max(bottom, j); }
  if (bottom < 0) return null;
  const widths = [];
  for (let j = top + Math.round((bottom - top) * 0.25); j <= top + Math.round((bottom - top) * 0.5); j++) {
    let a = G, b = -1; for (let i = 0; i < G; i++) if (m[j * G + i]) { a = Math.min(a, i); b = Math.max(b, i); }
    if (b >= a) widths.push(b - a + 1);
  }
  widths.sort((p, q) => p - q);
  const headW = widths.length ? widths[Math.floor(widths.length * 0.7)] : G;
  const chin = Math.min(G, top + Math.round(headW * 1.0));
  for (let j = chin; j < G; j++) for (let i = 0; i < G; i++) m[j * G + i] = 0;
  keepLargest(m, G);
  // 6. Độ dày: càng xa đường viền càng dày (giữa phồng, mép mỏng)
  const dt = distance(m, G);
  let dmax = 1e-6; for (const v of dt) dmax = Math.max(dmax, v);
  const z = dt.map((v) => Math.sqrt(v / dmax));
  // 7. Hướng bề mặt, mức độ chi tiết
  const at = (a, i, j) => a[Math.min(G - 1, Math.max(0, j)) * G + Math.min(G - 1, Math.max(0, i))];
  const lum = new Float32Array(G * G);
  for (let k = 0; k < G * G; k++) lum[k] = px[k * 4] * 0.299 + px[k * 4 + 1] * 0.587 + px[k * 4 + 2] * 0.114;
  let x1 = G, x2 = -1, y1 = G, y2 = -1;
  for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) if (m[j * G + i]) { x1 = Math.min(x1, i); x2 = Math.max(x2, i); y1 = Math.min(y1, j); y2 = Math.max(y2, j); }
  const cx = (x1 + x2 + 1) / 2, cy = (y1 + y2 + 1) / 2, half = Math.max(x2 + 1 - x1, y2 + 1 - y1) / 2;
  const X = (i) => +((i + 0.5 - cx) / half).toFixed(3), Y = (j) => +(-(j + 0.5 - cy) / half).toFixed(3);
  const points = [], rim = [];
  const k12 = G / 10;
  for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) {
    const k = j * G + i;
    if (!m[k]) continue;
    const gx = (at(z, i + 1, j) - at(z, i - 1, j)) / 2 * k12, gy = (at(z, i, j + 1) - at(z, i, j - 1)) / 2 * k12;
    const nl = Math.hypot(gx, gy, 1);
    const lap = Math.abs(at(lum, i + 1, j) + at(lum, i - 1, j) + at(lum, i, j + 1) + at(lum, i, j - 1) - 4 * lum[k]);
    points.push([X(i), Y(j), +z[k].toFixed(3), px[k * 4], px[k * 4 + 1], px[k * 4 + 2], +(-gx / nl).toFixed(2), +(gy / nl).toFixed(2), +Math.min(1, lap / 25).toFixed(2)]);
    if (!at(m, i + 1, j) || !at(m, i - 1, j) || !at(m, i, j + 1) || !at(m, i, j - 1)) rim.push([X(i), Y(j), +z[k].toFixed(3)]);
  }
  // Sắp các điểm viền theo góc, cách vài điểm lấy một
  rim.sort((a, b) => Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0]));
  return { grid: G, points, rim: rim.filter((_, k) => k % 3 === 0) };
}
function keepLargest(m, G) {
  const lab = new Int32Array(G * G); let best = 0, bestN = 0, cur = 0;
  for (let s = 0; s < G * G; s++) {
    if (!m[s] || lab[s]) continue;
    cur++; let n = 0; const st = [s]; lab[s] = cur;
    while (st.length) {
      const k = st.pop(); n++;
      const i = k % G, j = (k / G) | 0;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const a = i + di, b = j + dj, q = b * G + a;
        if (a >= 0 && a < G && b >= 0 && b < G && m[q] && !lab[q]) { lab[q] = cur; st.push(q); }
      }
    }
    if (n > bestN) { bestN = n; best = cur; }
  }
  for (let k = 0; k < G * G; k++) m[k] = lab[k] === best && best ? 1 : 0;
}
function distance(m, G) {           // khoảng cách từ mỗi ô tới bên ngoài đường viền (thuật toán xấp xỉ quét hai lượt)
  const d = new Float32Array(G * G).map((_, k) => (m[k] ? 1e9 : 0));
  const R = Math.SQRT2;
  for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) {
    const k = j * G + i; if (!d[k]) continue;
    const up = j ? d[k - G] : 0, left = i ? d[k - 1] : 0, ul = i && j ? d[k - G - 1] : 0, ur = j && i < G - 1 ? d[k - G + 1] : 0;
    d[k] = Math.min(d[k], up + 1, left + 1, ul + R, ur + R);
  }
  for (let j = G - 1; j >= 0; j--) for (let i = G - 1; i >= 0; i--) {
    const k = j * G + i; if (!d[k]) continue;
    const dn = j < G - 1 ? d[k + G] : 0, rt = i < G - 1 ? d[k + 1] : 0, dr = j < G - 1 && i < G - 1 ? d[k + G + 1] : 0, dl = j < G - 1 && i ? d[k + G - 1] : 0;
    d[k] = Math.min(d[k], dn + 1, rt + 1, dr + R, dl + R);
  }
  return d;
}

// ================= Bảng điều khiển =================
const MAX_PER_CAT = 20, MAX_TOTAL = 140;
const css = `
#mc { position: fixed; inset: 0; z-index: 20; display: none; align-items: center; justify-content: center; background: rgba(20, 14, 36, 0.55); backdrop-filter: blur(8px); }
#mc.open { display: flex; }
#mc .box { width: min(720px, 92vw); max-height: 86vh; overflow: auto; background: #fffafc; border-radius: 22px; padding: 26px 28px 22px; color: #6d4a5c; box-shadow: 0 30px 80px rgba(0,0,0,.35); font-family: -apple-system, "Segoe UI", Roboto, sans-serif; }
#mc h2 { margin: 0 0 4px; font-weight: 500; font-size: 22px; }
#mc .tip { font-size: 13px; color: #a3889a; margin: 0 0 16px; line-height: 1.6; }
#mc .cat { border: 1.5px dashed #e7c6d5; border-radius: 16px; padding: 12px 14px; margin-bottom: 12px; }
#mc .cat.over { background: #fdf0f5; border-color: #d98fb0; }
#mc .row { display: flex; gap: 10px; align-items: center; }
#mc input[type=text] { flex: 1; border: 1px solid #ecd3de; border-radius: 10px; padding: 8px 12px; font: inherit; color: #6d4a5c; background: #fff; }
#mc button { border: none; border-radius: 999px; padding: 8px 16px; font: inherit; font-size: 13px; cursor: pointer; background: #f6e3ec; color: #8d5f74; }
#mc button.main { background: linear-gradient(90deg, #e59bbb, #b79be6); color: #fff; padding: 10px 24px; font-size: 15px; }
#mc button:disabled { opacity: .5; cursor: default; }
#mc .thumbs { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; min-height: 22px; }
#mc .thumbs div { position: relative; width: 58px; height: 58px; border-radius: 10px; background: #f6e3e6 center/cover; cursor: pointer; border: 2px solid transparent; }
#mc .thumbs div.face { border-color: #e08aae; }
#mc .thumbs div.face::after { content: 'Chính diện'; position: absolute; left: 2px; bottom: 2px; font-size: 10px; background: #e08aae; color: #fff; border-radius: 6px; padding: 0 4px; }
#mc .thumbs div b { position: absolute; right: -5px; top: -5px; width: 18px; height: 18px; border-radius: 50%; background: #c58aa5; color: #fff; font-size: 12px; line-height: 18px; text-align: center; font-weight: 400; }
#mc .hint { font-size: 12px; color: #b79aab; margin-top: 6px; }
#mc .foot { display: flex; justify-content: space-between; align-items: center; margin-top: 14px; gap: 10px; flex-wrap: wrap; }
#mc .status { font-size: 13px; color: #a07090; min-height: 18px; }
#mc .qrow { display: flex; gap: 12px; margin-top: 10px; align-items: flex-start; }
#mc .qprev { flex: 0 0 92px; height: 100px; background: linear-gradient(180deg, #2a2346, #4a3558); border-radius: 12px; display: flex; align-items: flex-end; justify-content: center; }
#mc .qprev svg { width: 84px; height: 92px; }
#mc .qopts { flex: 1; min-width: 0; }
#mc .qcol { flex: 0 0 92px; }
#mc .qnote { margin-top: 4px; text-align: center; font-size: 11px; color: #b08aa0; }
#mc .mine { margin-bottom: 12px; }
#mc .mrow { display: flex; align-items: center; gap: 8px; padding: 4px 0; }
#mc .mrow b { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 500; font-size: 14px; }
#mc .mrow i { font-style: normal; font-size: 12px; color: #b79aab; }
#mc .mrow button { padding: 5px 12px; font-size: 12px; white-space: nowrap; }
#mc .chips { display: flex; flex-wrap: wrap; gap: 5px; margin-bottom: 6px; }
#mc .chips span { font-size: 12px; padding: 3px 9px; border-radius: 999px; background: #f6e9ef; color: #8d5f74; cursor: pointer; border: 1px solid transparent; }
#mc .chips span.on { background: #fff; border-color: #e08aae; color: #c0507f; }
#mc .chips i { font-style: normal; display: inline-block; width: 10px; height: 10px; border-radius: 50%; margin-right: 4px; vertical-align: -1px; }
#mc .lbl { font-size: 11px; color: #b79aab; margin: 2px 0 3px; }
`;

// Từ một ảnh đã mở: tìm mèo, tạo ảnh vuông nhỏ (t) và ảnh lớn (l)
async function processPhoto(img) {
  const box = await detectCat(await createImageBitmap(img));
  const [sx, sy, side] = catSquare(img, box);
  const t = await toBlob(crop(img, sx, sy, side, 256), 0.8);
  const sc = Math.min(1, 1400 / Math.max(img.width, img.height));
  const lc = canvas(Math.round(img.width * sc), Math.round(img.height * sc));
  lc.getContext('2d').drawImage(img, 0, 0, lc.width, lc.height);
  return { box, photo: { t, l: await toBlob(lc, 0.85) } };
}

export function setupPanel({ myCats = [] }) {
  const hasCats = myCats.length > 0;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const el = document.createElement('div');
  el.id = 'mc';
  el.innerHTML = `
    <div class="box">
      <h2>🐱 Thêm mèo của bạn</h2>
      <p class="tip">Chọn một giống mèo, dưới gốc cây sẽ có thêm phiên bản chibi của bé. Ảnh sẽ hoá thành những bông hoa ảnh bay trong không trung và treo trên cây; ảnh “chính diện” còn được ghép thành mặt mèo bằng cánh hoa (giơ ✌️ hoặc bấm phím số để xem). Mỗi bé tối đa ${MAX_PER_CAT} ảnh.<br>
      Ảnh chỉ được xử lý ngay trong trình duyệt của bạn, <b>không tải lên</b> bất cứ đâu; kết quả chỉ lưu trong trình duyệt này và có thể xoá bất cứ lúc nào.</p>
      ${hasCats ? `<div class="mine"><div class="lbl">Các bé đang ở dưới gốc cây (bé mới sẽ được thêm vào sau, tối đa 9 bé)</div>${myCats.map((c, k) => `<div class="mrow" data-k="${k}"><b>${c.name.replace(/[<>&"]/g, '')}</b><i>${c.photos.length}/${MAX_PER_CAT} ảnh</i><button class="madd"${c.photos.length >= MAX_PER_CAT ? ' disabled' : ''}>+ Thêm ảnh</button><button class="mdel">Xoá</button></div>`).join('')}<div class="status mstat"></div><input type="file" accept="image/*" multiple hidden></div>` : ''}
      <div class="cats"></div>
      <button class="add">+ Thêm một bé mèo</button>
      <div class="foot">
        <span class="status"></span>
        <span class="row">
          ${hasCats ? '<button class="clear">Xoá hết mèo của tôi</button>' : ''}
          <button class="close">Huỷ</button>
          <button class="main go">Tạo ✨</button>
        </span>
      </div>
    </div>`;
  document.body.appendChild(el);
  const list = el.querySelector('.cats'), status = el.querySelector('.foot .status'), mstat = el.querySelector('.mstat');
  const entries = [];

  function addCat() {
    const ent = { files: [], face: 0, breed: 'photo', eyes: null, long: null, kitten: false, auto: null, analyzing: false, token: 0 };
    const card = document.createElement('div');
    card.className = 'cat';
    card.innerHTML = `
      <div class="row"><input type="text" placeholder="Tên bé mèo" maxlength="20"><button class="pick">Chọn ảnh</button><button class="del">Xoá</button></div>
      <input type="file" accept="image/*" multiple hidden>
      <div class="qrow">
        <div class="qcol"><div class="qprev"></div><div class="qnote"></div></div>
        <div class="qopts">
          <div class="lbl">Giống mèo</div><div class="chips breeds"></div>
          <div class="lbl">Màu mắt</div><div class="chips eyes"></div>
          <div class="chips more"><span data-k="long">Lông dài</span><span data-k="kitten">Mèo con</span></div>
        </div>
      </div>
      <div class="thumbs"></div>
      <div class="hint">Bạn cũng có thể kéo thả ảnh vào khung này</div>`;
    const qnote = card.querySelector('.qnote'), qprev = card.querySelector('.qprev'), brEl = card.querySelector('.breeds'), eyEl = card.querySelector('.eyes'), moreEl = card.querySelector('.more');
    const EYE_OPTS = [...Object.entries(EYES).map(([k, v]) => [k, [k, k], v]), ['Hai màu', ['Xanh dương', 'Vàng'], 'linear-gradient(90deg,#6fa6e0 50%,#e2c23a 50%)']];
    const curSpec = () => {
      const b = BREEDS.find((x) => x.id === ent.breed);
      return makeSpec(ent.breed, { eyes: ent.eyes || (ent.breed === 'photo' && ent.auto ? null : b.eyes), long: ent.long ?? !!b.long, kitten: ent.kitten, auto: ent.auto });
    };
    const renderQ = () => {
      const sp = curSpec();
      qprev.innerHTML = drawCat(sp, 'pv' + Math.random().toString(36).slice(2, 7));
      qnote.textContent = ent.breed === 'photo' ? (ent.analyzing ? 'Đang nhận diện…' : ent.auto ? 'Nhận diện: ' + ent.auto.label : 'Chọn ảnh để tự nhận diện') : BREEDS.find((x) => x.id === ent.breed).name;
      brEl.innerHTML = BREEDS.map((b) => `<span data-id="${b.id}" class="${b.id === ent.breed ? 'on' : ''}">${b.name}</span>`).join('');
      const curEyes = sp.eyes.join();
      eyEl.innerHTML = EYE_OPTS.map(([k, pair, col]) => `<span data-e="${pair.join()}" class="${pair.join() === curEyes ? 'on' : ''}"><i style="background:${col}"></i>${k}</span>`).join('');
      moreEl.querySelector('[data-k=long]').className = sp.long ? 'on' : '';
      moreEl.querySelector('[data-k=kitten]').className = ent.kitten ? 'on' : '';
    };
    brEl.onclick = (e) => { const id = e.target.dataset && e.target.dataset.id; if (id) { ent.breed = id; ent.eyes = null; ent.long = null; renderQ(); } };
    eyEl.onclick = (e) => { const t = e.target.closest('span'); if (t) { ent.eyes = t.dataset.e.split(','); renderQ(); } };
    moreEl.onclick = (e) => {
      const k = e.target.dataset && e.target.dataset.k;
      if (k === 'long') ent.long = !curSpec().long;
      if (k === 'kitten') ent.kitten = !ent.kitten;
      renderQ();
    };
    // Ảnh chính diện đã đổi: lấy màu lông từ ảnh (dùng cho "Tự nhận diện")
    const updatePhotoColors = async () => {
      const f = ent.files[ent.face];
      if (!f) return;
      // Dùng ảnh chính diện + tối đa 3 ảnh khác để nhận diện màu lông và hoa văn (lần đầu sẽ tải mô hình nhận diện khoảng 10 MB)
      const my = ++ent.token;
      ent.analyzing = true; renderQ();
      try {
        await startWorker();
        const pick = [ent.files[ent.face], ...ent.files.filter((_, k) => k !== ent.face).slice(0, 3)];
        const bmps = await Promise.all(pick.map((x) => decode(x.file)));
        const r = await analyzeCat(bmps, 0, detectCat, segmentCat);
        bmps.forEach((b) => b.close());
        if (my === ent.token) ent.auto = r;
      } catch (err) { console.warn('Nhận diện thất bại', err); }
      if (my === ent.token) { ent.analyzing = false; renderQ(); }
    };
    ent.renderQ = renderQ; ent.curSpec = curSpec;
    const input = card.querySelector('input[type=file]'), thumbs = card.querySelector('.thumbs');
    const render = () => {
      thumbs.innerHTML = '';
      ent.files.forEach((f, k) => {
        const d = document.createElement('div');
        d.style.backgroundImage = `url(${f.url})`;
        if (k === ent.face) d.className = 'face';
        d.title = 'Bấm để đặt làm ảnh chính diện';
        d.onclick = () => { ent.face = k; render(); updatePhotoColors(); };
        const x = document.createElement('b'); x.textContent = '×';
        x.onclick = (e) => { e.stopPropagation(); URL.revokeObjectURL(f.url); ent.files.splice(k, 1); ent.face = Math.min(ent.face, Math.max(0, ent.files.length - 1)); render(); };
        d.appendChild(x);
        thumbs.appendChild(d);
      });
    };
    const addFiles = (fl) => {
      for (const f of fl) {
        if (!f.type.startsWith('image/') && !/\.(heic|jpe?g|png|webp|gif)$/i.test(f.name)) continue;
        if (ent.files.length >= MAX_PER_CAT) break;
        ent.files.push({ file: f, url: URL.createObjectURL(f) });
      }
      render(); updatePhotoColors();
    };
    card.querySelector('.pick').onclick = () => input.click();
    input.onchange = () => { addFiles(input.files); input.value = ''; };
    card.querySelector('.del').onclick = () => { entries.splice(entries.indexOf(ent), 1); card.remove(); };
    card.addEventListener('dragover', (e) => { e.preventDefault(); card.classList.add('over'); });
    card.addEventListener('dragleave', () => card.classList.remove('over'));
    card.addEventListener('drop', (e) => { e.preventDefault(); card.classList.remove('over'); addFiles(e.dataTransfer.files); });
    ent.nameEl = card.querySelector('input[type=text]');
    entries.push(ent);
    list.appendChild(card);
    renderQ();
  }

  el.querySelector('.add').onclick = addCat;
  el.querySelector('.close').onclick = () => el.classList.remove('open');
  el.addEventListener('click', (e) => { if (e.target === el) el.classList.remove('open'); });
  const mine = el.querySelector('.mine');
  if (mine) {
    const input = mine.querySelector('input[type=file]');
    let addTo = 0;
    mine.onclick = async (e) => {
      const t = e.target.closest('button'); if (!t) return;
      const k = +t.closest('.mrow').dataset.k;
      if (t.classList.contains('madd')) { addTo = k; input.click(); return; }
      if (!confirmDel(t)) return;
      await removeMyCat(k); location.reload();
    };
    input.onchange = () => { const files = [...input.files]; input.value = ''; if (files.length) addPhotos(addTo, files); };
  }
  // Thêm ảnh vào bé mèo đã có: giữ nguyên tên, giống và mặt mèo, chỉ nối ảnh mới vào sau
  async function addPhotos(k, files) {
    const btns = [...el.querySelectorAll('button')].filter((b) => !b.disabled);
    btns.forEach((b) => (b.disabled = true));
    try {
      const all = (await readAll()) || [], cat = all[k];
      if (!cat) throw new Error('Không tìm thấy bé mèo này, hãy tải lại trang');
      const used = all.reduce((s, c) => s + c.photos.length, 0);
      const room = Math.min(MAX_PER_CAT - cat.photos.length, MAX_TOTAL - used);
      if (room <= 0) throw new Error(`Đã đủ ảnh rồi (tối đa ${MAX_PER_CAT} ảnh mỗi bé, ${MAX_TOTAL} ảnh tất cả)`);
      const todo = files.slice(0, room), skipped = files.length - todo.length, bad = [], added = [];
      mstat.textContent = 'Đang chuẩn bị (lần đầu sẽ tải mô hình nhận diện khoảng 10 MB)…';
      await startWorker();
      for (const [i, f] of todo.entries()) {
        mstat.textContent = `Đang thêm ảnh ${i + 1}/${todo.length} cho ${cat.name}…`;
        let img;
        try { img = await decode(f); } catch (err) { bad.push(f.name); continue; }
        added.push((await processPhoto(img)).photo);
        img.close();
      }
      if (!added.length) throw new Error('Không có ảnh nào dùng được');
      cat.photos.push(...added);
      await saveAll(all);
      const notes = [skipped && `bỏ qua ${skipped} ảnh vì quá giới hạn`, bad.length && `${bad.length} ảnh không mở được`].filter(Boolean).join(', ');
      mstat.textContent = `Đã thêm ${added.length} ảnh${notes ? ` (${notes})` : ''}! Đang tải lại trang…`;
      setTimeout(() => location.reload(), notes ? 2500 : 600);
    } catch (err) {
      console.error(err);
      mstat.textContent = 'Có lỗi: ' + err.message;
      btns.forEach((b) => (b.disabled = false));
    }
  }
  const clr = el.querySelector('.clear');
  if (clr) clr.onclick = async () => { if (!confirmDel(clr)) return; await clearMyCats(); location.reload(); };

  el.querySelector('.go').onclick = async () => {
    const todo = entries.filter((e) => e.files.length);
    if (!todo.length) { status.textContent = 'Bạn chưa chọn ảnh nào'; return; }
    const total = todo.reduce((s, e) => s + e.files.length, 0);
    const have = myCats.reduce((s, c) => s + c.photos.length, 0);
    if (myCats.length + todo.length > 9) { status.textContent = 'Tối đa 9 bé mèo thôi, hãy xoá bớt một bé trước'; return; }
    if (total + have > MAX_TOTAL) { status.textContent = `Nhiều ảnh quá, tối đa ${MAX_TOTAL} ảnh thôi`; return; }
    el.querySelectorAll('button').forEach((b) => (b.disabled = true));
    try {
      status.textContent = 'Đang chuẩn bị (lần đầu sẽ tải mô hình nhận diện khoảng 10 MB)…';
      await startWorker();
      const out = [];
      let done = 0;
      for (const [ci, ent] of todo.entries()) {
        const name = (ent.nameEl.value || '').trim() || `Mèo ${ci + 1}`;
        const photos = []; let face = null, facePhoto = 0;
        for (const [k, f] of ent.files.entries()) {
          status.textContent = `Đang xử lý ảnh thứ ${k + 1} của ${name} (tổng ${++done}/${total})…`;
          let img;
          try { img = await decode(f.file); } catch (err) { status.textContent = err.message; await new Promise((r) => setTimeout(r, 1500)); continue; }
          const { box, photo } = await processPhoto(img);
          if (k === ent.face) { status.textContent = `Đang ghép mặt ${name} bằng cánh hoa…`; face = await makeFace(img, box); facePhoto = photos.length; }
          photos.push(photo);
          img.close();
        }
        const b = BREEDS.find((x) => x.id === ent.breed);
        const sp = curSpecOf(ent);
        const q = { breed: ent.breed, opts: { eyes: sp.eyes, long: sp.long, kitten: ent.kitten, auto: ent.breed === 'photo' ? ent.auto : null } };
        if (photos.length && face) out.push({ name, photos, face, facePhoto, q });
        else if (photos.length) out.push({ name, photos, face: await makeFaceFallback(), facePhoto: 0, q });
      }
      if (!out.length) throw new Error('Không có ảnh nào dùng được');
      const old = (await readAll().catch(() => null)) || [];
      await saveAll(old.concat(out).slice(0, 9));     // tối đa 9 bé mèo (phím số 1~9)
      track('generate', { cats: out.length, photos: out.reduce((s, c) => s + c.photos.length, 0) });
      status.textContent = 'Xong! Đang tải lại trang…';
      setTimeout(() => location.reload(), 600);
    } catch (err) {
      console.error(err);
      status.textContent = 'Có lỗi: ' + err.message;
      el.querySelectorAll('button').forEach((b) => (b.disabled = false));
    }
  };

  addCat();
  return { open: () => el.classList.add('open'), get isOpen() { return el.classList.contains('open'); } };
}
const curSpecOf = (ent) => ent.curSpec();
function confirmDel(t) {
  if (t.dataset.sure) return true;
  t.dataset.sure = '1'; t.textContent = 'Xác nhận xoá?';
  return false;
}
// Khi xử lý ảnh chính diện thất bại, dùng hình đầu mèo chung (màu trắng xám)
async function makeFaceFallback() {
  const c = canvas(512, 512), g = c.getContext('2d');
  g.fillStyle = '#ddd6d8'; g.fillRect(0, 0, 512, 512);
  const bmp = await createImageBitmap(c);
  return makeFace(bmp, null);
}
