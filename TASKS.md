# TASKS.md — Theo dõi công việc TORA

> Quy tắc: Chỉ lưu công việc đang thực hiện / sắp tới và **tối đa 10 task hoàn thành gần nhất**. Các task cũ hơn chuyển sang [CHANGELOG.md](./CHANGELOG.md).

## Đang thực hiện / Tiếp theo (Next)

- (Đã hoàn thành toàn bộ danh sách công việc MVP & các đợt nâng cấp hiện tại.)

## Hoàn thành gần nhất (Recent Completed — tối đa 10)

- [x] Chuẩn hóa hiển thị Markdown & ký hiệu LaTeX/HTML (`RichAiText` + `aiFormat.ts`) cho `AiDrawer`, `TermLookupPopover`, `LessonSummaryView`, Ghi chú câu hỏi, Kho Ghi chú và file xuất Word `.doc`.
- [x] Chuyển `AiDrawer` sang mặc định dùng tier `fast` (`3.1-flash-lite` → `3.5-flash-lite`), tự động dò `ListModels` (cache 5 phút), bỏ qua `404` tức thì và nhảy thẳng `flash-lite` khi model nặng quá giờ.
- [x] Nâng cấp `src/lib/geminiClient.ts` theo kiến trúc Client-side BYOK chuẩn `NEWone` (`?key=...`, khóa lưu riêng `tora_gemini_api_key`, chuỗi `TIER_MODEL_KEYWORDS`, deadline `15s/30s/35s`, `500ms` backoff, `callGeminiJson`, hiển thị `model · latencyMs`).
- [x] Thiết lập GitHub Actions workflow `.github/workflows/deploy.yml` tự động chạy 3 cổng kiểm thử và deploy lên GitHub Pages.
- [x] Cố định nút ký hiệu *Làm lại câu sai* & *Làm lại tất cả* ở thanh dưới cùng (giữa *Câu trước* và *Câu tiếp*) và giữ nguyên câu đúng / câu chưa làm khi làm lại câu sai.
- [x] Xây dựng màn hình Tổng kết cuối bài (phân tích theo `sections`, ngưỡng Đạt/Ôn ưu tiên, AI nhận xét + Copy Prompt) và Trung tâm Ghi chú + Xuất file Word (`.doc`) / Markdown (`.md`).
- [x] Xây dựng `AiDrawer` (`z-[800]`, không `role="dialog"`), `TermLookupPopover` (`z-[900]`, nút nổi `Tra thuật ngữ` trên iPad/Safari) và CRUD Ghi chú câu hỏi (thêm/sửa/xóa có xác nhận).
- [x] Xây dựng màn hình Pre-Start, Màn hình Làm bài (`practice` & `exam`), Thanh tiến độ + Bảng ký hiệu câu + Phím tắt + Lưu nháp tự động.
- [x] Xây dựng Trang chủ Bento Grid, Cây Thư mục 2 cấp (xóa thư mục bảo toàn bài, sửa/xóa bài, bài mẫu Y khoa), Import JSON (tạo môn mới tại chỗ, copy prompt) & Cài đặt / Backup.
- [x] Xây dựng lớp Domain Types (`src/types/`), IndexedDB Storage Adapter (`try/catch` + fallback) và JSON Lesson Parser + Gemini Prompt Generator (`src/lib/`), kèm unit test.
