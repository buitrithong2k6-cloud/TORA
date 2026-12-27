# DESIGN.md — Hệ thiết kế TORA

> Triết lý thị giác: **Dual Palette — Magenta Berry (Mặc định) × Sky Cerulean** (đủ cả Light Mode và Dark Mode) — Dịu mắt, tương phản cao chuẩn học thuật Y khoa, cho phép người dùng tự do chuyển đổi giữa 2 bảng màu chủ đạo mà vẫn giữ nguyên cấu trúc và trải nghiệm 60fps.

---

## 1. Bảng Token CSS (`--tora-*`)

Toàn bộ màu sắc, bề mặt, bo góc và chuyển động bắt buộc dùng CSS Custom Properties `--tora-*` (không hardcode mã hex rời rạc trong component). Chế độ sáng/tối điều khiển qua lớp `.dark` trên `<html>`, còn bảng màu chủ đạo điều khiển qua thuộc tính `data-palette="berry" | "sky"` trên `<html>` (mặc định `berry`).

### 1.1. Bảng màu 1: Magenta Berry (Mặc định — `data-palette="berry"`)

| Token | Light Mode | Dark Mode (`.dark`) | Vai trò sử dụng |
| :--- | :--- | :--- | :--- |
| `--tora-bg-canvas` | `#FFF8FA` | `#141113` | Nền tổng thể (Blush White / Plum Charcoal) |
| `--tora-bg-surface` | `#FFFFFF` | `#1E191C` | Bề mặt thẻ nội dung chính, card câu hỏi, Top/Bottom bar |
| `--tora-bg-surface-muted` | `#F3EBF8` | `#262024` | Bề mặt phụ, track tiến độ, chip lọc, khung giải thích |
| `--tora-bg-surface-hover` | `#EDE5F2` | `#2E272C` | Trạng thái hover nhẹ trên bề mặt |
| `--tora-border-subtle` | `rgba(30, 27, 36, 0.09)` | `rgba(245, 240, 243, 0.08)` | Viền siêu mảnh tách lớp thẻ |
| `--tora-border-strong` | `rgba(30, 27, 36, 0.18)` | `rgba(245, 240, 243, 0.17)` | Viền khi hover, focus hoặc ngăn cách rõ |
| `--tora-text-primary` | `#1E1B24` | `#F5F0F3` | Tiêu đề, nội dung câu hỏi, đáp án |
| `--tora-text-secondary` | `#594047` | `#B7A9B1` | Nhãn phụ, mô tả, metadata |
| `--tora-text-muted` | `#8D6F77` | `#8B7B84` | Placeholder, chú thích ít ưu tiên |
| `--tora-accent-primary` | `#DB2777` | `#DB2777` | **Magenta Berry** — Primary CTA, thanh tiến độ, trạng thái chọn |
| `--tora-accent-primary-hover` | `#BE185D` | `#F472B6` | Hover/nhấn mạnh của Primary CTA |
| `--tora-accent-primary-active` | `#9D174D` | `#BE185D` | Active/Press của Primary CTA |
| `--tora-accent-soft-bg` | `rgba(219, 39, 119, 0.11)` | `rgba(244, 114, 182, 0.16)` | Nền dịu cho icon container, chip/tab đang chọn |
| `--tora-accent-fg` | `#B7005E` | `#F472B6` | Chữ/icon chủ đạo tương phản cao |
| `--tora-text-on-accent` | `#FFFFFF` | `#FFFFFF` | Chữ trắng sắc nét trên nền `#DB2777` |
| `--tora-accent-info` | `#7C3AED` | `#C4B5FD` | Nhãn mục giáo trình / điểm nhấn thông tin |
| `--tora-accent-info-bg` | `rgba(124, 58, 237, 0.10)` | `rgba(196, 181, 253, 0.15)` | Nền badge thông tin |
| `--tora-focus-ring` | `rgba(219, 39, 119, 0.42)` | `rgba(244, 114, 182, 0.50)` | Viền focus bàn phím chuẩn accessibility |

### 1.2. Bảng màu 2: Sky Cerulean (`data-palette="sky"`)

