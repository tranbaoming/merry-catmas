// Dòng thời gian chung từ lúc mở quà tới lúc đọc thư, dài 20 giây theo bản Crystal Bells V3.
// Trang gọi step() mỗi khung hình; mỗi chặng chỉ chạy đúng một lần trong một lượt xem. Không dùng setTimeout nên không lệch, không chồng nhau.
export const TL = { r0: 1.3, r1: 4.8, f0: 2.85, f1: 8.8, end: 9, button: 5, total: 20 };   // hoa hiện r0→r1, tụ thành cây f0→f1, button: nút Mở thư ngay hiện
export const PHASES = [
  ['OPENING_GIFT', 0], ['FORMING_TREE', TL.f0], ['TREE_REVEAL', TL.end], ['LETTER_HINT', 11], ['CAT_APPROACHING', 13],
  ['CAT_PEEKING', 14], ['LETTER_ENTRANCE', 15], ['LETTER_REVEAL', 16], ['READING', TL.total],
];
const HINT = 3, COMING = 4;                                // vị trí hai chặng đầu tiên thuộc về lá thư
const PAW = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 15c4.600 0 8.500 4.300 8.500 8.200 0 3-2.300 4.300-4.600 3.900-1.500-.3-2.600-.7-3.900-.7s-2.400.4-3.900.7c-2.300.4-4.600-.9-4.600-3.900C7.500 19.300 11.400 15 16 15z"/><ellipse cx="5.500" cy="14.500" rx="3" ry="4" transform="rotate(-24 5.500 14.500)"/><ellipse cx="12" cy="7.800" rx="3.100" ry="4.500" transform="rotate(-7 12 7.800)"/><ellipse cx="20" cy="7.800" rx="3.100" ry="4.500" transform="rotate(7 20 7.800)"/><ellipse cx="26.500" cy="14.500" rx="3" ry="4" transform="rotate(24 26.500 14.500)"/></svg>';

// music: bộ điều khiển nhạc; onPhase(tên) khi vào chặng mới; onButton() khi tới lúc hiện nút phong bì
export function createJourney({ music, onPhase, onButton }) {
  const s = {
    active: false, currentPhase: 'IDLE', elapsedTime: 0, timelineStartTime: 0, hasOpenedLetter: false, isOpeningEarly: false, hasCompletedIntro: false, waiting: false,
    get isMusicPlaying() { return music.state === 'playing'; }, get isMusicPaused() { return music.state === 'paused'; },
    start() {
      Object.assign(s, { active: true, currentPhase: 'IDLE', elapsedTime: 0, timelineStartTime: performance.now(), hasOpenedLetter: false, isOpeningEarly: false, hasCompletedIntro: false, waiting: false });
      idx = -1; synced = true; button = done = false; freeFor = 0;
    },
    // Người xem tự mở thư: các chặng tự động của lá thư bị bỏ, cây vẫn tụ tiếp như thường
    openEarly() { done = s.hasOpenedLetter = s.isOpeningEarly = true; s.currentPhase = 'LETTER_ENTRANCE'; },
    explore() { done = s.hasOpenedLetter = true; s.isOpeningEarly = false; if (s.hasCompletedIntro || !s.active) s.currentPhase = 'EXPLORE'; },
    // free: người xem không bận việc khác (xem ảnh, đọc hướng dẫn, điều khiển tay…); hasLetter: đã đọc được loi-chuc.json
    step(dt, free, hasLetter) {
      if (!s.active) return;
      const before = s.elapsedTime; let t = before + dt;
      if (synced && music.running) {                       // nhạc đang phát: lấy đồng hồ của nhạc làm chuẩn, không bao giờ lùi
        const m = music.getCurrentTime();
        if (Math.abs(m - t) > 1) synced = false; else t = Math.max(before, m);
      } else if (synced && music.state === 'paused' && !document.hidden && before > 0.7) synced = false;   // người xem tự dừng nhạc: từ đây tự đếm, sau đó phát tiếp cũng không kéo hình lùi lại
      if (!button && t >= TL.button && hasLetter) { button = true; if (!s.hasOpenedLetter) onButton(); }
      const gate = PHASES[COMING][1];
      if (idx < COMING && t >= gate && !s.hasOpenedLetter) {   // đang bận thì mèo đứng chờ, xong việc được 1,5 giây mới tới
        if (!free || !hasLetter) { s.waiting = true; freeFor = 0; } else freeFor += dt;
        if (s.waiting && freeFor < 1.5) { s.elapsedTime = gate; synced = false; return; }
        if (s.waiting) { s.waiting = false; t = gate; }
      }
      s.elapsedTime = t;
      while (idx + 1 < PHASES.length && t >= PHASES[idx + 1][1]) {
        const name = PHASES[++idx][0];
        if (name === 'TREE_REVEAL') s.hasCompletedIntro = true;
        if (idx >= HINT && done) { if (!s.isOpeningEarly) s.currentPhase = 'EXPLORE'; continue; }   // thư đã được mở hoặc đã đóng: không tự giao lại
        if (!s.isOpeningEarly) s.currentPhase = name;
        if (name === 'CAT_PEEKING') s.hasOpenedLetter = true;
        onPhase(name);
      }
      if (t >= TL.total + 1) s.active = false;
    },
  };
  let idx = -1, synced = true, button = false, done = false, freeFor = 0;   // done: lá thư không cần tự giao nữa
  return s;
}

