# TASKS.md — Theo dõi công việc TORA

> Quy tắc: Chỉ lưu công việc đang thực hiện / sắp tới và **tối đa 10 task hoàn thành gần nhất**. Các task cũ hơn chuyển sang [CHANGELOG.md](./CHANGELOG.md).

## Đang thực hiện / Tiếp theo (Next)

- (Đã hoàn thành toàn bộ danh sách công việc hiện tại.)

## Hoàn thành gần nhất (Recent Completed — tối đa 10)

- [x] Xây dựng **Interactive Spotlight Tour** thuần React + SVG cutout (`tour.ts`, `TourOverlay.tsx` `z-[1100]`, 3 tour `library`/`quiz`/`notes`, tự mở/đóng `SettingsDrawer`, gợi ý tạo bài mẫu khi Thư viện trống, dòng **`Hướng dẫn`** trong `⚙`, `tour.test.ts`).
- [x] Tinh gọn `TopAppBar` (bỏ tab giữa & `BottomNavBar`; logo `TORA` về Trang chủ; phải chỉ giữ `Sáng/Tối` + `⚙`), xây dựng `SettingsDrawer` Accordion (`z-[750]`) 6 dòng tối giản + Zero Subtitle, gom menu `⋯` trong Thư viện & `Xuất ▾` trong Kho Ghi chú, và bổ sung `GRANT` vào `supabase/schema.sql`.
- [x] Tích hợp **Đồng bộ tài khoản Google (Supabase PKCE Cloud Sync)** 2 chiều (`supabase/schema.sql`, `.env.example`, `supabaseClient.ts`, `cloudSyncService.ts`, `useAuthSync.ts`, `CloudSyncCard.tsx`, tombstone xóa an toàn, tách ảnh lên bucket private `tora-images`, tuyệt đối không sync `tora_gemini_api_key`, debounce `2000ms` + `visibilitychange`).
- [x] Thay thế bảng màu Warm Amber cũ bằng **2 bảng màu tùy chọn Magenta Berry (mặc định) & Sky Cerulean** cho cả Light/Dark mode (`index.css`, `theme.ts`, `settings.ts`, `backup.ts`, `TopAppBar.tsx`, `SettingsView.tsx`, icon PWA & anti-FOUC) + đưa nút bấm **Tra thuật ngữ** (`TermLookupPopover`) xuống **cạnh dưới màn hình**.
- [x] Nâng cấp PWA chạy Offline hoàn chỉnh (`manifest.webmanifest`, bộ icon PNG `192/512/maskable/apple-touch-icon`, build hook `tora-pwa-sw` tự sinh `dist/sw.js`, `registerToraServiceWorker` và thanh thông báo `PwaUpdateBanner` ở `z-[600]`).
- [x] Chuyển nút & khung **Chèn / Sửa ảnh** lên ngay dưới đề bài (`QuizReadingView`), bổ sung **chỉnh kích thước ảnh (`25%–100%` thanh trượt + 4 nút chọn nhanh)** và tích hợp **dán/chọn/chỉnh cỡ ảnh + Lightbox + xuất Word/Markdown** cho Ghi chú (`QuestionNotePanel`, `NotesHubView`, `exportNotes.ts`).
- [x] Nâng cấp chuẩn MinMin (`origin`, `level`, `basedOn`, `trapNote`, `source`), **Import nối tiếp** (50 câu/lần, lọc trùng ID), **Chèn/Dán ảnh minh họa câu hỏi** kèm Lightbox (`QuestionImagesBlock` + `imageUtils.ts`), **Prompt Skill `tora-quiz-builder`** 2 bước và ép AI trong app ưu tiên giáo trình + trích `📚 Nguồn:`.
- [x] Chuẩn hóa hiển thị Markdown & ký hiệu LaTeX/HTML (`RichAiText` + `aiFormat.ts`) cho `AiDrawer`, `TermLookupPopover`, `LessonSummaryView`, Ghi chú câu hỏi, Kho Ghi chú và file xuất Word `.doc`.
- [x] Chuyển `AiDrawer` sang mặc định dùng tier `fast` (`3.1-flash-lite` → `3.5-flash-lite`), tự động dò `ListModels` (cache 5 phút), bỏ qua `404` tức thì và nhảy thẳng `flash-lite` khi model nặng quá giờ.
- [x] Nâng cấp `src/lib/geminiClient.ts` theo kiến trúc Client-side BYOK chuẩn `NEWone` (`?key=...`, khóa lưu riêng `tora_gemini_api_key`, chuỗi `TIER_MODEL_KEYWORDS`, deadline `15s/30s/35s`, `500ms` backoff, `callGeminiJson`, hiển thị `model · latencyMs`).
