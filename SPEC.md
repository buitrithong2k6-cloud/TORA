# SPEC.md — Đặc tả sản phẩm TORA

> **Trạng thái hiện tại:** Đã hoàn thiện toàn bộ tính năng MVP theo đặc tả (**Warm Paper × Warm Amber × Espresso Charcoal**): dữ liệu Local-first IndexedDB, Thư viện 2 cấp, Nạp/Sửa/Xóa đề, Pre-Start & Làm bài (`practice`/`exam`), AI Drawer `z-[800]`, Tra thuật ngữ Y khoa `z-[900]`, Tổng kết bài học và Kho Ghi chú xuất Word/Markdown.

---

## 1. Tổng quan & Mục tiêu

- **Tên dự án:** **TORA**
- **Định vị:** Ứng dụng web luyện tập câu hỏi trắc nghiệm cá nhân (ưu tiên học thuật / Y khoa) theo kiến trúc **Local-first** (chạy hoàn toàn trên trình duyệt, không cần backend, triển khai tĩnh trên GitHub Pages).
- **Quy trình tạo học liệu của người dùng:**
  1. Tổng hợp giáo trình/lý thuyết bằng **NotebookLM**.
  2. Lấy bộ câu hỏi trắc nghiệm môn học (VD: từ nguồn ôn tập / đề cũ).
  3. Dùng nút **"Copy Prompt mẫu cho Gemini"** trong TORA → gửi kèm tài liệu NotebookLM & câu hỏi cho **Gemini** để sinh tệp JSON chuẩn.
  4. Nạp tệp JSON vào **TORA** để luyện tập, ghi chú thuật ngữ Y khoa và nhận đánh giá điểm yếu theo từng phần giáo trình.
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
| **Lượt làm bài** | `Attempt` | Một phiên làm bài gắn với 1 `lessonId` cụ thể (chế độ `practice` hoặc `exam`), tự động lưu nháp sau mỗi câu. |
| **Câu đã lưu** | `SavedQuestion` | Câu hỏi được đánh dấu để ôn tập lại, gắn với `(lessonId, questionId)`, bảo toàn khi làm lại bài. |
| **Ghi chú câu hỏi** | `QuestionNote` | Ghi chú cá nhân cho từng câu hỏi (hỗ trợ Thêm / Chỉnh sửa / Xóa có xác nhận), bảo toàn khi làm lại bài và xuất được ra file Word/Markdown. |
| **AI Drawer** | `AiDrawer` | Ngăn kéo hỏi đáp AI cho câu hỏi đang xem (`z-[800]`, dùng `createPortal`, không dùng `role="dialog"`), **không lưu lịch sử chat**. |
| **Tra thuật ngữ Y khoa** | `TermLookupPopover` | Popover (`z-[900]`) bật khi bôi đen từ/cụm từ trong câu hỏi, giải thích hoặc AI Drawer; giải thích ngắn gọn bằng AI và cho phép thêm vào Ghi chú câu đó. |

---

## 3. Phạm vi MVP (Must-have vs Out-of-scope)

### 3.1. Trong phạm vi MVP (Must-have)

1. **Trang chủ & Cây Thư mục 2 cấp (`Home / Library`):**
   - Bố cục Bento Grid hiển thị danh sách **Môn học** (thư mục cấp 1).
   - Bấm vào Môn học hiển thị Thư mục con (nếu có) và danh sách Bài học thuộc môn đó.
   - Môn học / thư mục chưa có bài hiển thị **Empty State** rõ ràng kèm CTA *"Nạp file JSON"* và *"Copy Prompt mẫu cho Gemini"*.
   - Empty State có thêm nút **"Dùng thử bài mẫu Y khoa"** (tạo môn *Nội khoa* + bài mẫu *Tim mạch*).
   - **Quản lý bài tập:** menu mỗi bài có **Sửa** (đổi tên, mô tả, chuyển thư mục, sửa nội dung câu hỏi; giữ nguyên `question.id` để bảo toàn ghi chú/câu đã lưu) và **Xóa** (hộp xác nhận, xóa kèm lượt làm/câu đã lưu/ghi chú của bài đó).
   - Thao tác thư mục: Tạo mới, Đổi tên, Xóa (có hộp thoại xác nhận). **Xóa thư mục luôn bảo toàn 100% bài học bên trong** (bài trong thư mục con chuyển lên Môn học cha; bài trong Môn học cha chuyển sang mục *Chưa phân loại*).