// Dấu chân mèo đi từ góc dưới bên phải, vòng lên rồi về giữa mép dưới, trái phải xen kẽ
export function pawTrail(root, light) {
  root.replaceChildren();
  const N = light ? 4 : 6, P = [[0.93, 0.9], [0.78, 0.76], [0.54, 0.9]], W = innerWidth, H = innerHeight, small = W < 600;
  for (let i = 0; i < N; i++) {
    const u = i / (N - 1), v = 1 - u, at = (k) => v * v * P[0][k] + 2 * v * u * P[1][k] + u * u * P[2][k], to = (k) => 2 * v * (P[1][k] - P[0][k]) + 2 * u * (P[2][k] - P[1][k]);
    const dx = to(0) * W, dy = to(1) * H, len = Math.hypot(dx, dy), side = i % 2 ? 1 : -1, off = small ? 8 : 12;
    const d = document.createElement('i'); d.innerHTML = PAW;
    d.style.cssText = `left:${at(0) * W - dy / len * off * side}px;top:${at(1) * H + dx / len * off * side}px;--r:${Math.atan2(dy, dx) * 180 / Math.PI + 90 + side * 12}deg;animation-delay:${i * (light ? 0.22 : 0.15)}s`;
    d.onanimationend = () => d.remove();
    root.append(d);
  }
}

// Phong bì nhỏ ở góc dưới bên phải
export const ENVELOPE = `<span class="phong-bi"><svg viewBox="0 0 64 56" aria-hidden="true">
  <defs><linearGradient id="pbA" x1="0" y1="0" x2=".3" y2="1"><stop stop-color="#fffaf0"/><stop offset=".6" stop-color="#fbeed8"/><stop offset="1" stop-color="#ecd7b4"/></linearGradient>
  <linearGradient id="pbB" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff6e6"/><stop offset="1" stop-color="#f0dcba"/></linearGradient>
  <radialGradient id="pbC" cx=".38" cy=".32" r=".75"><stop stop-color="#c33a52"/><stop offset=".55" stop-color="#96203a"/><stop offset="1" stop-color="#6d1228"/></radialGradient></defs>
  <path fill="#e6cfa8" d="M5 15h54v34a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3z"/>
  <g class="la-thu"><path fill="#fffdf7" stroke="#e4ba73" stroke-width=".7" d="M11 11h42v30H11z"/><path stroke="#d9b98a" stroke-width="1" stroke-linecap="round" d="M20 18h24M20 22h24"/></g>
  <path fill="url(#pbA)" stroke="#c89445" stroke-width=".8" stroke-linejoin="round" d="M5 16l27 20 27-20v33a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3z"/>
  <path fill="none" stroke="#d8b27a" stroke-width=".8" d="M6 51l20-19M58 51L38 32"/>
  <g class="nap-thu"><path fill="url(#pbB)" stroke="#c89445" stroke-width=".8" stroke-linejoin="round" d="M5 15.500C14 14.300 50 14.300 59 15.500L34 36.500a3 3 0 0 1-4 0z"/></g>
  <g class="dau-sap"><path fill="url(#pbC)" d="M32 26.500c2-.9 3.600.4 5.400 1.200 2 .9 2.300 2.700 2.600 4.600.3 1.800.8 3.400-.6 5-1.300 1.500-2.300 3-4.400 3.300-2 .3-3.800.9-5.600-.2-1.700-1-3.700-1.700-4.200-3.800-.5-1.900-1-3.600-.1-5.400.9-1.800 1.600-3.600 3.700-4.100 1.100-.3 2.100-.1 3.200-.6z"/>
    <g fill="#f0b9a8" opacity=".9"><path d="M32 33.300c1.700 0 3 1.500 3 2.800 0 1.100-.9 1.500-1.700 1.300-.9-.2-1.700-.2-2.600 0-.8.2-1.700-.2-1.700-1.300 0-1.300 1.300-2.800 3-2.800z"/><circle cx="28.600" cy="32.700" r="1"/><circle cx="30.800" cy="30.900" r="1.100"/><circle cx="33.200" cy="30.900" r="1.100"/><circle cx="35.400" cy="32.700" r="1"/></g></g>
  <g fill="#f4d591"><path d="M56 4l1 3 3 1-3 1-1 3-1-3-3-1 3-1z"/><path d="M8 5l.7 2 2 .7-2 .7L8 10.400l-.7-2-2-.7 2-.7z"/><path d="M61 25l.5 1.500 1.500.5-1.500.5-.5 1.500-.5-1.500-1.500-.5 1.500-.5z"/></g>
</svg><i class="cham"></i></span><span class="ten">Mở thư ngay</span>`;
