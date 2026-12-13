# CHANGELOG.md — Lịch sử thay đổi TORA

Mọi cột mốc phát triển và lịch sử task cũ của dự án TORA được ghi nhận tại đây.

## [Unreleased]

### Changed
- Đồng bộ toàn bộ hệ thiết kế [DESIGN.md](./DESIGN.md) theo gói xuất từ Google Stitch: chuyển Light Mode sang **Warm Paper (`#FAF8F5` / `#FFFFFF` / `#F3EFEA`)**, màu nhấn chính **Warm Amber (`#D97706`)**, và Dark Mode **Espresso Charcoal (`#141311` / `#1E1C19` / `#26231F`, chữ `#F4F2EC`, đúng `#63D99F`, sai `#F48C94`)**.
- Cập nhật [SPEC.md](./SPEC.md) hoàn chỉnh sau 3 đợt `/grill-me` và khớp bảng màu Warm Amber / Espresso Charcoal.

### Added
- Tầng Theme Local-first (`src/lib/theme.ts`, `src/hooks/useTheme.ts`, anti-FOUC init trong `index.html`) hỗ trợ chuyển mượt Light / Dark Mode với `localStorage` bọc `try/catch` (an toàn cho Safari Private Mode), kèm unit test `src/__tests__/theme.test.ts`.
- Khung giao diện điều hướng nền tảng chuẩn Safari iPadOS (`h-[100dvh]`, vùng chạm tối thiểu `44×44px`, safe-area cục bộ trên thanh điều hướng dưới): `AppShell`, `TopAppBar`, `BottomNavBar`.
- Bộ UI component dùng chung tuân thủ 5 trạng thái UX và token `--tora-*`: `Icon`, `Button`, `Card`, `Badge`, `EmptyState`, `SkeletonCard`, `ErrorBanner`, `ConfirmModal`, `BottomSheet`.
- Khởi tạo khung dự án **TORA** với Vite, React, TypeScript, Tailwind CSS và Vitest (`dev`, `build`, `test`, `typecheck`), tài liệu `AGENTS.md`, `DESIGN.md`, `SPEC.md`, `TASKS.md` và 3 Workspace Skills trong `.agents/skills/`.
