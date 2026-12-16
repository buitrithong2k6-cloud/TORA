# CHANGELOG.md — Lịch sử thay đổi TORA

Mọi cột mốc phát triển và lịch sử task cũ của dự án TORA được ghi nhận tại đây.

## [Unreleased]

### Changed
- **Hệ 2 bảng màu tùy chọn (`Magenta Berry` mặc định & `Sky Cerulean`):** Gỡ bỏ hoàn toàn màu chủ đạo Warm Amber cũ; triển khai 4 bộ token CSS đủ Light/Dark mode trong [`index.css`](./src/index.css) và [`DESIGN.md`](./DESIGN.md) (giữ tách biệt màu trạng thái Đúng/Sai/Gắn cờ), lưu `palette` trong [`theme.ts`](./src/lib/theme.ts), [`settings.ts`](./src/lib/settings.ts), [`backup.ts`](./src/lib/backup.ts), thêm thẻ chọn trực quan trong [`SettingsView.tsx`](./src/components/settings/SettingsView.tsx), nút đổi nhanh trên [`TopAppBar.tsx`](./src/components/layout/TopAppBar.tsx), đồng bộ icon PWA sang Magenta Berry `#DB2777` và script anti-FOUC 4 tổ hợp trong [`index.html`](./index.html).
- **Thanh bấm `Tra thuật ngữ` ở cạnh dưới màn hình:** Đưa thanh kích hoạt của [`TermLookupPopover.tsx`](./src/components/quiz/TermLookupPopover.tsx) xuống cạnh dưới màn hình (`z-[900]`, kèm đoạn từ đang chọn và nút đóng) để không bị menu Sao chép/Tra cứu của iOS/Android che khuất khi bôi đen.

