# DESIGN.md — Hệ thiết kế TORA

> Triết lý thị giác: **Warm Paper (Giấy ấm) × Warm Amber × Espresso Charcoal Dark** — Dịu mắt, tương phản cao, giảm ánh sáng xanh cho các phiên đọc câu hỏi Y khoa kéo dài và phản hồi xúc giác mượt 60fps. Đồng bộ 100% từ bộ thiết kế Google Stitch của TORA.

---

## 1. Bảng Token CSS (`--tora-*`)

Toàn bộ màu sắc, bề mặt, bo góc và chuyển động bắt buộc dùng CSS Custom Properties `--tora-*` (không hardcode mã hex rời rạc trong component).

### 1.1. Light Mode — Warm Paper (Giấy ấm, Mặc định)

| Token | Giá trị | Vai trò sử dụng |
| :--- | :--- | :--- |
| `--tora-bg-canvas` | `#FAF8F5` | Nền kem giấy ấm tổng thể, giảm ánh sáng xanh khi đọc dài |
| `--tora-bg-surface` | `#FFFFFF` | Bề mặt thẻ nội dung chính, card câu hỏi, bento block, Top/Bottom bar |
| `--tora-bg-surface-muted` | `#F3EFEA` | Bề mặt phụ, thanh tiến độ track, chip bộ lọc, khung giải thích |
| `--tora-bg-surface-hover` | `#ECE7E0` | Trạng thái hover nhẹ trên bề mặt ấm |
| `--tora-border-subtle` | `rgba(31, 26, 20, 0.08)` | Viền ấm siêu mảnh tách lớp thẻ |
| `--tora-border-strong` | `rgba(31, 26, 20, 0.18)` | Viền khi hover, focus hoặc ngăn cách rõ |
| `--tora-text-primary` | `#1F1A14` | Charcoal Ink — tiêu đề, nội dung câu hỏi, đáp án |
| `--tora-text-secondary` | `#6B635B` | Warm Muted — nhãn phụ, mô tả, metadata |
| `--tora-text-muted` | `#8E8479` | Placeholder, chú thích ít ưu tiên |
| `--tora-accent-primary` | `#D97706` | **Warm Amber** — Primary CTA (`+ Nạp JSON`, `Ôn tập`, `Bắt đầu`, `Làm lại câu sai`, `Xuất Word`, `Tiếp`), thanh tiến trình, trạng thái chọn, tab BottomNav đang chọn |
| `--tora-accent-primary-hover` | `#B45309` | Amber Deep — hover/nhấn mạnh của Primary CTA |
| `--tora-accent-primary-active` | `#92400E` | Trạng thái active/press của Primary CTA |
| `--tora-accent-soft-bg` | `rgba(217, 119, 6, 0.12)` | Nền hổ phách dịu cho icon container, chip/card đang chọn |
| `--tora-accent-fg` | `#B45309` | Chữ/icon hổ phách tương phản cao trên nền sáng hoặc nền soft |
| `--tora-text-on-accent` | `#FFFFFF` | Chữ trắng sắc nét trên nền `#D97706` / `#B45309` |
| `--tora-accent-info` | `#006096` | Tertiary Blue — chỉ số điểm số / xu hướng |
| `--tora-accent-info-bg` | `rgba(0, 96, 150, 0.10)` | Nền badge điểm số |
| `--tora-focus-ring` | `rgba(217, 119, 6, 0.40)` | Viền focus bàn phím chuẩn accessibility |
| `--tora-shadow-card` | `0 1px 2px rgba(31, 26, 20, 0.04), 0 4px 12px rgba(31, 26, 20, 0.03)` | Bóng đổ cực nhẹ cho thẻ nổi trên giấy ấm |
| `--tora-scrim` | `rgba(20, 19, 17, 0.48)` | Lớp phủ nền cho Bottom Sheet / Modal |

### 1.2. Dark Mode (`.dark` — Espresso Charcoal)