2. **Nạp đề JSON & Prompt mẫu cho Gemini (`Import JSON`):**
   - Màn Nạp JSON cho chọn môn/thư mục có sẵn **hoặc gõ tên môn mới ngay tại chỗ** (để trống = *Chưa phân loại*).
   - Hỗ trợ chọn file `.json` hoặc dán trực tiếp chuỗi JSON, chọn Môn học / Thư mục con đích.
   - Nút **"Copy Prompt mẫu cho Gemini"** tích hợp sẵn để tạo JSON đúng chuẩn `schemaVersion: 1` từ tài liệu NotebookLM + danh sách câu hỏi.
   - **Quy tắc trùng lặp:** Mỗi lần nạp luôn sinh `id` mới thành **một bài học độc lập** (không ghi đè bài cũ).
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
   - Bề mặt đọc sạch, tương phản cao (`max-w-[68ch]` cho nội dung câu hỏi), trắc nghiệm **1 đáp án đúng (Single-choice)**.
   - **Ẩn gợi ý giáo trình khi đang chọn:** Không hiển thị `sectionId` hay tên mục giáo trình trước khi câu hỏi đó được chọn đáp án (ở `practice`) hoặc trước khi nộp bài (ở `exam`).
   - Sau khi có kết quả câu:
     - Hiện trạng thái Đúng / Sai, **giải thích chung (`explanation`)** và/hoặc **giải thích từng phương án (`optionExplanations`)**, kèm badge tên phần giáo trình (`section.title`).
     - Thanh công cụ theo câu:
       - **Lưu câu** (bật/tắt `SavedQuestion`).
       - **Ghi chú** (thêm mới, **chỉnh sửa**, **xóa** có xác nhận; lưu bền vững theo câu hỏi).
       - **Hỏi AI** (mở `AiDrawer` ở `z-[800]`, gửi kèm ngữ cảnh câu hỏi + giải thích + tóm tắt mục giáo trình; không lưu lịch sử chat sau khi đóng).
   - **Thanh trạng thái & Điều hướng riêng của bài đang làm** *(chỉ hiển thị cho từng bài, không cộng dồn nhiều bài)*:
     - Thanh tiến độ hoàn thành (`%` số câu đã làm).
     - Danh sách **ký hiệu số câu** (chỉ số thứ tự + chấm/màu trạng thái: chưa làm, đúng, sai, đã lưu — không hiển thị nguyên nội dung câu; trên mobile đóng/mở gọn bằng Bottom Sheet `z-[700]`, vùng chạm `>= 44×44px`).
     - Chỉ số tức thời của bài: **Tổng số câu**, **Số câu đúng**, **Số câu sai**, **Số câu đã lưu**.
     - Tác vụ nhanh cố định ở thanh dưới cùng (giữa *Câu trước* và *Câu tiếp*): **Làm lại câu sai** (xóa lựa chọn các câu sai để làm lại ngay, giữ nguyên câu đúng và câu chưa làm) và **Làm lại tất cả** (khởi tạo lượt làm mới; cả hai đều **giữ nguyên 100% Ghi chú và Câu đã lưu**).
   - **Phím tắt Desktop:** `A/B/C/D` hoặc `1–4` chọn đáp án, `← / →` chuyển câu, `S` lưu/bỏ lưu câu (tự vô hiệu khi con trỏ nằm trong `<input>` / `<textarea>`).
   - **Lưu nháp tự động:** Ghi nhận trạng thái ngay sau mỗi câu đã chọn.

