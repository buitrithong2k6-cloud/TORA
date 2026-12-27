# SPEC.md — Đặc tả sản phẩm TORA

> **Trạng thái hiện tại:** Đã hoàn thiện MVP và **Đợt nâng cấp Chuẩn MinMin, Import nối tiếp, Ảnh minh họa câu hỏi & AI trích nguồn chuẩn** (**Warm Paper × Warm Amber × Espresso Charcoal**).

---

## 1. Tổng quan & Mục tiêu

- **Tên dự án:** **TORA**
- **Định vị:** Ứng dụng web luyện tập câu hỏi trắc nghiệm cá nhân (ưu tiên học thuật / Y khoa) theo kiến trúc **Local-first** (chạy hoàn toàn trên trình duyệt, không cần backend, triển khai tĩnh trên GitHub Pages).
- **Giới hạn MCP / NotebookLM & Giải pháp nhúng ngữ cảnh:** Do TORA là ứng dụng Web tĩnh thuần client-side (không có backend / không chạy được MCP server trên trình duyệt, và NotebookLM cá nhân chưa có API công khai), AI bên trong TORA không truy vấn trực tiếp NotebookLM. Thay vào đó, **trích dẫn giáo trình (`source`), tóm tắt mục (`sections[].summary`) và lưu ý đánh lừa (`trapNote`) được nhúng trực tiếp vào tệp JSON** khi tạo bài bằng Gemini Skill để AI trong app ưu tiên trích nguồn chuẩn từ chính dữ liệu bài học.
- **Quy trình tạo học liệu của người dùng (với Gemini Skill):**
  1. Gom **Giáo trình môn học**, **Slide bài học** và **MinMin** (bộ câu hỏi trắc nghiệm đã có đáp án từ đề thi bộ môn) vào Notebook / cuộc trò chuyện Gemini có gắn **TORA Quiz Skill**.
  2. **Bước 1 (Phân tích & Hỏi ý):** Skill phân tích độ phủ giữa MinMin và giáo trình, phát hiện câu trùng/biến thể dễ đánh lừa, câu có hình/bảng, câu lệch giáo trình, rồi lập bảng và hỏi 3 câu có phương án mặc định để người dùng chốt số lượng (thường 50–100 câu) và phân bố mức độ.
  3. **Bước 2 (Xuất JSON từng đợt tối đa 50 câu):** Skill xuất 1 dòng kiểm tra + 1 khối JSON thuần mỗi lần tối đa **50 câu** (Đợt 1 đầy đủ `sections` + 50 câu đầu; các đợt sau nối tiếp `id`).
  4. **Nạp vào TORA:** Phần 1 tạo bài học mới; các phần sau dùng chế độ **"Import nối tiếp vào bài có sẵn"** để ghép liền mạch vào cùng một bài học.
- **Stack kỹ thuật:** React 19 + TypeScript (strict, `0 any`) + Vite + Tailwind CSS v4 + Vitest.
- **Hệ thiết kế:** Tuân thủ toàn bộ token `--tora-*`, typography, chuẩn 60fps và 5 trạng thái UX trong [DESIGN.md](./DESIGN.md) (Light Mode Warm Paper `#FAF8F5` + Dark Mode Espresso Charcoal `#141311` / `#1E1C19` + Primary CTA Warm Amber `#D97706`).

---

## 2. Bảng thuật ngữ (Glossary)

| Thuật ngữ | Mã kỹ thuật | Định nghĩa |
| :--- | :--- | :--- |
| **Môn học** | `Folder` (`parentId: null`) | Thư mục cấp 1 hiển thị tại Trang chủ (VD: *Nội khoa*, *Giải phẫu*). |
| **Thư mục con** | `Folder` (`parentId: string`) | Thư mục cấp 2 tùy chọn nằm trong Môn học (VD: *Chương 1*, *Giữa kỳ*). Không cho phép cấp 3. |
| **Bài học / Bộ đề** | `Lesson` | 1 bài tập trắc nghiệm nạp từ JSON, gồm danh sách câu hỏi (`questions`) và mục lục tóm tắt giáo trình (`sections`). |
| **Mục giáo trình** | `LessonSection` | Một phần/chương lý thuyết của bài học (`id`, `title`, `summary`). **Ẩn khi đang làm câu hỏi**, chỉ hiện sau khi đã chọn đáp án hoặc nộp bài. |
| **Câu MinMin** | `origin: 'minmin'` | Câu hỏi chuẩn từ đề thi / bộ ôn tập MinMin của bộ môn, giữ nguyên văn từ ngữ và đáp án chuẩn chấm thi hiện tại (huy hiệu chỉ hiện sau khi chọn đáp án). |
| **Câu phát triển thêm** | `origin: 'generated'` | Câu hỏi do Gemini Skill tạo thêm từ giáo trình/slide để phủ đều toàn bộ bài học, hoặc phát triển tình huống vận dụng/vận dụng cao bám sát câu gốc MinMin (`basedOn`). |
| **Mức độ câu hỏi** | `QuestionLevel` | Phân loại nhận thức: `nho` (Nhớ), `hieu` (Thông hiểu), `van-dung` (Vận dụng), `van-dung-cao` (Vận dụng cao). Ẩn khi đang làm câu hỏi. |
| **Lưu ý dễ nhầm / Bẫy** | `trapNote` | Ghi chú biến thể câu hỏi tương tự trong MinMin (đã gộp), bẫy từ khóa (`ngoại trừ`, `đặc hiệu nhất` vs `thường gặp nhất`) hoặc cảnh báo `⚠ Lệch giáo trình: ...`. Chỉ hiện sau khi chọn đáp án. |
| **Nguồn trích dẫn** | `QuestionSource` | Thông tin nguồn gắn theo câu (`type`: `giao-trinh` \| `slide` \| `minmin` \| `ngoai`, `citation`, `quote`, `url`). Nguồn ngoài bắt buộc thuộc tổ chức/tài liệu uy tín, ghi đủ năm và URL nếu có. |
| **Ảnh minh họa câu hỏi** | `QuestionImage` | Hình ảnh (ECG, X-quang, sơ đồ, bảng) người dùng tự chèn/dán trực tiếp vào câu hỏi ngay trong TORA, nén phía client và lưu cục bộ trong IndexedDB. |
| **Import nối tiếp** | `LessonAppendPayload` | Chế độ nạp thêm các phần JSON kế tiếp (VD: câu 51–100) vào một bài học đã có, tự lọc trùng `question.id` và giữ nguyên bài cũ, ghi chú, câu đã lưu. |
| **Lượt làm bài** | `Attempt` | Một phiên làm bài gắn với 1 `lessonId` cụ thể (chế độ `practice` hoặc `exam`), tự động lưu nháp sau mỗi câu. |
| **Câu đã lưu** | `SavedQuestion` | Câu hỏi được đánh dấu để ôn tập lại, gắn với `(lessonId, questionId)`, bảo toàn khi làm lại bài. |
| **Ghi chú câu hỏi** | `QuestionNote` | Ghi chú cá nhân cho từng câu hỏi (hỗ trợ Thêm / Chỉnh sửa / Xóa có xác nhận), bảo toàn khi làm lại bài và xuất được ra file Word/Markdown. |
| **AI Drawer** | `AiDrawer` | Ngăn kéo hỏi đáp AI cho câu hỏi đang xem (`z-[800]`, dùng `createPortal`, không dùng `role="dialog"`), **không lưu lịch sử chat**. |
| **Tra thuật ngữ Y khoa** | `TermLookupPopover` | Popover (`z-[900]`) bật khi bôi đen từ/cụm từ trong câu hỏi, giải thích hoặc AI Drawer; giải thích ngắn gọn bằng AI và cho phép thêm vào Ghi chú câu đó. |