| Token | Light Mode | Dark Mode (`.dark`) | Vai trò sử dụng |
| :--- | :--- | :--- | :--- |
| `--tora-bg-canvas` | `#F5FAFF` | `#0F141A` | Nền tổng thể (Cool Sky White / Deep Slate Charcoal) |
| `--tora-bg-surface` | `#FFFFFF` | `#171E26` | Bề mặt thẻ nội dung chính, card câu hỏi, Top/Bottom bar |
| `--tora-bg-surface-muted` | `#EBF4FF` | `#1E2732` | Bề mặt phụ, track tiến độ, chip lọc, khung giải thích |
| `--tora-bg-surface-hover` | `#DFEEFF` | `#25303D` | Trạng thái hover nhẹ trên bề mặt |
| `--tora-border-subtle` | `rgba(15, 23, 42, 0.08)` | `rgba(240, 246, 252, 0.08)` | Viền siêu mảnh tách lớp thẻ |
| `--tora-border-strong` | `rgba(15, 23, 42, 0.18)` | `rgba(240, 246, 252, 0.17)` | Viền khi hover, focus hoặc ngăn cách rõ |
| `--tora-text-primary` | `#0F172A` | `#F0F6FC` | Tiêu đề, nội dung câu hỏi, đáp án |
| `--tora-text-secondary` | `#475569` | `#A5B4C6` | Nhãn phụ, mô tả, metadata |
| `--tora-text-muted` | `#64748B` | `#7B8CA0` | Placeholder, chú thích ít ưu tiên |
| `--tora-accent-primary` | `#0284C7` | `#0284C7` | **Sky Cerulean** — Primary CTA, thanh tiến độ, trạng thái chọn |
| `--tora-accent-primary-hover` | `#0369A1` | `#38BDF8` | Hover/nhấn mạnh của Primary CTA |
| `--tora-accent-primary-active` | `#075985` | `#0369A1` | Active/Press của Primary CTA |
| `--tora-accent-soft-bg` | `rgba(2, 132, 199, 0.11)` | `rgba(56, 189, 248, 0.15)` | Nền dịu cho icon container, chip/tab đang chọn |
| `--tora-accent-fg` | `#0369A1` | `#38BDF8` | Chữ/icon chủ đạo tương phản cao |
| `--tora-text-on-accent` | `#FFFFFF` | `#FFFFFF` | Chữ trắng sắc nét trên nền `#0284C7` |
| `--tora-accent-info` | `#006194` | `#93CCFF` | Nhãn mục giáo trình / điểm nhấn thông tin |
| `--tora-accent-info-bg` | `rgba(0, 97, 148, 0.10)` | `rgba(147, 204, 255, 0.14)` | Nền badge thông tin |
| `--tora-focus-ring` | `rgba(2, 132, 199, 0.40)` | `rgba(56, 189, 248, 0.50)` | Viền focus bàn phím chuẩn accessibility |

### 1.3. Semantic Status Tokens (Dùng chung cho cả 2 bảng màu — tách biệt màu chủ đạo)

| Nhóm trạng thái | Token | Light Mode | Dark Mode | Ý nghĩa |
| :--- | :--- | :--- | :--- | :--- |
| **Đúng (Emerald)** | `--tora-status-correct-fg` | `#16794B` | `#63D99F` | Chữ/icon đáp án đúng, đạt mốc |
| | `--tora-status-correct-bg` | `rgba(22, 121, 75, 0.10)` | `rgba(99, 217, 159, 0.12)` | Nền thẻ đáp án đúng |
| | `--tora-status-correct-border` | `rgba(22, 121, 75, 0.35)` | `rgba(99, 217, 159, 0.45)` | Viền thẻ đáp án đúng |
| | `--tora-status-correct-on` | `#FFFFFF` | `#0F0E0C` | Chữ trên keycap đáp án đúng |
| **Sai (Coral/Rose)** | `--tora-status-wrong-fg` | `#C83E4D` | `#F48C94` | Chữ/icon đáp án sai, mục yếu |
| | `--tora-status-wrong-bg` | `rgba(200, 62, 77, 0.10)` | `rgba(244, 140, 148, 0.12)` | Nền thẻ đáp án sai |
| | `--tora-status-wrong-border` | `rgba(200, 62, 77, 0.35)` | `rgba(244, 140, 148, 0.45)` | Viền thẻ đáp án sai |
| | `--tora-status-wrong-on` | `#FFFFFF` | `#0F0E0C` | Chữ trên keycap đáp án sai |
| **Gắn cờ / Cảnh báo (Amber)** | `--tora-status-flag-fg` | `#B45309` | `#F2D675` | Chữ/icon câu đã lưu, cảnh báo dễ nhầm |
| | `--tora-status-flag-bg` | `rgba(217, 119, 6, 0.12)` | `rgba(242, 214, 117, 0.14)` | Nền chip/thẻ gắn cờ |
| | `--tora-status-flag-border` | `rgba(180, 83, 9, 0.30)` | `rgba(242, 214, 117, 0.32)` | Viền chip/thẻ gắn cờ |

