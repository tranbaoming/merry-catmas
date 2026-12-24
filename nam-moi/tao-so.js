// Tính chỗ đứng của từng bông hoa trong số 2027. Kết quả tính theo bề ngang của cả số (= 1) nên đổi cỡ màn hình không phải tính lại.
// Chữ số tự vẽ bằng nét tròn đều để máy nào cũng giống nhau, không phụ thuộc phông có sẵn trên máy.
const W = 92, H = 150, NEXT = 106, PEN = 27, ALL = NEXT * 3 + W;   // khổ một chữ số, khoảng cách hai chữ số, độ dày nét
export const ASPECT = ALL / H;

const DRAW = {
  2: (c) => { c.moveTo(15, 47); c.arc(46, 45, 31, Math.PI, Math.PI * 2 + 0.62); c.quadraticCurveTo(58, 84, 17, 135); c.lineTo(78, 135); },
  0: (c) => c.ellipse(46, 75, 32, 60.5, 0, 0, Math.PI * 2),
  7: (c) => { c.moveTo(14.5, 15); c.lineTo(77, 15); c.quadraticCurveTo(46, 68, 38, 135); },
};

let cache = null;
// Trả về { data: x, y, z, cỡ của từng bông; digit: bông thuộc chữ số thứ mấy }
export function yearTargets(n, text = '2027') {
  if (cache) return cache;
  const cv = document.createElement('canvas'), pad = 4; cv.width = ALL + pad * 2; cv.height = H + pad * 2;
  const c = cv.getContext('2d', { willReadFrequently: true }), w = cv.width, h = cv.height;
  c.lineWidth = PEN; c.lineCap = c.lineJoin = 'round';
  [...text].forEach((d, i) => { c.setTransform(1, 0, 0, 1, pad + i * NEXT, pad); c.beginPath(); DRAW[d](c); c.stroke(); });
  const px = c.getImageData(0, 0, w, h).data;
  // Khoảng cách từ mỗi điểm trong nét chữ ra mép nét (quét xuôi rồi quét ngược)
  const D = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) D[i] = px[i * 4 + 3] > 127 ? 1e3 : 0;
  const relax = (i, j, k) => { if (D[j] + k < D[i]) D[i] = D[j] + k; };
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (D[i]) { relax(i, i - 1, 1); relax(i, i - w, 1); relax(i, i - w - 1, 1.41); relax(i, i - w + 1, 1.41); } }
  for (let y = h - 2; y > 0; y--) for (let x = w - 2; x > 0; x--) { const i = y * w + x; if (D[i]) { relax(i, i + 1, 1); relax(i, i + w, 1); relax(i, i + w + 1, 1.41); relax(i, i + w - 1, 1.41); } }
  const at = (x, y) => D[Math.round(y) * w + Math.round(x)] || 0;
  // Rải đều theo lưới tổ ong, dò bước lưới cho tới khi vừa đủ chỗ cho n bông
  const grid = (s) => { const out = []; for (let y = s / 2, r = 0; y < h - 1; y += s * 0.866, r++) for (let x = r % 2 ? s / 2 : 0; x < w - 1; x += s) if (at(x, y) > 1.6) out.push([x, y]); return out; };
  let lo = 1.5, hi = 12;
  for (let k = 0; k < 14; k++) { const s = (lo + hi) / 2; if (grid(s).length >= n) lo = s; else hi = s; }
  const pts = grid(lo), rnd = () => Math.random() - 0.5;
  for (let i = pts.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pts[i], pts[j]] = [pts[j], pts[i]]; }
  const data = new Float32Array(n * 4), digit = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const [gx, gy] = pts[i % pts.length], jx = gx + rnd() * lo * 0.5, jy = gy + rnd() * lo * 0.5, ok = at(jx, jy) > 1.2, x = ok ? jx : gx, y = ok ? jy : gy;
    const edge = at(x, y);                                 // giữa nét thì hoa to, sát mép thì hoa nhỏ để nét chữ gọn
    data[i * 4] = (x - pad - ALL / 2) / ALL; data[i * 4 + 1] = (H / 2 - (y - pad)) / ALL; data[i * 4 + 2] = Math.random() * 0.25;
    data[i * 4 + 3] = Math.min(15.5, 6.6 + edge * 0.85) * (0.88 + Math.random() * 0.24) / ALL;
    digit[i] = Math.max(0, Math.min(text.length - 1, Math.floor((x - pad + (NEXT - W) / 2) / NEXT)));
  }
  return (cache = { data, digit });
}