---

## 3. Phạm vi tính năng (Scope & Rules)

### 3.1. Tính năng cốt lõi & Đợt nâng cấp MinMin / Nguồn chuẩn / Ảnh câu hỏi

1. **Trang chủ & Cây Thư mục 2 cấp (`Home / Library`):**
   - **Thanh công cụ trên cùng (`TopAppBar`) tối giản tuyệt đối:**
     - **Trái:** Nút **`[Logo] TORA`** — đóng vai trò **Trang chủ / Thư viện** (bấm vào luôn quay về Thư viện, đóng `SettingsDrawer` nếu đang mở và reset bộ lọc Ghi chú). **Gỡ bỏ hoàn toàn** thanh tab giữa và `BottomNavBar` trên mobile.
     - **Phải:** Chỉ giữ **1 nút Sáng/Tối** (đổi nhanh ban đêm) và **1 nút bánh răng `⚙`** (mở `SettingsDrawer`). Gỡ bỏ nút `+ Nạp JSON` và nút `Bảng màu` khỏi `TopAppBar`.
   - **Nút hành động tại Thư viện:** Chỉ đặt `Thêm môn học` và **`Nạp JSON`** ngay cạnh tiêu đề *Thư viện môn học*.
   - Bố cục Bento Grid hiển thị danh sách **Môn học** (thư mục cấp 1) và **Thư mục con** (cấp 2).
   - **Menu `⋯` gọn cho mọi cấp:**
     - Môn học / Thư mục con: gom toàn bộ thao tác (*Thêm thư mục con*, *Nạp JSON vào đây*, *Đổi tên*, *Xóa*) vào **1 nút menu `⋯`** ở góc phải.
     - Bài học: giữ nút chính **`Ôn tập`**, gom *Sửa* và *Xóa* vào **1 nút menu `⋯`**.
     - Đóng menu `⋯` khi bấm ra ngoài hoặc nhấn `Esc`; thao tác *Xóa* vẫn mở `ConfirmModal` xác nhận an toàn.
   - Môn học / thư mục chưa có bài hiển thị **Empty State** gọn kèm CTA *"Nạp file JSON"*, *"Copy Prompt Skill Gemini"* và *"Dùng thử bài mẫu Y khoa"*.
   - **Quản lý bài tập:** `EditLessonModal` cho phép đổi tên, mô tả bài học, chuyển thư mục, sửa câu hỏi, **chèn/xóa ảnh minh họa cho từng câu** (giữ nguyên `question.id` để bảo toàn ghi chú/câu đã lưu).
   - Thao tác thư mục: Tạo mới, Đổi tên, Xóa (có hộp thoại xác nhận). **Xóa thư mục luôn bảo toàn 100% bài học bên trong** (bài trong thư mục con chuyển lên Môn học cha; bài trong Môn học cha chuyển sang mục *Chưa phân loại*).

2. **Nạp đề JSON, Import nối tiếp & Prompt Skill cho Gemini (`Import JSON`):**
   - Hỗ trợ **2 chế độ nạp** trong `ImportLessonModal`:
     - **Tạo bài học mới:** chọn môn/thư mục có sẵn hoặc gõ tên môn mới ngay tại chỗ (để trống = *Chưa phân loại*), luôn sinh `Lesson.id` mới độc lập.
     - **Import nối tiếp vào bài có sẵn:** chọn một bài học đang có trong thư viện để nạp các phần JSON tiếp theo (VD: đợt 2 gồm `q-51`..`q-100`). Chấp nhận JSON chỉ có `questions` (không bắt buộc lặp lại `title`/`sections`), tự động bỏ qua `question.id` trùng với câu đã có trong bài, hợp nhất `sections` mới nếu có, nối tiếp `order` và giữ nguyên 100% câu cũ, ghi chú, câu đã lưu; báo tóm tắt số câu đã thêm / số câu trùng đã bỏ qua.
   - Nút **"Copy Prompt Skill Gemini"** cung cấp trọn bộ hướng dẫn `tora-quiz-builder` 2 bước:
     - Bước 1: kiểm tra nguồn đầu vào, phân tích phủ bài học, nhóm biến thể MinMin, câu hình/bảng cần kiểm tra, câu lệch giáo trình → hỏi 3 câu có mặc định.
     - Bước 2: xuất JSON từng đợt tối đa **50 câu/lần**, có 1 dòng kiểm tra ngắn + 1 khối JSON thuần duy nhất.
   - Validate chặt cấu trúc JSON; nếu sai định dạng, hiển thị thông báo lỗi cụ thể và từ chối nạp.

3. **Màn hình Chọn chế độ trước khi vào bài (`Pre-Start Setup`):**
   - Hiển thị ngay khi người dùng bấm chọn một Bài học (chế độ làm bài được chốt **trước khi vào bài**, không chuyển đổi qua lại giữa chừng):
     - Nếu đang có nháp chưa hoàn thành: ưu tiên hiện nút **"Tiếp tục làm dở"** kèm tiến độ hiện tại.
     - Chọn chế độ:
       - **Luyện tập nhanh (`practice`):** Chọn đáp án xong hiện ngay đúng/sai, giải thích chi tiết và mục giáo trình liên quan.
       - **Thi thử (`exam`):** Chọn thời gian trước khi bắt đầu (mặc định `1 phút/câu`, tùy chỉnh số phút hoặc `Không giới hạn`); đồng hồ đếm ngược hiển thị bằng `JetBrains Mono` (`tabular-nums`), tự động nộp bài khi hết giờ, chấm điểm một lần sau khi nộp.
     - Chọn phạm vi câu (khi khả dụng): *Tất cả câu*, *Làm lại câu sai*, *Làm câu đã lưu*.
     - Công tắc **Xáo trộn thứ tự câu hỏi** (mặc định: **Tắt** để giữ đúng thứ tự đề gốc).

