// Thiệp Giáng sinh: đổ nội dung, mở/đóng, và cử động của bé mèo (chớp mắt, giật tai, nhún).
// Mèo cắt từ ảnh gốc christmas-cat.webp: cat-head (đầu + mũ), cat-paws (bàn chân), cat-eyes / cat-ear (các khung hình).
const SRC = (n) => new URL(n, import.meta.url).href;
const W = 700, H = 465;
const EAR = { x: 1, y: 84, w: 170, h: 226, deg: [-6, -5, -4, -3, -2, -1, 1, 2] };    // các khung xếp ngang
const EYES = { x: 148, y: 234, w: 237, h: 127, n: 5 };                              // các khung xếp dọc, khung cuối là nhắm hẳn
const PAW = '<svg class="CLS" viewBox="0 0 32 32" aria-hidden="true"><path d="M16 15c4.600 0 8.500 4.300 8.500 8.200 0 3-2.300 4.300-4.600 3.900-1.500-.3-2.600-.7-3.900-.7s-2.400.4-3.900.7c-2.300.4-4.600-.9-4.600-3.900C7.500 19.300 11.400 15 16 15z"/><ellipse cx="5.500" cy="14.500" rx="3" ry="4" transform="rotate(-24 5.500 14.500)"/><ellipse cx="12" cy="7.800" rx="3.100" ry="4.500" transform="rotate(-7 12 7.800)"/><ellipse cx="20" cy="7.800" rx="3.100" ry="4.500" transform="rotate(7 20 7.800)"/><ellipse cx="26.500" cy="14.500" rx="3" ry="4" transform="rotate(24 26.500 14.500)"/></svg>';
const rnd = (a, b) => a + Math.random() * (b - a);
// Luôn chạy đủ chuyển động trên mọi máy, kể cả máy đang tắt hiệu ứng; thêm ?nhe vào link để xem bản ít chuyển động
const calm = { matches: new URLSearchParams(location.search).has('nhe') };

const load = (n) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = SRC(n); });