### 1.4. Typography, Bo góc, Z-Index & Chuyển động Tokens

| Token | Giá trị | Ghi chú |
| :--- | :--- | :--- |
| `--tora-font-sans` | `'Plus Jakarta Sans', system-ui, -apple-system, sans-serif` | Font UI & đọc câu hỏi Y khoa (weights 400, 500, 600, 700, 800) |
| `--tora-font-mono` | `'JetBrains Mono', ui-monospace, SFMono-Regular, monospace` | Đồng hồ, điểm số, số câu, mã câu hỏi (weights 400, 500, 600) |
| `--tora-radius-card` | `20px` | Bo góc chuẩn cho card nội dung |
| `--tora-radius-bento` | `24px` | Bo góc Bento card lớn, Reading card, Bottom Sheet |
| `--tora-radius-control` | `12px` | Bo góc nút bấm, ô nhập liệu |
| `--tora-radius-option` | `14px` | Bo góc thẻ phương án trả lời A/B/C/D |
| `--tora-radius-pill` | `9999px` | Chip trạng thái, badge điểm, thanh tiến trình |
| `--tora-duration-tap` | `150ms` | Phản hồi chạm & chuyển trạng thái |
| `--tora-ease-standard` | `cubic-bezier(0.2, 0.8, 0.2, 1)` | Đường cong chuyển động 60fps |

---

## 2. Quy chuẩn Typography & Tương phản

- **Hỗ trợ tiếng Việt đầy đủ:** Nạp `Plus Jakarta Sans` (`400,500,600,700,800`) và `JetBrains Mono` (`400,500,600`) từ Google Fonts trong `index.html`.
- **Thang chữ chuẩn Stitch:**
  - `headline-lg`: `32px / 40px` (`700`, `-0.02em`) — Desktop; `26px / 34px` (`700`) — Mobile.
  - `headline-md`: `24px / 32px` (`600`, `-0.015em`); `headline-sm`: `20px / 28px` (`600`, `-0.01em`).
  - `body-lg`: `18px / 28px` (`400`); `body-md`: `16px / 26px` (`400`); `body-sm`: `14px / 22px` (`400`).
  - `label-lg`: `15px / 20px` (`600`); `label-md`: `13px / 18px` (`600`).
  - `mono-lg`: `20px / 28px` (`600`); `mono-md`: `14px / 20px` (`500`); `mono-sm`: `12px / 16px` (`500`).
- **Tabular Numerals:** Toàn bộ số đếm, điểm số, đồng hồ dùng `JetBrains Mono` kết hợp `font-variant-numeric: tabular-nums`.
- **Reading Comfort:** Câu hỏi Y khoa dài giới hạn độ rộng tối đa `68ch`, `line-height` thoáng (`1.6`).

---

## 3. Quy chuẩn UI/UX 60fps, Safari iPadOS & Thang Z-Index

### 3.1. Hiệu năng & Tương tác chạm
- **Phản hồi chạm `150ms`:** Nút bấm, thẻ bài tập, phương án trả lời dùng `transition-transform duration-150 ease-out active:scale-[0.98]`. Tôn trọng `@media (prefers-reduced-motion: reduce)`.
- **Vùng chạm tối thiểu `44×44px`:** Mọi phần tử tương tác (button, tab, option card, icon action, switch) phải có kích thước chạm tối thiểu `44px × 44px`.
- **Khung nhìn `h-[100dvh]` & Safe Area Safari iPadOS:**
  - App shell dùng `h-[100dvh]` với vùng cuộn nội bộ để không lệch khung trên Safari iOS/iPadOS.
  - **Cấm gắn `env(safe-area-inset-*)` lên `body`**; chỉ áp dụng cục bộ trên `BottomNavBar` / sticky footer (`padding-bottom: max(0.5rem, env(safe-area-inset-bottom))`).

### 3.2. Kiến trúc Bố cục Tối giản & Menu Bánh răng
- **Thanh trên cùng (`TopAppBar`):** Bỏ hoàn toàn thanh tab giữa và `BottomNavBar` trên mobile.
  - **Trái:** Nút `[Logo] TORA` (bấm vào quay về Thư viện môn học).
  - **Phải:** Chỉ gồm 2 nút icon: **Sáng/Tối** (`sun`/`moon`) và **Bánh răng `⚙`** (mở `SettingsDrawer`).
