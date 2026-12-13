---
name: grill-me
description: Phỏng vấn sâu tối đa 3 đợt (3-4 câu mỗi đợt, có phương án A/B mặc định) để chốt Glossary, Scope MVP, Edge cases và xuất SPEC.md trước khi code tính năng.
---

# Grill Me — Phỏng vấn chốt đặc tả trước khi code

Dùng skill này trước khi bắt đầu thiết kế hay lập trình bất kỳ tính năng mới nào của TORA (đặc biệt để thay thế các mục `[Chờ chốt chi tiết ở phiên /grill-me]` trong `SPEC.md`).

## Quy trình thực hiện (Tối đa 3 đợt)

1. **Đọc ngữ cảnh nền:**
   - Đọc `AGENTS.md`, `DESIGN.md`, `SPEC.md` và `TASKS.md` trước khi đặt câu hỏi.
   - Không hỏi lại những gì đã được chốt trong `AGENTS.md` hoặc `DESIGN.md`.

2. **Tổ chức tối đa 3 đợt phỏng vấn (3–4 câu/đợt):**
   - **Đợt 1 — Mục tiêu, Glossary & Luồng chính:** Chốt định nghĩa thuật ngữ (Bộ đề, Thư mục 2 cấp, Phiên Luyện tập, Phiên Thi thử, Câu gắn cờ, Câu sai) và hành trình người dùng cốt lõi.
   - **Đợt 2 — Phạm vi MVP & Hợp đồng Dữ liệu:** Phân tách rõ Must-have vs Out-of-scope, cấu trúc JSON Import/Export (và quy tắc tương thích ngược), quy tắc lưu trữ Local-first (`localStorage`/IndexedDB).
   - **Đợt 3 — Edge Cases & Tiêu chí nghiệm thu (Acceptance Criteria):** Xử lý lỗi JSON sai format, trùng ID khi import, xóa thư mục bảo toàn bài tập, thoát giữa chừng khi thi thử, Safari Private Mode / đầy quota, giới hạn kích thước dữ liệu.

3. **Định dạng câu hỏi bắt buộc:**
   - Mỗi đợt chỉ hỏi **3–4 câu** đánh số rõ ràng.
   - Mỗi câu hỏi **phải đính kèm Phương án A (Đề xuất mặc định) và Phương án B** để người dùng có thể trả lời nhanh (ví dụ: *"1A, 2B, 3A"*).

4. **Tổng hợp & Xuất `SPEC.md`:**
   - Sau khi người dùng trả lời (hoặc sau tối đa 3 đợt), tổng hợp toàn bộ quyết định.
   - Cập nhật đầy đủ `SPEC.md` (gỡ bỏ nhãn `[Chờ chốt chi tiết ở phiên /grill-me]`, bổ sung Glossary, Scope MVP, Data Schema, Edge Cases, Acceptance Criteria).
   - Cập nhật danh sách task cụ thể trong `TASKS.md`.
   - **Dừng và xin xác nhận** `SPEC.md` đã chốt trước khi viết dòng code tính năng đầu tiên.