// hint(): sau thư còn điều bất ngờ không; còn thì thư vừa hiện đủ chữ là bé mèo nhắc bấm dấu ×
export function createCard(root, { onClosed, hint } = {}) {
  root.innerHTML = `<div class="mo"></div><div class="nen"></div><div class="stage"><div class="float"><div class="card" role="dialog" aria-modal="true" aria-label="Thiệp Giáng sinh">
    <div class="paper" tabindex="-1">
      <div class="deco tl"><img alt="" src="${SRC('branch.svg')}"><i style="left:72%;top:33%"></i><i style="left:31%;top:62%;scale:.8"></i><i style="left:58%;top:50%;scale:.6"></i></div>
      <div class="deco br"><img alt="" src="${SRC('branch.svg')}"><i style="right:72%;bottom:33%"></i><i style="right:31%;bottom:62%;scale:.8"></i><i style="right:46%;bottom:58%;scale:.6"></i></div>
      <h2></h2><div class="rule"><img alt="" src="${SRC('tree.svg')}"></div><img class="photo" alt="" hidden><div class="msg"></div>
      <div class="from"><span></span>${PAW.replace('CLS', 'paw')}<i class="lap" style="--i:0;left:6%;top:-8%"></i><i class="lap" style="--i:1;right:16%;top:-16%;scale:.8"></i><i class="lap" style="--i:2;right:-6%;top:-2%"></i><i class="lap" style="--i:3;right:4%;bottom:-14%;scale:.7"></i></div>
      <button class="x" type="button" aria-label="Đóng thiệp" title="Đóng"><svg viewBox="0 0 20 20"><path d="M3 3l14 14M17 3L3 17"/></svg></button>
    </div>
    <button class="cat" type="button" aria-label="Bé mèo đội mũ Noel"><span class="sh l"></span><span class="sh r"></span><span class="peek"><span class="clip"><span class="lift"><span class="breath"><span class="head"><canvas></canvas></span></span></span></span><img class="paws" alt="" src="${SRC('cat-paws.webp')}"></span></button>
  </div></div></div><div class="noi" aria-hidden="true">Meow! Có thư cho cậu nè!</div>
  <div class="nhac-noi"><b>Meow~ Vẫn còn một điều nữa đó!</b> <span>Đọc xong thì bấm dấu <i>×</i> trên thư nhé!</span></div>`;
  const $ = (s) => root.querySelector(s);
  root.classList.toggle('calm', calm.matches);
  const stage = $('.stage'), cat = $('.cat'), cv = $('.cat canvas'), card = $('.card'), float = $('.float'), noi = $('.noi'), nen = $('.nen'), mo = $('.mo'), tip = $('.nhac-noi');
  // Thiệp nằm chờ dưới màn hình thì không nhận phím Tab. Không dùng inert vì bật tắt nó bắt trình duyệt tính lại kiểu của cả thiệp, khựng đúng lúc mèo ló lên
  const reach = (on) => { for (const b of [cat, $('.x')]) b.tabIndex = on ? 0 : -1; card.setAttribute('aria-hidden', on ? 'false' : 'true'); };
  reach(false);
  root.querySelectorAll('.deco i').forEach((s) => { s.style.setProperty('--t', rnd(3, 6) + 's'); });

  // ---- vẽ đầu mèo: ghép ở cỡ gốc rồi thu về đúng cỡ hiển thị, chỉ vẽ lại khi khung hình đổi
  const full = document.createElement('canvas'); full.width = W; full.height = H;
  const fx = full.getContext('2d'), cx = cv.getContext('2d');
  let art = null, eye = 0, ear = 0, drawn = '', catPx = 0;   // catPx: bề ngang mèo tính bằng điểm ảnh thật, đo trong fit() để lúc vẽ khỏi phải hỏi lại bố cục
  const part = (img, r, sx, sy) => { fx.clearRect(r.x, r.y, r.w, r.h); fx.drawImage(img, sx, sy, r.w, r.h, r.x, r.y, r.w, r.h); };
  function draw() {
    if (!art) return;
    const w = Math.min(W, catPx) || W;
    const key = [w, eye, ear].join();
    if (key === drawn) return;
    drawn = key;
    fx.clearRect(0, 0, W, H); fx.drawImage(art.head, 0, 0);
    if (ear) part(art.ear, EAR, EAR.deg.indexOf(ear) * EAR.w, 0);
    if (eye) {                                             // khung mắt nằm trọn trong mặt nên đè thẳng lên được
      fx.drawImage(art.eyes, 0, (eye - 1) * EYES.h, EYES.w, EYES.h, EYES.x, EYES.y, EYES.w, EYES.h);
    }
    const h = Math.round(w * H / W);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } else cx.clearRect(0, 0, w, h);
    cx.imageSmoothingQuality = 'high'; cx.drawImage(full, 0, 0, w, h);
  }

  // ---- hẹn giờ: gom một chỗ để đóng thiệp là dọn sạch
  const timers = new Set(); let raf = 0, live = false; const run = {};
  const later = (f, ms) => { const id = setTimeout(() => { timers.delete(id); f(); }, ms); timers.add(id); };
  function stop() { timers.forEach(clearTimeout); timers.clear(); cancelAnimationFrame(raf); raf = 0; delete run.eye; delete run.ear; eye = ear = 0; draw(); }
  function tick(now) {
    raf = 0;
    if (run.eye) {
      const t = now - run.eye.t0;                          // nhắm 100ms, giữ 50ms, mở 130ms
      const k = t < 100 ? t / 100 : t < 150 ? 1 : 1 - (t - 150) / 130;
      eye = Math.max(0, Math.min(EYES.n, Math.round(k * EYES.n)));
      if (t >= 280) { eye = 0; const f = run.eye.done; delete run.eye; if (f) f(); }
    }
    if (run.ear) {
      const t = (now - run.ear) / 430, K = [0, -6, 2, -1, 0];
      if (t >= 1) { ear = 0; delete run.ear; }
      else { const i = Math.floor(t * 4), u = t * 4 - i, s = u * u * (3 - 2 * u); ear = Math.round(K[i] + (K[i + 1] - K[i]) * s) || 0; }
    }
    draw();
    if (run.eye || run.ear) raf = requestAnimationFrame(tick);
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };
  const can = () => live && art && !document.hidden && !calm.matches;
  function blink(twice) { if (!can() || run.eye) return; run.eye = { t0: performance.now(), done: twice ? () => later(() => blink(), rnd(150, 250)) : null }; kick(); }
  function twitch() { if (!can() || run.ear) return; run.ear = performance.now(); kick(); }
  const loopEye = () => later(() => { blink(Math.random() < 0.15); loopEye(); }, rnd(3000, 7000));
  const loopEar = () => later(() => { twitch(); loopEar(); }, rnd(4000, 10000));
  const idle = () => { if (!calm.matches) { loopEye(); loopEar(); } };

  cat.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { blink(); twitch(); } });
  cat.addEventListener('animationend', (e) => { if (e.animationName === 'w-hop') cat.classList.remove('hop'); });
  cat.onclick = () => {
    if (!can()) return;
    cat.classList.remove('hop'); void cat.offsetWidth; cat.classList.add('hop');
    if (root.querySelectorAll('.print').length > 5) return;
    for (let i = 0, n = Math.random() < 0.5 ? 2 : 3; i < n; i++) {
      cat.insertAdjacentHTML('beforeend', PAW.replace('CLS', 'print'));
      const p = cat.lastElementChild;
      p.style.cssText = `left:${22 + i * 22 + rnd(-5, 5)}%;--x:${rnd(-14, 14)}px;--r:${rnd(-30, 30)}deg;animation-delay:${i * 60}ms`;
      p.addEventListener('animationend', () => p.remove());
    }
  };

  // ---- Đo bố cục một lần rồi nhớ lại. Màn hình thấp: thu cả khối thiệp + mèo cho vừa; vẫn không vừa thì cuộn được
  const box = { w: 0, h: 0, y0: 0, cat: 0, rot: 0, small: false, lift: 0 };
  function fit() {
    if (!['show', 'am', 'san'].some((c) => root.classList.contains(c))) return;
    box.w = innerWidth; box.h = innerHeight; box.small = box.w <= 600;
    root.style.height = box.h + 'px';                      // khoá chiều cao: thanh địa chỉ của điện thoại ẩn hiện cũng không làm thiệp xê dịch
    stage.style.zoom = 1;
    const cs = getComputedStyle(root), k = Math.max(0.62, Math.min(1, box.h / stage.offsetHeight));
    stage.style.zoom = k; stage.style.setProperty('--k', k);
    box.cat = cat.offsetWidth; box.rot = parseFloat(cs.getPropertyValue('--rot')) || 0;
    box.y0 = (box.h - float.getBoundingClientRect().top) / k;   // đẩy xuống chừng này thì mép giấy trùng mép dưới màn hình
    box.half = card.offsetHeight / 2;
    box.lift = Math.max(10, box.cat * 0.11) + (parseFloat(cs.paddingBottom) || 0) / k;   // lúc ló đầu, mép giấy nhô lên một chút cho thấy hai bàn chân
    catPx = Math.round(box.cat * k * Math.min(devicePixelRatio || 1, 3)); draw();
    // Bóng thoại đứng riêng, đo theo chỗ mèo ló đầu nên không bị kéo theo thiệp
    noi.style.bottom = (box.lift + box.cat * (box.small ? 0.6 : 0.42)) * k + (box.small ? 14 : 0) + 'px';
    noi.style.left = box.small ? '50%' : `calc(50% + ${box.cat * k * 0.34}px)`;
    if (root.classList.contains('nhac')) place();
  }
  // Lời nhắc: đủ chỗ thì bên phải mèo, không thì trên đầu mèo; màn hình thấp thì dùng cỡ gọn, chật nữa thì nép vào bên hông còn rộng hơn
  function place() {
    const c = cat.getBoundingClientRect(), p = $('.paper').getBoundingClientRect(), y = root.scrollTop, right = innerWidth - c.right - 20, left = c.left - 9;
    const min = 5 + (parseFloat(getComputedStyle(tip).scrollMarginTop) || 0), hat = c.top + y + c.height * 0.06;   // scroll-margin-top chỉ để đọc phần tai thỏ · đỉnh mũ thấp hơn mép ảnh 6%
    let w, h, side = '', x, top;
    for (const gon of ['', ' gon']) {
      tip.className = 'nhac-noi' + gon; tip.style.width = ''; w = tip.offsetWidth; h = tip.offsetHeight;
      if (w <= right && h <= p.top + y - 4 - min) side = 'phai'; else if (hat - 8 - h >= min) side = 'tren';
      if (side) break;
    }
    if (!side) { side = left > right ? 'trai' : 'phai'; tip.classList.add('hep'); tip.style.width = (w = Math.min(w, Math.max(left, right))) + 'px'; h = tip.offsetHeight; }
    if (side === 'tren') { x = Math.max(10, Math.min(innerWidth - w - 10, c.left + c.width * 0.42 - w / 2)); top = hat - 8 - h; }
    else { x = side === 'trai' ? c.left - 4 - w : c.right + 12; top = Math.min(p.top - 6 - h, c.top + c.height * 0.5 - h / 2) + y; }
    tip.className += ' ' + side;
    tip.style.left = x + 'px'; tip.style.top = Math.max(min, top) + 'px'; tip.style.setProperty('--duoi', c.left + c.width * 0.42 - x + 'px');
    tip.style.setProperty('--ngang', Math.max(12, Math.min(h - 24, c.top + y + c.height * 0.62 - Math.max(min, top))) + 'px');   // đuôi ở hai bên: ngang tầm mặt mèo
  }
  function remind() {
    if (!hint || !hint() || root.classList.contains('nhac')) return;
    later(() => blink(), 700); later(() => { place(); root.classList.add('nhac'); }, 1500);
  }
  addEventListener('resize', () => {
    if (live && innerWidth === box.w && Math.abs(innerHeight - box.h) < 160 && matchMedia('(pointer: coarse)').matches) return;   // chỉ là thanh địa chỉ
    fit(); if (main && root.classList.contains('san')) main.effect.setKeyframes(path(SCRIPT[main.how]));
  });

  // ---- Kịch bản mèo mang thư (giây, tính từ lúc mèo bắt đầu ló lên). Số trong ngoặc là giây của bản nhạc
  // peek: ló lên · hold: đứng nói · dip: nhún lấy đà · pull: kéo thiệp · các mục chữ là [bắt đầu, dài]
  const SCRIPT = {
    mang: { peek: 0.7, hold: 0.5, dip: 0.25, pull: 1.6, noi: [0.4, 1.3], x: [2.1, 0.6], h2: [2.1, 0.6], rule: [2.3, 0.55], p: [[2.6, 0.55], [3.05, 0.7], [3.6, 0.8]], sign: [4.4, 1.4], paw: [5.6, 0.6], lap: 5 },   // (13,8 · 14,5 · 15,0 · 15,25 → 16,85)
    som: { peek: 0.36, hold: 0.04, dip: 0.15, pull: 1.25, x: [0.95, 0.4], h2: [0.9, 0.45], rule: [1.05, 0.4], p: [[1.25, 0.45], [1.42, 0.45], [1.6, 0.45]], sign: [1.95, 0.8], paw: [2.6, 0.4], lap: 2.3 },
  };
  const S3 = (u) => u * u * (3 - 2 * u), S5 = (u) => u * u * u * (u * (6 * u - 15) + 10), c01 = (u) => Math.max(0, Math.min(1, u));
  const pull = (u) => (S3(u) + S5(u)) / 2;                 // 15% → 4, 35% → 26, 55% → 58, 75% → 87, 90% → 98: vận tốc liên tục, đầu và cuối đều bằng 0
  // Cả quãng đường là một hàm theo thời gian, lấy mẫu dày thành các khung hình chính để trình duyệt tự chạy ngoài luồng chính
  function path(c) {
    const a = c.peek, b = a + c.hold, d = b + c.dip, e = d + c.pull, end = e + 0.2, n = Math.round(end * 50), out = [];
    const r0 = box.small ? -1 : -2, s0 = box.small ? 0.985 : 0.97, over = document.documentElement.classList.contains('yeu') ? 0 : 2.5;
    const peekY = box.y0 - box.lift, from = box.cat * 0.7 + box.lift;
    for (let i = 0; i <= n; i++) {
      const t = end * i / n, u = c01((t - d) / c.pull), g = pull(u);
      let y = (peekY + from * (1 - S3(c01(t / a))) + 5 * S3(c01((t - b) / c.dip))) * (1 - g);
      y -= over * Math.sin(Math.PI * c01((t - e + 0.2) / 0.4)) ** 2;   // tới nơi vượt lên 2,5px rồi trở về, đúng một nhịp
      const s = s0 + (1 - s0) * g;
      y -= box.half * (1 - s);                             // thu nhỏ quanh tâm làm mép giấy tụt xuống, bù lại
      out.push({ transform: `translate3d(0, ${y.toFixed(3)}px, 0) rotate(${(r0 + (box.rot - r0) * g).toFixed(4)}deg) scale(${s.toFixed(5)})` });
    }
    return out;
  }
  let main = null, anims = [], armed = false;
  function clear() { anims.forEach((a) => a.cancel()); anims = []; main = null; armed = false; }
  function build(how) {
    clear();
    const c = SCRIPT[how], add = (el, kf, [at, len], easing = 'ease-out', more) => { if (!el) return; const a = el.animate(kf, { delay: at * 1000, duration: len * 1000, easing, fill: 'both', ...more }); a.pause(); anims.push(a); return a; };
    const total = c.peek + c.hold + c.dip + c.pull + 0.2, up = [{ opacity: 0, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }], fade = [{ opacity: 0 }, { opacity: 1 }];
    main = add(card, path(c), [0, total], 'linear'); main.how = how;
    if (c.noi) add(noi, [{ opacity: 0, transform: 'translateY(4px) scale(.96)', easing: 'ease-out' }, { opacity: 1, transform: 'none', offset: 0.192 }, { opacity: 1, transform: 'none', offset: 0.769, easing: 'ease-in' }, { opacity: 0, transform: 'translateY(-4px) scale(.98)' }], c.noi, 'linear');
    add($('h2'), up, c.h2); add($('.x'), fade, c.x); add($('.rule'), fade, c.rule); add($('.photo'), fade, c.rule);
    const ps = [...root.querySelectorAll('.msg p')], first = c.p[0][0], last = c.p[2][0];
    ps.forEach((el, i) => add(el, up, ps.length === 3 ? c.p[i] : [first + (last - first) * i / Math.max(1, ps.length - 1), 0.55]));
    add($('.from span'), [{ clipPath: 'inset(-20% 100% -20% 0)' }, { clipPath: 'inset(-20% -5% -20% 0)' }], c.sign, 'cubic-bezier(.4, .1, .5, 1)');
    root.querySelectorAll('.lap').forEach((el, i) => add(el, [{ opacity: 0, transform: 'scale(.3)' }, { opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.3)' }], [c.lap + i * 0.1, 0.9], 'ease-in-out'));
    add(float, [{ transform: 'none' }, { transform: 'translateY(-1.25px)' }, { transform: 'none' }], [total, 8], 'ease-in-out', { iterations: Infinity, fill: 'none' });   // lơ lửng rất nhẹ, bắt đầu từ đúng chỗ thiệp dừng
    main.onfinish = arrived;
    add($('.from svg'), [{ opacity: 0, transform: 'rotate(16deg) scale(.4)' }, { opacity: 0.85, transform: 'rotate(16deg)' }], c.paw).onfinish = settled;
  }
  // Nền tối dần: luôn đi tiếp từ độ tối đang có, nên bấm lúc nào cũng không bị nháy
  let dimA = null, blurA = null;
  function dim(stops, ms) {
    const go = (el, old, kf) => { const from = getComputedStyle(el).opacity, a = el.animate([{ opacity: from }, ...kf], { duration: ms, fill: 'forwards' }); if (old) old.cancel(); return a; };
    dimA = go(nen, dimA, stops); return stops.at(-1).opacity;
  }
  const blur = (on, ms, delay = 0) => { const from = getComputedStyle(mo).opacity, a = mo.animate([{ opacity: from }, { opacity: on }], { duration: ms, delay, fill: 'both', easing: 'ease-in-out' }); if (blurA) blurA.cancel(); blurA = a; };
  const DARK = 0.3;

  document.addEventListener('visibilitychange', () => {
    root.classList.toggle('paused', document.hidden);
    if (!live) return;
    [...anims, dimA, blurA].forEach((a) => { if (a && a.playState !== 'finished') document.hidden ? a.pause() : a.play(); });
    stop(); if (!document.hidden) { later(idle, root.classList.contains('san') ? 3000 : 0); if (root.classList.contains('yen')) remind(); }
  });

  let pre = null, leaving = null;
  // Thiệp đã dừng: cho cuộn nếu màn hình thấp. Chữ hiện đủ: trả lại bộ nhớ đồ hoạ, đưa con trỏ đọc vào thiệp
  const arrived = () => { if (live) root.classList.remove('den'); };
  function settled() { if (!live) return; clear(); root.classList.remove('san', 'den'); root.classList.add('yen'); $('.paper').focus({ preventScroll: true }); remind(); }
  card.addEventListener('animationend', (e) => { if (e.target === card && ['w-in', 'w-fade'].includes(e.animationName)) settled(); });
  // Vân giấy trong CSS là SVG có bộ lọc nhiễu, vẽ lần đầu rất nặng: đổi sẵn thành ảnh thường để lúc thiệp đi lên không khựng
  async function flatten() {
    const p = $('.paper'), bg = getComputedStyle(p).backgroundImage, k = Math.min(2, Math.max(1, devicePixelRatio || 1));
    const urls = bg.match(/url\("data:image\/svg[^"]*"\)/g) || [], out = [];
    for (const u of urls) {
      const im = new Image(); im.src = u.slice(5, -2); await im.decode();
      const c = document.createElement('canvas'); c.width = im.naturalWidth * k; c.height = im.naturalHeight * k; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      const blob = await new Promise((r) => c.toBlob(r)); if (!blob) return;
      const url = URL.createObjectURL(blob), im2 = new Image(); im2.src = url; await im2.decode(); out.push([u, url, im.naturalWidth]);
    }
    let css = bg; for (const [u, url] of out) css = css.replace(u, () => `url("${url}")`);
    p.style.backgroundImage = css; p.style.backgroundSize = [...out.map((o) => o[2] + 'px'), 'auto'].join(', ');
  }
  const api = {
    set(d) {
      $('h2').textContent = d.tieuDe || '';
      $('.msg').replaceChildren(...(d.loiNhan || '').split(/\n\s*\n/).filter(Boolean).map((t, i) => {
        const p = document.createElement('p'); p.style.setProperty('--i', i);
        p.append(...t.split('\n').map((l) => { const b = document.createElement('span'); b.textContent = l; return b; }));   // mỗi dòng tự cân khi phải xuống hàng
        return p;
      }));
      $('.from span').textContent = d.nguoiGui || ''; $('.from').classList.toggle('has', !!d.nguoiGui);
      if (d.anh) { const im = $('.photo'); im.onload = () => { im.hidden = false; fit(); }; im.src = './' + d.anh; }   // ảnh lỗi thì thiệp vẫn hiện, chỉ không có ảnh
    },
    // Tải trước ảnh mèo và phông chữ để lúc mở không bị giật
    preload() {
      return pre || (pre = Promise.all([
        flatten().catch(() => {}),
        ...[...root.querySelectorAll('img[src]')].map((i) => i.decode().catch(() => {})),
        Promise.all([load('cat-head.webp'), load('cat-eyes.webp'), load('cat-ear.webp')]).then(([head, eyes, earImg]) => { 
          // Chép sang canvas để ảnh được giải nén ngay bây giờ. Để nguyên thẻ ảnh thì tới lần chớp mắt đầu tiên mới giải nén, đúng lúc mèo kéo thiệp
          const px = (im) => { const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext('2d').drawImage(im, 0, 0); return c; };
          art = { head: px(head), eyes: px(eyes), ear: px(earImg) }; draw();
        }),
        ...['400 60px "Great Vibes"', '400 34px "Allura"', '400 20px "Lora"', 'italic 400 18px "Lora"'].map((f) => document.fonts.load(f, 'Aảơđ')),
      ]).catch((e) => { pre = null; console.warn('Thiếu ảnh hoặc phông của thiệp', e); }));
    },
    // Đặt sẵn thiệp ngay dưới mép màn hình, mọi chuyển động đã dựng xong và đang dừng: tới giờ chỉ việc chạy
    arm() {
      if (live || armed || !art || calm.matches || root.classList.contains('closing')) return;
      root.classList.remove('yen'); root.classList.add('san', 'den'); fit(); build('mang'); armed = true;
    },
    // Mèo sắp tới (12,8): nền bắt đầu tối nhẹ, tới lúc thiệp dừng (16,85) thì đủ tối
    approach() { if (!live && !calm.matches) dim([{ opacity: 0.08, offset: 0.247 }, { opacity: 0.16, offset: 0.543 }, { opacity: DARK }], 4050); },
    // how: 'mang' bé mèo giao thư theo nhạc, 'som' bản rút gọn khi bấm Mở thư ngay, để trống là đọc lại (mở ngay, chữ có sẵn). late: đã trễ bao nhiêu giây so với nhạc
    async open(how, late = 0) {
      if (live) return;
      live = true;
      if (!art) await Promise.race([api.preload(), new Promise((r) => setTimeout(r, 1500))]);
      if (!live) return;
      stop(); if (leaving) leaving.cancel();
      reach(true); root.scrollTop = 0; root.classList.remove('nhac');
      if (how && !calm.matches) {
        root.classList.remove('closing', 'am', 'yen'); root.classList.add('san', 'den', 'show', how);
        if (!armed || box.w !== innerWidth || box.h !== innerHeight) { fit(); build(how); } else if (how !== 'mang') build(how);
        armed = false;
        for (const a of anims) { a.currentTime = late * 1000; a.play(); }
        if (how === 'mang') { blur(1, 1600, 1450); later(twitch, 720); later(() => blink(), 850); later(() => blink(), 5500); later(idle, 6400); }
        else { dim([{ opacity: DARK }], 1600); blur(1, 1100, 500); later(idle, 3200); }
      } else {
        clear(); root.classList.remove('closing', 'mang', 'som', 'den', 'am', 'san', 'yen'); void card.offsetWidth;
        root.classList.add('show', 'nhanh'); fit(); dim([{ opacity: DARK }], 300); blur(1, 300); later(idle, 900);
      }
    },
    close() {
      if (!live) return;
      const paw = anims.at(-1), full = root.classList.contains('yen') || !!(live && paw && paw.currentTime >= paw.effect.getTiming().delay);   // thư đã hiện đủ chữ chưa: chữ ký viết xong, tới lượt dấu chân mèo
      live = false; stop(); reach(false);
      root.querySelectorAll('.print').forEach((p) => p.remove()); cat.classList.remove('hop');
      dim([{ opacity: 0 }], 450); blur(0, 450);
      if (root.classList.contains('den')) {                // đóng khi thiệp còn đang đi lên: cả khối tụt xuống từ đúng chỗ đang đứng
        anims.forEach((a) => a.pause());
        const a = leaving = float.animate([{ transform: 'none' }, { transform: `translateY(${innerHeight * 1.2}px)` }], { duration: 420, easing: 'cubic-bezier(.5, 0, .9, .6)', fill: 'forwards' });
        noi.style.visibility = 'hidden';
        const done = () => { if (leaving !== a) return; leaving = null; noi.style.visibility = ''; if (!live) { clear(); root.classList.remove('show', 'mang', 'som', 'den', 'san'); } };
        a.onfinish = () => { done(); a.cancel(); }; a.oncancel = done;
      } else if (root.classList.contains('show')) {
        anims.forEach((a) => a.pause()); if (main) main.cancel();   // chữ đang hiện dở thì giữ nguyên trong lúc thiệp mờ đi
        root.classList.remove('show', 'mang', 'som', 'nhanh'); root.classList.add('closing');
        later(() => { if (!live) { clear(); root.classList.remove('closing', 'san', 'yen', 'nhac'); } }, calm.matches ? 0 : 450);
      }
      if (root.contains(document.activeElement)) document.activeElement.blur();
      if (onClosed) onClosed(full);
    },
    // Xem lại từ đầu: cất thiệp đang nằm chờ, trả nền về như cũ
    reset() { if (live) api.close(); else if (!leaving && !root.classList.contains('closing')) { clear(); root.classList.remove('san', 'den'); dim([{ opacity: 0 }], 250); } },
    get isOpen() { return live; },
    // Trong lúc chờ mở quà: vẽ thử thiệp ở mức gần như trong suốt cho mọi lớp nằm sẵn trong bộ nhớ đồ hoạ, vẽ thử các khung mắt và tai, rồi đặt sẵn dưới màn hình
    async warm() {
      await api.preload();
      if (live || root.classList.contains('closing')) return;
      root.classList.add('am'); api.arm(); fit();
      const next = () => new Promise((r) => requestAnimationFrame(r));
      for (let i = 1; i <= Math.max(EYES.n, EAR.deg.length) && !live; i++) { eye = Math.min(i, EYES.n); ear = EAR.deg[i - 1] || 0; draw(); await next(); }
      if (!live) { eye = ear = 0; draw(); await next(); }
      root.classList.remove('am');
    },
    blink, twitch,
  };
  // Bấm vào trong thiệp thì không đóng; lúc thiệp còn đang đi lên thì chạm ra ngoài cũng không đóng, kẻo lỡ tay mất thư
  root.addEventListener('click', (e) => { if (e.target.closest('.x') || (!e.target.closest('.paper, .cat') && !root.classList.contains('den'))) api.close(); });
  return api;
}