5. **Bôi đen tra thuật ngữ Y khoa (`TermLookupPopover`):**
   - Trên iPad/Safari: khi bôi đen hiện nút nổi **"Tra thuật ngữ"**; chỉ gọi AI khi bấm nút, sau đó có "Thêm vào Ghi chú câu này".
   - Khi người dùng bôi đen từ/cụm từ trong câu hỏi, giải thích hoặc bên trong `AiDrawer`, hiển thị `TermLookupPopover` ở `z-[900]`.
   - Gọi AI tier `fast` (`10s` timeout) giải thích ngắn gọn, dễ hiểu theo ngữ cảnh Y khoa bằng tiếng Việt.
   - Có nút **"Thêm vào Ghi chú câu này"** để lưu ngay phần giải thích vào `QuestionNote` của câu đang học.

6. **Tổng kết cuối bài & AI Nhận xét (`Lesson Summary` — riêng cho từng bài):**
   - Hiển thị điểm số, số câu đúng/sai/đã lưu và nhãn **Đạt / Chưa đạt** (mặc định **≥ 80% = Đạt**, tùy chỉnh được trong Cài đặt).
   - **Bảng phân tích theo từng phần giáo trình (`sections`) của chính bài đó** (chạy 100% offline):
     - Liệt kê từng `section.title`, số câu đúng/tổng và `%` hoàn thành.
     - Mọi mục có tỷ lệ đúng **< 70%** (tùy chỉnh trong Cài đặt) được gắn nhãn **"Cần ôn tập ưu tiên"**.
   - **AI Chấm & Nhận xét cuối bài:**
     - Gọi AI (tier `advanced`/`deep`) kèm điểm số, bảng phần yếu + `sections.summary` + danh sách câu làm sai để tổng hợp: đã nắm vững phần nào, còn hổng kiến thức nào, cần ôn lại chi tiết phần nào.
     - Nếu chưa nhập API Key hoặc lỗi mạng: vẫn hiển thị đầy đủ bảng phân tích offline + nút **"Copy Prompt nhận xét cho Gemini"** + nút **Thử lại**.
   - Tác vụ cuối bài: **Làm lại câu sai**, **Làm lại tất cả**, **Xem & Xuất Ghi chú bài này**.

7. **Trung tâm Ghi chú & Xuất file Word (`Notes Hub`):**
   - Xem danh sách ghi chú đã lưu theo từng bài học (lọc theo Môn học / Bài học, tìm kiếm bất biến).
   - Cho phép **Chỉnh sửa** và **Xóa** (có xác nhận) trực tiếp trên từng ghi chú.
   - Xuất ghi chú của 1 bài học (hoặc danh sách đang lọc) thành:
   - Mỗi mục xuất gồm: tên bài, câu hỏi, đáp án đúng, giải thích ngắn và ghi chú cá nhân.
     - **File Word (`.doc`)** định dạng chuẩn UTF-8 hỗ trợ đầy đủ tiếng Việt, mở trực tiếp trên Microsoft Word và Google Docs (không phụ thuộc thư viện nặng).
     - **File Markdown (`.md`)**.

8. **Cài đặt & Sao lưu (`Settings & Backup`):**
   - Chuyển đổi **Light Mode / Dark Mode (Espresso Charcoal)**.
   - Nhập / xóa **Gemini API Key cá nhân (BYOK)** lưu cục bộ trên trình duyệt.
   - Cấu hình ngưỡng **Đạt (%)** (mặc định `80`) và ngưỡng **Mục cần ôn ưu tiên (%)** (mặc định `70`).
   - **Export / Import Backup JSON toàn bộ dữ liệu** (tương thích ngược qua `schemaVersion`).

### 3.2. Ngoài phạm vi MVP (Out-of-scope)

- Đăng nhập tài khoản, backend server riêng hoặc đồng bộ đám mây.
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

