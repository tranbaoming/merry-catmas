// Màn hình mở quà: chạm vào hộp để bắt đầu nhạc và mở màn. Chế độ quay, bản mini và các tham số kiểm tra thì bỏ qua.
import { music } from '../nhac/music.js?v=6';
const q = new URLSearchParams(location.search);
export const giftWanted = !q.has('record') && !q.has('mini') && !window.__TAURI_INTERNALS__ && !['nophoto', 'sky', 'face', 'noqua'].some((k) => q.has(k));
export const calm = q.has('nhe');                        // luôn chạy đủ chuyển động; ?nhe: bản ít chuyển động
document.documentElement.classList.toggle('it-dong', calm);
const WAIT = 12000;                                        // máy chậm chưa tạo xong nhạc: đợi tối đa chừng này rồi mở, nhạc vào sau
const at = (n) => new URL(n, import.meta.url).href, rnd = (a, b) => a + Math.random() * (b - a);

// Tải trước khi dựng cảnh 3D để chạy song song
if (giftWanted) { document.documentElement.classList.add('co-qua'); music.prepare().catch(() => {}); }

export function createGift(root, { onOpen }) {
  let run = 0;                                             // số thứ tự lượt mở, để lượt cũ không chen vào lượt mới
  const gift = { waiting: giftWanted, replay: () => {} };
  if (!giftWanted) { root.remove(); return gift; }
  const hide = () => { root.replaceChildren(); root.className = 'xong'; };
  root.addEventListener('animationend', (e) => { if (e.target === root && e.animationName === 'q-tan') hide(); });
  root.addEventListener('keydown', (e) => e.stopPropagation());   // phím cách / Enter để mở quà, không điều khiển cây
  // Dựng lại toàn bộ hộp quà, dùng cho lần đầu và mỗi lần xem lại
  function build() {
    root.className = '';
    root.innerHTML = `<p class="loi">A little gift for you...</p>
      <button class="mo" type="button" aria-label="Chạm để mở món quà"><span class="noi"><span class="qua-hop"><span class="bong"></span>
        <img alt="" src="${at('hop.svg')}"><span class="sang"></span><img class="nap" alt="" src="${at('nap.svg')}">
        <span class="meo-cua"><img class="meo" alt="" src="${at('../card/christmas-cat.webp')}"></span><img class="no" alt="" src="${at('no.svg')}"></span></span></button>
      <div class="chu"><p class="huong" aria-live="polite">Chạm để mở món quà</p>
        <p class="am-thanh"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="loa" d="M4 9.500h3.200L12 5.500v13l-4.800-4H4z"/><path class="song" d="M15 9.300a4 4 0 0 1 0 5.400"/><path class="song" d="M17.700 6.700a7.600 7.600 0 0 1 0 10.600"/></svg>Meow~ Nhớ bật âm thanh trước khi mở quà nha!</p>
        <p class="nhan-gui">Nhớ xem đến cuối nha, <span>Minh còn có thứ này cho cậu nữa đó!<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 15c4.600 0 8.500 4.300 8.500 8.200 0 3-2.300 4.300-4.600 3.900-1.500-.3-2.600-.7-3.900-.7s-2.400.4-3.900.7c-2.300.4-4.600-.9-4.600-3.900C7.500 19.300 11.400 15 16 15z"/><ellipse cx="5.500" cy="14.500" rx="3" ry="4" transform="rotate(-24 5.500 14.500)"/><ellipse cx="12" cy="7.800" rx="3.100" ry="4.500" transform="rotate(-7 12 7.800)"/><ellipse cx="20" cy="7.800" rx="3.100" ry="4.500" transform="rotate(7 20 7.800)"/><ellipse cx="26.500" cy="14.500" rx="3" ry="4" transform="rotate(24 26.500 14.500)"/></svg></span></p></div>`;
    const box = root.querySelector('.qua-hop');
    root.classList.toggle('calm', calm);
    if (!calm) {
      for (let i = 0; i < 11; i++) box.insertAdjacentHTML('beforeend', `<i class="bui" style="left:${rnd(-14, 112)}%;top:${rnd(-22, 92)}%;--t:${rnd(3, 6)}s;--d:${-rnd(0, 6)}s;--d2:${rnd(0.5, 1.2)}s;--x:${rnd(-26, 26)}px"></i>`);
      for (let i = 0; i < 16; i++) {                         // hoa lấy từ bộ hoa của cây: 4 cột, chỉ dùng 6 ô màu sáng
        const c = [0, 1, 2, 3, 4, 5][i % 6], a = rnd(-160, -20) * Math.PI / 180, r = rnd(26, 60);
        box.insertAdjacentHTML('beforeend', `<i class="canh" style="--bx:${(c % 4) * 100 / 3}%;--by:${(c >> 2) * 50}%;--x:${Math.cos(a) * r}vmin;--y:${Math.sin(a) * r}vmin;--r:${rnd(-200, 200)}deg;--s:${rnd(0.7, 1.5)};--d:${1 + i * 0.05}s"></i>`);
      }
    }
  }
  build();
  const big = root.querySelector('.mo'), hint = root.querySelector('.huong');
  Promise.race([
    Promise.all([document.fonts.load('400 40px "Great Vibes"', 'A'), document.fonts.load('400 18px "Lora"', 'Chạm để mở'), document.fonts.load('italic 400 16px "Lora"', 'Nhớ xem đến'), ...[...root.querySelectorAll('img')].map((i) => i.decode())]).catch(() => {}),
    new Promise((r) => setTimeout(r, 2500)),
  ]).then(() => root.classList.add('san'));
  let step = 0;                                            // 0 chờ chạm, 1 đang đợi nhạc, 2 đã mở
  function go() {
    if (step === 2) return;
    step = 2;
    begin();
  }
  function begin() {
    gift.waiting = false;
    root.classList.remove('cho'); root.classList.add('mo-ra');
    document.documentElement.classList.remove('co-qua');
    onOpen();
  }
  // Loa cần một chút để khởi động: chờ tiếng chuông thật sự vang rồi mới nhún hộp, quá 0,6 giây thì thôi
  async function ring(ok) {
    for (const t0 = performance.now(); music.ready && ok() && !(music.running && music.getCurrentTime() > 0) && performance.now() - t0 < 600;) await new Promise((r) => setTimeout(r, 10));
  }
  big.onclick = async () => {
    if (step) return;
    step = 1;
    try {
      music.initialize();                                  // phải nằm ngay trong cú chạm thì trình duyệt mới cho phát
      const started = music.play().catch(() => false);
      if (!music.ready) {
        root.classList.add('cho'); hint.textContent = 'Đợi chút nhé, chuông đang ngân tới…';
        await Promise.race([started, new Promise((r) => setTimeout(r, WAIT))]);
      }
      await ring(() => step === 1);
    } catch (e) { console.warn('Mở quà không có nhạc', e); }   // máy không phát được nhạc: vẫn mở quà, hành trình tự đếm giờ
    go();
  };
  // Xem lại từ đầu: hộp quà hiện ra và tự mở luôn. Nhạc chơi lại từ đầu, trừ khi người xem đang tự dừng nhạc
  gift.replay = async () => {
    const mine = ++run;
    if (music.state !== 'paused') try { music.replay().catch(() => {}); if (music.ready) await ring(() => mine === run); } catch (e) {}
    if (mine !== run) return;
    build(); root.classList.add('san'); void root.offsetWidth; begin();
  };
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
