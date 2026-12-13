# DESIGN.md — Hệ thiết kế TORA

> Triết lý thị giác: **Wise × DeepSeek Blend × Espresso Dark** — Sắc nét, ấm áp, tập trung đọc hiểu sâu và phản hồi xúc giác mượt 60fps cho trải nghiệm luyện tập trắc nghiệm cá nhân.

---

## 1. Bảng Token CSS (`--tora-*`)

Toàn bộ màu sắc, bề mặt, khoảng bo góc và chuyển động phải dùng CSS Custom Properties `--tora-*` (không hardcode hex rời rạc trong component).

### 1.1. Light Mode (Mặc định)

| Token | Giá trị | Vai trò sử dụng |
| :--- | :--- | :--- |
| `--tora-bg-canvas` | `#F2F5F0` | Nền trang tổng thể (canvas chính) |
| `--tora-bg-gradient` | `linear-gradient(180deg, #E8F0E5 0%, #F4F6F3 320px, #F2F5F0 100%)` | Lớp chuyển sắc hòa quyện rất nhẹ ở phần đỉnh |
| `--tora-bg-surface` | `#FFFFFF` | Bề mặt thẻ chính, card câu hỏi, bento block |
| `--tora-bg-surface-muted` | `#EDF2EB` | Bề mặt phụ, chip bộ lọc, khung code/JSON nhẹ |
| `--tora-bg-surface-hover` | `#F7FAF5` | Trạng thái hover của card/option |
| `--tora-border-subtle` | `rgba(20, 26, 22, 0.08)` | Viền siêu mảnh tách lớp thẻ |
| `--tora-border-strong` | `rgba(20, 26, 22, 0.16)` | Viền khi hover hoặc ngăn cách rõ |
| `--tora-text-primary` | `#141A16` | Tiêu đề, nội dung câu hỏi, đáp án |
| `--tora-text-secondary` | `#526056` | Nhãn phụ, mô tả, metadata thời gian |
| `--tora-text-muted` | `#748278` | Placeholder, chỉ số ít ưu tiên |
| `--tora-accent-primary` | `#9FE870` | **Wise Lime** — Primary CTA, nút bắt đầu/nộp bài |
| `--tora-accent-primary-hover` | `#8FE05C` | Hover của Primary CTA |
| `--tora-accent-primary-active` | `#7FD24B` | Active/Press của Primary CTA |
| `--tora-text-on-accent` | `#112211` | Chữ đen rừng đậm trên nền `#9FE870` (**CẤM chữ trắng trên nền Lime**) |
| `--tora-accent-warm` | `#E6B83A` | Nhấn phụ / huy hiệu streak / điểm nhấn nhẹ ở Light Mode |
| `--tora-text-on-warm` | `#141A16` | Chữ trên nền `--tora-accent-warm` |
| `--tora-focus-ring` | `rgba(20, 26, 22, 0.35)` | Viền focus bàn phím chuẩn accessibility |
| `--tora-shadow-card` | `0 1px 2px rgba(20, 26, 22, 0.04), 0 8px 24px rgba(20, 26, 22, 0.03)` | Bóng đổ cực nhẹ cho thẻ nổi |

### 1.2. Dark Mode (`.dark` — Espresso Charcoal)

| Token | Giá trị | Vai trò sử dụng |
| :--- | :--- | :--- |
| `--tora-bg-canvas` | `#141311` | Nền Espresso Charcoal trầm dịu mắt |
| `--tora-bg-gradient` | `linear-gradient(180deg, #1B1916 0%, #141311 320px, #141311 100%)` | Chuyển sắc đỉnh rất nhẹ, không loang gắt |
| `--tora-bg-surface` | `#1E1C19` | Bề mặt thẻ chính hòa quyện không viền gắt |
| `--tora-bg-surface-muted` | `#26231F` | Bề mặt phụ, thanh công cụ, badge trung tính |
| `--tora-bg-surface-hover` | `#2B2823` | Trạng thái hover thẻ/đáp án |
| `--tora-border-subtle` | `rgba(255, 255, 255, 0.07)` | Viền siêu mảnh tách lớp không gây chói |
| `--tora-border-strong` | `rgba(255, 255, 255, 0.14)` | Viền khi hover hoặc ngăn cách rõ |
| `--tora-text-primary` | `#F4F2EC` | Chữ chính (trắng ngà ấm, giảm mỏi mắt) |
| `--tora-text-secondary` | `#A39E93` | Chữ phụ, mô tả, metadata |
| `--tora-text-muted` | `#7A756C` | Placeholder, chú thích thứ cấp |
| `--tora-accent-primary` | `#9FE870` | **Wise Lime** — Primary CTA nhất quán hai chế độ |
| `--tora-accent-primary-hover` | `#ADEF82` | Hover của Primary CTA trên nền tối |
| `--tora-accent-primary-active` | `#8BD95A` | Active/Press của Primary CTA |
| `--tora-text-on-accent` | `#112211` | Chữ đen rừng đậm trên nền `#9FE870` (**CẤM chữ trắng trên nền Lime**) |
| `--tora-accent-warm` | `#F2D675` | Vàng kem — nhấn phụ / streak / mục tiêu ngày |
| `--tora-text-on-warm` | `#141311` | Chữ trên nền `--tora-accent-warm` |
| `--tora-focus-ring` | `rgba(159, 232, 112, 0.55)` | Viền focus bàn phím tương phản cao |
| `--tora-shadow-card` | `0 2px 12px rgba(0, 0, 0, 0.28)` | Bóng đổ nhẹ giữ chiều sâu trên nền tối |

