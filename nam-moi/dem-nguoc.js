// Đếm ngược tới giao thừa 2027 (giờ Việt Nam), nằm giữa số 2027 và lời chúc.
// nam-moi.js gọi reserve() lúc bắt đầu màn để chừa sẵn chỗ, show() sau khi chữ ký đã hiện đủ, reset() khi xem lại từ đầu.
// Hiện lên chỉ đổi opacity và visibility nên không phần nào xê dịch. Mỗi giây tính lại từ Date.now(), ẩn tab thì nghỉ.
const TARGET = new Date('2027-01-01T00:00:00+07:00').getTime();
const UNITS = [['ngày', 864e5, 1e9], ['giờ', 36e5, 24], ['phút', 6e4, 60], ['giây', 1e3, 60]];

export function createCountdown(root) {
  const el = root.querySelector('.nm-dem');
  el.innerHTML = `<div class="nm-dem-so" role="timer" aria-live="off"><em>Còn lại</em><div>${UNITS.map(([u]) => `<span><b>00</b><i>${u}</i></span>`).join('')}</div></div><strong>Chúc mừng năm mới 2027!</strong>`;
  const nums = [...el.querySelectorAll('b')];
  let on = false, timer = 0;

  function tick() {
    clearTimeout(timer);
    const left = Math.max(0, TARGET - Date.now());
    el.classList.toggle('het', !left); if (!left) return;  // giao thừa ngay lúc đang xem: dừng đếm, hiện câu chúc vào đúng chỗ đó
    UNITS.forEach(([, ms, mod], i) => { const s = String(Math.floor(left / ms) % mod).padStart(2, '0'); if (nums[i].textContent !== s) nums[i].textContent = s; });
    timer = setTimeout(tick, left % 1000 + 5);              // đúng lúc sang giây kế tiếp
  }
  const wake = () => { if (document.hidden) clearTimeout(timer); else tick(); };

  return {
    reserve() { root.classList.toggle('co-dem', TARGET > Date.now()); },   // đã qua giao thừa thì không đếm, cũng không chừa chỗ
    show() {
      if (on || !root.classList.contains('co-dem')) return;
      on = true; tick(); el.classList.add('on'); document.addEventListener('visibilitychange', wake);
    },
    reset() {
      clearTimeout(timer); document.removeEventListener('visibilitychange', wake);
      on = false; el.classList.remove('on', 'het'); root.classList.remove('co-dem');
    },
  };
}