- **Thư viện (`Home / Library`):** Bento Grid (`max-w-5xl` trên desktop, single-column trên mobile). Nút `Thêm môn học` và `Nạp JSON` đặt cạnh tiêu đề. Môn học / Thư mục con gom thao tác vào nút **`⋯`**; Bài học giữ **`Ôn tập`** + **`⋯`**.
- **Drawer Cài đặt (`SettingsDrawer`):** Trượt bên phải (`max-w-sm`, Sheet trên mobile, `z-[750]`), kiểu **Accordion 6 dòng tối giản** (*Ghi chú*, *Giao diện*, *Đồng bộ Google*, *Gemini API Key*, *Ngưỡng chấm điểm*, *Sao lưu JSON*). Badge trạng thái dạng chấm tròn + nhãn **1 dòng (`whitespace-nowrap`)**.
- **Cài đặt trước khi làm bài (`Pre-Start Setup`):** Bottom Sheet (`z-[700]`) có banner *Tiếp tục làm dở*, chọn 2 chế độ (*Luyện tập nhanh* / *Thi thử*), phạm vi câu, công tắc xáo trộn, nút `Bắt đầu`.
- **Màn hình Làm bài (`Quiz Reading Surface`):** Khung đọc tập trung `max-w-[760px]` giữa trang, giữ nút `‹ Thoát` riêng, thanh tiến độ theo bảng màu chủ đạo, chỉ số riêng từng bài (`Tổng | Đúng | Sai | Đã lưu`), lưới ký hiệu câu đóng mở gọn, hộp giải thích hậu đáp án, nút làm lại câu sai / làm lại tất cả.
- **Tổng kết & AI Review (`Lesson Summary`):** Thẻ điểm số + badge Đạt/Chưa đạt, bảng phân tích theo từng chuyên mục (`sections`), thẻ Nhận xét từ AI + nút Copy Prompt.
- **Kho Ghi chú (`Notes Hub`):** Truy cập qua mục *Ghi chú* trong `SettingsDrawer`. Tìm kiếm, chip lọc môn học, **1 nút `Xuất ▾`** (*Word (.doc)* / *Markdown (.md)*), thẻ ghi chú hỗ trợ sửa trực tiếp (inline edit) & xóa có xác nhận.
- **Quy tắc Zero Subtitle:** Không hiển thị các dòng chữ giải thích/tóm tắt cách dùng nhỏ ngay dưới tiêu đề lớn, các mục Cài đặt hay Empty State (giữ nguyên dữ liệu học thuật câu hỏi, giải thích đáp án và cảnh báo an toàn trong `ConfirmModal`).

### 3.3. Thang `z-index` chuẩn
- Sticky Header / Footer: `z-40`
- Popover/Dropdown menu (`⋯`, `Xuất ▾`): `z-50`
- Bottom Sheet (Pre-Start Setup, Bảng ký hiệu câu mobile): `z-[700]`
- Settings Drawer (`SettingsDrawer`): `z-[750]`
- AI Drawer (`createPortal`, không dùng `role="dialog"` để bôi đen tra từ): `z-[800]`
- Popover tra thuật ngữ Y khoa (`TermLookupPopover`): `z-[900]`
- Modal hệ thống (Xác nhận xóa, Import JSON, Lightbox ảnh): `z-[1000]`
- Interactive Spotlight Tour (`TourOverlay` — phủ trên `SettingsDrawer` và UI thường): `z-[1100]`

---

## 4. Quy chuẩn 5 Trạng thái UX Bắt buộc

Mọi màn hình và luồng dữ liệu trong TORA phải thiết kế đủ 5 trạng thái:

1. **Default / Focus:** Thứ bậc thị giác rõ ràng, nổi bật 1 hành động chính Warm Amber `#D97706`.
2. **Loading (chống CLS):** Skeleton giữ nguyên chiều cao/tỷ lệ khung thẻ thật (`SkeletonCard`), không giật bố cục.
3. **Empty State có CTA:** Thông điệp rõ ràng kèm CTA hành động kế tiếp (`EmptyState`, VD: *Nạp file JSON* & *Copy Prompt mẫu cho Gemini*).
4. **Error + Retry:** Thông báo lỗi thân thiện kèm nút **Thử lại** (`ErrorBanner`), không làm trắng màn hình hay mất dữ liệu.
5. **Xác nhận xóa (Destructive Confirmation):** Modal xác nhận (`ConfirmModal` ở `z-[1000]`) cho mọi thao tác xóa; khi xóa thư mục phải nêu rõ **toàn bộ bài tập bên trong được bảo toàn an toàn**.
