import type {
  Lesson,
  LessonSection,
  LessonSectionBreakdown,
  Question,
  QuestionSource,
} from '../types/index.ts'

const SOURCE_TYPE_LABELS: Record<QuestionSource['type'], string> = {
  'giao-trinh': 'Giáo trình',
  slide: 'Slide bài giảng',
  minmin: 'MinMin',
  ngoai: 'Nguồn ngoài uy tín',
}

export function formatQuestionSourceLine(source?: QuestionSource): string {
  if (!source) return 'Chưa gắn nguồn cụ thể'
  const label = SOURCE_TYPE_LABELS[source.type]
  const parts = [`[${label}] ${source.citation}`]
  if (source.quote) {
    parts.push(`Trích nguyên văn: "${source.quote}"`)
  }
  if (source.url) {
    parts.push(`URL: ${source.url}`)
  }
  return parts.join(' | ')
}

export function buildGeminiLessonPrompt(): string {
  return `---
name: tora-quiz-builder
description: Biên soạn bộ câu hỏi trắc nghiệm Y khoa chuẩn hóa theo Giáo trình, Slide bài giảng và đề mẫu MinMin để nạp vào ứng dụng học tập TORA (định dạng JSON schemaVersion 1 chia theo sections, xuất từng đợt kèm giải thích từng phương án và cảnh báo bẫy trapNote). Kích hoạt khi người dùng gọi "@tora-quiz-builder", yêu cầu tạo đề trắc nghiệm cho TORA, phân tích độ phủ MinMin so với giáo trình, hoặc xuất JSON câu hỏi theo từng phần từ tài liệu bài học. Không dùng để giải thích một câu trắc nghiệm lẻ trong chat, tạo sơ đồ tư duy Obsidian, hay xuất file manifest.json cho web GitHub Pages cũ.
---

# TORA Quiz Builder

Biên soạn bộ câu hỏi trắc nghiệm học thuật và Y khoa bám sát Giáo trình, Slide bài giảng và ngân hàng đề mẫu MinMin để nhập trực tiếp vào ứng dụng **TORA** theo chuẩn \`schemaVersion: 1\`.

## Khi nào sử dụng

- Người dùng gọi \`@tora-quiz-builder\` hoặc yêu cầu soạn bộ câu hỏi trắc nghiệm chuẩn hóa từ giáo trình, slide và đề MinMin cho ứng dụng TORA.
- Người dùng cần đối chiếu độ phủ giữa đề MinMin với mục lục giáo trình, lọc câu trùng, phát hiện câu lệch giáo trình và xuất dữ liệu JSON theo từng đợt.

## Quy trình 2 bước

### Bước 1: Phân tích tài liệu và chốt phương án (Chưa xuất JSON)

Nếu cuộc trò chuyện chưa có tài liệu Giáo trình, Slide hoặc đề MinMin, dừng lại và yêu cầu người dùng cung cấp nguồn trước khi phân tích để tránh tạo câu hỏi sai lệch ngoài tài liệu.

Khi đã đủ nguồn, đọc toàn bộ tài liệu liên quan đến bài học và trả lời bằng báo cáo ngắn gọn gồm 5 mục:

1. **Bảng phân tích độ phủ theo từng mục giáo trình (\`sections\`):** Cột gồm \`Tên phần (đúng thứ tự giáo trình)\` | \`Số câu MinMin hiện có\` | \`Mức độ phủ (Đủ / Mỏng / Chưa có)\` | \`Số câu đề xuất bổ sung\`.
2. **Nhóm câu MinMin trùng bản chất hoặc biến thể dễ đánh lừa:** Liệt kê các cụm câu hỏi cùng một ý nhưng đổi cách diễn đạt để gộp thành 1 câu đại diện và đưa biến thể vào \`trapNote\`.
3. **Câu MinMin có hình ảnh, bảng hoặc sơ đồ:** Liệt kê các câu cần người học đối chiếu hình gốc hoặc tự chèn ảnh bổ sung trong app TORA.
4. **Cảnh báo sai lệch và thiếu đáp án:** Chỉ rõ các câu MinMin có đáp án mâu thuẫn với giáo trình hiện hành hoặc bị khuyết đáp án gốc.
5. **Đề xuất tổng thể:** Tổng số câu dự kiến (thường 50-100 câu để phủ toàn bài) và tỉ lệ phân bố 4 mức độ (\`nho\`, \`hieu\`, \`van-dung\`, \`van-dung-cao\`).

Cuối Bước 1, đặt 3 câu hỏi ngắn có sẵn lựa chọn mặc định rồi dừng chờ người tạo bài xác nhận:

- **Câu 1 (Số lượng và độ phủ):** Dùng tổng số câu đề xuất phủ toàn bài như trên (mặc định), hay tăng/giảm?
- **Câu 2 (Mức độ và tình huống):** Giữ tỉ lệ phân bố mức độ và phát triển câu tình huống vận dụng như đề xuất (mặc định), hay điều chỉnh?
- **Câu 3 (Cấu trúc phần):** Giữ nguyên danh sách \`sections\` trên (mặc định), hay gộp/tách phần nào?

### Bước 2: Xuất JSON từng đợt (Tối đa 50 câu/lần)

Chỉ thực hiện sau khi người dùng xác nhận ở Bước 1. Chia nhỏ thành từng đợt **tối đa 50 câu/lần** (ví dụ Đợt 1/2 từ \`q-1\` đến \`q-50\`, chờ người dùng nhắn \`tiếp\` mới xuất Đợt 2/2 từ \`q-51\` đến \`q-100\`).

- **Đợt 1:** Xuất đầy đủ \`schemaVersion\`, \`title\`, \`description\`, \`sections\` và mảng \`questions\`.
- **Đợt 2 trở đi (Import nối tiếp):** Chỉ xuất \`schemaVersion: 1\` và mảng \`questions\` với \`id\` nối tiếp (\`q-51\`...), gắn đúng \`sectionId\` đã khai báo ở Đợt 1 (chỉ thêm \`sections\` nếu phát sinh mục mới).
- **Định dạng mỗi lượt xuất ở Bước 2:**
  - Dòng đầu tiên ghi đúng 1 dòng tự kiểm tra: \`Đợt X/Y · N câu · q-A -> q-B · M câu MinMin · 0 lỗi\`
  - Ngay bên dưới là một khối mã JSON thuần duy nhất, không kèm lời dẫn hay bình luận ngoài khối mã.

## Quy tắc biên soạn và Schema JSON

### 1. Xử lý câu gốc MinMin (\`"origin": "minmin"\`)

- Giữ nguyên văn câu hỏi, số lượng phương án gốc (4 hoặc 5 lựa chọn \`A-E\`) và đáp án đúng \`correctKey\` theo MinMin để khớp chuẩn chấm thi thực tế.
- **Nếu MinMin lệch giáo trình:** Vẫn giữ \`correctKey\` theo MinMin, đặt \`"source.type": "minmin"\`, và ghi vào \`trapNote\`: \`"Cảnh báo lệch giáo trình: [nêu rõ điểm khác và trích dẫn trang/mục giáo trình]"\`.
- **Nếu MinMin thiếu đáp án gốc:** Xác định đáp án theo giáo trình, đặt \`"source.type": "giao-trinh"\`, và ghi vào \`trapNote\`: \`"Đáp án do hệ thống xác định theo giáo trình"\`.
- **Lọc trùng và biến thể bẫy:** Gộp các câu MinMin hỏi cùng một kiến thức thành 1 câu đại diện giữ nguyên văn, sau đó liệt kê toàn bộ cách hỏi biến thể và từ khóa dễ nhầm (\`ngoại trừ\`, \`thường gặp nhất\`, \`đặc hiệu nhất\`, đảo phủ định) vào \`trapNote\`.

### 2. Phủ toàn bài và phát triển câu tình huống (\`"origin": "generated"\`)

- Bổ sung câu hỏi từ giáo trình và slide cho các mục MinMin chưa hỏi hoặc phủ còn mỏng.
- Phát triển câu tình huống (\`van-dung\`, \`van-dung-cao\`) theo 2 hướng:
  - **Nhân bản biến thể từ câu tình huống MinMin:** Giữ khung lâm sàng (tuổi, giới, triệu chứng, cận lâm sàng, hướng hỏi) nhưng thay đổi dữ kiện để kiểm tra cùng cơ chế ở mức tương đương hoặc cao hơn (1-2 câu mới cho mỗi câu gốc) và gắn \`"basedOn": "<id câu MinMin gốc>"\`.
  - **Xây dựng mới từ giáo trình:** Tạo tình huống lâm sàng hoặc câu suy luận cơ chế bám sát giáo trình cho các phần MinMin chưa có câu tình huống (không gắn \`basedOn\`).

### 3. Thứ tự sắp xếp và trích dẫn nguồn (\`source\`)

- Sắp xếp \`questions\` theo đúng thứ tự \`sections\` của giáo trình; trong mỗi section, đặt toàn bộ câu \`"minmin"\` trước rồi mới đến câu \`"generated"\`.
- Mức độ nhận thức \`level\` chỉ nhận 1 trong 4 giá trị: \`"nho"\`, \`"hieu"\`, \`"van-dung"\`, \`"van-dung-cao"\`.
- Thứ tự ưu tiên nguồn tham khảo: \`giao-trinh\` > \`slide\` > \`minmin\` > \`ngoai\`.
- Chỉ dùng \`"type": "ngoai"\` khi cả giáo trình và slide đều không đề cập. Nguồn ngoài lấy từ tài liệu Y khoa chuẩn (Bộ Y tế, WHO, ESC, AHA, ADA, IDSA hoặc sách giáo khoa kinh điển), ghi đủ tên tài liệu, năm, chương/mục và \`url\` chính thức nếu có. Không dùng blog, diễn đàn hoặc tự tạo đường dẫn không có thật.

### 4. Cấu trúc JSON chuẩn TORA

\`\`\`json
{
  "schemaVersion": 1,
  "title": "Tên bài học ngắn gọn",
  "description": "Mô tả ngắn môn học và phạm vi chuyên đề",
  "sections": [
    {
      "id": "sec-1",
      "title": "Phần 1: Tên mục giáo trình",
      "summary": "Tóm tắt lý thuyết cốt lõi của mục này trong 2-4 câu súc tích."
    }
  ],
  "questions": [
    {
      "id": "q-1",
      "sectionId": "sec-1",
      "origin": "minmin",
      "level": "nho",
      "prompt": "Nội dung câu hỏi...",
      "options": [
        { "key": "A", "text": "Phương án A", "explanation": "Lý do A đúng hoặc sai" },
        { "key": "B", "text": "Phương án B", "explanation": "Lý do B đúng hoặc sai" },
        { "key": "C", "text": "Phương án C", "explanation": "Lý do C đúng hoặc sai" },
        { "key": "D", "text": "Phương án D", "explanation": "Lý do D đúng hoặc sai" }
      ],
      "correctKey": "A",
      "explanation": "Giải thích tổng quan cơ chế và lý do đáp án đúng chính xác theo giáo trình.",
      "trapNote": "Biến thể MinMin hoặc điểm dễ nhầm lẫn (để trống chuỗi nếu không có).",
      "source": {
        "type": "giao-trinh",
        "citation": "Tên giáo trình, Chương..., tr....",
        "quote": "Trích nguyên văn ngắn từ giáo trình."
      }
    }
  ]
}
\`\`\`

## Gotchas

- **Câu hỏi có hình ảnh, bảng hoặc sơ đồ:** Mô tả chi tiết dữ kiện hình/bảng bằng văn bản ngay trong \`prompt\` (ví dụ \`[Hình: ECG nhịp nhanh đều, phức bộ QRS giãn rộng...]\`) và ghi chú trong \`trapNote\` để người học đối chiếu hình gốc hoặc tự chèn ảnh trong app TORA.
- **Vệ sinh JSON trước khi xuất:** Đảm bảo \`correctKey\` khớp chính xác với một \`key\` trong \`options\`, không trùng \`id\` giữa các đợt xuất, dùng trực tiếp ký hiệu Unicode (\`→\`, \`≥\`, \`≤\`, \`≠\`, \`±\`, \`×\`), escape dấu ngoặc kép \`\\"\` bên trong chuỗi và loại bỏ mọi dấu phẩy thừa cuối mảng hoặc object.`
}