### 1.3. Semantic Status Tokens (Light & Dark)

| Nhóm trạng thái | Token | Light Mode | Dark Mode | Ý nghĩa |
| :--- | :--- | :--- | :--- | :--- |
| **Đúng (Emerald dịu)** | `--tora-status-correct-fg` | `#16794B` | `#63D99F` | Chữ/icon đáp án đúng |
| | `--tora-status-correct-bg` | `rgba(22, 121, 75, 0.10)` | `rgba(99, 217, 159, 0.12)` | Nền thẻ đáp án đúng |
| | `--tora-status-correct-border` | `rgba(22, 121, 75, 0.30)` | `rgba(99, 217, 159, 0.30)` | Viền thẻ đáp án đúng |
| **Sai (Coral/Rose dịu)** | `--tora-status-wrong-fg` | `#C83E4D` | `#F48C94` | Chữ/icon đáp án sai |
| | `--tora-status-wrong-bg` | `rgba(200, 62, 77, 0.10)` | `rgba(244, 140, 148, 0.12)` | Nền thẻ đáp án sai |
| | `--tora-status-wrong-border` | `rgba(200, 62, 77, 0.30)` | `rgba(244, 140, 148, 0.30)` | Viền thẻ đáp án sai |
| **Gắn cờ / Cần ôn (Amber/Vàng kem)** | `--tora-status-flag-fg` | `#A66D12` | `#F2D675` | Chữ/icon gắn cờ, câu cần ôn |
| | `--tora-status-flag-bg` | `rgba(230, 184, 58, 0.16)` | `rgba(242, 214, 117, 0.14)` | Nền chip/thẻ gắn cờ |
| | `--tora-status-flag-border` | `rgba(166, 109, 18, 0.30)` | `rgba(242, 214, 117, 0.32)` | Viền chip/thẻ gắn cờ |

### 1.4. Typography, Bo góc & Chuyển động Tokens

| Token | Giá trị | Ghi chú |
| :--- | :--- | :--- |
| `--tora-font-sans` | `'Plus Jakarta Sans', system-ui, -apple-system, sans-serif` | Font UI & đọc câu hỏi (weights 400, 500, 600, 700, 800) |
| `--tora-font-mono` | `'JetBrains Mono', ui-monospace, SFMono-Regular, monospace` | Số đếm, đồng hồ, mã đề, JSON schema (weights 400, 500, 600) |
| `--tora-radius-card` | `20px` | Bo góc chuẩn cho card nội dung |
| `--tora-radius-bento` | `24px` | Bo góc Bento card lớn, modal/sheet |
| `--tora-radius-control` | `14px` | Bo góc nút bấm, ô đáp án, input |
| `--tora-radius-pill` | `9999px` | Nút CTA dạng pill, badge trạng thái |
| `--tora-duration-tap` | `150ms` | Thời gian phản hồi chạm & chuyển trạng thái |
| `--tora-ease-standard` | `cubic-bezier(0.2, 0.8, 0.2, 1)` | Đường cong chuyển động 60fps dứt khoát |

---

## 2. Quy chuẩn Typography & Tương phản