4. **Màn hình Làm bài (`Quiz Reading Surface` — hiển thị riêng theo từng bài):**
   - Bề mặt đọc sạch, tương phản cao (`max-w-[68ch]` cho nội dung câu hỏi), trắc nghiệm **1 đáp án đúng (Single-choice)**. Giữ nguyên nút `‹ Thoát` riêng của phiên học (không nhét `Sáng/Tối` hay `⚙` vào header làm bài để tập trung tối đa).
   - **Hình ảnh minh họa câu hỏi (`QuestionImagesBlock`):**
     - Nút **Chèn ảnh / Sửa ảnh** nằm **ngay bên dưới nội dung đề bài** (phía trên các phương án A/B/C/D). Khi bấm vào, khung chọn tệp ảnh / dán ảnh (`Ctrl+V`) và chỉnh kích thước mở ra **ngay tại chỗ** bên dưới câu hỏi.
     - Ảnh hiển thị theo đúng kích thước đã chỉnh (`25%–100%` bằng thanh trượt + 4 nút chọn nhanh `25% / 50% / 75% / 100%`, ngay cả khi chưa chọn đáp án vì ảnh là dữ liệu của đề thi). Bấm vào ảnh để mở **Lightbox phóng to** (`z-[1000]`).
     - Hỗ trợ sửa/xóa/chỉnh kích thước ảnh cả trực tiếp trên câu hỏi lẫn trong `EditLessonModal`.
   - **Ẩn gợi ý và nhãn phân loại khi đang chọn:** Không hiển thị `sectionId`, tên mục giáo trình, huy hiệu `MinMin`/`Phát triển thêm`, `level`, `trapNote` hay `source` trước khi câu hỏi đó được chọn đáp án (ở `practice`) hoặc trước khi nộp bài (ở `exam`).
   - **Sau khi có kết quả câu:**
     - Hiện trạng thái Đúng / Sai, badge tên phần giáo trình (`section.title`), huy hiệu nguồn gốc (`MinMin` hoặc `Phát triển thêm` kèm tham chiếu `basedOn` nếu có) và badge mức độ (`Nhớ` / `Hiểu` / `Vận dụng` / `Vận dụng cao`).
     - Hiện **Hộp lưu ý / bẫy đánh lừa (`trapNote`)** khi có (nêu rõ biến thể câu hỏi tương tự trong MinMin đã gộp, từ khóa bẫy hoặc cảnh báo `⚠ Lệch giáo trình: ...`).
     - Hiện **Giải thích chung (`explanation`)**, **Giải thích từng phương án (`optionExplanations`)** và **Khối Nguồn tham khảo (`source`)** (nhãn `Giáo trình` / `Slide` / `MinMin` / `Nguồn ngoài`, trích dẫn `citation`, đoạn trích `quote`, và liên kết `url` an toàn `https://` nếu có).
     - Thanh công cụ theo câu:
       - **Lưu câu** (bật/tắt `SavedQuestion`).
       - **Ghi chú** (thêm mới, **chỉnh sửa**, **xóa** có xác nhận; hỗ trợ **dán ảnh `Ctrl+V` / chọn ảnh** kèm chỉnh kích thước `25%–100%` và phóng to Lightbox; lưu bền vững theo câu hỏi).
       - **Hỏi AI** (mở `AiDrawer` ở `z-[800]`, gửi kèm ngữ cảnh câu hỏi + giải thích + tóm tắt mục giáo trình + `source.citation`/`source.quote` + `trapNote`, bắt buộc ưu tiên giáo trình và kết thúc bằng mục `📚 Nguồn:`; không lưu lịch sử chat sau khi đóng).
   - **Thanh trạng thái & Điều hướng riêng của bài đang làm** *(chỉ hiển thị cho từng bài, không cộng dồn nhiều bài)*:
     - Thanh tiến độ hoàn thành (`%` số câu đã làm).
     - Danh sách **ký hiệu số câu** (chỉ số thứ tự + chấm/màu trạng thái: chưa làm, đúng, sai, đã lưu — không hiển thị nguyên nội dung câu; trên mobile đóng/mở gọn bằng Bottom Sheet `z-[700]`, vùng chạm `>= 44×44px`).
     - Chỉ số tức thời của bài: **Tổng số câu**, **Số câu đúng**, **Số câu sai**, **Số câu đã lưu**.
     - Tác vụ nhanh cố định ở thanh dưới cùng (giữa *Câu trước* và *Câu tiếp*): **Làm lại câu sai** (xóa lựa chọn các câu sai để làm lại ngay, giữ nguyên câu đúng và câu chưa làm) và **Làm lại tất cả** (khởi tạo lượt làm mới; cả hai đều **giữ nguyên 100% Ghi chú và Câu đã lưu**).
   - **Phím tắt Desktop:** `A/B/C/D` hoặc `1–4` chọn đáp án, `← / →` chuyển câu, `S` lưu/bỏ lưu câu (tự vô hiệu khi con trỏ nằm trong `<input>` / `<textarea>`).
   - **Lưu nháp tự động:** Ghi nhận trạng thái ngay sau mỗi câu đã chọn.

5. **Bôi đen tra thuật ngữ Y khoa (`TermLookupPopover`):**
   - Trên mọi thiết bị (đặc biệt iPad/Safari/mobile): khi bôi đen từ/cụm từ trong câu hỏi, giải thích hoặc bên trong `AiDrawer`, hiển thị thanh bấm **"Tra thuật ngữ"** cố định ở **cạnh dưới màn hình** (`z-[900]`, kèm đoạn từ đang chọn và nút đóng) để không bị menu Sao chép/Tra cứu của hệ điều hành che khuất.
   - Chỉ gọi AI tier `fast` (`10s` timeout) khi người dùng bấm nút **"Tra thuật ngữ"**, gửi kèm ngữ cảnh câu hỏi + trích dẫn nguồn giáo trình (`source`), giải thích ngắn gọn bằng tiếng Việt, ưu tiên giáo trình và kết thúc bằng mục **`📚 Nguồn:`** (nêu rõ *"Ngoài giáo trình đã nạp"* kèm nguồn uy tín nếu phải tra ngoài).
   - Có nút **"Thêm vào Ghi chú câu này"** để lưu ngay phần giải thích vào `QuestionNote` của câu đang học.

6. **Tổng kết cuối bài & AI Nhận xét (`Lesson Summary` — riêng cho từng bài):**
   - Hiển thị điểm số, số câu đúng/sai/đã lưu và nhãn **Đạt / Chưa đạt** (mặc định **≥ 80% = Đạt**, tùy chỉnh được trong Cài đặt).
   - **Bảng phân tích theo từng phần giáo trình (`sections`) của chính bài đó** (chạy 100% offline):
     - Liệt kê từng `section.title`, số câu đúng/tổng và `%` hoàn thành.
     - Mọi mục có tỷ lệ đúng **< 70%** (tùy chỉnh trong Cài đặt) được gắn nhãn **"Cần ôn tập ưu tiên"**.
   - **AI Chấm & Nhận xét cuối bài:**
     - Gọi AI (tier `deep`) kèm điểm số, bảng phần yếu + `sections.summary` + danh sách câu làm sai (bao gồm cả `source` / `trapNote` nếu có) để tổng hợp: đã nắm vững phần nào, còn hổng kiến thức nào, cần ôn lại chi tiết phần nào, **bắt buộc ưu tiên giáo trình và kết thúc bằng mục `📚 Nguồn:`**.
     - Nếu chưa nhập API Key hoặc lỗi mạng: vẫn hiển thị đầy đủ bảng phân tích offline + nút **"Copy Prompt nhận xét cho Gemini"** + nút **Thử lại**.
   - Tác vụ cuối bài: **Làm lại câu sai**, **Làm lại tất cả**, **Xem & Xuất Ghi chú bài này**.

