// Bảng hướng dẫn cách dùng, chỉ có trên máy tính. Không chặn trang nên vừa mở vừa thử được.
const rows = (list) => '<dl>' + list.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('') + '</dl>';
export function createGuide(btn, { fireworks }) {
  const el = document.createElement('aside');
  el.id = 'hd'; el.setAttribute('aria-label', 'Hướng dẫn cách dùng');
  el.innerHTML = `<button class="dong" type="button" aria-label="Đóng hướng dẫn"><svg viewBox="0 0 20 20"><path d="M3 3l14 14M17 3L3 17"/></svg></button>
    <h2>Cách chơi</h2>
    <p class="can">Mục có dấu 🐱 cần thêm ảnh mèo trước</p>
    <h3>Chuột và bàn phím</h3>${rows([
      ['Phím cách', 'Tung hoa lên trời, bấm nữa để tụ lại'],
      ['Bấm ảnh 🐱', 'Xem ảnh mèo trên cây, <b>←</b> <b>→</b> để đổi ảnh'],
      ['Phím 1–9 🐱', 'Hoa xếp thành mặt bé mèo số đó'],
      ['Esc', 'Đóng ảnh, đóng thiệp, về lại cây'],
      ...(fireworks ? [['Bấm đúp', 'Bắn pháo hoa']] : []),
    ])}
    <h3>Điều khiển bằng tay ✋</h3>
    <p>Bấm nút ✋, cho phép dùng camera rồi giơ tay trước màn hình. Hình camera chỉ xử lý trên máy bạn, không gửi đi đâu.</p>${rows([
      ['🖐 Xoè tay', 'Tung hoa, đưa qua lại để thổi gió'],
      ['✊ Nắm tay', 'Tụ lại thành cây'],
      ['☝️ Một ngón', 'Đưa qua lại để xoay cây'],
      ['✌️ Hai ngón 🐱', 'Mặt mèo, làm lại để sang bé khác'],
      ['🤏 Chụm 🐱', 'Xem ảnh, chụm nữa để sang ảnh khác'],
    ])}
    <h3>Thêm ảnh mèo 🐱</h3>
    <p>Bấm nút 🐱 rồi chọn ảnh, ảnh sẽ thành hoa trên cây. Ảnh chỉ lưu trong trình duyệt này, người khác không thấy.</p>
    <h3>Các nút khác</h3>${rows([['Phong bì', 'Mở thư, đọc lại thư'], ['☀️ / 🌙', 'Đổi ngày và đêm'], ['↻', 'Xem lại cảnh hoa tụ thành cây'], ['Nút nhạc', 'Dừng, phát tiếp hoặc phát lại']])}
    <p class="ky">Bảo Minh làm tặng bạn</p>`;
  document.body.append(el);
  const set = (on) => { el.classList.toggle('show', on); btn.setAttribute('aria-expanded', on); btn.classList.remove('moi'); if (on) document.querySelector('#toast').classList.remove('show'); };
  btn.onclick = () => set(!api.isOpen);
  el.querySelector('.dong').onclick = () => set(false);
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && api.isOpen) set(false); });
  const api = {
    get isOpen() { return el.classList.contains('show'); },
    // Nhắc một lần duy nhất sau khi người xem đóng thiệp lần đầu
    hint(toast) {
      try { if (localStorage.getItem('catmas-hd')) return; localStorage.setItem('catmas-hd', '1'); } catch (e) { return; }
      if (api.isOpen) return;
      btn.classList.add('moi'); toast('Bấm nút ? ở góc trên để xem cách chơi');
    },
  };
  return api;
}
