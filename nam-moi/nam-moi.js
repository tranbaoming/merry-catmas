// Món quà thứ hai: đóng thư Giáng sinh lần đầu thì hoa trên cây bay lên trời, xoay thành dải ngân hà rồi ghép thành số 2027.
// Một nguồn giờ duy nhất là T (giây từ lúc đóng thư), do frame() trong index.html cộng dồn qua update(dt); ẩn tab thì T đứng yên.
// Trang chính chỉ cần biết: start() khi đóng thư, update() mỗi khung hình lúc mode === 'newyear', reset() khi xem lại từ đầu.
import { yearTargets, ASPECT } from './tao-so.js?v=1';
import { createEnding } from './ket-thuc.js?v=8';
import { createCountdown } from './dem-nguoc.js?v=4';
import { VIVID as V } from '../fireworks.js?v=25';

const at = (n) => new URL(n, import.meta.url).href, c01 = (x) => Math.min(1, Math.max(0, x));
const S3 = (u) => u * u * (3 - 2 * u), S5 = (u) => u * u * u * (u * (6 * u - 15) + 10);
const span = (t, [a, b]) => c01((t - a) / (b - a));

// Mốc giờ (giây). Chỉ chuyển nhạc một lần: đóng thư thì nhạc Giáng sinh tắt nhanh, im lặng lúc bé mèo nói và hoa rời cây, rồi bài happy-new-year.mp3 vào từ đầu
// lúc hoa bắt đầu xoay (vaoNhac; bản ít chuyển động: lúc số 2027 bắt đầu ghép). Nhạc Giáng sinh đã hết từ trước thì không phát lại
const vaoNhac = (k) => (k === CALM ? k.so[0] : k.xoay[0]);
const FULL = {
  meo: 0.9, noi: 1.25, noiHet: 3.5, meoDi: 4.4, sao: [3.6, 4.5], song: [4.1, 5.9], roi: [4.4, 7.2], nganHa: [6.1, 8.4], xoay: [6.0, 12.2], vong: 4.4,
  so: [9.1, 12.6], boom: 13.2, chu: 14.0, len: [21.7, 23.3], doan: [23.3, 25.0, 27.1, 29.9, 32.5], ky: 33.9, meoCuoi: 35.4, noiCuoi: 36.1, xong: 36.6,
};
// Bản ít chuyển động: hoa đi thẳng từ cây sang số, không xoay, ít pháo hoa
const CALM = {
  meo: 0.6, noi: 0.8, noiHet: 3.1, meoDi: 4.0, sao: [3.4, 4], song: [90, 91], roi: [4, 5.6], nganHa: [90, 91], xoay: [90, 91], vong: 0,
  so: [4, 6.8], boom: 7.4, chu: 7.8, len: [10.5, 11.7], doan: [11.8, 12.8, 13.9, 15.2, 16.4], ky: 17.2, meoCuoi: 18, noiCuoi: 18.5, xong: 18.8,
};
// Pháo hoa: [giây sau boom, x, y (toạ độ màn hình −1…1), bán kính so với cạnh ngắn, số tia, màu đầu, màu sau, loại, chỗ đặt trên màn hình dọc, màu lớp giữa]
const SHOW = [
  [0, 0, 0.2, 0.62, 520, V.magenta, V.gold, 'no', 0, V.cyan],
  [0.7, -0.6, 0.5, 0.34, 300, V.emerald, V.violet, 'cau', 0, V.gold], [1.15, 0.62, 0.56, 0.32, 190, V.orange, V.ruby, 'lach', 0, V.cyan],
  [2.3, 0.5, 0.62, 0.36, 380, V.cyan, V.magenta, 'nghin'], [2.8, -0.5, 0.64, 0.36, 300, V.magenta, V.gold, 'hoa'],
  [3.9, 0.05, 0.58, 0.44, 360, V.gold, V.ruby, 'thac'],
  [4.5, -0.68, 0.4, 0.28, 240, V.violet, V.cyan, 'sac'], [4.8, 0.66, 0.32, 0.26, 150, V.lime, V.emerald, 'lach', 0, V.gold],
  [5.2, 0.68, 0.56, 0.3, 0, V.ruby, V.magenta, 'tim', [0, 0.76]],   // màn hình dọc: đặt trên cùng, giữa
  [6.3, -0.5, 0.38, 0.52, 420, V.magenta, V.gold, 'dai', [-0.35, 0.5]], [6.55, 0.5, 0.42, 0.52, 420, V.cyan, V.gold, 'dai', [0.35, 0.42]],   // chốt màn
  // Từ đây (MAIN trở đi) là pháo bắn thêm cho dày trời, máy yếu thì bỏ
  [1.6, -0.84, 0.16, 0.26, 200, V.ruby, V.gold, 'cau', [-0.62, 0.3], V.blue], [1.8, 0.84, 0.14, 0.26, 200, V.blue, V.emerald, 'cau', [0.62, 0.3], V.orange],
  [2.0, 0.02, 0.74, 0.3, 240, V.magenta, V.cyan, 'sac', [0, 0.8]],
  [3.2, -0.8, 0.46, 0.28, 220, V.cyan, V.magenta, 'sac', [-0.6, 0.62]], [3.45, 0.82, 0.5, 0.28, 180, V.lime, V.magenta, 'lach', [0.6, 0.66], V.violet],
  [4.2, 0.36, 0.74, 0.28, 210, V.violet, V.lime, 'cau', [0.5, 0.82], V.orange], [4.35, -0.34, 0.76, 0.28, 210, V.orange, V.cyan, 'cau', [-0.5, 0.84], V.magenta],
  [5.0, -0.36, 0.62, 0.34, 300, V.orange, V.lime, 'nghin', [-0.4, 0.66]], [5.5, -0.82, 0.6, 0.3, 200, V.magenta, V.gold, 'ru', [-0.6, 0.4]],
  [5.8, 0.2, 0.78, 0.26, 190, V.emerald, V.violet, 'cau', [0.3, 0.72], V.gold],
  [6.4, 0, 0.72, 0.42, 340, V.ruby, V.violet, 'sac', [0, 0.78]], [6.8, -0.86, 0.66, 0.26, 170, V.gold, V.ruby, 'lach', [-0.6, 0.78], V.cyan], [6.9, 0.86, 0.66, 0.26, 170, V.gold, V.emerald, 'lach', [0.6, 0.74], V.magenta],
];
const MAIN = 11;