7. **Trung tâm Ghi chú & Xuất file Word (`Notes Hub`):**
   - Truy cập từ dòng **`Ghi chú`** trong menu bánh răng `⚙` (hoặc từ nút cuối bài Tổng kết).
   - Xem danh sách ghi chú đã lưu theo từng bài học (lọc theo Môn học / Bài học, tìm kiếm bất biến).
   - Cho phép **Thêm / Chỉnh sửa / Xóa** (có xác nhận) trực tiếp trên từng ghi chú, hỗ trợ **dán ảnh (`Ctrl+V`), chọn ảnh, chỉnh kích thước (`25%–100%`) và bấm phóng to Lightbox (`z-[1000]`)** đồng bộ với màn hình làm bài. Cho phép lưu ghi chú **chỉ có ảnh** (tối đa `4 ảnh/ghi chú`).
   - Gom 2 nút xuất thành **1 nút menu `Xuất ▾`** ở góc phải tiêu đề (chọn *Word (.doc)* hoặc *Markdown (.md)*).
     - Mỗi mục xuất gồm: tên bài, câu hỏi, đáp án đúng, giải thích ngắn, nội dung ghi chú và hình ảnh đính kèm (nếu có).
     - **File Word (`.doc`)** định dạng chuẩn UTF-8 hỗ trợ đầy đủ tiếng Việt và **nhúng ảnh đúng tỷ lệ kích thước đã chọn**, mở trực tiếp trên Microsoft Word và Google Docs (không phụ thuộc thư viện nặng).
     - **File Markdown (`.md`)** kèm ảnh đính kèm hoặc chú thích rõ ràng.

8. **Menu Bánh răng & Cài đặt tối giản (`SettingsDrawer` — Accordion):**
   - Bấm icon bánh răng **`⚙`** ở góc phải `TopAppBar` để mở **Drawer trượt bên phải** (`max-w-sm`, dạng Sheet trên mobile, `z-[750]`). Đóng khi bấm backdrop, nhấn `Esc`, bấm nút `×`, hoặc khi chọn mở *Ghi chú*.
   - Gồm đúng **6 dòng list gọn gàng theo kiểu Accordion** (chỉ mở 1 mục tại 1 thời điểm):
     1. **`Ghi chú`** — bấm vào mở Kho Ghi chú và tự đóng Drawer.
     2. **`Giao diện`** — xổ chọn *Sáng / Tối* và bảng màu *Magenta Berry* / *Sky Cerulean*.
     3. **`Đồng bộ Google`** — xổ tài khoản, nút *Đăng nhập Google* / *Đồng bộ ngay* / *Đăng xuất*.
     4. **`Gemini API Key`** — xổ ô dán key (ẩn/hiện), *Lưu* / *Xóa*.
     5. **`Ngưỡng chấm điểm`** — xổ 2 ô `%` (*Mốc Đạt bài*, *Ngưỡng ôn ưu tiên*).
     6. **`Sao lưu JSON`** — xổ nút *Xuất Backup JSON* / *Khôi phục từ JSON*.
   - **Trạng thái 1 dòng (`whitespace-nowrap`):** Chấm tròn màu nhỏ + nhãn siêu ngắn (*`Đã đồng bộ`*, *`Lỗi`*, *`Chưa có`*) ngay sát mũi tên xổ xuống; tuyệt đối không rớt 2–3 dòng.
   - **Quy tắc Tối giản chữ (Zero Subtitle):** Loại bỏ **toàn bộ các dòng chữ giải thích/tóm tắt cách dùng ngắn** ngay dưới các tiêu đề lớn và từng mục Cài đặt / Empty State / hộp cấu hình *(giữ lại dữ liệu học thuật của câu hỏi, giải thích đáp án, cảnh báo bảo toàn dữ liệu khi xóa trong `ConfirmModal` và thông báo lỗi kỹ thuật khi cần)*. Phần hướng dẫn sử dụng chi tiết sẽ được tách thành bảng hướng dẫn riêng sau.
   - Đồng thời bổ sung `grant select, insert, update, delete on table public.user_cloud_states to authenticated;` vào `supabase/schema.sql` để project Supabase mới chạy sạch 100% từ lần đầu.

9. **PWA & Chạy Offline (Progressive Web App — Zero External Dependency):**
   - **Web App Manifest (`public/manifest.webmanifest`):** Dùng đường dẫn tương đối (`"./"`) cho `start_url`, `scope` và `icons` để hoạt động chuẩn cả trên subpath GitHub Pages (`/TORA/`) lẫn `localhost`; chế độ `display: "standalone"`, `theme_color: "#FFF8FA"`, `background_color: "#FFF8FA"`.
   - **Bộ Icon đa nền tảng:** Sinh đủ bộ icon PNG màu **Magenta Berry (`#DB2777`)** từ `public/favicon.svg` (`icon-192.png`, `icon-512.png`, `icon-maskable-512.png` cho Android/Desktop và `apple-touch-icon.png` `180×180` cho iOS/iPadOS) kèm meta tags `apple-mobile-web-app-capable` và anti-FOUC cập nhật động `theme-color` theo đủ 4 tổ hợp (2 bảng màu × Light/Dark) trong `index.html`.
   - **Service Worker thuần tích hợp Vite build hook:** Tự động tạo danh sách precache toàn bộ tệp tĩnh trong `dist/` khi build (kèm hash phiên bản cache tự xoay vòng):
     - `Network-First` (fallback cache) cho yêu cầu điều hướng HTML (`index.html`).
     - `Cache-First` cho JS/CSS đã hash, manifest và icon trong cùng origin.
     - **Tuyệt đối không cache** các request `POST` hoặc API Gemini (`generativelanguage.googleapis.com`).
   - **Thông báo cập nhật chủ động (Non-intrusive Update Banner):** Khi phát hiện Service Worker mới ở trạng thái `waiting`, hiển thị thanh thông báo nhỏ gọn (`z-[600]`, nút chạm `>= 44×44px`) với thông điệp *"Đã có phiên bản TORA mới"* và nút **"Cập nhật ngay"** (gửi `SKIP_WAITING` và reload chỉ khi người dùng bấm) + nút **"Để sau"**, không tự reload làm gián đoạn lúc đang làm bài.
   - Không hiển thị thêm UI hướng dẫn cài đặt trong Cài đặt.

