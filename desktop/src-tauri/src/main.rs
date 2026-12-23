// 🎄 Bản mini Merry Catmas cho máy tính: một cửa sổ nhỏ trong suốt, không viền, luôn nổi trên cùng, bên trong là cây hoa phát sáng
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_updater::Builder::new().build())   // cập nhật: kiểm tra trên GitHub có bản mới không
        .plugin(tauri_plugin_process::init())                     // mở lại ứng dụng sau khi cài bản cập nhật
        .run(tauri::generate_context!())
        .expect("error while running Merry Catmas");
}
