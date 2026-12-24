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

export function createCard(root, { onClosed } = {}) {
  root.innerHTML = `<div class="stage"><div class="float"><div class="card" role="dialog" aria-modal="true" aria-label="Thiệp Giáng sinh">
    <div class="paper" tabindex="-1">
      <div class="deco tl"><img alt="" src="${SRC('branch.svg')}"><i style="left:72%;top:33%"></i><i style="left:31%;top:62%;scale:.8"></i><i style="left:58%;top:50%;scale:.6"></i></div>
      <div class="deco br"><img alt="" src="${SRC('branch.svg')}"><i style="right:72%;bottom:33%"></i><i style="right:31%;bottom:62%;scale:.8"></i><i style="right:46%;bottom:58%;scale:.6"></i></div>
      <h2></h2><div class="rule"><img alt="" src="${SRC('tree.svg')}"></div><img class="photo" alt="" hidden><div class="msg"></div>
      <div class="from"><span></span>${PAW.replace('CLS', 'paw')}<i class="lap" style="--i:0;left:6%;top:-8%"></i><i class="lap" style="--i:1;right:16%;top:-16%;scale:.8"></i><i class="lap" style="--i:2;right:-6%;top:-2%"></i><i class="lap" style="--i:3;right:4%;bottom:-14%;scale:.7"></i></div>
      <button class="x" type="button" aria-label="Đóng thiệp" title="Đóng"><svg viewBox="0 0 20 20"><path d="M3 3l14 14M17 3L3 17"/></svg></button>
    </div>
    <button class="cat" type="button" aria-label="Bé mèo đội mũ Noel"><span class="sh l"></span><span class="sh r"></span><span class="peek"><span class="clip"><span class="lift"><span class="breath"><span class="head"><canvas></canvas></span></span></span></span><img class="paws" alt="" src="${SRC('cat-paws.webp')}"></span></button>
    <div class="noi" aria-hidden="true">Meow! Có thư cho cậu nè!</div>
  </div></div></div>`;
  const $ = (s) => root.querySelector(s);
  root.classList.toggle('calm', calm.matches);
  const stage = $('.stage'), cat = $('.cat'), cv = $('.cat canvas');
  root.querySelectorAll('.deco i').forEach((s) => { s.style.setProperty('--t', rnd(3, 6) + 's'); s.style.setProperty('--d', -rnd(0, 6) + 's'); });

  // ---- vẽ đầu mèo: ghép ở cỡ gốc rồi thu về đúng cỡ hiển thị, chỉ vẽ lại khi khung hình đổi
  const full = document.createElement('canvas'); full.width = W; full.height = H;
  const fx = full.getContext('2d'), cx = cv.getContext('2d');
  let art = null, eye = 0, ear = 0, drawn = '';
  const part = (img, r, sx, sy) => { fx.clearRect(r.x, r.y, r.w, r.h); fx.drawImage(img, sx, sy, r.w, r.h, r.x, r.y, r.w, r.h); };
  function draw() {
    if (!art) return;
    const w = Math.min(W, Math.round(cat.offsetWidth * (parseFloat(stage.style.zoom) || 1) * Math.min(devicePixelRatio || 1, 3))) || W;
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

  // Màn hình thấp: thu cả khối thiệp + mèo cho vừa; vẫn không vừa thì cuộn được
  function fit() {
    if (!root.classList.contains('show') && !root.classList.contains('am')) return;
    stage.style.zoom = 1;
    const k = Math.max(0.62, Math.min(1, innerHeight / stage.offsetHeight));
    stage.style.zoom = k; draw();
    // .card thu còn 0,94 quanh tâm thì mép giấy tụt xuống 3% chiều cao, trừ đi để mép giấy trùng mép dưới màn hình
    root.style.setProperty('--y0', (innerHeight - $('.float').getBoundingClientRect().top) / k - $('.card').offsetHeight * 0.03 + 'px');
  }
  addEventListener('resize', fit);
  document.addEventListener('visibilitychange', () => {
    root.classList.toggle('paused', document.hidden);
    if (!live) return;
    stop(); if (!document.hidden) idle();
  });

  let pre = null, leaving = null;
  const card = $('.card'), float = $('.float');
  // Thiệp đã vào chỗ: cho cuộn trở lại nếu màn hình thấp, đưa con trỏ đọc vào thiệp
  const arrived = () => { if (!live) return; root.classList.remove('den'); $('.paper').focus({ preventScroll: true }); };
  card.addEventListener('animationend', (e) => { if (e.target === card && ['w-mang', 'w-som', 'w-in', 'w-fade'].includes(e.animationName)) arrived(); });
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
        Promise.all([load('cat-head.webp'), load('cat-eyes.webp'), load('cat-ear.webp')]).then(([head, eyes, earImg]) => { art = { head, eyes, ear: earImg }; draw(); }),
        ...['400 60px "Great Vibes"', '400 34px "Allura"', '400 20px "Lora"', 'italic 400 18px "Lora"'].map((f) => document.fonts.load(f, 'Aảơđ')),
      ]).catch((e) => { pre = null; console.warn('Thiếu ảnh hoặc phông của thiệp', e); }));
    },
    // how: 'mang' bé mèo giao thư theo nhạc, 'som' bản rút gọn khi bấm Mở thư ngay, để trống là đọc lại (mở ngay, chữ có sẵn)
    async open(how) {
      if (live) return;
      live = true;
      if (!art) await Promise.race([api.preload(), new Promise((r) => setTimeout(r, 1500))]);
      if (!live) return;
      stop(); if (leaving) leaving.cancel();
      root.classList.remove('closing', 'mang', 'som', 'den', 'am'); void card.offsetWidth;
      root.scrollTop = 0; if (how && !calm.matches) root.classList.add(how, 'den');
      root.classList.add('show'); fit();
      if (how === 'mang') { later(() => blink(), 660); later(twitch, 780); later(() => blink(), 5450); later(idle, 6200); }
      else if (how) { later(() => blink(), 420); later(idle, 3000); }
      else later(idle, 900);
    },
    close() {
      if (!live) return;
      live = false; stop();
      root.querySelectorAll('.print').forEach((p) => p.remove()); cat.classList.remove('hop');
      if (root.classList.contains('den')) {                // đóng khi thiệp còn đang đi lên: cả khối tụt xuống từ đúng chỗ đang đứng
        const a = leaving = float.animate([{ transform: 'none' }, { transform: `translateY(${innerHeight * 1.2}px)` }], { duration: 420, easing: 'cubic-bezier(.5, 0, .9, .6)', fill: 'forwards' });
        const done = () => { if (leaving !== a) return; leaving = null; if (!live) root.classList.remove('show', 'mang', 'som', 'den'); };
        a.onfinish = () => { done(); a.cancel(); }; a.oncancel = done;
        root.style.pointerEvents = 'none'; setTimeout(() => { root.style.pointerEvents = ''; }, 0);
      } else if (root.classList.contains('show')) {
        root.classList.remove('show', 'mang', 'som'); root.classList.add('closing');
        later(() => root.classList.remove('closing'), calm.matches ? 0 : 450);
      }
      if (root.contains(document.activeElement)) document.activeElement.blur();
      if (onClosed) onClosed();
    },
    get isOpen() { return live; },
    // Vẽ sẵn thiệp ở mức gần như trong suốt trong lúc chờ mở quà: ảnh, nét chữ, bóng đổ nằm sẵn trong bộ nhớ, tới lúc mèo lên không bị khựng
    async warm() {
      await api.preload();
      if (live || root.classList.contains('closing')) return;
      root.classList.add('am'); fit();
      for (let i = 0; i < 8 && !live; i++) await new Promise((r) => requestAnimationFrame(r));
      root.classList.remove('am');
    },
    blink, twitch,
  };
  // Bấm vào trong thiệp thì không đóng; lúc thiệp còn đang đi lên thì chạm ra ngoài cũng không đóng, kẻo lỡ tay mất thư
  root.addEventListener('click', (e) => { if (e.target.closest('.x') || (!e.target.closest('.paper, .cat') && !root.classList.contains('den'))) api.close(); });
  return api;
}
