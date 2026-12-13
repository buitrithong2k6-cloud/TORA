import type {
  Lesson,
  LessonSection,
  Question,
  QuestionOption,
  QuestionOptionKey,
} from '../types/index.ts'
import { createId } from './id.ts'

const VALID_OPTION_KEYS: readonly QuestionOptionKey[] = ['A', 'B', 'C', 'D', 'E']

export interface LessonParseSuccess {
  ok: true
  lesson: Lesson
}

export interface LessonParseFailure {
  ok: false
  errors: string[]
}

export type LessonParseResult = LessonParseSuccess | LessonParseFailure

function stripJsonCodeFences(rawText: string): string {
  const trimmed = rawText.trim()
  const fenceMatch = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(trimmed)
  if (fenceMatch && fenceMatch[1]) {
    return fenceMatch[1].trim()
  }
  return trimmed
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isValidOptionKey(value: unknown): value is QuestionOptionKey {
  return (
    typeof value === 'string' &&
    VALID_OPTION_KEYS.includes(value.trim().toUpperCase() as QuestionOptionKey)
  )
}

function normalizeOptionKey(value: string): QuestionOptionKey {
  return value.trim().toUpperCase() as QuestionOptionKey
}

export function parseLessonJson(
  rawInput: string,
  options?: { folderId?: string | null; now?: number },
): LessonParseResult {
  const cleaned = stripJsonCodeFences(rawInput)
  if (!cleaned) {
    return {
      ok: false,
      errors: ['Nội dung JSON đang trống. Hãy chọn tệp .json hoặc dán dữ liệu từ Gemini.'],
    }
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(cleaned)
  } catch (error) {
    const detail = error instanceof Error ? error.message : 'Cú pháp JSON không hợp lệ'
    return {
      ok: false,
      errors: [`Lỗi cú pháp JSON: ${detail}`],
    }
  }

  if (!isRecord(parsed)) {
    return {
      ok: false,
      errors: ['Dữ liệu gốc phải là một JSON Object chứa "title" và "questions".'],
    }
  }

  const errors: string[] = []

  // Validate schemaVersion if present
  if (
    parsed.schemaVersion !== undefined &&
    parsed.schemaVersion !== 1 &&
    parsed.schemaVersion !== '1'
  ) {
    errors.push(`Không hỗ trợ schemaVersion "${String(parsed.schemaVersion)}" (chỉ hỗ trợ 1).`)
  }

  const title = typeof parsed.title === 'string' ? parsed.title.trim() : ''
  if (!title) {
    errors.push('Thiếu tên bài học ("title") hoặc "title" đang để trống.')
  }

  const description =
    typeof parsed.description === 'string' && parsed.description.trim()
      ? parsed.description.trim()
      : undefined

  // Parse sections with backward compatibility
  const sections: LessonSection[] = []
  const seenSectionIds = new Set<string>()
  if (Array.isArray(parsed.sections)) {
    parsed.sections.forEach((rawSec, index) => {
      if (!isRecord(rawSec)) {
        errors.push(`Mục giáo trình #${index + 1} không hợp lệ (phải là object).`)
        return
      }
      const secTitle =
        typeof rawSec.title === 'string' && rawSec.title.trim()
          ? rawSec.title.trim()
          : `Phần ${index + 1}`
      let secId =
        typeof rawSec.id === 'string' && rawSec.id.trim()
          ? rawSec.id.trim()
          : `sec-${index + 1}`
      if (seenSectionIds.has(secId)) {
        secId = `${secId}-${index + 1}`
      }
      seenSectionIds.add(secId)
      const secSummary = typeof rawSec.summary === 'string' ? rawSec.summary.trim() : ''
      sections.push({
        id: secId,
        title: secTitle,
        summary: secSummary,
      })
    })
  }

  if (sections.length === 0) {
    sections.push({
      id: 'sec-general',
      title: 'Nội dung chung',
      summary: '',
    })
    seenSectionIds.add('sec-general')
  }

  const fallbackSectionId = sections[0]?.id ?? 'sec-general'

  // Validate questions
  if (!Array.isArray(parsed.questions) || parsed.questions.length === 0) {
    errors.push('Thiếu danh sách câu hỏi ("questions") hoặc danh sách đang rỗng.')
    return { ok: false, errors }
  }

  const questions: Question[] = []
  const seenQuestionIds = new Set<string>()

  parsed.questions.forEach((rawQ, qIndex) => {
    const label = `Câu ${qIndex + 1}`
    if (!isRecord(rawQ)) {
      errors.push(`${label}: Phải là một object câu hỏi hợp lệ.`)
      return
    }

    const prompt = typeof rawQ.prompt === 'string' ? rawQ.prompt.trim() : ''
    if (!prompt) {
      errors.push(`${label}: Thiếu nội dung câu hỏi ("prompt").`)
    }

    if (!Array.isArray(rawQ.options) || rawQ.options.length < 2) {
      errors.push(`${label}: Cần ít nhất 2 phương án trả lời trong "options".`)
      return
    }

    const normalizedOptions: QuestionOption[] = []
    const optionKeysInQuestion = new Set<QuestionOptionKey>()

    rawQ.options.forEach((rawOpt, optIndex) => {
      if (!isRecord(rawOpt)) {
        errors.push(`${label}, phương án #${optIndex + 1}: Phải là object { key, text }.`)
        return
      }
      const rawKey = rawOpt.key
      if (!isValidOptionKey(rawKey)) {
        errors.push(
          `${label}, phương án #${optIndex + 1}: "key" phải là một trong A, B, C, D, E.`,
        )
        return
      }
      const key = normalizeOptionKey(rawKey)
      if (optionKeysInQuestion.has(key)) {
        errors.push(`${label}: Trùng key phương án "${key}".`)
        return
      }
      optionKeysInQuestion.add(key)

      const text = typeof rawOpt.text === 'string' ? rawOpt.text.trim() : ''
      if (!text) {
        errors.push(`${label}, phương án ${key}: Thiếu nội dung "text".`)
      }

      const optExplanation =
        typeof rawOpt.explanation === 'string' && rawOpt.explanation.trim()
          ? rawOpt.explanation.trim()
          : undefined

      normalizedOptions.push({
        key,
        text,
        ...(optExplanation ? { explanation: optExplanation } : {}),
      })
    })

    const rawCorrect = rawQ.correctKey
    let correctKey: QuestionOptionKey = 'A'
    if (!isValidOptionKey(rawCorrect)) {
      errors.push(`${label}: Thiếu hoặc sai định dạng "correctKey" (cần A–E).`)
    } else {
      correctKey = normalizeOptionKey(rawCorrect)
      if (!optionKeysInQuestion.has(correctKey)) {
        errors.push(
          `${label}: "correctKey" ("${correctKey}") không khớp với bất kỳ phương án nào trong "options".`,
        )
      }
    }

    let qId =
      typeof rawQ.id === 'string' && rawQ.id.trim()
        ? rawQ.id.trim()
        : `q-${qIndex + 1}`
    if (seenQuestionIds.has(qId)) {
      qId = `${qId}-${qIndex + 1}`
    }
    seenQuestionIds.add(qId)

    const rawSectionId =
      typeof rawQ.sectionId === 'string' && rawQ.sectionId.trim()
        ? rawQ.sectionId.trim()
        : ''
    const resolvedSectionId = seenSectionIds.has(rawSectionId)
      ? rawSectionId
      : fallbackSectionId

    const explanation =
      typeof rawQ.explanation === 'string' ? rawQ.explanation.trim() : ''

    questions.push({
      id: qId,
      order: qIndex + 1,
      sectionId: resolvedSectionId,
      prompt,
      options: normalizedOptions,
      correctKey,
      explanation,
    })
  })

  if (errors.length > 0) {
    return { ok: false, errors }
  }

  const now = options?.now ?? Date.now()
  const lesson: Lesson = {
    id: createId('lesson'),
    schemaVersion: 1,
    title,
    ...(description ? { description } : {}),
    folderId: options?.folderId ?? null,
    sections,
    questions,
    createdAt: now,
    updatedAt: now,
  }

  return { ok: true, lesson }
}
