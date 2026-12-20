# QUY TẮC DỰ ÁN FITNESS & NUTRITION MOBILE APP

1. **Ưu tiên thiết bị di động (Mobile-First):**
   - Toàn bộ giao diện tối ưu cho màn hình dọc (375px - 430px), hỗ trợ Safe Area cho tai thỏ/Dynamic Island.
   - Bắt buộc có Bottom Navigation Bar cố định, vùng chạm nút bấm tối thiểu 44x44px.
   - Sử dụng Dark Mode hiện đại (nền `#0A0D14`, card `#131824` bo góc `20px`, viền mảnh `rgba(255,255,255,0.08)`, màu nhấn `#C6F432`).

2. **Tính khoa học & Cập nhật dữ liệu:**
   - Tách biệt hoàn toàn dữ liệu bài tập (`public/data/exercises.json`) và thực đơn (`public/data/nutrition.json`) khỏi mã nguồn UI.
   - Mọi bài tập và thực phẩm bắt buộc có trường `scientific_note`, `source_url`, và `updated_at` (định dạng YYYY-MM).
   - Lưu trữ dữ liệu cục bộ bằng IndexedDB/LocalStorage để ứng dụng chạy được khi không có mạng (Offline-first).

3. **Khả năng cài đặt trên điện thoại:**
   - Cấu hình đầy đủ PWA (`manifest.webmanifest`, `vite-plugin-pwa`, service worker, app icons) và cấu trúc sẵn sàng tích hợp Capacitor để xuất file `.apk`.