10. **Đồng bộ tài khoản Google (Supabase Cloud Sync — Local-First 2 chiều):**
    - **Xác thực:** Google OAuth chuẩn **PKCE** (`flowType: 'pkce'`, `detectSessionInUrl: true`, storage wrapper bọc `try/catch` an toàn cho Safari iPadOS PWA).
    - **Cơ chế dữ liệu:** Bảng `public.user_cloud_states` (1 user = 1 dòng JSONB, bật RLS) lưu `folders`, `lessons`, `attempts`, `savedQuestions`, `notes`, `settings` (`theme`, `palette`, `passThreshold`, `weakSectionThreshold`, `settingsUpdatedAt`) và `deletedIds` (tombstone dọn sau 90 ngày). **Tuyệt đối không đồng bộ `tora_gemini_api_key`**.
    - **Tách ảnh khỏi JSONB:** Ảnh minh họa câu hỏi & ghi chú (`QuestionImage`) được thêm `storagePath?: string`; khi Push sẽ tải `Blob` lên private bucket `tora-images` (`{user_id}/{image_id}.{ext}`), lược bỏ `dataUrl` khỏi payload JSONB; khi Pull sẽ tải ảnh còn thiếu về `dataUrl` trong IndexedDB để vẫn học offline 100%.
    - **Hợp nhất & kích hoạt:** Merge bất biến từng entity theo `updatedAt` (Last-Write-Wins, hòa ưu tiên local, tombstone thắng nếu `deletedAt >= updatedAt`); tự động Push với debounce **`2000ms`** sau thao tác học tập và Pull/Merge khi quay lại tab (`visibilitychange`, cooldown `5s`), kèm nút **Đồng bộ ngay** trong Cài đặt.
    - **Fallback an toàn khi thiếu env:** Nếu chưa cấu hình `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`, ứng dụng vẫn chạy Local-first 100% và hiển thị hướng dẫn cài đặt từ `supabase/schema.sql` + `.env.example`.

11. **Hướng dẫn tương tác từng bước (`Interactive Spotlight Tour` — Zero Dependency):**
    - **Kiến trúc:** Tự viết thuần React + SVG cutout (`TourOverlay.tsx`, `z-[1100]`, `0` thư viện ngoài), làm mờ nền và khoét sáng đúng 1 nút thật qua `data-tour="<id>"`, kèm vòng pulse theo bảng màu chủ đạo (`--tora-accent-primary`) và tooltip tự né mép màn hình (chuẩn Safari iPadOS PWA & desktop).
    - **3 tour ngắn theo ngữ cảnh màn hình:**
      - **`library` (Thư viện & `⚙`):** `[Logo] TORA`, `Sáng/Tối`, `Thêm môn học`, `Nạp JSON`, *(nếu thư viện trống thì bước chào cho phép 1 chạm **Tạo bài mẫu Y khoa** để xem đủ bước)* `⋯` (trên Môn học), `Ôn tập` (trên Bài học), nút `⚙` → **tự mở `SettingsDrawer`** để chỉ vào *Ghi chú*, *Giao diện*, *Đồng bộ Google*, *Gemini API Key*, *Ngưỡng chấm điểm*, *Sao lưu JSON*, và dòng *Hướng dẫn* → tự đóng Drawer khi kết thúc.
      - **`quiz` (Màn hình Làm bài):** `‹ Thoát`, thanh tiến độ, nút *Chèn ảnh* dưới đề, phương án `A–D`, *Lưu câu* / *Ghi chú*, cụm nút *Làm lại câu sai / Làm lại tất cả*, và thẻ nhắc nhanh **Bôi đen tra thuật ngữ / Hỏi AI** (neo vào vùng câu hỏi nếu chưa chọn đáp án).
      - **`notes` (Kho Ghi chú):** Ô tìm kiếm & lọc môn, thẻ ghi chú (sửa / dán ảnh), nút **`Xuất ▾`** (*Word (.doc)* / *Markdown (.md)*).
    - **Kích hoạt & lưu trạng thái:** Tự động chạy **1 lần duy nhất** khi người dùng mới vào từng màn hình lần đầu (lưu cờ hoàn thành trong `localStorage` key `tora:tour_completed:v1`, bọc `try/catch`). Có thể bấm dòng **`Hướng dẫn`** trong `SettingsDrawer` để chạy lại tour của **đúng màn hình đang đứng** (riêng màn hình Làm bài có thể kích hoạt lại khi mở từ menu/trạng thái).
    - **Tương tác an toàn:** Lớp phủ chặn bấm nhầm vào nền; điều khiển bằng `← Quay lại`, `Tiếp →`, `Bỏ qua` / `Xong` cùng phím `←` / `→` / `Esc`. Nội dung mỗi bước giữ siêu gọn: *Tiêu đề + 1 câu công dụng + 1 mẹo ngắn*.

### 3.2. Ngoài phạm vi MVP (Out-of-scope)

- Audio, phát âm, đọc văn bản (TTS) hay ghi âm.
- Câu hỏi chọn nhiều đáp án đúng (Multi-select).
- Lưu lịch sử hội thoại chat trong AI Drawer.
- Bảng phân tích gộp chung tỷ lệ đúng/sai giữa nhiều bài học hoặc nhiều môn học khác nhau.

---

## 4. Hợp đồng Dữ liệu & Kiến trúc Lưu trữ

### 4.1. Chiến lược Lưu trữ Local-first

- **IndexedDB (`tora-db`):** Lưu `folders`, `lessons`, `attempts`, `savedQuestions`, `notes` (đủ dung lượng cho nhiều môn Y khoa). Mọi thao tác đọc/ghi bọc `try/catch`; nếu trình duyệt chặn IndexedDB (VD: Safari Private Mode nghiêm ngặt), tự động fallback sang bộ nhớ tạm kèm cảnh báo rõ ràng, tuyệt đối không crash trắng trang.
- **`localStorage` (`tora:settings:v1`):** Lưu `UserSettings` (`theme`, `passThreshold`, `weakSectionThreshold`), bọc `try/catch`.
- **`localStorage` (`tora_gemini_api_key`):** Lưu riêng Gemini API Key cá nhân (BYOK), tự làm sạch ký tự ẩn `/[^\x21-\x7E]/g`, bọc `try/catch` qua `getStoredGeminiApiKey` / `saveStoredGeminiApiKey` / `clearStoredGeminiApiKey`.
- **Immutability & Strict Types:** Tuyệt đối `0 any`; mọi thao tác lọc, sắp xếp, tìm kiếm, xáo trộn không mutate mảng/object gốc.

### 4.2. TypeScript Domain Interfaces