- **Hỗ trợ tiếng Việt đầy đủ:** Nạp `Plus Jakarta Sans` (400, 500, 600, 700, 800) và `JetBrains Mono` (400, 500, 600) từ Google Fonts trong `index.html`.
- **Phân cấp chữ:**
  - Tiêu đề màn hình: `Plus Jakarta Sans` weight `700–800`, `tracking-tight` (`-0.02em`).
  - Nội dung câu hỏi (Reading Surface): cỡ `17px–19px`, `line-height: 1.6`, tối đa `68ch` chiều rộng đọc để không mỏi mắt.
  - Chỉ số thống kê, bộ đếm câu, đồng hồ thi thử: dùng `JetBrains Mono` kết hợp `font-variant-numeric: tabular-nums` tránh nhảy số theo chiều ngang.
- **Quy tắc tương phản bắt buộc:**
  - Nút Primary CTA nền `#9FE870` **luôn dùng chữ `#112211`** (tuyệt đối không dùng chữ trắng hay chữ xám nhạt trên nền Lime).
  - Mọi cặp chữ/nền chính tối thiểu đạt chuẩn WCAG AA (`>= 4.5:1`).

---

## 3. Quy chuẩn UI/UX 60fps & Bố cục

### 3.1. Hiệu năng & Tương tác chạm
- **Phản hồi chạm `150ms`:** Mọi nút bấm, thẻ bài tập và phương án trả lời dùng `transition-transform duration-150 ease-out active:scale-[0.98]`. Chỉ animate thuộc tính GPU-friendly (`transform`, `opacity`), tôn trọng `@media (prefers-reduced-motion: reduce)`.
- **Vùng chạm tối thiểu `44×44px`:** Mọi interactive control (button, tab, option card, flag toggle, icon button) phải đạt tối thiểu `44px × 44px`.
- **Khung nhìn `100dvh` & Safe Area:**
  - App shell dùng `h-[100dvh]` hoặc `min-h-[100dvh]` để khớp thanh địa chỉ động trên mobile browser.
  - **Cấm gắn `env(safe-area-inset-*)` lên `body`** (tránh lệch scroll/kích thước toàn trang); chỉ áp dụng cục bộ cho thanh điều hướng hoặc footer ghim khi cần.

### 3.2. Kiến trúc Bố cục theo Màn hình
- **Thư viện & Thống kê (Bento Grid):**
  - Sử dụng Bento Grid thoáng đãng (`gap: 16px–20px`), bo góc thẻ `20px–24px`, phân tách rõ bằng bề mặt `--tora-bg-surface` và viền siêu mảnh `--tora-border-subtle` (tránh shadow nặng hoặc viền gắt).
  - Hạn chế nhồi icon trang trí thừa; mỗi ô Bento chỉ giữ 1 thông điệp/tác vụ trọng tâm.
- **Màn hình Làm bài (Reading Surface sạch, tương phản cao):**
  - Ẩn tối đa yếu tố gây xao nhãng (tiến độ dạng thanh mảnh phía trên, câu hỏi trung tâm, danh sách đáp án A/B/C/D tách khối rõ ràng với khoảng cách chạm an toàn).
  - Không làm rung giật layout (zero layout shift) khi hiện giải thích đáp án hoặc chuyển câu.

---

## 4. Quy chuẩn 5 Trạng thái UX Bắt buộc

Mọi màn hình và luồng dữ liệu trong TORA phải thiết kế đủ 5 trạng thái sau:

1. **Default / Focus:** Hiển thị nội dung rõ ràng, nổi bật 1 hành động chính (Primary CTA Wise Lime), thứ bậc thông tin rành mạch.
2. **Loading (chống CLS):** Dùng Skeleton có kích thước/tỷ lệ cố định (`min-h`, `aspect`) khớp thẻ thật; tuyệt đối không nhảy bố cục khi dữ liệu nạp xong.
3. **Empty State có CTA:** Khi chưa có đề thi, thư mục trống hoặc danh sách câu sai/gắn cờ rỗng, hiển thị thông điệp thân thiện kèm ít nhất 1 nút CTA hướng dẫn bước tiếp theo (VD: *"Nạp bộ đề JSON đầu tiên"*).
4. **Error + Retry:** Khi lỗi đọc/ghi Storage hoặc file JSON sai định dạng, hiển thị thông báo rõ nguyên nhân (không vỡ màn hình trắng), giữ an toàn dữ liệu hiện có và cung cấp nút **"Thử lại"** / **"Đóng"**.
5. **Xác nhận xóa (Destructive Confirmation):** Mọi thao tác xóa bộ đề, xóa lịch sử hoặc xóa thư mục đều phải có bước xác nhận rõ ràng; riêng **xóa thư mục phải thông báo rõ rằng các bộ đề bên trong sẽ được giữ nguyên an toàn**.
