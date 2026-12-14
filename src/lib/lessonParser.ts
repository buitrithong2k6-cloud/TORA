import type {
  Lesson,
  LessonSection,
  Question,
  QuestionImage,
  QuestionLevel,
  QuestionOption,
  QuestionOptionKey,
  QuestionOrigin,
  QuestionSource,
  QuestionSourceType,
} from '../types/index.ts'
import { createId } from './id.ts'

const VALID_OPTION_KEYS: readonly QuestionOptionKey[] = ['A', 'B', 'C', 'D', 'E']
const VALID_ORIGINS: readonly QuestionOrigin[] = ['minmin', 'generated']
const VALID_LEVELS: readonly QuestionLevel[] = [
  'nho',
  'hieu',
  'van-dung',
  'van-dung-cao',
]
const VALID_SOURCE_TYPES: readonly QuestionSourceType[] = [
  'giao-trinh',
  'slide',
  'minmin',
  'ngoai',
]

export interface LessonParseSuccess {
  ok: true
  lesson: Lesson
}

export interface LessonParseFailure {
  ok: false
  errors: string[]
}

export type LessonParseResult = LessonParseSuccess | LessonParseFailure

export interface LessonAppendSuccess {
  ok: true
  updatedLesson: Lesson
  addedCount: number
  skippedDuplicateIds: string[]
  addedSectionCount: number
}

export type LessonAppendResult = LessonAppendSuccess | LessonParseFailure

export function sanitizeHttpUrl(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined
  const trimmed = raw.trim()
  if (!trimmed) return undefined
  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString()
    }
    return undefined
  } catch {
    return undefined
  }
}

function extractJsonText(rawText: string): string {
  const trimmed = rawText.trim()
  if (!trimmed) return ''

  const fenceMatch = /```(?:json)?\s*([\s\S]*?)\s*```/i.exec(trimmed)
  if (fenceMatch && fenceMatch[1]) {
    return fenceMatch[1].trim()
  }

  if (trimmed.startsWith('{')) {
    return trimmed
  }

  const firstBrace = trimmed.indexOf('{')
  const lastBrace = trimmed.lastIndexOf('}')
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1).trim()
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

function parseOptionalOrigin(raw: unknown): QuestionOrigin | undefined {
  if (typeof raw !== 'string') return undefined
  const normalized = raw.trim().toLowerCase()
  return VALID_ORIGINS.includes(normalized as QuestionOrigin)
    ? (normalized as QuestionOrigin)
    : undefined
}

function parseOptionalLevel(raw: unknown): QuestionLevel | undefined {
  if (typeof raw !== 'string') return undefined
  const normalized = raw.trim().toLowerCase()
  return VALID_LEVELS.includes(normalized as QuestionLevel)
    ? (normalized as QuestionLevel)
    : undefined
}

function parseOptionalSource(raw: unknown): QuestionSource | undefined {
  if (!isRecord(raw)) return undefined
  const rawType = typeof raw.type === 'string' ? raw.type.trim().toLowerCase() : ''
  const type: QuestionSourceType = VALID_SOURCE_TYPES.includes(
    rawType as QuestionSourceType,
  )
    ? (rawType as QuestionSourceType)
    : 'giao-trinh'
  const citation = typeof raw.citation === 'string' ? raw.citation.trim() : ''
  const quote =
    typeof raw.quote === 'string' && raw.quote.trim() ? raw.quote.trim() : undefined
  const url = sanitizeHttpUrl(raw.url)

  if (!citation && !quote && !url) {
    return undefined
  }

  return {
    type,
    citation: citation || 'Nguồn đính kèm',
    ...(quote ? { quote } : {}),
    ...(url ? { url } : {}),
  }
}

function parseOptionalImages(raw: unknown): QuestionImage[] | undefined {
  if (!Array.isArray(raw) || raw.length === 0) return undefined
  const images: QuestionImage[] = []
  raw.slice(0, 4).forEach((item, index) => {
    if (!isRecord(item)) return
    const dataUrl = typeof item.dataUrl === 'string' ? item.dataUrl.trim() : ''
    if (!dataUrl.startsWith('data:image/')) return
    const id =
      typeof item.id === 'string' && item.id.trim()
        ? item.id.trim()
        : `img-${index + 1}`
    const caption =
      typeof item.caption === 'string' && item.caption.trim()
        ? item.caption.trim()
        : undefined
    const rawWidth =
      typeof item.widthPercent === 'number' && Number.isFinite(item.widthPercent)
        ? Math.min(100, Math.max(25, Math.round(item.widthPercent)))
        : undefined
    images.push({
      id,
      dataUrl,
      ...(caption ? { caption } : {}),
      ...(rawWidth !== undefined && rawWidth < 100 ? { widthPercent: rawWidth } : {}),
    })
  })
  return images.length > 0 ? images : undefined
}

function parseRawObject(
  rawInput: string,
): { ok: true; data: Record<string, unknown> } | LessonParseFailure {
  const cleaned = extractJsonText(rawInput)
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
      errors: ['Dữ liệu gốc phải là một JSON Object hợp lệ.'],
    }
  }

  if (
    parsed.schemaVersion !== undefined &&
    parsed.schemaVersion !== 1 &&
    parsed.schemaVersion !== '1'
  ) {
    return {
      ok: false,
      errors: [
        `Không hỗ trợ schemaVersion "${String(parsed.schemaVersion)}" (chỉ hỗ trợ 1).`,
      ],
    }
  }

  return { ok: true, data: parsed }
}