export interface AiQuestionPromptInput {
  question: Question
  section?: LessonSection
  userMessage: string
}

export function buildAiQuestionPrompt(input: AiQuestionPromptInput): string {
  const { question, section, userMessage } = input
  const optionsText = question.options
    .map((o) => `${o.key}. ${o.text}`)
    .join('\n')

  const metaLines: string[] = [
    `- Phần giáo trình: ${section?.title ?? 'Nội dung chung'}`,
    `- Tóm tắt giáo trình: ${section?.summary || 'Không có'}`,
  ]
  if (question.origin) {
    metaLines.push(
      `- Nguồn gốc câu hỏi: ${question.origin === 'minmin' ? 'MinMin (đề mẫu bộ môn)' : 'Phát triển thêm từ giáo trình'}${question.basedOn ? ` (phát triển từ ${question.basedOn})` : ''}`,
    )
  }
  if (question.source) {
    metaLines.push(`- Trích dẫn đính kèm: ${formatQuestionSourceLine(question.source)}`)
  }
  if (question.trapNote) {
    metaLines.push(`- Lưu ý bẫy / sai lệch: ${question.trapNote}`)
  }

  return `Ngữ cảnh câu hỏi trắc nghiệm:
${metaLines.join('\n')}
- Câu hỏi: ${question.prompt}
- Các phương án:
${optionsText}
- Đáp án đúng: ${question.correctKey}
- Giải thích sẵn có: ${question.explanation || 'Chưa có'}

Câu hỏi của người học: ${userMessage}

Yêu cầu trả lời:
1. Giải đáp bằng tiếng Việt súc tích, chính xác theo chuẩn Y khoa/học thuật (dùng trực tiếp ký hiệu Unicode →, ≥, ≤, ≠, ±, ×, không bọc mã LaTeX $...$).
2. Ưu tiên tuyệt đối nội dung giáo trình và trích dẫn đính kèm ở trên. Nếu giáo trình đã nạp không đề cập chi tiết người học hỏi, hãy nêu rõ "Ngoài giáo trình đã nạp" và chỉ dẫn từ nguồn Y khoa uy tín (Bộ Y tế, WHO, guideline hội chuyên ngành như ESC/AHA/ADA/IDSA, sách giáo khoa chuẩn). Không bịa nguồn hoặc URL.
3. Bắt buộc kết thúc câu trả lời bằng mục:
**📚 Nguồn:** [liệt kê nguồn đã dùng; nếu là nguồn ngoài ghi rõ tên tài liệu/tổ chức, năm và URL chính thức nếu chắc chắn].`
}

