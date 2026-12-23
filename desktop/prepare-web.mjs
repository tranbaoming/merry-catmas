// Sao chép các tệp web vào desktop/dist để Tauri đóng gói (chỉ sao chép tệp mà trang web cần)
import { cpSync, rmSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
// Dùng fileURLToPath để lấy đường dẫn thật (trên Windows, pathname của URL thừa một dấu gạch chéo khiến việc sao chép thất bại)
const root = fileURLToPath(new URL('../', import.meta.url)), dist = fileURLToPath(new URL('./dist/', import.meta.url));
rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });
// Bản mini không dùng cử chỉ tay và chức năng thêm mèo nên không sao chép mô hình MediaPipe (tiết kiệm khoảng 30 MB)
for (const f of ['index.html', 'mycats.js', 'qcat.js', 'analyze.js', 'fireworks.js', 'flowers', 'lib/three.module.js']) cpSync(join(root, f), join(dist, f), { recursive: true });
console.log('Đã sao chép các tệp web vào desktop/dist');