function parseQuestionsArray(
  rawQuestions: unknown,
  seenSectionIds: ReadonlySet<string>,
  fallbackSectionId: string,
  startOrderIndex: number,
  errors: string[],
): Question[] {
  if (!Array.isArray(rawQuestions) || rawQuestions.length === 0) {
    errors.push('Thiếu danh sách câu hỏi ("questions") hoặc danh sách đang rỗng.')
    return []
  }

  const questions: Question[] = []
  const seenQuestionIds = new Set<string>()

  rawQuestions.forEach((rawQ, qIndex) => {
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
        : `q-${startOrderIndex + qIndex + 1}`
    if (seenQuestionIds.has(qId)) {
      qId = `${qId}-${startOrderIndex + qIndex + 1}`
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

    const origin = parseOptionalOrigin(rawQ.origin)
    const level = parseOptionalLevel(rawQ.level)
    const basedOn =
      typeof rawQ.basedOn === 'string' && rawQ.basedOn.trim()
        ? rawQ.basedOn.trim()
        : undefined
    const trapNote =
      typeof rawQ.trapNote === 'string' && rawQ.trapNote.trim()
        ? rawQ.trapNote.trim()
        : undefined
    const source = parseOptionalSource(rawQ.source)
    const images = parseOptionalImages(rawQ.images)

    questions.push({
      id: qId,
      order: startOrderIndex + qIndex + 1,
      sectionId: resolvedSectionId,
      prompt,
      options: normalizedOptions,
      correctKey,
      explanation,
      ...(origin ? { origin } : {}),
      ...(level ? { level } : {}),
      ...(basedOn ? { basedOn } : {}),
      ...(trapNote ? { trapNote } : {}),
      ...(source ? { source } : {}),
      ...(images ? { images } : {}),
    })
  })

  return questions
}

export function parseLessonJson(
  rawInput: string,
  options?: { folderId?: string | null; now?: number },
): LessonParseResult {
  const parsedObj = parseRawObject(rawInput)
  if (!parsedObj.ok) {
    return parsedObj
  }
  const parsed = parsedObj.data
  const errors: string[] = []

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
  const questions = parseQuestionsArray(
    parsed.questions,
    seenSectionIds,
    fallbackSectionId,
    0,
    errors,
  )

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

export function parseLessonAppendJson(
  rawInput: string,
  existingLesson: Lesson,
  options?: { now?: number },
): LessonAppendResult {
  const parsedObj = parseRawObject(rawInput)
  if (!parsedObj.ok) {
    return parsedObj
  }
  const parsed = parsedObj.data
  const errors: string[] = []

  const mergedSections: LessonSection[] = existingLesson.sections.map((s) => ({
    ...s,
  }))
  const seenSectionIds = new Set<string>(mergedSections.map((s) => s.id))
  let addedSectionCount = 0

  if (Array.isArray(parsed.sections)) {
    parsed.sections.forEach((rawSec, index) => {
      if (!isRecord(rawSec)) {
        errors.push(`Mục giáo trình #${index + 1} không hợp lệ (phải là object).`)
        return
      }
      const secId =
        typeof rawSec.id === 'string' && rawSec.id.trim()
          ? rawSec.id.trim()
          : ''
      if (!secId || seenSectionIds.has(secId)) {
        return
      }
      const secTitle =
        typeof rawSec.title === 'string' && rawSec.title.trim()
          ? rawSec.title.trim()
          : `Phần ${mergedSections.length + 1}`
      const secSummary = typeof rawSec.summary === 'string' ? rawSec.summary.trim() : ''
      seenSectionIds.add(secId)
      mergedSections.push({
        id: secId,
        title: secTitle,
        summary: secSummary,
      })
      addedSectionCount += 1
    })
  }

  if (mergedSections.length === 0) {
    mergedSections.push({
      id: 'sec-general',
      title: 'Nội dung chung',
      summary: '',
    })
    seenSectionIds.add('sec-general')
  }

  const fallbackSectionId = mergedSections[0]?.id ?? 'sec-general'
  const incomingQuestions = parseQuestionsArray(
    parsed.questions,
    seenSectionIds,
    fallbackSectionId,
    existingLesson.questions.length,
    errors,
  )

  if (errors.length > 0) {
    return { ok: false, errors }
  }

  const existingIds = new Set<string>(existingLesson.questions.map((q) => q.id))
  const skippedDuplicateIds: string[] = []
  const newQuestions: Question[] = []

  for (const q of incomingQuestions) {
    if (existingIds.has(q.id)) {
      skippedDuplicateIds.push(q.id)
      continue
    }
    existingIds.add(q.id)
    newQuestions.push({
      ...q,
      order: existingLesson.questions.length + newQuestions.length + 1,
    })
  }

  const now = options?.now ?? Date.now()
  const updatedLesson: Lesson = {
    ...existingLesson,
    sections: mergedSections,
    questions: [...existingLesson.questions, ...newQuestions],
    updatedAt: now,
  }

  return {
    ok: true,
    updatedLesson,
    addedCount: newQuestions.length,
    skippedDuplicateIds,
    addedSectionCount,
  }
}