```ts
export interface BaseEntity {
  id: string
  createdAt: number
  updatedAt: number
}

export interface Folder extends BaseEntity {
  name: string
  parentId: string | null // null = Môn học (cấp 1); string = Thư mục con (cấp 2)
}

export interface LessonSection {
  id: string
  title: string
  summary: string
}

export interface QuestionOption {
  key: 'A' | 'B' | 'C' | 'D' | 'E'
  text: string
  explanation?: string // Giải thích riêng tại sao phương án này đúng/sai (tùy chọn)
}

export type QuestionOrigin = 'minmin' | 'generated'
export type QuestionLevel = 'nho' | 'hieu' | 'van-dung' | 'van-dung-cao'
export type QuestionSourceType = 'giao-trinh' | 'slide' | 'minmin' | 'ngoai'

export interface QuestionSource {
  type: QuestionSourceType
  citation: string // Tên tài liệu / tổ chức, năm (nếu nguồn ngoài), chương/mục/trang
  quote?: string   // Trích nguyên văn ngắn từ giáo trình/slide/tài liệu
  url?: string     // URL chính thức http(s):// (nếu có)
}

export interface QuestionImage {
  id: string
  dataUrl: string       // Ảnh nén client-side (image/webp hoặc image/jpeg, max cạnh dài 1280px)
  caption?: string      // Chú thích ảnh tùy chọn (VD: "ECG lúc nhập viện")
  widthPercent?: number // Kích thước hiển thị (%) từ 25 đến 100 (mặc định 100)
}

export interface Question {
  id: string
  order: number
  sectionId: string // Tham chiếu LessonSection.id (ẩn khi đang làm bài)
  prompt: string
  options: QuestionOption[]
  correctKey: QuestionOption['key']
  explanation: string // Giải thích tổng quan câu trả lời
  origin?: QuestionOrigin // 'minmin' | 'generated' (ẩn khi đang làm bài)
  level?: QuestionLevel   // Mức độ nhận thức (ẩn khi đang làm bài)
  basedOn?: string        // id câu gốc MinMin nếu là câu tình huống phát triển thêm
  trapNote?: string       // Biến thể câu trùng đã gộp, bẫy đánh lừa hoặc "⚠ Lệch giáo trình: ..."
  source?: QuestionSource // Nguồn tham khảo ưu tiên giáo trình
  images?: QuestionImage[] // Ảnh minh họa do người dùng đính kèm hoặc đi kèm đề
}

export interface Lesson extends BaseEntity {
  schemaVersion: 1
  title: string
  description?: string
  folderId: string | null // null = Chưa phân loại
  sections: LessonSection[]
  questions: Question[]
}

export type QuizMode = 'practice' | 'exam'
export type QuizScope = 'all' | 'wrong' | 'saved'

export interface AttemptAnswer {
  questionId: string
  selectedKey: QuestionOption['key']
  isCorrect: boolean
  answeredAt: number
}

export interface Attempt extends BaseEntity {
  lessonId: string
  mode: QuizMode
  scope: QuizScope
  shuffled: boolean
  questionIds: string[] // Thứ tự câu hỏi của lượt này
  answers: Record<string, AttemptAnswer>
  timeLimitSeconds: number | null // null = Không giới hạn
  elapsedSeconds: number
  status: 'in_progress' | 'completed'
  completedAt: number | null
}

export interface SavedQuestion extends BaseEntity {
  lessonId: string
  questionId: string
}

export interface QuestionNote extends BaseEntity {
  lessonId: string
  questionId: string
  content: string
  images?: QuestionImage[] // Tối đa 4 ảnh/ghi chú, cho phép ghi chú chỉ có ảnh
}

export type ColorPalette = 'berry' | 'sky'

export interface UserSettings {
  schemaVersion: 1
  theme: 'light' | 'dark'
  palette: ColorPalette // Mặc định: 'berry' (Magenta Berry); tùy chọn 'sky' (Sky Cerulean)
  passThreshold: number // Mặc định: 80
  weakSectionThreshold: number // Mặc định: 70
}
```

### 4.3. Định dạng File JSON Nạp từ Gemini (`LessonImportPayload` & `LessonAppendPayload`)

```json
{
  "schemaVersion": 1,
  "title": "Bài 1: Đại cương Tim mạch",
  "description": "Tổng hợp câu hỏi ôn thi theo giáo trình Nội khoa và MinMin",
  "sections": [
    {
      "id": "sec-1",
      "title": "Phần 1: Giải phẫu & Sinh lý dẫn truyền tim",
      "summary": "Nút xoang phát nhịp tự động 60-100 lần/phút; dẫn truyền qua nút nhĩ thất, bó His và mạng Purkinje."
    }
  ],
  "questions": [
    {
      "id": "q-1",
      "sectionId": "sec-1",
      "origin": "minmin",
      "level": "nho",
      "prompt": "Cấu trúc nào giữ vai trò chủ nhịp sinh lý bình thường của tim?",
      "options": [
        { "key": "A", "text": "Nút xoang nhĩ (SA)", "explanation": "Đúng — có tần số khử cực tự phát cao nhất (60–100 lần/phút)." },
        { "key": "B", "text": "Nút nhĩ thất (AV)", "explanation": "Sai — chỉ làm chủ nhịp dự phòng (40–60 lần/phút)." },
        { "key": "C", "text": "Bó His", "explanation": "Sai — dẫn truyền xung từ nút AV xuống hai thất." },
        { "key": "D", "text": "Mạng Purkinje", "explanation": "Sai — khử cực cơ thất, nhịp tự phát chậm (20–40 lần/phút)." }
      ],
      "correctKey": "A",
      "explanation": "Nút xoang nhĩ (SA node) nằm ở thành phải tâm nhĩ phải là chủ nhịp sinh lý của tim.",
      "trapNote": "Biến thể MinMin hay hỏi ngược: 'Nút nào dẫn truyền chậm sinh lý nhất?' → đáp án là nút nhĩ thất (AV), đừng nhầm với chủ nhịp (SA).",
      "source": {
        "type": "giao-trinh",
        "citation": "Giáo trình Sinh lý học Y Hà Nội, Chương Tuần hoàn, tr. 112",
        "quote": "Nút xoang nằm ở thành sau tâm nhĩ phải, phát xung động với tần số 60–100 lần/phút."
      }
    }
  ]
}
```

- **Định dạng nối tiếp (`LessonAppendPayload`, Phần 2 trở đi):** Chấp nhận JSON chỉ gồm `{ "schemaVersion": 1, "questions": [ ... ] }` (hoặc kèm `sections` bổ sung nếu có); không bắt buộc lặp lại `title`. Các câu giữ `id` nối tiếp (`q-51`, `q-52`...) và trỏ đúng `sectionId` đã định nghĩa ở Phần 1.
- **Tương thích ngược khi Import:** Bộ parser chấp nhận thiếu `schemaVersion` (mặc định `1`), thiếu `option.explanation`, thiếu `question.id` (tự sinh ổn định), thiếu `sections` (gom vào `"Nội dung chung"`), và thiếu toàn bộ các trường mới (`origin`, `level`, `basedOn`, `trapNote`, `source`, `images`) để 100% file JSON cũ và bản sao lưu cũ tiếp tục hoạt động bình thường.

