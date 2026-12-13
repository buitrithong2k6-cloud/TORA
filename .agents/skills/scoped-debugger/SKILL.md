---
name: scoped-debugger
description: Chẩn đoán nguyên nhân gốc rễ, khóa phạm vi sửa lỗi tối thiểu (minimal diff), kiểm tra edge cases và tuyệt đối không viết lại cả file.
---

# Scoped Debugger — Sửa lỗi khóa phạm vi tối thiểu

Dùng skill này khi phát hiện bug runtime, lỗi TypeScript, lỗi test, lỗi build hoặc sự cố UI/lưu trữ trên TORA.

## Quy trình 5 bước

1. **Tái hiện & Đọc luồng gọi hàm:**
   - Đọc `SPEC.md` và `DESIGN.md` liên quan để đối chiếu hành vi đúng.
   - Xác định bước tái hiện lỗi, đọc đầy đủ hàm gọi (caller) và hàm bị gọi (callee) xung quanh điểm lỗi.

2. **Xác định Nguyên nhân gốc rễ (Root Cause):**
   - Tìm nguyên nhân thực sự thay vì che triệu chứng bằng fallback mơ hồ.
   - Kiểm tra xem lỗi có bắt nguồn từ mutate state gốc, `localStorage` ném exception (Safari Private Mode), sai schema JSON cũ, hay xung đột CSS token `--tora-*` không.

3. **Khóa phạm vi sửa tối thiểu (Minimal Diff):**
   - Chỉ chỉnh sửa đúng phần mã gây lỗi và các chỗ phụ thuộc trực tiếp.
   - **Tuyệt đối không viết lại cả tệp** hay refactor lan man ngoài phạm vi bug.
   - Kiểm tra số dòng tệp sau khi sửa: nếu tệp sắp chạm hoặc vượt **800 dòng**, tách phần mới thành module/component riêng.

4. **Kiểm tra Edge Cases & Hồi quy:**
   - Kiểm tra dữ liệu rỗng, JSON thiếu field (tương thích ngược), xóa thư mục còn bài tập, Light/Dark mode và 5 trạng thái UX.
   - Bổ sung hoặc cập nhật unit test trong `src/__tests__/` để khóa lỗi không tái diễn.

5. **Xác minh 3 Cổng:**
   - Chạy `npx tsc --noEmit && npm test && npm run build` đạt 0 lỗi.
   - Báo cáo ngắn gọn: nguyên nhân gốc rễ, tệp đã sửa, edge cases đã kiểm và kết quả 3 cổng.