export interface Question {
  id: string
  order: number
  sectionId: string // Tham chiếu LessonSection.id (ẩn khi đang làm bài)
  prompt: string
  options: QuestionOption[]
  correctKey: QuestionOption['key']
  explanation: string // Giải thích tổng quan câu trả lời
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
}

export interface UserSettings {
  schemaVersion: 1
  theme: 'light' | 'dark'
  passThreshold: number // Mặc định: 80
  weakSectionThreshold: number // Mặc định: 70
}
```

### 4.3. Định dạng File JSON Nạp từ Gemini (`LessonImportPayload`)

```json
{
  "schemaVersion": 1,
  "title": "Bài 1: Đại cương Tim mạch",
  "description": "Tổng hợp câu hỏi ôn thi theo giáo trình Nội khoa",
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
      "prompt": "Cấu trúc nào giữ vai trò chủ nhịp sinh lý bình thường của tim?",
      "options": [
        { "key": "A", "text": "Nút xoang nhĩ (SA)", "explanation": "Đúng — có tần số khử cực tự phát cao nhất (60–100 lần/phút)." },
        { "key": "B", "text": "Nút nhĩ thất (AV)", "explanation": "Sai — chỉ làm chủ nhịp dự phòng (40–60 lần/phút)." },
        { "key": "C", "text": "Bó His", "explanation": "Sai — dẫn truyền xung từ nút AV xuống hai thất." },
        { "key": "D", "text": "Mạng Purkinje", "explanation": "Sai — khử cực cơ thất, nhịp tự phát chậm (20–40 lần/phút)." }
      ],
      "correctKey": "A",
      "explanation": "Nút xoang nhĩ (SA node) nằm ở thành phải tâm nhĩ phải là chủ nhịp sinh lý của tim."
    }
  ]
}
```

> **Tương thích ngược khi Import:** Bộ parser chấp nhận thiếu `schemaVersion` (mặc định coi là `1`), thiếu `option.explanation`, thiếu `question.id` (tự sinh ổn định theo thứ tự) hoặc thiếu `sections` (tự gom mục mặc định `"Nội dung chung"` để không làm vỡ file JSON cũ).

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
2. **Nạp lại đề trùng tên hoặc cùng nguồn:** Luôn tạo `Lesson` với `id` mới độc lập, giữ nguyên toàn bộ bài học cũ, ghi chú cũ và câu đã lưu cũ.
3. **Xóa thư mục chứa thư mục con / bài học:** Hiển thị modal xác nhận nêu rõ bài học được bảo toàn; chuyển bài học trong thư mục con lên Môn học cha (hoặc *Chưa phân loại* nếu xóa Môn học cha).
4. **Thoát giữa chừng khi đang Luyện tập / Thi thử:** Nháp được tự động lưu sau mỗi câu chọn; mở lại bài hiển thị nút **Tiếp tục làm dở** đúng vị trí câu hiện tại.
5. **Hết giờ khi Thi thử:** Tự động chấm và chuyển sang màn hình Tổng kết với các câu đã chọn (câu bỏ trống tính là sai).
6. **Xóa / Chỉnh sửa Ghi chú:** Chỉnh sửa lưu `updatedAt` ngay lập tức; xóa yêu cầu xác nhận trước khi xóa vĩnh viễn.
7. **Không có API Key hoặc mất mạng:** Mọi chức năng học tập, chấm điểm, phân tích mục yếu offline, ghi chú, xuất Word và **Copy Prompt** vẫn hoạt động 100%.
8. **Safari Private Mode / đầy quota lưu trữ:** Bắt lỗi bằng `try/catch`, hiển thị banner cảnh báo lưu trữ kèm nút Export Backup thay vì làm treo ứng dụng.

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
- [x] Toàn bộ 5 trạng thái UX, Light/Dark mode (`--tora-*`), `44×44px`, `150ms`, `h-[100dvh]` đạt chuẩn [DESIGN.md](./DESIGN.md) và vượt sạch 3 cổng `npx tsc --noEmit && npm test && npm run build`.
