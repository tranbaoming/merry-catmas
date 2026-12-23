// Màn hình mở quà: chạm vào hộp để bắt đầu nhạc và mở màn. Chế độ quay, bản mini và các tham số kiểm tra thì bỏ qua.
import { music } from '../nhac/music.js?v=1';
const q = new URLSearchParams(location.search);
export const giftWanted = !q.has('record') && !q.has('mini') && !window.__TAURI_INTERNALS__ && !['nophoto', 'sky', 'face', 'noqua'].some((k) => q.has(k));
export const calm = q.has('nhe');                        // luôn chạy đủ chuyển động; ?nhe: bản ít chuyển động
document.documentElement.classList.toggle('it-dong', calm);
const WAIT = 12000;                                        // máy chậm chưa tạo xong nhạc: đợi tối đa chừng này rồi mở, nhạc vào sau
const at = (n) => new URL(n, import.meta.url).href, rnd = (a, b) => a + Math.random() * (b - a);

// Tải trước khi dựng cảnh 3D để chạy song song
if (giftWanted) { document.documentElement.classList.add('co-qua'); music.prepare().catch(() => {}); }

export function createGift(root, { onOpen }) {
  const gift = { waiting: giftWanted };
  if (!giftWanted) { root.remove(); return gift; }
  root.innerHTML = `<p class="loi">A little gift for you...</p>
    <button class="mo" type="button" aria-label="Chạm để mở món quà"><span class="noi"><span class="qua-hop"><span class="bong"></span>
      <img alt="" src="${at('hop.svg')}"><span class="sang"></span><img class="nap" alt="" src="${at('nap.svg')}">
      <span class="meo-cua"><img class="meo" alt="" src="${at('../card/christmas-cat.webp')}"></span><img class="no" alt="" src="${at('no.svg')}"></span></span></button>
    <div class="chu"><p class="huong" aria-live="polite">Chạm để mở món quà</p></div>`;
  const box = root.querySelector('.qua-hop'), big = root.querySelector('.mo'), hint = root.querySelector('.huong');
  root.classList.toggle('calm', calm);
  if (!calm) {
    for (let i = 0; i < 11; i++) box.insertAdjacentHTML('beforeend', `<i class="bui" style="left:${rnd(-14, 112)}%;top:${rnd(-22, 92)}%;--t:${rnd(3, 6)}s;--d:${-rnd(0, 6)}s;--d2:${rnd(0.5, 1.2)}s;--x:${rnd(-26, 26)}px"></i>`);
    for (let i = 0; i < 16; i++) {                         // hoa lấy từ bộ hoa của cây: 4 cột, chỉ dùng 6 ô màu sáng
      const c = [0, 1, 2, 3, 4, 5][i % 6], a = rnd(-160, -20) * Math.PI / 180, r = rnd(26, 60);
      box.insertAdjacentHTML('beforeend', `<i class="canh" style="--bx:${(c % 4) * 100 / 3}%;--by:${(c >> 2) * 50}%;--x:${Math.cos(a) * r}vmin;--y:${Math.sin(a) * r}vmin;--r:${rnd(-200, 200)}deg;--s:${rnd(0.7, 1.5)};--d:${1 + i * 0.05}s"></i>`);
    }
  }
  Promise.race([
    Promise.all([document.fonts.load('400 40px "Great Vibes"', 'A'), document.fonts.load('400 18px "Lora"', 'Chạm để mở'), ...[...root.querySelectorAll('img')].map((i) => i.decode())]).catch(() => {}),
    new Promise((r) => setTimeout(r, 2500)),
  ]).then(() => root.classList.add('san'));
  let step = 0;                                            // 0 chờ chạm, 1 đang đợi nhạc, 2 đã mở
  function go() {
    if (step === 2) return;
    step = 2; gift.waiting = false;
    root.classList.remove('cho'); root.classList.add('mo-ra');
    document.documentElement.classList.remove('co-qua');
    onOpen();
    setTimeout(() => root.remove(), 2950);
  }
  big.onclick = async () => {
    if (step) return;
    step = 1;
    music.initialize();                                    // phải nằm ngay trong cú chạm thì trình duyệt mới cho phát
    const started = music.play();
    if (!music.ready) {
      root.classList.add('cho'); hint.textContent = 'Đợi chút nhé, chuông đang ngân tới…';
      await Promise.race([started, new Promise((r) => setTimeout(r, WAIT))]);
    }
    // Loa cần một chút để khởi động: chờ tiếng chuông thật sự vang rồi mới nhún hộp, quá 0,6 giây thì thôi
    for (const t0 = performance.now(); music.ready && step === 1 && !(music.running && music.getCurrentTime() > 0) && performance.now() - t0 < 600;) await new Promise((r) => setTimeout(r, 10));
    go();
  };
  root.addEventListener('keydown', (e) => e.stopPropagation());   // phím cách / Enter để mở quà, không điều khiển cây
  return gift;
}

// Sao lấp lánh quanh cây đúng lúc chùm nốt cuối ngân lên (giây 17,3)
const LAST = Array.from({ length: 8 }, (_, i) => 17.3 + i * 0.068 * 2.2);
let prev = 0;
export function sparkle(show) {
  if (calm || !music.running) return;
  const t = music.getCurrentTime();
  if (show && t > prev && t - prev < 0.5) for (const [i, s] of LAST.entries()) if (prev < s && t >= s) {
    const d = document.createElement('i'), h = i / 7; d.className = 'saonhac';
    d.style.left = 50 + (i % 2 ? 1 : -1) * (3 + (1 - h) * 14) * Math.min(1, innerHeight / innerWidth * 1.4) + '%'; d.style.top = 68 - h * 50 + '%';
    d.onanimationend = () => d.remove(); document.body.append(d);
  }
  prev = t;
}