export interface TermLookupPromptInput {
  term: string
  contextPrompt?: string
  sectionSummary?: string
  source?: QuestionSource
}

export function buildTermLookupPrompt(input: TermLookupPromptInput): string {
  const contextLines: string[] = []
  if (input.contextPrompt) {
    contextLines.push(`- Câu hỏi đang học: "${input.contextPrompt}"`)
  }
  if (input.sectionSummary) {
    contextLines.push(`- Tóm tắt giáo trình: ${input.sectionSummary}`)
  }
  if (input.source) {
    contextLines.push(`- Nguồn giáo trình của câu: ${formatQuestionSourceLine(input.source)}`)
  }

  return `Giải thích ngắn gọn (3-4 câu dễ hiểu) thuật ngữ Y khoa/học thuật sau bằng tiếng Việt (dùng trực tiếp ký hiệu Unicode →, ≥, ≤, ≠, ±, ×, không bọc LaTeX $...$).

${contextLines.length > 0 ? `Ngữ cảnh bài học:\n${contextLines.join('\n')}\n\n` : ''}Thuật ngữ cần tra: "${input.term}"

Ưu tiên bám sát giáo trình đã nạp; nếu cần bổ sung kiến thức ngoài, chỉ dùng nguồn Y khoa uy tín (Bộ Y tế, WHO, guideline hội chuyên ngành, sách giáo khoa kinh điển) và không bịa nguồn.
Kết thúc ngắn gọn bằng 1 dòng:
**📚 Nguồn:** [Giáo trình đã nạp hoặc tên tài liệu/tổ chức chuẩn + năm].`
}

