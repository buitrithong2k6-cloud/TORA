---
name: wrap-up
description: Hoàn tất đầu việc: rà soát git diff, đồng bộ SPEC.md + TASKS.md + CHANGELOG.md, chạy 3 cổng kiểm thử, tạo 1 atomic commit và dừng chờ xác nhận trước khi git push origin main.
---

# Wrap Up — Đóng gói & Chốt chặn trước khi Push

Dùng skill này khi hoàn tất một tính năng, sửa lỗi hoặc thay đổi cấu hình trên TORA.

## Quy trình bắt buộc

1. **Rà soát thay đổi (`git status` & `git diff`):**
   - Kiểm tra mọi tệp đã thêm/sửa: không còn file tạm, không dùng `any`, không mutate dữ liệu gốc, mọi `localStorage`/IndexedDB đều bọc `try/catch`.
   - Đảm bảo không có tệp mã nguồn nào vượt quá **800 dòng**.
   - Nếu phiên có sửa mã nguồn trong `src/`, xác nhận đã kiểm tra dev server (`npm run dev`).

2. **Đồng bộ 3 tệp hồ sơ:**
   - `SPEC.md`: chỉ mô tả đúng trạng thái hiện tại của sản phẩm (không giữ mô tả lỗi thời).
   - `TASKS.md`: chỉ giữ việc đang làm và tối đa **10 task hoàn thành gần nhất**; chuyển các task cũ hơn sang `CHANGELOG.md`.
   - `CHANGELOG.md`: ghi rõ những thay đổi mới theo nhóm `Added` / `Changed` / `Fixed`.

3. **Chạy Chốt chặn 3 Cổng:**
   - Thực thi lần lượt và bắt buộc đạt 0 lỗi:
     ```bash
     npx tsc --noEmit && npm test && npm run build
     ```

4. **Tạo 1 Atomic Commit trên `main`:**
   - Stage đúng các tệp thuộc đầu việc hiện tại.
   - Tạo đúng 1 commit theo chuẩn Conventional Commits (ví dụ: `feat(quiz): ...`, `fix(storage): ...`, `chore(docs): ...`).

5. **Báo cáo & Dừng chờ xác nhận:**
   - Liệt kê rõ danh sách tệp đã tạo/sửa và kết quả 3 cổng (`tsc`, `test`, `build`).
   - **TUYỆT ĐỐI KHÔNG tự chạy `git push origin main`** — dừng lại chờ người dùng xác nhận rồi mới push.
