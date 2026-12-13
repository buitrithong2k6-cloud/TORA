# AGENTS.md — Quy ước làm việc dự án TORA

## 1. Giao tiếp & Tài liệu
- Trả lời thẳng vào vấn đề, ngắn gọn, đúng trọng tâm.
- Luôn đọc `SPEC.md`, `TASKS.md` và `DESIGN.md` trước khi sửa code.
- `SPEC.md` chỉ giữ đặc tả trạng thái hiện tại; `TASKS.md` chỉ giữ việc đang làm + tối đa 10 task hoàn thành gần nhất; lịch sử cũ chuyển sang `CHANGELOG.md`.
- Mọi quy chuẩn giao diện, hệ token `--tora-*`, typography và 5 trạng thái UX tuân theo `DESIGN.md`.

## 2. Chống phình file & Minimal Diff
- Đọc kỹ luồng gọi hàm và kiểu dữ liệu trước khi sửa; tạo diff tối thiểu nhưng trọn vẹn.
- **Cấm nhồi tính năng mới vào tệp vượt quá 800 dòng**: bắt buộc tách module, hook hoặc component độc lập.

## 3. Chuẩn Dữ liệu Local-first
- Khóa TypeScript Interface (`id`, `createdAt`, `updatedAt`, tuyệt đối `0 any`).
- Lọc, sắp xếp, tìm kiếm phải giữ bất biến (`immutability`), không mutate state gốc.
- Bọc `try/catch` mọi thao tác `localStorage` / IndexedDB (an toàn trên Safari Private Mode hoặc khi đầy quota).
- Xóa thư mục luôn bảo toàn dữ liệu bài tập bên trong (không xóa dây chuyền bài tập).
- Giữ tương thích ngược (backward compatibility) khi Export/Import JSON.

## 4. Bảo mật & Gói cài đặt
- Không tự ý cài MCP, script ngoài hoặc thư viện chưa được duyệt.
- Mọi lệnh cài gói bắt buộc dùng `--legacy-peer-deps` (`npm install --legacy-peer-deps`).

## 5. Git `main`-only, Live Preview & Chốt chặn 3 Cổng
- Làm việc trực tiếp trên nhánh `main` (`git pull --rebase origin main` trước khi bắt đầu phiên mới).
- Tự động bật nền dev server (`npm run dev`) ở mọi phiên có sửa mã nguồn trong `src/`.
- Mỗi đầu việc = 1 atomic commit theo chuẩn Conventional Commits.
- Bắt buộc chạy sạch `npx tsc --noEmit && npm test && npm run build` đạt 0 lỗi.
- Tóm tắt danh sách tệp đã sửa và **DỪNG CHỜ NGƯỜI DÙNG XÁC NHẬN** trước khi chạy `git push origin main`.