| Token | Giá trị | Vai trò sử dụng |
| :--- | :--- | :--- |
| `--tora-bg-canvas` | `#141311` | Nền Espresso Charcoal trầm sâu, đọc ban đêm dịu mắt |
| `--tora-bg-surface` | `#1E1C19` | Bề mặt thẻ chính hòa quyện không viền gắt |
| `--tora-bg-surface-muted` | `#26231F` | Bề mặt phụ, thanh công cụ, khung giải thích, ô đáp án chưa chọn |
| `--tora-bg-surface-hover` | `#2E2A25` | Trạng thái hover thẻ/nút phụ |
| `--tora-border-subtle` | `rgba(255, 255, 255, 0.07)` | Viền siêu mảnh tách lớp không gây chói |
| `--tora-border-strong` | `rgba(255, 255, 255, 0.16)` | Viền khi hover hoặc ngăn cách rõ |
| `--tora-text-primary` | `#F4F2EC` | Chữ chính (trắng ngà ấm, tương phản cao) |
| `--tora-text-secondary` | `#A39E93` | Chữ phụ, mô tả, metadata |
| `--tora-text-muted` | `#7C766C` | Placeholder, chú thích thứ cấp |
| `--tora-accent-primary` | `#D97706` | **Warm Amber** — đồng bộ sắc hổ phách ấm cho CTA chính, thanh tiến trình, trạng thái đang chọn & BottomNav active |
| `--tora-accent-primary-hover` | `#F59E0B` | Amber Bright — hover của Primary CTA trên nền tối |
| `--tora-accent-primary-active` | `#B45309` | Active/Press của Primary CTA |
| `--tora-accent-soft-bg` | `rgba(217, 119, 6, 0.15)` | Nền hổ phách trầm cho icon container, card/chip đang chọn |
| `--tora-accent-fg` | `#F59E0B` | Chữ/icon hổ phách sáng rõ trên nền Espresso |
| `--tora-text-on-accent` | `#FFFFFF` | Chữ trắng trên nền nút CTA `#D97706` |
| `--tora-accent-info` | `#8FD5FF` | Tertiary Blue sáng dịu cho badge điểm số trên nền tối |
| `--tora-accent-info-bg` | `rgba(143, 213, 255, 0.14)` | Nền badge điểm số |
| `--tora-focus-ring` | `rgba(245, 158, 11, 0.50)` | Viền focus bàn phím tương phản cao |
| `--tora-shadow-card` | `0 2px 12px rgba(0, 0, 0, 0.28)` | Bóng đổ nhẹ giữ chiều sâu trên nền tối |
| `--tora-scrim` | `rgba(0, 0, 0, 0.62)` | Lớp phủ nền cho Bottom Sheet / Modal |

### 1.3. Semantic Status Tokens (Light & Dark)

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
| **Gắn cờ / Cần ôn (Amber/Gold)** | `--tora-status-flag-fg` | `#B45309` | `#F2D675` | Chữ/icon câu đã lưu, cảnh báo ôn tập |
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

### 3.2. Kiến trúc Bố cục & 5 Màn hình Stitch
- **Thư viện (`Home / Library`):** Bento Grid (`max-w-5xl` trên desktop, single-column trên mobile), TopAppBar có logo TORA + chuyển theme + nút `+ Nạp JSON`, BottomNavBar 3 tab (`Thư viện`, `Ghi chú`, `Cài đặt`) trên mobile (tích hợp tab điều hướng trên header ở desktop).
- **Cài đặt trước khi làm bài (`Pre-Start Setup`):** Bottom Sheet (`z-[700]`) có banner *Tiếp tục làm dở*, chọn 2 chế độ (*Luyện tập nhanh* / *Thi thử*), phạm vi câu, công tắc xáo trộn, nút `Bắt đầu`.
- **Màn hình Làm bài (`Quiz Reading Surface`):** Khung đọc tập trung `max-w-[760px]` giữa trang, thanh tiến độ Warm Amber, chỉ số riêng từng bài (`Tổng | Đúng | Sai | Đã lưu`), lưới ký hiệu câu đóng mở gọn, hộp giải thích hậu đáp án, nút làm lại câu sai / làm lại tất cả.
- **Tổng kết & AI Review (`Lesson Summary`):** Thẻ điểm số + badge Đạt/Chưa đạt, bảng phân tích theo từng chuyên mục (`sections`), thẻ Nhận xét từ AI + nút Copy Prompt.
- **Kho Ghi chú (`Notes Hub`):** Tìm kiếm, chip lọc môn học, nút `Xuất Word (.doc)` & `Xuất Markdown (.md)`, thẻ ghi chú hỗ trợ sửa trực tiếp (inline edit) & xóa có xác nhận.

### 3.3. Thang `z-index` chuẩn
- Sticky Header / BottomNav: `z-40` / `z-50`
- Bottom Sheet (Pre-Start Setup, Bảng ký hiệu câu mobile): `z-[700]`
- AI Drawer (`createPortal`, không dùng `role="dialog"` để bôi đen tra từ): `z-[800]`
- Popover tra thuật ngữ Y khoa (`TermLookupPopover`): `z-[900]`
- Modal hệ thống (Xác nhận xóa, Import JSON): `z-[1000]`

---

## 4. Quy chuẩn 5 Trạng thái UX Bắt buộc

Mọi màn hình và luồng dữ liệu trong TORA phải thiết kế đủ 5 trạng thái:

1. **Default / Focus:** Thứ bậc thị giác rõ ràng, nổi bật 1 hành động chính Warm Amber `#D97706`.
2. **Loading (chống CLS):** Skeleton giữ nguyên chiều cao/tỷ lệ khung thẻ thật (`SkeletonCard`), không giật bố cục.
3. **Empty State có CTA:** Thông điệp rõ ràng kèm CTA hành động kế tiếp (`EmptyState`, VD: *Nạp file JSON* & *Copy Prompt mẫu cho Gemini*).
4. **Error + Retry:** Thông báo lỗi thân thiện kèm nút **Thử lại** (`ErrorBanner`), không làm trắng màn hình hay mất dữ liệu.
5. **Xác nhận xóa (Destructive Confirmation):** Modal xác nhận (`ConfirmModal` ở `z-[1000]`) cho mọi thao tác xóa; khi xóa thư mục phải nêu rõ **toàn bộ bài tập bên trong được bảo toàn an toàn**.
