# SPEC.md — Đặc tả sản phẩm TORA

> **Trạng thái hiện tại:** Khung nền móng kỹ thuật đã khởi tạo. Chi tiết nghiệp vụ, schema và luồng màn hình đang ở trạng thái `[Chờ chốt chi tiết ở phiên /grill-me]`.

---

## 1. Tổng quan & Mục tiêu

- **Tên dự án:** **TORA**
- **Định vị:** Ứng dụng web luyện tập câu hỏi trắc nghiệm cá nhân theo kiến trúc **Local-first** (chạy hoàn toàn trên trình duyệt người dùng, không cần backend, triển khai tĩnh trên GitHub Pages).
- **Stack kỹ thuật:** React + TypeScript + Vite + Tailwind CSS + Vitest.
- **Hệ thiết kế:** Tuân thủ toàn bộ token và quy chuẩn UX trong [DESIGN.md](./DESIGN.md) (Light Mode dịu mắt + Dark Mode Espresso Charcoal + Primary CTA Wise Lime `#9FE870`).

---

## 2. Phạm vi chức năng cốt lõi (Khung tổng quan)

> Tất cả các hạng mục dưới đây sẽ được phỏng vấn và chốt chi tiết trong phiên `/grill-me` tiếp theo trước khi triển khai giao diện hay logic tính năng.

1. **Nạp & Xuất Bộ đề JSON (`Import / Export`)** `[Chờ chốt chi tiết ở phiên /grill-me]`
   - Cho phép nạp đề trắc nghiệm từ file/chuỗi JSON cục bộ và xuất dữ liệu sao lưu.
   - Yêu cầu tương thích ngược schema JSON khi nâng cấp phiên bản.
2. **Cây Thư mục 2 cấp (`Folder Hierarchy`)** `[Chờ chốt chi tiết ở phiên /grill-me]`
   - Phân loại bộ đề theo tối đa 2 cấp thư mục (Thư mục cha → Thư mục con) để thư viện gọn gàng.
   - Bất biến an toàn dữ liệu: xóa thư mục luôn bảo toàn bộ đề bên trong (chuyển về cấp cha hoặc chưa phân loại).
3. **Chế độ Luyện tập (`Practice Mode`)** `[Chờ chốt chi tiết ở phiên /grill-me]`
   - Làm từng câu, kiểm tra đáp án/giải thích ngay lập tức, nhịp học tập trung trên bề mặt đọc sạch.
4. **Chế độ Thi thử (`Exam Mode`)** `[Chờ chốt chi tiết ở phiên /grill-me]`
   - Giả lập bài thi có giới hạn thời gian, nộp bài một lần, chấm điểm và tổng kết kết quả.
5. **Gom câu sai & Gắn cờ ôn tập (`Wrong & Flagged Review`)** `[Chờ chốt chi tiết ở phiên /grill-me]`
   - Tự động lưu vết câu trả lời sai và cho phép người dùng gắn cờ câu cần ôn để luyện lại có trọng tâm.
6. **Thư viện, Thống kê Bento & Chuyển đổi giao diện** `[Chờ chốt chi tiết ở phiên /grill-me]`
   - Bố cục Bento Grid cho Thư viện & Thống kê tiến độ; chuyển đổi mượt Light Mode / Dark Mode (Espresso Charcoal).

---

## 3. Hợp đồng Dữ liệu & Kiến trúc Local-first (Bắt buộc từ nền móng)

- **Entity Base Fields:** Mọi thực thể nghiệp vụ cốt lõi phải có `id: string`, `createdAt: number` (hoặc ISO timestamp — chốt tại `/grill-me`), `updatedAt: number`.
- **Strict TypeScript:** Tuyệt đối `0 any` trong toàn bộ codebase; kiểm tra định kiểu chặt qua `tsc --noEmit`.
- **Immutability:** Các hàm lọc, tìm kiếm, sắp xếp, xáo trộn câu hỏi không được mutate mảng/object gốc.
- **Storage Safety:** Mọi thao tác đọc/ghi `localStorage` hoặc IndexedDB phải bọc `try/catch` để tránh crash trên Safari Private Mode hoặc khi vượt quota lưu trữ.
- **Module Boundary:** Không để tệp mã nguồn nào vượt quá 800 dòng; tách rõ domain types, storage adapter, pure logic và UI components.

---

## 4. Yêu cầu Phi chức năng

- Phản hồi tương tác 60fps (`150ms`), vùng chạm tối thiểu `44×44px`, dùng `h-[100dvh]`.
- Hỗ trợ 5 trạng thái UX cho mọi luồng (Default/Focus, Loading chống CLS, Empty State có CTA, Error + Retry, Xác nhận xóa).
- Deploy sạch dưới dạng static bundle trên GitHub Pages.