export function createNewYear(root, { shared, music, fireworks, treeGeo, count, phone, calm, view, setNight, envelope, openLetter, replay, canvas, paw, reading }) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  root.innerHTML = `<div class="nm-toi"></div><div class="nm-bo"><h2></h2><div class="nm-so" role="img" aria-label="2027"></div><div class="nm-dem"></div><div class="nm-thu"><div></div></div>
    <div class="nm-duoi"><button type="button" class="nm-doc"></button><button type="button" class="nm-lai"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12a7.500 7.500 0 1 0 2.600-5.700M7.300 2.800v3.900h3.900"/></svg><span>Xem lại từ đầu</span></button></div></div>
    <div class="nm-meo" aria-hidden="true"><div class="nm-lo"><div class="nm-cat"><div class="nm-dau"><img class="nm-mat-goc" alt="" src="${at('../card/cat-head.webp')}"><span><img alt="" src="${at('../card/cat-eyes.webp')}"></span></div></div><img class="nm-chan" alt="" src="${at('../card/cat-paws.webp')}"></div></div>
    <div class="kt-be"></div><div class="nm-noi" aria-live="polite"></div>`;
  const $ = (s) => root.querySelector(s), sky = document.getElementById('nm-troi'), html = document.documentElement;
  const bo = $('.nm-bo'), h2 = $('h2'), so = $('.nm-so'), thu = $('.nm-thu'), list = $('.nm-thu > div'), meo = $('.nm-meo'), noi = $('.nm-noi'), eyes = $('.nm-dau span');
  $('.nm-doc').innerHTML = envelope;
  $('.nm-doc .ten').textContent = 'Đọc lại thư';
  $('.nm-doc').onclick = () => { if (state === 'NEWYEAR_FINISHED') openLetter(); };
  $('.nm-lai').onclick = () => { if (state === 'NEWYEAR_FINISHED') replay(); };

  let state = 'CHRISTMAS', T = 0, K = FULL, step = 0, steps = [], ps = [], data = null, seen = false, moved = -1;
  const perf = { t: 0, n: 0, lite: false };

  // ---- Chuẩn bị trước, lúc người xem còn ở màn hình hộp quà: chỗ đứng của hoa, lời chúc, ảnh mèo
  let ready = null;
  function targets() {
    if (data) return;
    data = yearTargets(count);
    treeGeo.getAttribute('aYear').array.set(data.data); treeGeo.getAttribute('aDigit').array.set(data.digit);
    treeGeo.getAttribute('aYear').needsUpdate = treeGeo.getAttribute('aDigit').needsUpdate = true;
  }
  const prepare = () => { targets(); return ready || (ready = fetch(at('./loi-chuc.json'), { cache: 'no-cache' }).then((r) => r.json()).then((d) => {
    h2.textContent = d.tieuDe;
    ps = [...d.doan, d.nguoiGui].map((t, i, a) => { const p = document.createElement('p'); p.append(...t.split(/(năm 2027)/).map((s) => { if (s !== 'năm 2027') return s; const b = document.createElement('span'); b.className = 'nm-nam'; b.textContent = s; return b; }));
      p.className = i === a.length - 1 ? 'nm-ky' : i < 2 ? 'nm-mo' : i === a.length - 2 ? 'nm-chot' : i === 2 ? 'nm-vach' : '';
      if (i === a.length - 1 && paw) p.append(paw.cloneNode(true)); return p;
    });
    list.replaceChildren(...ps);
    if (state !== 'CHRISTMAS') layout();
    return Promise.all([...root.querySelectorAll('img')].map((i) => i.decode().catch(() => {})));
  }).catch((e) => { ready = null; console.warn('Không đọc được lời chúc năm mới', e); })); };

  // ---- Bố cục: chữ và nút nằm trong trang, số 2027 nằm trong cảnh 3D. Đo chỗ trống dành cho số rồi đổi sang toạ độ của cảnh
  const Z = 2.5, big = { x: 0, y: 0, w: 1 }, end = { x: 0, y: 0, w: 1 }, h2T = { x: 0, y: 0, s: 1 };
  function world(nx, ny, z) {
    const v = view(), p = Math.atan2(v.lookY - v.y, v.z), y = v.y + (v.z - z) * Math.tan(p + Math.atan(ny * v.tan));
    return { x: nx * v.tan * v.aspect * ((y - v.y) * Math.sin(p) + (v.z - z) * Math.cos(p)), y };
  }
  function box(out, cx, cy, w) {                           // tâm và bề ngang tính bằng điểm ảnh
    const W = innerWidth, H = innerHeight, m = world(cx / W * 2 - 1, 1 - cy / H * 2, Z), e = world((cx + w / 2) / W * 2 - 1, 1 - cy / H * 2, Z);
    out.x = m.x; out.y = m.y; out.w = (e.x - m.x) * 2;
  }
  function layout() {
    const W = innerWidth, H = innerHeight;
    root.style.height = H + 'px'; h2.style.transform = '';
    const w = Math.min(W * (W < 600 ? 0.86 : 0.7), H * 0.36 * ASPECT, 900), cy = H * (W < H ? 0.42 : 0.46);
    const r = so.getBoundingClientRect(), t = h2.getBoundingClientRect();
    box(big, W / 2, cy, w); box(end, r.left + r.width / 2, r.top + r.height / 2, r.width);
    h2T.s = Math.min(1.35, W * 0.9 / Math.max(1, t.width)); h2T.x = W / 2 - (t.left + t.width / 2);
    h2T.y = Math.max(t.height * h2T.s / 2 + 12, cy - w / ASPECT / 2 - t.height * h2T.s * 0.62) - (t.top + t.height / 2);
    thu.classList.toggle('cuon', thu.scrollHeight > thu.clientHeight + 4);
    shared.uGalR.value = Math.min(8, Math.max(4.2, world(1, 0, -1.5).x * 1.08));
    moved = -1; place(); ending.place();
  }
  function place() {                                       // số và dòng chữ cùng dời lên, dùng chung một nhịp
    const k = S5(span(T, K.len)); if (k === moved) return; moved = k;
    const l = (a, b) => a + (b - a) * k;
    shared.uYearBox.value.set(l(big.x, end.x), l(big.y, end.y), Z, l(big.w, end.w));
    h2.style.transform = k === 1 ? '' : `translate(${l(h2T.x, 0).toFixed(2)}px, ${l(h2T.y, 0).toFixed(2)}px) scale(${l(h2T.s, 1).toFixed(4)})`;
  }
  let rsz = 0;
  addEventListener('resize', () => { if (state === 'CHRISTMAS') return; cancelAnimationFrame(rsz); rsz = requestAnimationFrame(() => { if (state !== 'CHRISTMAS') layout(); }); });

  // ---- Bé mèo
  const blink = () => { if (K !== CALM) for (const i of eyes.children) i.getAnimations().forEach((a) => a.cancel()), i.animate([0, 1, 2, 3, 4, 4, 3, 2, 1, 0].map((f) => ({ transform: `translateY(${-20 * f}%)`, opacity: 1, easing: 'step-end' })), { duration: 300 }); };
  const say = (t) => { if (t) noi.textContent = t; noi.classList.toggle('on', !!t); };
  const cat = (on, last) => { if (on) { meo.classList.toggle('cuoi', !!last); noi.classList.toggle('cuoi', !!last); void meo.offsetWidth; } meo.classList.toggle('on', on); };

  // ---- Cảnh cuối: chạm bầu trời, pháo nền, sao băng, đom đóm
  const ending = createEnding(root, sky, { phone, canvas, fireworks, shared, blink: () => blink(), onTouch: () => say('') });
  const dem = createCountdown(root);                       // đếm ngược tới giao thừa, nằm giữa số 2027 và lời chúc

  // ---- Nhạc: đóng thư thì nhạc Giáng sinh tắt nhanh rồi im lặng, tới vaoNhac(K) thì vào bài năm mới. Hình chạy theo đồng hồ riêng, nhạc không kéo hình. Người xem đã tắt nhạc thì để yên
  const songFrom = () => { const s = T - vaoNhac(K); return s > 1 && s < 18 ? s : 0; };   // đúng giờ thì từ giây 0; bật nhạc giữa chừng thì vào đúng chỗ đang diễn; muộn quá thì nghe từ đầu

  // ---- Pháo hoa: máy yếu thì ít tia và bỏ bớt quả phụ
  function celebrate() {
    const lite = perf.lite || html.classList.contains('yeu'), n = lite ? 0.42 : phone ? 0.62 : 1, W = innerWidth, H = innerHeight, tall = W < H;
    const list = SHOW.filter((_, i) => (K === CALM ? i < 3 : !lite || (i < MAIN && ![2, 4, 6, 7, 10].includes(i)))).map(([t, x, y, r, rays, c1, c2, kind, up, c3]) => {
      if (tall && up) [x, y] = up;
      const z = -1.5, a = world(x, y, z), top = world(0, 1, z).y, short = (tall ? world(1, 0, z).x : (top - world(0, -1, z).y) / 2);
      return { at: t, x: a.x, y: a.y, z, R: short * r * (tall ? 1.5 : 1.25), n: Math.round(rays * n), c1, c2, c3, many: true, kind, trail: lite ? 0 : phone ? 0.045 : 0.1, less: () => perf.lite };
    });
    fireworks.launch('newyear', list);
  }

  const set = (s) => { state = s; root.dataset.canh = s; };
  function build() {
    const show = (i) => () => { const p = ps[i]; if (!p) return; p.classList.add('on'); if (thu.classList.contains('cuon')) thu.scrollTo({ top: p.offsetTop + p.offsetHeight - thu.clientHeight + 14, behavior: K === CALM ? 'auto' : 'smooth' }); };
    steps = [
      [K.meo, () => cat(true)], [K.noi, () => say('Hihi~ Giờ thì nhìn lên bầu trời nhé! ✨')], [K.noi + 0.4, blink], [K.noiHet, () => { say(''); meo.classList.add('nhin'); }],
      [K.meoDi, () => cat(false)], [vaoNhac(K), () => music.startNewYear()],
      [K.roi[0], () => { set('NEWYEAR_RELEASE'); shared.uNy.value = 1; setNight(true); }],
      [K.nganHa[0], () => { set('NEWYEAR_SWIRL'); }], [Math.min(K.nganHa[0], K.roi[0] + 0.2), () => sky.classList.add('on')],
      [K.so[0], () => set('NEWYEAR_FORMING')], [K.boom, () => { set('NEWYEAR_CELEBRATION'); celebrate(); }], [K.chu, () => h2.classList.add('on')],
      [K.doan[0], () => music.duck(0.3, 3)], [K.len[0], () => $('.nm-toi').classList.add('on')], ...K.doan.map((t, i) => [t, show(i)]), [K.ky, show(5)],
      [K.meoCuoi, () => cat(true, true)], [K.noiCuoi, () => { say('Meow~ Lần này là hết thật rồi đó!'); meo.classList.add('nhun'); }], [K.noiCuoi + 0.7, blink],
      [K.xong, () => { set('NEWYEAR_FINISHED'); bo.classList.add('xong'); ending.enter(perf.lite || html.classList.contains('yeu'), K === CALM); }],
      [K.noiCuoi + 4, () => say('')], [K.noiCuoi + 4.4, () => { if (!ending.touched) say('À mà... thử chạm vào bầu trời xem! ✨'); }], [K.noiCuoi + 14.4, () => say('')],
      [K.ky + 1 + 2, () => dem.show()],                    // chữ ký hiện đủ sau 1 giây, chờ thêm 2 giây
    ].sort((a, b) => a[0] - b[0]);
  }

  // Giá trị các biến của shader là hàm của T, nên khung hình rớt hay ẩn tab cũng không lệch
  function paint() {
    const u = shared;
    if (T >= K.roi[0]) { u.uForm.value = 1 - S3(span(T, K.roi)) * 0.35 - span(T, K.roi) * 0.65; u.uNyT.value = T - K.roi[0]; }
    u.uWave.value = 1.35 - 1.8 * span(T, K.song);
    u.uGal.value = span(T, K.nganHa);
    u.uSwirl.value = K.vong * S5(span(T, K.xoay));         // tăng tốc rồi chậm lại
    u.uYear.value = span(T, K.so) * 1.0 + 0.25 * c01((T - K.so[1]) / 0.5);
    u.uSnow.value = 1 - 0.65 * span(T, [K.roi[0], K.so[0]]);
    place();
  }

  const api = {
    get state() { return state; }, get on() { return state !== 'CHRISTMAS'; }, get finished() { return state === 'NEWYEAR_FINISHED'; }, get seen() { return seen; },
    get ownsForm() { return state !== 'CHRISTMAS' && T >= K.roi[0]; }, get clean() { return state !== 'CHRISTMAS'; },   // chữ Merry Catmas đã ẩn từ lúc mèo mang thư tới thì ẩn luôn, khỏi hiện lại sau lưng mèo
    get lively() { return ending.lively; },
    get star() { return 1 + 0.5 * S3(span(T, K.sao)); }, get time() { return T; },
    prepare,
    start() {
      if (state !== 'CHRISTMAS' || seen) return false;
      seen = true; T = 0; step = 0; K = calm || reduce.matches ? CALM : FULL; perf.t = perf.n = 0; perf.lite = false;
      try { music.enterNewYear(0.8, songFrom); } catch (e) { /* không có tiếng thì hình vẫn chạy */ }
      set('NEWYEAR_INTRO'); prepare(); fireworks.stop();
      root.classList.toggle('it', K === CALM); root.classList.add('on'); html.classList.add('nm'); dem.reserve(); build(); layout();
      return true;
    },
    update(dt, music2) {
      if (state === 'CHRISTMAS') return;
      if (state === 'NEWYEAR_FINISHED') { const r = reading(); ending.pause(r); if (r) return; ending.update(dt); }   // đang đọc lại thư thì cảnh cuối đứng yên
      const last = steps.length ? steps.at(-1)[0] + 0.5 : 0;
      if (T > last && moved === 1 && step >= steps.length) return;   // đã xong hết: để nguyên cảnh cuối, không tính gì thêm
      T += dt;
      while (step < steps.length && T >= steps[step][0]) steps[step++][1]();
      paint();
      // Đo nhịp khung hình từng đợt 1,5 giây; chậm thì chỉ hạ xuống một lần, không đổi qua đổi lại
      perf.t += dt; perf.n++;
      if (perf.t > 1.5) { if (perf.t / perf.n > 0.03) perf.lite = true; perf.t = perf.n = 0; }
    },
    // Xem lại từ đầu: trả mọi thứ về như lúc chưa có màn này
    reset() {
      seen = false; if (state === 'CHRISTMAS') return;
      set('CHRISTMAS'); T = 0; step = 0; steps = []; moved = -1; cancelAnimationFrame(rsz);
      music.leaveNewYear();
      ending.exit(); dem.reset(); fireworks.stop(true); setNight(false);
      const u = shared; u.uNy.value = u.uNyT.value = u.uGal.value = u.uSwirl.value = u.uYear.value = 0; u.uWave.value = 9; u.uSnow.value = 1;
      root.classList.remove('on', 'it'); html.classList.remove('nm'); sky.classList.remove('on'); $('.nm-toi').classList.remove('on'); bo.classList.remove('xong');
      h2.classList.remove('on'); h2.style.transform = ''; ps.forEach((p) => p.classList.remove('on')); thu.scrollTop = 0;
      say(''); noi.textContent = ''; meo.classList.remove('on', 'cuoi', 'nhin', 'nhun'); noi.classList.remove('cuoi');
    },
  };
  return api;
}
