# FitScience VN — Gym & Dinh dưỡng Khoa học (Mobile-First PWA + Capacitor APK)

Ứng dụng di động tập gym và dinh dưỡng dựa trên bằng chứng khoa học cho người Việt, thiết kế chuẩn **Mobile-First Dark Bento UI**, hoạt động **Offline-First** (IndexedDB + PWA Service Worker) và sẵn sàng đóng gói file `.apk` bằng Capacitor.

## Tính năng chính
- **Tổng quan (Dashboard):** Vòng tròn tiến độ Calo & Macro (Protein/Carb/Fat), buổi tập hôm nay, Streak tập luyện và phiên bản dữ liệu tháng hiện tại.
- **Lịch tập (Workout):** Bộ tạo lịch theo trình độ & số buổi/tuần (`PPL`, `Upper/Lower`, `PPL + Upper`), chế độ **Đang tập (Active Workout)** với tự động đếm ngược **Rest Timer** và theo dõi **Progressive Overload**, cùng thư viện **22 bài tập cốt lõi** có trích dẫn PubMed.
- **Dinh dưỡng (Nutrition):** Công cụ tính **BMR / TDEE / Macro** (Mifflin-St Jeor + ISSN), thực đơn **18 món ăn Việt Nam giàu đạm** có nút **Đổi món tương đương Calo/Protein** và nguồn USDA / Viện Dinh dưỡng Quốc gia.
- **Cập nhật & Cá nhân (Sync & Profile):** Biểu đồ cân nặng & tiến độ sức mạnh Est. 1RM (Recharts), Trung tâm đồng bộ dữ liệu hàng tháng từ Remote JSON URL + Changelog.
- **Tự động cập nhật hàng tháng:** `scripts/monthly-update.js` + `.github/workflows/monthly-sync.yml` chạy vào ngày 01 hàng tháng dùng Gemini API + Google Search Grounding.

## Lệnh chạy phát triển & kiểm tra dữ liệu
```bash
npm install
npm run data:validate
npm run dev
```

## Build PWA & Đóng gói APK với Capacitor
```bash
# 1. Build bản PWA Production (tạo thư mục dist/ kèm Service Worker & manifest)
npm run build

# 2. Cài đặt Capacitor và khởi tạo nền tảng Android (chạy 1 lần đầu)
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap add android

# 3. Đồng bộ mã nguồn web sang Android mỗi lần sửa code
npx cap sync android

# 4. Mở Android Studio để Build -> Generate APK (hoặc chạy Gradle CLI)
npx cap open android
# Hoặc build trực tiếp file APK debug qua dòng lệnh:
cd android && ./gradlew assembleDebug
```
