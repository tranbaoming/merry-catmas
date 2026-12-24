// Cảnh cuối của màn năm mới: chạm bầu trời để bắn pháo hoa, pháo nền thưa, sao băng, đom đóm, quầng sáng.
// Không có đồng hồ riêng: nam-moi.js gọi update(dt) mỗi khung hình khi đã tới cảnh cuối và không đọc thư, nên ẩn tab hay mở thư là tất cả đứng yên.
import { VIVID as V } from '../fireworks.js?v=25';
// Màu đầu, màu sau, màu lớp giữa
const PAIRS = [[V.magenta, V.gold, V.cyan], [V.emerald, V.violet, V.gold], [V.cyan, V.magenta, V.lime], [V.orange, V.ruby, V.cyan], [V.violet, V.cyan, V.magenta], [V.ruby, V.gold, V.blue], [V.blue, V.emerald, V.orange]];
const Z = -1.5;                                            // pháo nổ phía sau số 2027
const rnd = (a, b) => a + Math.random() * (b - a), pick = (a) => a[(Math.random() * a.length) | 0];

// Theo mức chất lượng 0 đủ · 1 vừa · 2 nhẹ: nghỉ giữa hai lần chạm (giây), số quả cùng lúc, số tia
const TOUCH = { pc: [[0.38, 3, 300], [0.5, 2, 150], [1, 1, 45]], dt: [[0.7, 2, 150], [0.8, 1, 80], [1, 1, 36]] };
const KINDS = ['cau', 'thac', 'nghin', 'lach', 'hoa', 'tim', 'ru', 'sac'];   // xáo như bộ bài: tám lần chạm ra đủ tám kiểu