---

## 5. Kiến trúc AI Client & Quy tắc Giao diện AI

### 5.1. Cổng gọi Gemini duy nhất (`src/lib/geminiClient.ts`)

- **100% lời gọi AI** trong ứng dụng phải đi qua `callGeminiWithFallback` (hoặc `callGeminiJson`) và đọc/lưu key duy nhất qua `getStoredGeminiApiKey` / `saveStoredGeminiApiKey` / `clearStoredGeminiApiKey` (`localStorage` khóa `tora_gemini_api_key`, tự lọc ký tự ẩn `/[^\x21-\x7E]/g`, bọc `try/catch`). Cấm gọi API Gemini rời rạc ở component/hook.
- **Bảo mật BYOK & CORS Safari/iPadOS:** Không hardcode hoặc commit bất kỳ API Key nào trong mã nguồn; gọi trực tiếp Gemini REST API với `?key=...` (không gửi custom header `x-goog-api-key`).
- **Phân tầng model (`TIER_MODEL_KEYWORDS`) & Tổng deadline chuẩn (kèm dò `ListModels` thực tế):**
  - `fast` (`15_000ms` — **Hỏi AI (`AiDrawer`)** & **Tra thuật ngữ Y khoa** với `FAST_LOOKUP_TIMEOUT_MS = 10_000ms`): `gemini-3.1-flash-lite` → `gemini-3.5-flash-lite` → `gemini-2.5-flash-lite` → `gemini-3-flash` → `gemini-2.5-flash`.
  - `advanced` (`30_000ms` — tác vụ phân tích/suy luận nâng cao): `gemini-3.8-flash` → `gemini-3.6-flash` → `gemini-3-flash` → `gemini-3.1-flash-lite` → `gemini-3.5-flash-lite`.
  - `deep` (`35_000ms` — AI chấm & nhận xét tổng kết cuối bài): `gemini-4-hydrogen` → `gemini-3.8-flash` → `gemini-3.1-flash-lite` → `gemini-3.5-flash-lite`.