### Added
- **PWA & Chạy Offline (Zero External Dependency):** Thêm [`manifest.webmanifest`](./public/manifest.webmanifest), bộ icon PNG (`icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `apple-touch-icon.png`) và thẻ meta iOS trong [`index.html`](./index.html); tích hợp plugin build `tora-pwa-sw` trong [`vite.config.ts`](./vite.config.ts) tự sinh `dist/sw.js` precache toàn bộ tài sản tĩnh (`Network-First` cho HTML, `Cache-First` cho assets, bỏ qua API Gemini), cùng [`pwa.ts`](./src/lib/pwa.ts) và [`PwaUpdateBanner.tsx`](./src/components/layout/PwaUpdateBanner.tsx) (`z-[600]`) báo *"Đã có phiên bản TORA mới — Cập nhật ngay"* để người dùng chủ động reload.
- **Chèn & chỉnh kích thước ảnh ngay dưới câu hỏi + Ảnh trong Ghi chú:** Đưa nút và khung chọn/dán ảnh (`Ctrl+V`) lên ngay dưới đề bài trong [`QuizReadingView.tsx`](./src/components/quiz/QuizReadingView.tsx), bổ sung thanh trượt + 4 nút chọn nhanh kích thước (`25% / 50% / 75% / 100%`) trong [`QuestionImagesBlock.tsx`](./src/components/quiz/QuestionImagesBlock.tsx), hỗ trợ dán/chọn/chỉnh cỡ ảnh & ghi chú chỉ có ảnh trong [`QuestionNotePanel.tsx`](./src/components/quiz/QuestionNotePanel.tsx) và [`NotesHubView.tsx`](./src/components/notes/NotesHubView.tsx), kèm nhúng ảnh đúng tỷ lệ vào file xuất Word (`.doc`) và Markdown (`.md`) tại [`exportNotes.ts`](./src/lib/exportNotes.ts).
- **Chuẩn MinMin, Mức độ & Nguồn trích dẫn:** Mở rộng schema câu hỏi (`origin`, `level`, `basedOn`, `trapNote`, `source`, `images`, tương thích ngược 100% với JSON cũ), hiển thị huy hiệu `MinMin`/`Phát triển thêm`, mức độ, hộp cảnh báo bẫy `trapNote` và khối nguồn `source` (lọc URL chỉ chấp nhận `http`/`https`) **chỉ sau khi chọn đáp án** qua [`QuestionFeedbackMeta.tsx`](./src/components/quiz/QuestionFeedbackMeta.tsx).
- **Import nối tiếp 50 câu/lần:** Thêm chế độ **"Import nối tiếp vào bài có sẵn"** trong [`ImportLessonModal.tsx`](./src/components/library/ImportLessonModal.tsx) và `parseLessonAppendJson` trong [`lessonParser.ts`](./src/lib/lessonParser.ts) (tự bóc dòng kiểm tra + code fence, gộp `sections` mới, lọc trùng `question.id`, bảo toàn câu cũ/ghi chú/câu đã lưu).
- **Ảnh minh họa câu hỏi & Lightbox:** Thêm [`imageUtils.ts`](./src/lib/imageUtils.ts) (nén/resize client-side tối đa `1280px`, giới hạn `4 ảnh/câu`) và [`QuestionImagesBlock.tsx`](./src/components/quiz/QuestionImagesBlock.tsx) cho phép chọn ảnh từ máy/iPad hoặc dán (`Ctrl+V`), phóng to Lightbox (`z-[1000]`) và xóa ảnh ngay trong `QuizReadingView` và `EditLessonModal`.
- **Gemini Skill `tora-quiz-builder` & AI trích nguồn:** Nâng cấp [`prompts.ts`](./src/lib/prompts.ts) với hướng dẫn Skill 2 bước (50 câu/lần, vá mâu thuẫn lệch giáo trình, giữ nguyên `A–E`) và ép `AiDrawer`, `TermLookupPopover`, `LessonSummaryView` ưu tiên giáo trình + luôn kết thúc bằng mục `📚 Nguồn:`.

### Fixed
- Sửa lỗi hiển thị Markdown thô (`###`, `|---|`, `**...**`, `* **...**`) trong Ghi chú câu hỏi (`QuestionNotePanel`), Kho Ghi chú (`NotesHubView`) và file xuất Word `.doc` (`exportNotes.ts`) bằng [`RichAiText`](./src/components/ui/RichAiText.tsx) và parser Markdown/LaTeX.
- Sửa lỗi hiển thị Markdown thô (bảng `|...|`, `**in đậm**`, `*in nghiêng*`, trích dẫn `>`, danh sách) và mã LaTeX/HTML entity (`$\rightarrow$`, `\ge`, `\le`, `&gt;`, `&lt;`, `Ca^{2+}`, `H_2O`...) trong phản hồi AI tại `AiDrawer`, `TermLookupPopover` và `LessonSummaryView` bằng [`normalizeAiText`](./src/lib/aiFormat.ts) và [`RichAiText`](./src/components/ui/RichAiText.tsx).
- Cố định cụm nút ký hiệu *Làm lại câu sai* & *Làm lại tất cả* ở thanh điều hướng dưới cùng của màn hình làm bài (giữa *Câu trước* và *Câu tiếp*) và sửa logic `buildRedoWrongAttempt` để giữ nguyên câu đã đúng cùng các câu chưa làm.

### Changed
- Chuyển `AiDrawer` (Hỏi AI theo câu hỏi) sang mặc định dùng tier `fast` (`gemini-3.1-flash-lite` → `gemini-3.5-flash-lite`, ~1–2s, 15 RPM / 500 RPD mỗi model) và cập nhật [SPEC.md](./SPEC.md); nâng cấp cơ chế dò `ListModels` (cache 5 phút), bỏ qua `404` tức thì và nhảy thẳng sang `flash-lite` khi model nặng quá giờ.
- Nâng cấp lõi gọi AI [geminiClient.ts](./src/lib/geminiClient.ts) theo chuẩn Client-side BYOK từ `NEWone`: gọi REST API qua `?key=...` (tránh CORS preflight header), tách khóa lưu riêng `tora_gemini_api_key` kèm lọc ký tự ẩn `/[^\x21-\x7E]/g`, áp dụng chuỗi `TIER_MODEL_KEYWORDS` (`fast`/`advanced`/`deep`), tổng deadline (`15s/30s/35s`), nghỉ `500ms` khi failover, bổ sung `GeminiClientError`, `cleanGeminiJsonText`, `callGeminiJson<T>` và hiển thị `model · latencyMs` trên các màn hình AI.

### Added
- Workflow CI/CD GitHub Actions (`.github/workflows/deploy.yml`) tự động chạy 3 cổng kiểm thử (`tsc`, `vitest`, `vite build`) và triển khai ứng dụng tĩnh lên GitHub Pages khi cập nhật nhánh `main`.
- Màn hình Tổng kết cuối bài (`LessonSummaryView`): đánh giá Đạt/Chưa đạt theo ngưỡng tùy chỉnh, bảng phân tích từng `section` gắn nhãn *Cần ôn tập ưu tiên*, nhận xét AI (`deep`) kèm nút Copy Prompt và Làm lại câu sai / Làm lại tất cả.
- Trung tâm Ghi chú (`NotesHubView`): tìm kiếm bất biến, lọc theo Môn học / Bài học, sửa/xóa ghi chú có xác nhận và xuất file Word (`.doc` UTF-8) hoặc Markdown (`.md`).
- Trợ lý học tập theo câu: `AiDrawer` (`z-[800]`, `createPortal`, không `role="dialog"`, không lưu lịch sử chat), `TermLookupPopover` (`z-[900]`, nút nổi `Tra thuật ngữ` cho iPad/Safari) và `QuestionNotePanel` (thêm/sửa/xóa có xác nhận).
- Màn hình Pre-Start (`PreStartSheet`) và Màn hình Làm bài (`QuizReadingView` + `QuestionGridSheet` `z-[700]`): hỗ trợ Luyện tập nhanh & Thi thử có đồng hồ đếm ngược tự nộp, ẩn `section` trước khi trả lời, lưới ký hiệu số câu, phím tắt bàn phím (`A–E`/`1–5`, `←`/`→`, `S`) và lưu nháp tự động.
- Trang chủ Thư viện 2 cấp (`HomeLibraryView`), Sửa/Xóa bài học (`EditLessonModal` giữ nguyên `question.id`), Bài mẫu Y khoa (*Nội khoa — Tim mạch*), Nạp JSON (`ImportLessonModal` cho chọn thư mục hoặc gõ môn mới tại chỗ + Copy Prompt mẫu Gemini) và Cài đặt / Sao lưu (`SettingsView` + Backup JSON).
- Cổng AI duy nhất `src/lib/geminiClient.ts` (`callGeminiWithFallback`, `resolveGeminiApiKey`, phân tầng `fast`/`advanced`/`deep`, lọc model, `401/403` fast-fail, fallback) kèm unit test `src/__tests__/geminiClient.test.ts`.
- Lớp Domain Types (`src/types/`), IndexedDB Storage Adapter (`src/lib/storage.ts` bọc `try/catch` + fallback bộ nhớ tạm + xóa thư mục bảo toàn 100% bài học), JSON Lesson Parser (`src/lib/lessonParser.ts`), Prompt Generator, Thống kê & Xuất file kèm unit tests (`storage.test.ts`, `lessonParser.test.ts`, `quizStats.test.ts`).

### Changed
- Đồng bộ toàn bộ hệ thiết kế [DESIGN.md](./DESIGN.md) theo gói xuất từ Google Stitch: chuyển Light Mode sang **Warm Paper (`#FAF8F5` / `#FFFFFF` / `#F3EFEA`)**, màu nhấn chính **Warm Amber (`#D97706`)**, và Dark Mode **Espresso Charcoal (`#141311` / `#1E1C19` / `#26231F`, chữ `#F4F2EC`, đúng `#63D99F`, sai `#F48C94`)**.
- Cập nhật [SPEC.md](./SPEC.md) hoàn chỉnh sau phiên `/grill-me` (bổ sung bài mẫu Y khoa, sửa/xóa bài học, tạo môn mới tại chỗ khi nạp JSON, nút nổi Tra thuật ngữ iPad/Safari và cấu trúc xuất Word).

### Added (Nền móng)
- Tầng Theme Local-first (`src/lib/theme.ts`, `src/hooks/useTheme.ts`, anti-FOUC init trong `index.html`) hỗ trợ chuyển mượt Light / Dark Mode với `localStorage` bọc `try/catch` (an toàn cho Safari Private Mode), kèm unit test `src/__tests__/theme.test.ts`.
- Khung giao diện điều hướng nền tảng chuẩn Safari iPadOS (`h-[100dvh]`, vùng chạm tối thiểu `44×44px`, safe-area cục bộ trên thanh điều hướng dưới): `AppShell`, `TopAppBar`, `BottomNavBar`.
- Bộ UI component dùng chung tuân thủ 5 trạng thái UX và token `--tora-*`: `Icon`, `Button`, `Card`, `Badge`, `EmptyState`, `SkeletonCard`, `ErrorBanner`, `ConfirmModal`, `BottomSheet`, `Modal`.
- Khởi tạo khung dự án **TORA** với Vite, React, TypeScript, Tailwind CSS và Vitest (`dev`, `build`, `test`, `typecheck`), tài liệu `AGENTS.md`, `DESIGN.md`, `SPEC.md`, `TASKS.md` và 3 Workspace Skills trong `.agents/skills/`.
