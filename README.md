# 🎄 Merry Catmas (bản tiếng Việt)

**Cây thông Noel 3D kết từ hàng nghìn bông hoa trong khu vườn đêm tuyết rơi, và bạn có thể thêm cả mèo nhà mình vào.**

### 👉 [Xem trực tuyến](https://merry-catmas-steel.vercel.app)

> Đây là bản Việt hoá của [NicoleWang-NJFMTLW/merry-catmas](https://github.com/NicoleWang-NJFMTLW/merry-catmas).
> [Bản demo gốc](https://nicolewang-njfmtlw.github.io/merry-catmas/) và [bản tải về gốc](https://github.com/NicoleWang-NJFMTLW/merry-catmas/releases/latest) vẫn là tiếng Trung.

![Merry Catmas](docs/preview.jpg)

---

## 💻 Chạy trên máy của bạn

Cần một máy chủ web cục bộ (nhấp đúp trực tiếp vào `index.html` sẽ không chạy). Mở terminal trong thư mục này:

```bash
python -m http.server 8000
```

Trên Mac / Linux, dùng `python3` thay cho `python`. Sau đó mở <http://localhost:8000> bằng trình duyệt. Ngoài Python, không cần cài thêm gì.

## ✨ Có gì trong này

- 🌸 **Trời hoa → cây hoa**: hoa lần lượt sáng lên giữa trời đêm, rồi xoáy tụ lại thành một cây hoa phát sáng, trên ngọn nở một đoá hồng trắng
- ❄️ **Tuyết rơi trong vườn**: tuyết bay, tuyết đọng trên hoa, những bụi hoa phía xa và ánh trăng
- 🌙 / ☀️ Hai phong cách **ban đêm và ban ngày**, chuyển ở góc trên bên phải
- 🐱 **Thêm mèo của bạn**: chọn một giống, dưới gốc cây sẽ có **phiên bản chibi của bé** (vẫy đuôi, chớp mắt, thỉnh thoảng nhảy lên). Ảnh trở thành những “bông hoa ảnh” bay trong không trung và treo trên cây; ảnh chính diện còn được ghép thành **mặt mèo bằng cánh hoa** nổi khối
- 🎆 **Pháo hoa Giáng Sinh**: đã tắt ở cảnh cây thông, pháo hoa chỉ bắn ở màn 2027. Thêm `?fireworks` vào địa chỉ nếu muốn xem lại
- ✋ **Điều khiển bằng tay** (qua camera máy tính):

| Cử chỉ | Hiệu ứng |
|---|---|
| 🖐 Xoè bàn tay | Cây tung ra thành trời hoa; vẫy tay sang hai bên để thổi hoa như gió |
| ✊ Nắm tay | Tụ lại thành cây hoa |
| ☝️ Giơ ngón trỏ, đưa sang trái / phải | Xoay cây / mặt mèo |
| ✌️ Giơ hai ngón | Biến thành mặt mèo bằng cánh hoa; giơ lần nữa để chuyển sang bé tiếp theo |
| 🤏 Chụm ngón tay | Hiện một tấm ảnh mèo; chụm lần nữa để xem tấm tiếp theo |
| 🐱 Mèo xuất hiện trước camera | Tự biến thành mặt mèo bằng cánh hoa |

Dùng bàn phím cũng được: `Space` để tung / tụ hoa, `1`~`9` để xem mặt từng bé mèo, `Esc` để quay về cây hoa. Bấm chuột vào bông hoa ảnh để xem ảnh lớn.

## 💌 Đổi lời chúc khi mở trang

Bé mèo mang thư tới ở giây 13,8 của bản nhạc và chữ hiện đủ trước khi nhạc hết. Đóng thư rồi thì góc dưới bên phải có nút phong bì **Đọc lại thư**. Mọi mốc giờ nằm trong [`hanh-trinh/hanh-trinh.js`](hanh-trinh/hanh-trinh.js). Sửa nội dung trong [`loi-chuc.json`](loi-chuc.json):

- `tieuDe`, `loiNhan` (xuống dòng bằng `\n`), `nguoiGui`
- `anh`: chép ảnh vào thư mục này rồi điền tên tệp, ví dụ `"anh-giang-sinh.jpg"`. Để trống nếu không dùng ảnh
- Để trống cả `tieuDe` và `loiNhan` thì thiệp không hiện
- `\n` là xuống dòng, `\n\n` là sang đoạn mới
- Giao diện thiệp và bé mèo nằm trong thư mục [`card/`](card). Trang luôn chạy đủ hiệu ứng trên mọi máy; thêm `?nhe` vào link để xem bản ít chuyển động

## 🎆 Màn chúc mừng năm mới 2027

Khi thư đã hiện đủ và người xem tự đóng lần đầu, hoa trên cây bay ra xếp thành số 2027, có pháo hoa và lời chúc năm mới. Mỗi lượt xem chỉ chạy một lần; tải lại trang hoặc bấm “Xem lại từ đầu” thì xem lại được.

Khi lời chúc hiện hết, màn hình cuối trở thành đêm giao thừa: chạm vào bầu trời để tự bắn pháo hoa, thỉnh thoảng có pháo hoa nhỏ và sao băng, đom đóm bay trên cánh đồng hoa. Phần này nằm riêng trong `nam-moi/ket-thuc.js` và `nam-moi/ket-thuc.css`. Chữ ký hiện xong thì bộ đếm ngược tới 0 giờ ngày 1/1/2027 giờ Việt Nam hiện vào chỗ đã chừa sẵn giữa số 2027 và lời chúc (`nam-moi/dem-nguoc.js`). Mở sau giao thừa thì không có bộ đếm và không chừa chỗ.

- Lời chúc: [`nam-moi/loi-chuc.json`](nam-moi/loi-chuc.json)
- Mốc thời gian và danh sách pháo hoa: `FULL`, `SHOW` trong [`nam-moi/nam-moi.js`](nam-moi/nam-moi.js)
- Máy bật chế độ giảm chuyển động sẽ xem bản ngắn và êm hơn

## 🎁 Hộp quà mở đầu và nhạc

Mở trang sẽ thấy hộp quà; chạm vào thì nhạc và cảnh hoa tụ thành cây bắt đầu cùng lúc. Bản nhạc *We Wish You a Merry Christmas* (Crystal Bells V3) do máy người xem tự tổng hợp bằng Web Audio, không dùng tệp âm thanh.

- Âm lượng: `MUSIC_VOLUME` trong [`nhac/music.js`](nhac/music.js)
- Màn năm mới dùng bài riêng [`nhac/happy-new-year.mp3`](nhac/happy-new-year.mp3): đóng thư thì nhạc Giáng sinh tắt nhanh rồi im lặng, bài mới vào khi hoa bắt đầu xoay, nhỏ còn 30% lúc hiện lời chúc rồi tắt dần. Mốc vào bài: `vaoNhac` trong [`nam-moi/nam-moi.js`](nam-moi/nam-moi.js)
- Mốc thời gian mở màn: `TL_GIFT` trong `index.html`
- `?noqua` trong link: bỏ qua hộp quà

## 📱 Điện thoại và máy tính

- Điện thoại, máy tính bảng: chỉ có hộp quà, nhạc, cây hoa và thiệp. Không có thêm mèo và điều khiển bằng tay
- Máy tính: đầy đủ, kèm nút **?** mở bảng cách chơi
- Thêm `?dt` hoặc `?pc` vào link để xem thử từng kiểu

## 🐱 Cách thêm mèo của bạn

1. Mở trang web, bấm **🐱** ở góc trên bên phải
2. Nhập tên bé mèo, bấm “Chọn ảnh” (hoặc kéo thả ảnh vào khung), mỗi bé tối đa 20 ảnh
3. **Chọn giống**: Anh lông ngắn xanh xám, Anh lông ngắn golden, Mỹ lông ngắn, mèo mướp, mèo vàng, đồi mồi, tam thể, mèo bò sữa, mèo đen, mèo trắng, Ragdoll, mèo Xiêm, Chinchilla, Maine Coon, hoặc “Tự nhận diện” để lấy màu lông từ ảnh. Sau đó chọn màu mắt (có cả mắt hai màu), lông dài, mèo con. Hình chibi xem trước hiện ngay bên trái
4. Bấm vào một tấm ảnh để đặt làm ảnh “chính diện”. Đẹp nhất là ảnh mặt nhìn thẳng ống kính, đủ sáng và mặt chiếm phần lớn khung hình
5. Bấm “Tạo ✨” rồi đợi vài giây đến vài chục giây. Tối đa 9 bé mèo
6. Muốn thêm ảnh cho bé đã có: bấm 🐱 → “+ Thêm ảnh” cạnh tên bé

### 🔒 Quyền riêng tư

- **Ảnh không bị tải lên**: mọi bước xử lý (tìm mèo, tách viền, ghép mặt bằng cánh hoa) đều chạy trong trình duyệt của bạn
- Kết quả chỉ lưu trong **trình duyệt này**, đổi máy hoặc đổi trình duyệt sẽ không thấy; bấm 🐱 → “Xoá hết mèo của tôi” để xoá bất cứ lúc nào
- Khi nén lại ảnh, các thông tin ẩn như địa điểm chụp sẽ bị loại bỏ
- **Bản này đã tắt thống kê**, không gửi số liệu nào đi đâu cả (bản gốc có đếm lượt mở, lượt tạo, số mèo và số ảnh)
- Muốn tự thống kê thì triển khai [`stats-worker/`](stats-worker/worker.js) của riêng bạn rồi điền địa chỉ vào `STATS` trong [`mycats.js`](mycats.js)

## 🖥 Bản mini cho máy tính (Mac / Windows)

Một cây hoa nhỏ nền trong suốt, luôn nổi trên màn hình và tuyết rơi không ngừng. Mã nguồn nằm trong [`desktop/`](desktop/), đóng gói bằng Tauri.

- **Cách dùng**: giữ chuột để di chuyển · nhấp đúp để tung hoa / tụ lại · kéo mép để đổi kích thước · rê chuột vào rồi bấm × ở góc trên bên phải để đóng
- **Lưu ý khi tự đóng gói**: tính năng cập nhật vẫn trỏ về kho gốc, nên bấm cập nhật có thể thay bản tiếng Việt bằng bản tiếng Trung. Địa chỉ này nằm ở `plugins.updater.endpoints` trong [`tauri.conf.json`](desktop/src-tauri/tauri.conf.json)

## 🛠 Công nghệ

- [Three.js](https://threejs.org/): đồ hoạ 3D, mỗi bông hoa là một hạt do shader tự viết điều khiển việc bay, lật và phát sáng
- [MediaPipe](https://developers.google.com/mediapipe): nhận diện cử chỉ, tìm mèo trong hình và tách viền (chạy hoàn toàn trong trình duyệt)
- [Tauri](https://tauri.app/): bản mini cho máy tính
- Hình hoa màu nước phong cách Monet được tạo bằng Google Gemini

## 📄 Giấy phép

Mã nguồn theo [giấy phép MIT](LICENSE) của tác giả gốc. Giấy phép của các thư viện bên thứ ba: xem [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