export interface ReviewPromptInput {
  lesson: Lesson
  scorePercent: number
  correctCount: number
  totalCount: number
  passThreshold: number
  weakThreshold: number
  breakdowns: readonly LessonSectionBreakdown[]
  wrongQuestions: ReadonlyArray<{
    prompt: string
    selectedText: string
    correctText: string
    sectionTitle: string
    sourceCitation?: string
    trapNote?: string
  }>
}

export function buildGeminiSummaryReviewPrompt(input: ReviewPromptInput): string {
  const passedLabel = input.scorePercent >= input.passThreshold ? 'ĐẠT' : 'CHƯA ĐẠT'
  const sectionLines = input.breakdowns
    .map(
      (b) =>
        `- ${b.section.title}: ${b.correct}/${b.total} câu đúng (${b.accuracyPercent}%)${b.isWeak ? ' [CẦN ÔN TẬP ƯU TIÊN]' : ''}\n  Tóm tắt giáo trình: ${b.section.summary || 'Chưa có tóm tắt'}`,
    )
    .join('\n')

  const wrongLines =
    input.wrongQuestions.length === 0
      ? 'Không có câu làm sai.'
      : input.wrongQuestions
          .slice(0, 15)
          .map((w, idx) => {
            const extra: string[] = []
            if (w.trapNote) extra.push(`   - Lưu ý bẫy: ${w.trapNote}`)
            if (w.sourceCitation) extra.push(`   - Nguồn: ${w.sourceCitation}`)
            return `${idx + 1}. [${w.sectionTitle}] ${w.prompt}\n   - Đã chọn: ${w.selectedText}\n   - Đáp án đúng: ${w.correctText}${extra.length > 0 ? `\n${extra.join('\n')}` : ''}`
          })
          .join('\n')

  return `Bạn là trợ giảng Y khoa/học thuật. Hãy chấm và nhận xét kết quả làm bài trắc nghiệm sau bằng tiếng Việt ngắn gọn, rõ ràng, ưu tiên bám sát giáo trình đã nạp:

- Bài học: ${input.lesson.title}
- Kết quả: ${input.correctCount}/${input.totalCount} (${input.scorePercent}% — ${passedLabel}, mốc đạt ${input.passThreshold}%)
- Ngưỡng mục yếu: < ${input.weakThreshold}%

Phân tích theo từng phần giáo trình:
${sectionLines}

Các câu làm sai:
${wrongLines}

Hãy trả lời theo đúng 4 mục (dùng trực tiếp ký hiệu Unicode →, ≥, ≤, ≠, ±, ×, không bọc LaTeX $...$; không bịa nguồn):
1. **Phần đã nắm vững:** Điểm mạnh rõ ràng qua kết quả trên.
2. **Lỗ hổng kiến thức & bẫy hay mắc:** Những khái niệm/cơ chế đang bị nhầm qua các câu sai.
3. **Kế hoạch ôn tập chi tiết:** Nêu rõ cần đọc lại phần nào trong giáo trình và trọng tâm ghi nhớ.
4. **📚 Nguồn:** Liệt kê các mục giáo trình/tài liệu đã đối chiếu (nếu bổ sung ngoài giáo trình, ghi rõ "Ngoài giáo trình đã nạp" kèm tên tài liệu/tổ chức uy tín và năm).`
}