- **Chính sách xử lý lỗi, Backoff & Kết quả:**
  - `401 / 403`: Dừng ngay (`fast-fail`, mã `AUTH_ERROR`), không thử model kế tiếp, hiển thị hướng dẫn kiểm tra lại Gemini API Key.
  - `404` bỏ qua tức thì; `Timeout` ở model nặng nhảy thẳng sang `flash-lite` gần nhất; `429` / `5xx` / phản hồi rỗng nghỉ `500ms` (`FAILOVER_BACKOFF_MS`) nếu còn `≥ 1_500ms` rồi fallback tiếp; nếu cạn danh sách, trả lỗi thân thiện kèm nút **Thử lại** và phương án **Copy Prompt**.
  - Cung cấp sẵn `GeminiClientError`, `cleanGeminiJsonText` (bóc markdown fence ```` ```json ````) và `callGeminiJson<T>`; `callGeminiWithFallback` trả về kiểu an toàn kèm `model` và độ trễ `latencyMs` để hiển thị trên UI.
- **Lọc model tự động:** Loại trừ các model không phải text (`-image`, `-tts`, `-live`, `-audio`, `-transcribe`, `embedding`, `imagen`, `veo`, `lyria`, `robotics`, `computer-use`, `aqa`), dòng cũ (`gemini-1.0`, `gemini-1.5`, `gemini-2.0`, `gemini-pro`), và model bị khóa (`neon`, `carbon`, `argon`).

### 5.2. Quy tắc UI / UX AI Drawers & Z-Index

- **Thang `z-index` chuẩn:**
  - Bottom Sheet (bảng ký hiệu câu mobile, chọn chế độ): `z-[700]`
  - AI Drawer (`AiDrawer`): `z-[800]`
  - Popover tra thuật ngữ Y khoa (`TermLookupPopover`): `z-[900]`
  - Modal hệ thống (Xác nhận xóa, Cài đặt, Import): `z-[1000]`
- **Cho phép bôi đen trong AI Drawer:** `AiDrawer` render qua `createPortal`, **không gắn `role="dialog"`** để tránh chặn sự kiện bôi đen/tra từ toàn cục của `TermLookupPopover`.
- **Hiển thị Markdown & ký hiệu Y khoa sạch (`RichAiText`):** Mọi nội dung AI trả về và Ghi chú đã lưu (`AiDrawer`, `TermLookupPopover`, `LessonSummaryView`, `QuestionNotePanel`, `NotesHubView`, xuất Word `.doc`) đều đi qua bộ chuẩn hóa LaTeX/HTML entity (`aiFormat.ts`) và render bảng, trích dẫn, danh sách, chữ đậm/nghiêng, chỉ số trên/dưới rõ ràng.

---

## 6. Xử lý Edge Cases

1. **JSON sai cấu trúc / thiếu trường bắt buộc:** Báo danh sách lỗi cụ thể (thiếu `prompt`, `correctKey` không khớp `options`, JSON syntax error) và từ chối lưu.
2. **Nạp lại đề trùng tên hoặc cùng nguồn (Chế độ Tạo mới):** Luôn tạo `Lesson` với `id` mới độc lập, giữ nguyên toàn bộ bài học cũ, ghi chú cũ và câu đã lưu cũ.
3. **Import nối tiếp bị trùng `question.id` hoặc toàn bộ câu đều trùng:** Bỏ qua các câu có `id` đã tồn tại trong bài học đích, chỉ nối các câu mới theo thứ tự `order` kế tiếp; nếu tất cả câu đều trùng, thông báo rõ *"0 câu mới được thêm (tất cả ID đã tồn tại)"* và không làm hỏng bài cũ. Nếu có `Attempt` đang làm dở ở bài đó, giữ nguyên đáp án đã chọn; bài mới thêm chỉ xuất hiện khi bắt đầu lượt mới hoặc được cập nhật an toàn.
4. **Dữ liệu `source.url` không an toàn:** Chỉ chấp nhận và hiển thị liên kết bấm mở được cho URL bắt đầu bằng `http://` hoặc `https://` (`rel="noopener noreferrer"`), loại bỏ scheme nguy hiểm (`javascript:`, `data:`...).
5. **MinMin lệch giáo trình hoặc thiếu đáp án:** Khi MinMin lệch giáo trình, Skill giữ nguyên `correctKey` theo MinMin, đặt `"source.type": "minmin"` và ghi trích dẫn đính chính của giáo trình vào `trapNote` (`Cảnh báo lệch giáo trình: ...`). Nếu MinMin thiếu đáp án gốc, Skill xác định theo giáo trình, đặt `"source.type": "giao-trinh"` và ghi rõ trong `trapNote`.
6. **Chèn ảnh minh họa câu hỏi / ghi chú quá nặng hoặc sai định dạng:** Từ chối file không phải ảnh, tự động resize (cạnh dài tối đa `1280px`) và nén WebP/JPEG trước khi lưu IndexedDB; giới hạn tối đa `4 ảnh/câu` và `4 ảnh/ghi chú` để tránh tràn quota trình duyệt và giữ nhẹ Backup JSON; `widthPercent` luôn được kẹp an toàn trong khoảng `25–100`.
7. **Xóa thư mục chứa thư mục con / bài học:** Hiển thị modal xác nhận nêu rõ bài học được bảo toàn; chuyển bài học trong thư mục con lên Môn học cha (hoặc *Chưa phân loại* nếu xóa Môn học cha).
8. **Thoát giữa chừng khi đang Luyện tập / Thi thử:** Nháp được tự động lưu sau mỗi câu chọn; mở lại bài hiển thị nút **Tiếp tục làm dở** đúng vị trí câu hiện tại.
9. **Hết giờ khi Thi thử:** Tự động chấm và chuyển sang màn hình Tổng kết với các câu đã chọn (câu bỏ trống tính là sai).
10. **Xóa / Chỉnh sửa Ghi chú:** Chỉnh sửa lưu `updatedAt` ngay lập tức; cho phép ghi chú chỉ có ảnh (không bắt buộc text) nếu có ít nhất 1 ảnh; xóa yêu cầu xác nhận trước khi xóa vĩnh viễn.
11. **Không có API Key hoặc mất mạng:** Mọi chức năng học tập, chấm điểm, phân tích mục yếu offline, hiển thị nguồn/bẫy có sẵn trong JSON, chèn/xem ảnh, ghi chú, xuất Word và **Copy Prompt** vẫn hoạt động 100%.
12. **Safari Private Mode / đầy quota lưu trữ:** Bắt lỗi bằng `try/catch`, hiển thị banner cảnh báo lưu trữ kèm nút Export Backup thay vì làm treo ứng dụng.
13. **Mất mạng hoàn toàn hoặc cập nhật Service Worker giữa phiên làm bài:** Mở lại ứng dụng từ màn hình chính vẫn tải được toàn bộ vỏ app và dữ liệu IndexedDB; nếu có bản mới trong lúc đang làm bài, thanh cập nhật chỉ reload khi người dùng bấm *"Cập nhật ngay"*, không làm mất nháp bài đang làm. Đăng ký Service Worker chỉ chạy trên môi trường production (hoặc HTTPS/`localhost`) và bỏ qua an toàn nếu trình duyệt không hỗ trợ `serviceWorker`.

---

## 7. Tiêu chí nghiệm thu (Acceptance Criteria)

- [x] Trang chủ hiển thị đúng cây thư mục 2 cấp, Empty State có CTA khi chưa có bài, xóa thư mục bảo toàn 100% bài tập.
- [x] Nạp JSON thành công luôn tạo bài mới độc lập; JSON sai báo lỗi rõ; có nút **Copy Prompt mẫu cho Gemini**.
- [x] Chọn chế độ **Luyện tập nhanh / Thi thử** + **Xáo trộn** thực hiện trước khi vào bài; hỗ trợ tiếp tục bài làm dở.
- [x] Trong khi làm câu hỏi, tuyệt đối không lộ tên mục giáo trình (`section`); sau khi chọn đáp án hiện đúng/sai + giải thích + nhãn mục giáo trình + nút Lưu câu / Ghi chú (thêm-sửa-xóa) / Hỏi AI.
- [x] Giao diện bài làm hiển thị thanh tiến độ `%`, bảng ký hiệu số câu, chỉ số Tổng / Đúng / Sai / Đã lưu của riêng bài đó và tác vụ Làm lại câu sai / Làm lại tất cả (giữ nguyên Ghi chú & Câu đã lưu).
- [x] Bôi đen thuật ngữ Y khoa (kể cả trong AI Drawer `z-[800]`) mở được `TermLookupPopover` (`z-[900]`) và thêm được vào Ghi chú câu đó.
- [x] Cuối bài hiển thị trạng thái Đạt (`≥ 80%`), bảng phân tích từng `section` gắn nhãn mục yếu (`< 70%`) chạy offline, cùng phần AI nhận xét chi tiết (hoặc Copy Prompt khi chưa có key).
- [x] Trung tâm Ghi chú hỗ trợ chỉnh sửa, xóa có xác nhận và xuất file Word (`.doc`) mở đúng tiếng Việt.
- [x] **Chuẩn MinMin & Mức độ:** Khi đang chọn đáp án, tuyệt đối ẩn `origin`, `level`, `trapNote`, `source`; sau khi chọn đáp án (hoặc nộp bài thi thử) hiển thị rõ huy hiệu `MinMin`/`Phát triển thêm`, mức độ, cảnh báo bẫy `trapNote` và khối `source` (chỉ mở link `http/https`).
- [x] **Import nối tiếp & Tương thích ngược:** Nạp được các phần JSON nối tiếp (50 câu/lần, thiếu `title`/`sections`) vào bài có sẵn, lọc trùng `question.id` an toàn; file JSON cũ không có trường mới vẫn nạp sạch 100%.
- [x] **Ảnh minh họa ngay dưới câu hỏi & chỉnh kích thước:** Nút Chèn/Sửa ảnh nằm ngay dưới đề bài, mở khung chọn/dán ảnh (`Ctrl+V`) tại chỗ kèm thanh trượt + 4 nút chỉnh kích thước (`25%–100%`) và Lightbox phóng to.
- [x] **Dán & chỉnh kích thước ảnh trong Ghi chú:** Hỗ trợ dán (`Ctrl+V`) hoặc chọn ảnh trong cả `QuestionNotePanel` lẫn `NotesHubView`, cho phép chỉnh kích thước (`25%–100%`), bấm phóng to Lightbox, lưu ghi chú chỉ có ảnh và xuất file Word `.doc` / Markdown `.md` kèm ảnh.
- [x] **Prompt Skill Gemini & AI trích nguồn:** Nút **Copy Prompt Skill Gemini** dùng chuẩn `tora-quiz-builder` 2 bước (bảng phân tích + xuất tối đa 50 câu/lần); `AiDrawer`, `TermLookupPopover` và `LessonSummaryView` nhận kèm ngữ cảnh `source`/`trapNote`, ưu tiên giáo trình và kết thúc bằng mục `📚 Nguồn:`.
- [x] **PWA & Chạy Offline:** Có `manifest.webmanifest` + đủ bộ icon PNG (`192`, `512`, `maskable`, `apple-touch-icon` `180`), Vite build sinh Service Worker precache toàn bộ `dist/` (bỏ qua Gemini API), hiển thị thông báo **"Cập nhật ngay"** khi có bản mới và vượt sạch 3 cổng `npx tsc --noEmit && npm test && npm run build`.
- [x] Toàn bộ 5 trạng thái UX, Light/Dark mode (`--tora-*`), `44×44px`, `150ms`, `h-[100dvh]` đạt chuẩn [DESIGN.md](./DESIGN.md) và vượt sạch 3 cổng `npx tsc --noEmit && npm test && npm run build`.
