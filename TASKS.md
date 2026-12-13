# TASKS.md — Theo dõi công việc TORA

> Quy tắc: Chỉ lưu công việc đang thực hiện / sắp tới và **tối đa 10 task hoàn thành gần nhất**. Các task cũ hơn chuyển sang [CHANGELOG.md](./CHANGELOG.md).

## Đang thực hiện / Tiếp theo (Next)

- [ ] Xây dựng lớp Domain Types (`src/types/`), IndexedDB Storage Adapter (`try/catch` + fallback) và JSON Lesson Parser + Gemini Prompt Generator (`src/lib/`), kèm unit test.
- [ ] Xây dựng cổng AI duy nhất `src/lib/geminiClient.ts` (phân tầng `fast`/`advanced`/`deep`, lọc model, `401/403` fast-fail, fallback), kèm unit test.
- [ ] Xây dựng Trang chủ Bento Grid, Cây Thư mục 2 cấp (xóa thư mục bảo toàn bài), Import JSON & Cài đặt / Backup.
- [ ] Xây dựng màn hình Pre-Start, Màn hình Làm bài (`practice` & `exam`), Thanh tiến độ + Bảng ký hiệu câu + Phím tắt + Lưu nháp tự động.
- [ ] Xây dựng `AiDrawer` (`z-[800]`, không `role="dialog"`), `TermLookupPopover` (`z-[900]`) tra thuật ngữ Y khoa và CRUD Ghi chú câu hỏi.
- [ ] Xây dựng màn hình Tổng kết cuối bài (phân tích theo `sections`, ngưỡng Đạt/Ôn ưu tiên, AI nhận xét) và Trung tâm Ghi chú + Xuất file Word (`.doc`) / Markdown (`.md`).

## Hoàn thành gần nhất (Recent Completed — tối đa 10)

- [x] Đồng bộ bảng màu Google Stitch (**Warm Paper `#FAF8F5` × Warm Amber `#D97706` × Espresso Charcoal `#141311`/`#1E1C19`**) vào [DESIGN.md](./DESIGN.md), xây dựng tầng Theme (`localStorage` bọc `try/catch`), khung điều hướng `AppShell` chuẩn Safari iPadOS (`h-[100dvh]`, `44×44px`) và bộ component UI dùng chung.
- [x] Chốt đặc tả MVP hoàn chỉnh qua phiên `/grill-me` (3 đợt) và cập nhật [SPEC.md](./SPEC.md) cùng lộ trình trong [TASKS.md](./TASKS.md).
- [x] Khởi tạo nền móng dự án TORA (Vite + React + TypeScript + Tailwind CSS + Vitest), `DESIGN.md`, `AGENTS.md`, `SPEC.md`, `TASKS.md`, `CHANGELOG.md` và 3 workspace skills (`.agents/skills/`).
