# CHANGELOG.md — Lịch sử thay đổi TORA

Mọi cột mốc phát triển và lịch sử task cũ của dự án TORA được ghi nhận tại đây.

## [Unreleased]

### Added
- Khởi tạo khung dự án **TORA** với Vite, React, TypeScript, Tailwind CSS và Vitest (`dev`, `build`, `test`, `typecheck`).
- Cấu hình nạp Google Fonts `Plus Jakarta Sans` (400, 500, 600, 700, 800) và `JetBrains Mono` (400, 500, 600) hỗ trợ đầy đủ tiếng Việt trong `index.html`.
- Thiết lập hệ thống thiết kế `DESIGN.md` (Light Mode × Espresso Charcoal Dark Mode, token `--tora-*`, Semantic Status, chuẩn UX 60fps và 5 trạng thái UX).
- Thiết lập quy ước vận hành tinh gọn tại `AGENTS.md` (dưới 45 dòng) và khung đặc tả ban đầu `SPEC.md`, `TASKS.md`.
- Tạo 3 Workspace Skills vật lý trong `.agents/skills/`: `grill-me`, `scoped-debugger`, và `wrap-up`.
- Thêm unit test nền móng tại `src/__tests__/smoke.test.ts` xác nhận Vitest hoạt động xanh.