export function createEnding(root, sky, { phone, canvas, fireworks, shared, blink, onTouch }) {
  const $ = (s) => root.querySelector(s);
  sky.innerHTML = '<div class="kt-nen"></div><div class="kt-quang"></div><i class="kt-sao"></i>';
  const star = sky.querySelector('.kt-sao'), halo = sky.querySelector('.kt-quang');
  const dom = document.createElement('div'); dom.className = 'kt-dom'; dom.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < (phone ? 12 : 28); i++) {
    const f = document.createElement('i'), t = rnd(7, 13);
    f.style.cssText = `left:${rnd(2, 98).toFixed(1)}%;bottom:${rnd(-2, 17).toFixed(1)}%;--s:${(i % 6 ? rnd(1.6, 3) : rnd(3.4, 4.6)).toFixed(1)}px;--x:${rnd(-34, 34).toFixed(0)}px;--y:${rnd(-15, -6).toFixed(1)}vh;animation-duration:${t.toFixed(1)}s;animation-delay:${(-rnd(0, t)).toFixed(1)}s`;
    dom.append(f);
  }
  const shade = document.createElement('div'); shade.className = 'kt-toi';
  $('.nm-toi').after(shade, dom);

  let bag = [], last = '', on = false, calm = false, k = 0, muc = 0, cool = 0, idle = 0, nextFw = 0, nextStar = 0, nextBlink = 0, busy = 0, meter = null, down = null, touched = false;
  const live = [];                                         // thời gian còn lại của từng quả do người xem bắn
  const each = (t) => (phone ? rnd(5, 8) : rnd(3, 5)) * (muc ? 1.6 : 1) * t;

  // ---- Chỗ không được che: chữ, số, mèo, nút (điểm ảnh). Chỉ đo lúc sắp bắn
  const range = document.createRange();
  const tight = (el) => { range.selectNodeContents(el); return range.getBoundingClientRect(); };
  function texts() { const v = $('.nm-thu').getBoundingClientRect(); return [...root.querySelectorAll('.nm-thu p')].map(tight).filter((r) => r.width && r.bottom > v.top && r.top < v.bottom); }
  const rects = (...a) => a.map($).filter(Boolean).map((e) => e.getBoundingClientRect());
  const quiet = () => [...texts(), ...rects('.nm-meo', '.nm-noi.on', '.nm-dem.on')];   // chạm vào đây thì không bắn
  const solid = () => [...quiet(), ...rects('h2', '.nm-so', '.nm-doc', '.nm-lai')];
  const clear = (x, y, r, list) => list.every((b) => { const dx = Math.max(b.left - x, 0, x - b.right), dy = Math.max(b.top - y, 0, y - b.bottom); return dx * dx + dy * dy >= r * r; });
  const floor = () => innerHeight * (phone ? 0.9 : 0.8);                   // thấp hơn nữa là cánh đồng hoa
  const inside = (x, y, r) => x > r * 0.7 && x < innerWidth - r * 0.7 && y > r * 0.75 && y < floor();

  function shoot(x, y, r, o) {
    const z = y > innerHeight * 0.6 ? 3.5 : Z, at = (px, py, d = z) => fireworks.at(px / innerWidth * 2 - 1, 1 - py / innerHeight * 2, d), c = at(x, y), [c1, c2, c3] = pick(PAIRS);
    const R = Math.abs(at(x + r, y).x - c.x), rise = c.y - at(x, Math.min(innerHeight * 1.02, y + innerHeight * 0.42)).y;
    const near = z === Z ? 1 : R / Math.abs(at(x + r, y, Z).x - at(x, y, Z).x);   // bắn thấp thì đưa ra trước bụi hoa cho khỏi bị che, thu hạt lại cho đúng cỡ
    fireworks.launch('newyear', [{ at: 0, x: c.x, y: c.y, z, R, rise, c1, c2, c3, many: true, trail: 0, ...o, size: o.size * near }]);
    busy = 4.6;
  }

  // Chạm vào bầu trời: nổ ngay chỗ chạm; vướng chữ thì thu nhỏ hoặc dời sang chỗ trống gần nhất
  function touch(x, y) {
    const [gap, max, n] = TOUCH[phone ? 'dt' : 'pc'][muc];
    if (cool > 0 || live.length >= max || !clear(x, y, 6, quiet())) return false;
    const big = Math.min(innerWidth, innerHeight) * (phone ? 0.24 : 0.2), list = solid();
    let to = null;
    for (const [s, far] of [[1, 0.12], [0.8, 0.14], [0.62, 0.2], [0.45, 0.8]]) {
      const r = big * s, lim = Math.min(innerWidth, innerHeight) * far;
      for (let d = 0; d <= lim && !to; d += 12) for (let i = 0; i < (d ? 12 : 1); i++) {
        const px = x + Math.cos(i * 0.5236) * d, py = y + Math.sin(i * 0.5236) * d;
        if (inside(px, py, r) && clear(px, py, r, list)) { to = [px, py, r]; break; }
      }
      if (to) break;
    }
    to = to || [Math.max(20, Math.min(innerWidth - 20, x)), Math.min(y, floor()), big * 0.5];   // không còn chỗ trống: quả nhỏ nổ sau lưng chữ
    if (!bag.length) { bag = KINDS.map((k) => [Math.random(), k]).sort((a, b) => a[0] - b[0]).map((a) => a[1]); if (bag.at(-1) === last) bag.reverse(); }
    const kind = last = bag.pop(), own = kind === 'thac' ? { c1: V.gold, c2: pick([V.ruby, V.magenta, V.emerald]) } : kind === 'tim' ? { c1: V.ruby, c2: V.magenta } : {};
    shoot(...to, { n, kind: muc > 1 && kind !== 'tim' ? pick(['', 'ru']) : kind, life: 0.55, size: kind === 'tim' ? 0.6 : 0.85, trail: muc ? 0 : phone ? 0.045 : 0.1, ...own });
    cool = gap; live.push(2.9); idle = 0; nextFw = Math.max(nextFw, each(0.7));
    if (!touched) { touched = true; onTouch(); }
    return true;
  }

  // Pháo nền: chỉ bắn khi có chỗ trống thật, không thì bỏ lượt
  function ambient() {
    const list = solid(), m = Math.min(innerWidth, innerHeight), r = m * (phone ? rnd(0.09, 0.12) : rnd(0.09, 0.14));
    for (let i = 0; i < 24; i++) {
      const x = innerWidth * (Math.random() < 0.5 ? rnd(0.04, 0.32) : rnd(0.68, 0.96)), y = innerHeight * rnd(0.08, phone ? 0.78 : 0.62);
      if (!inside(x, y, r) || !clear(x, y, r + 8, list)) continue;
      shoot(x, y, r, { n: phone ? 44 : 90, kind: muc ? '' : pick(['sac', 'cau', 'lach', 'nghin']), life: 0.9, size: 0.62, dim: 0.62 }); return;
    }
  }
  function meteor() {
    const left = Math.random() < 0.5, d = Math.min(innerWidth, innerHeight) * rnd(0.45, 0.75), a = rnd(18, 32), x = innerWidth * (left ? rnd(0.02, 0.3) : rnd(0.7, 0.98)), y = innerHeight * rnd(0.03, 0.2);
    const turn = `translate(${x}px, ${y}px) rotate(${left ? a : 180 - a}deg)`;
    star.getAnimations().forEach((n) => n.cancel());
    star.animate([{ opacity: 0, transform: `${turn} translateX(0) scaleX(.3)` }, { opacity: 0.85, offset: 0.25 }, { opacity: 0.7, offset: 0.6 }, { opacity: 0, transform: `${turn} translateX(${d}px) scaleX(1)` }], { duration: rnd(900, 1600), easing: 'cubic-bezier(.3, .1, .6, 1)' });
  }

  // ---- Chạm và kéo: chỉ tính cú chạm ngắn, một ngón, gần như không xê dịch, rơi thẳng xuống nền
  const press = (e) => { down = e.isPrimary && e.button === 0 && e.target === canvas && !down ? { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() } : null; };
  const lift = (e) => {
    const p = down; down = null;
    if (!p || p.id !== e.pointerId || e.target !== canvas || performance.now() - p.t > 600 || Math.hypot(e.clientX - p.x, e.clientY - p.y) > 10) return;
    touch(e.clientX, e.clientY);
  };
  const drop = () => { down = null; };
  const wire = (f) => { f('pointerdown', press); f('pointerup', lift); f('pointercancel', drop); };

  function level(n) { muc = n; root.dataset.muc = sky.dataset.muc = n; }
  function place() {                                       // quầng sáng nằm ngay sau số 2027
    const b = $('.nm-so').getBoundingClientRect();
    halo.style.cssText = `left:${b.left - b.width * 0.35}px;top:${b.top - b.height * 0.7}px;width:${b.width * 1.7}px;height:${b.height * 2.4}px`;
  }

  return {
    get lively() { return on && (busy > 0 || k < 1); }, get touched() { return touched; }, place,
    enter(slow, still) {
      if (on) return;
      on = true; calm = still; k = 0; cool = busy = idle = 0; live.length = 0; down = null; touched = false; meter = { t: 0, n: 0 };
      nextFw = rnd(3, 5); nextStar = rnd(5, 8); nextBlink = rnd(5, 8);
      level(slow ? 2 : 0); place(); root.classList.add('ket'); sky.classList.add('ket'); sky.classList.toggle('it', still);
      wire((n, f) => document.addEventListener(n, f, { passive: true }));
    },
    // Mở lại thư: đứng yên, bỏ quả đang chờ
    pause(p) { if (!on || root.classList.contains('dung') === p) return; root.classList.toggle('dung', p); sky.classList.toggle('dung', p); down = null; if (p) { fireworks.stop(); live.length = 0; cool = 0; } },
    update(dt) {
      if (!on) return;
      if (k < 1) { k = Math.min(1, k + dt / 0.9); shared.uKet.value = k * k * (3 - 2 * k); }
      cool -= dt; busy -= dt; idle += dt;
      for (let i = live.length; i--;) if ((live[i] -= dt) <= 0) live.splice(i, 1);
      // Máy chậm thì hạ dần từng mức, không nâng lên lại để khỏi đổi qua đổi lại
      meter.t += dt; meter.n++;
      if (meter.t > 2.5) { if (muc < 2 && meter.t / meter.n > (muc ? 0.034 : 0.026)) level(muc + 1); meter.t = meter.n = 0; }
      if ((nextBlink -= dt) <= 0) { nextBlink = rnd(4, 8); blink(); }
      if (calm || muc > 1) return;
      if ((nextFw -= dt) <= 0) { nextFw = each(1); if (!live.length && idle > 2.5) ambient(); }
      if ((nextStar -= dt) <= 0) { if (busy > 0) nextStar = 1.5; else { nextStar = (phone ? rnd(15, 25) : rnd(10, 15)) * (muc ? 1.6 : 1); meteor(); } }
    },
    exit() {
      shared.uKet.value = 0; if (!on) return;
      on = false; live.length = 0; busy = 0; wire((n, f) => document.removeEventListener(n, f, { passive: true }));
      root.classList.remove('ket', 'dung'); sky.classList.remove('ket', 'dung'); star.getAnimations().forEach((n) => n.cancel());
    },
  };
}
