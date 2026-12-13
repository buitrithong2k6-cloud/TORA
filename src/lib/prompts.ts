import type { Lesson, LessonSectionBreakdown } from '../types/index.ts'

export function buildGeminiLessonPrompt(): string {
  return `Hãy đóng vai giảng viên Y khoa/học thuật. Từ TÓM TẮT GIÁO TRÌNH (NotebookLM) và DANH SÁCH CÂU HỎI TRẮC NGHIỆM tôi gửi kèm, hãy tạo MỘT file JSON hợp lệ duy nhất (chỉ trả về JSON thuần, không thêm giải thích thừa) theo đúng cấu trúc sau:

{
  "schemaVersion": 1,
  "title": "Tên bài học ngắn gọn",
  "description": "Mô tả ngắn môn học / chuyên đề",
  "sections": [
    {
      "id": "sec-1",
      "title": "Phần 1: Tên mục giáo trình",
      "summary": "Tóm tắt lý thuyết cốt lõi của mục này (2-4 câu súc tích)."
    }
  ],
  "questions": [
    {
      "id": "q-1",
      "sectionId": "sec-1",
      "prompt": "Nội dung câu hỏi trắc nghiệm?",
      "options": [
        { "key": "A", "text": "Phương án A", "explanation": "Vì sao A đúng hoặc sai" },
        { "key": "B", "text": "Phương án B", "explanation": "Vì sao B đúng hoặc sai" },
        { "key": "C", "text": "Phương án C", "explanation": "Vì sao C đúng hoặc sai" },
        { "key": "D", "text": "Phương án D", "explanation": "Vì sao D đúng hoặc sai" }
      ],
      "correctKey": "A",
      "explanation": "Giải thích tổng quan rõ ràng tại sao đáp án đúng là chính xác."
    }
  ]
}

Yêu cầu bắt buộc:
1. Mỗi câu hỏi chỉ có 1 đáp án đúng ("correctKey" khớp với một "key" trong "options").
2. Gắn đúng "sectionId" của từng câu vào mục tương ứng trong "sections" để ứng dụng thống kê phần cần ôn lại.
3. Không bỏ sót câu hỏi nào trong tài liệu đính kèm.`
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
          .map(
            (w, idx) =>
              `${idx + 1}. [${w.sectionTitle}] ${w.prompt}\n   - Đã chọn: ${w.selectedText}\n   - Đáp án đúng: ${w.correctText}`,
          )
          .join('\n')

  return `Bạn là trợ giảng Y khoa/học thuật. Hãy chấm và nhận xét kết quả làm bài trắc nghiệm sau bằng tiếng Việt ngắn gọn, rõ ràng, sát giáo trình:

- Bài học: ${input.lesson.title}
- Kết quả: ${input.correctCount}/${input.totalCount} (${input.scorePercent}% — ${passedLabel}, mốc đạt ${input.passThreshold}%)
- Ngưỡng mục yếu: < ${input.weakThreshold}%

Phân tích theo từng phần giáo trình:
${sectionLines}

Các câu làm sai:
${wrongLines}

Hãy trả lời theo đúng 3 mục (dùng trực tiếp ký hiệu Unicode →, ≥, ≤, ≠, ±, ×, không bọc LaTeX $...$):
1. **Phần đã nắm vững:** Điểm mạnh rõ ràng qua kết quả trên.
2. **Lỗ hổng kiến thức:** Những khái niệm/cơ chế đang bị nhầm qua các câu sai.
3. **Kế hoạch ôn tập chi tiết:** Nêu rõ cần đọc lại phần nào và trọng tâm ghi nhớ.`
}
