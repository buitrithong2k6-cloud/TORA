import { describe, expect, it } from 'vitest'
import {
  buildNotesMarkdown,
  buildNotesWordHtml,
} from '../lib/exportNotes.ts'
import {
  clampImageWidthPercent,
  computeResizedDimensions,
} from '../lib/imageUtils.ts'
import {
  parseLessonAppendJson,
  parseLessonJson,
  sanitizeHttpUrl,
} from '../lib/lessonParser.ts'
import {
  buildAiQuestionPrompt,
  buildGeminiLessonPrompt,
  buildTermLookupPrompt,
} from '../lib/prompts.ts'

describe('parseLessonJson', () => {
  it('parses valid schemaVersion 1 JSON (including markdown code fences)', () => {
    const raw = `\`\`\`json
    {
      "schemaVersion": 1,
      "title": "Tim mạch cơ bản",
      "description": "Ôn thi nội khoa",
      "sections": [
        { "id": "sec-1", "title": "Điện sinh lý", "summary": "Nút xoang phát nhịp" }
      ],
      "questions": [
        {
          "id": "q-1",
          "sectionId": "sec-1",
          "prompt": "Chủ nhịp sinh lý?",
          "options": [
            { "key": "A", "text": "Nút xoang", "explanation": "Đúng" },
            { "key": "B", "text": "Nút AV", "explanation": "Sai" }
          ],
          "correctKey": "A",
          "explanation": "Nút SA phát 60-100 lần/phút."
        }
      ]
    }
    \`\`\``

    const result = parseLessonJson(raw, { folderId: 'f-1', now: 12345 })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.lesson.folderId).toBe('f-1')
    expect(result.lesson.title).toBe('Tim mạch cơ bản')
    expect(result.lesson.questions).toHaveLength(1)
    expect(result.lesson.questions[0]?.correctKey).toBe('A')
    expect(result.lesson.createdAt).toBe(12345)
  })

  it('parses MinMin metadata, trapNote, source (sanitizing unsafe URLs) and leading check line', () => {
    const raw = `Đợt 1/2 · 1 câu · q-1 -> q-1 · 1 câu MinMin · 0 lỗi
\`\`\`json
{
  "schemaVersion": 1,
  "title": "Suy tim",
  "sections": [
    { "id": "sec-1", "title": "Chẩn đoán", "summary": "Tiêu chuẩn Framingham." }
  ],
  "questions": [
    {
      "id": "q-1",
      "sectionId": "sec-1",
      "origin": "minmin",
      "level": "van-dung",
      "basedOn": "q-0",
      "prompt": "Tiêu chuẩn chính Framingham?",
      "options": [
        { "key": "A", "text": "Khó thở kịch phát về đêm" },
        { "key": "B", "text": "Phù mắt cá chân" }
      ],
      "correctKey": "A",
      "explanation": "Khó thở kịch phát về đêm là tiêu chuẩn chính.",
      "trapNote": "Cẩn thận biến thể hỏi tiêu chuẩn phụ.",
      "source": {
        "type": "ngoai",
        "citation": "ESC Guidelines 2021",
        "quote": "Paroxysmal nocturnal dyspnoea is a major criterion.",
        "url": "javascript:alert(1)"
      }
    }
  ]
}
\`\`\``

    const result = parseLessonJson(raw)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    const q = result.lesson.questions[0]
    expect(q?.origin).toBe('minmin')
    expect(q?.level).toBe('van-dung')
    expect(q?.basedOn).toBe('q-0')
    expect(q?.trapNote).toContain('biến thể')
    expect(q?.source?.type).toBe('ngoai')
    expect(q?.source?.citation).toBe('ESC Guidelines 2021')
    expect(q?.source?.url).toBeUndefined()
    expect(sanitizeHttpUrl('https://www.who.int/health-topics')).toBe(
      'https://www.who.int/health-topics',
    )
    expect(sanitizeHttpUrl('javascript:alert(1)')).toBeUndefined()
  })

  it('supports backward compatibility when schemaVersion, sections, question.id and option.explanation are omitted', () => {
    const raw = JSON.stringify({
      title: 'Đề cũ',
      questions: [
        {
          prompt: 'Câu hỏi mẫu?',
          options: [
            { key: 'a', text: 'Đáp án 1' },
            { key: 'b', text: 'Đáp án 2' },
          ],
          correctKey: 'b',
          explanation: 'Giải thích ngắn',
        },
      ],
    })

    const result = parseLessonJson(raw)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.lesson.schemaVersion).toBe(1)
    expect(result.lesson.sections).toHaveLength(1)
    expect(result.lesson.sections[0]?.title).toBe('Nội dung chung')
    expect(result.lesson.questions[0]?.id).toBe('q-1')
    expect(result.lesson.questions[0]?.correctKey).toBe('B')
    expect(result.lesson.questions[0]?.sectionId).toBe('sec-general')
  })

  it('generates distinct lesson IDs on repeated imports of the same payload', () => {
    const raw = JSON.stringify({
      title: 'Bài trùng tên',
      questions: [
        {
          prompt: 'Q1',
          options: [
            { key: 'A', text: '1' },
            { key: 'B', text: '2' },
          ],
          correctKey: 'A',
          explanation: 'E1',
        },
      ],
    })

    const first = parseLessonJson(raw)
    const second = parseLessonJson(raw)
    expect(first.ok && second.ok).toBe(true)
    if (!first.ok || !second.ok) return
    expect(first.lesson.id).not.toBe(second.lesson.id)
  })

  it('appends batch 2 questions without title, skips duplicate IDs, and merges new sections immutably', () => {
    const initial = parseLessonJson(
      JSON.stringify({
        title: 'Viêm tụy cấp',
        sections: [{ id: 'sec-1', title: 'Chẩn đoán', summary: 'Tiêu chuẩn Atlanta' }],
        questions: [
          {
            id: 'q-1',
            sectionId: 'sec-1',
            prompt: 'Câu 1',
            options: [
              { key: 'A', text: 'A1' },
              { key: 'B', text: 'B1' },
            ],
            correctKey: 'A',
            explanation: 'E1',
          },
        ],
      }),
      { now: 1000 },
    )
    expect(initial.ok).toBe(true)
    if (!initial.ok) return

    const batch2Raw = `Đợt 2/2 · 2 câu · q-1 -> q-2 · 1 câu MinMin · 0 lỗi
\`\`\`json
{
  "schemaVersion": 1,
  "sections": [
    { "id": "sec-2", "title": "Điều trị", "summary": "Bù dịch sớm" }
  ],
  "questions": [
    {
      "id": "q-1",
      "sectionId": "sec-1",
      "prompt": "Câu 1 trùng",
      "options": [
        { "key": "A", "text": "A1" },
        { "key": "B", "text": "B1" }
      ],
      "correctKey": "A",
      "explanation": "E1"
    },
    {
      "id": "q-2",
      "sectionId": "sec-2",
      "origin": "generated",
      "level": "van-dung-cao",
      "prompt": "Câu 2 tình huống",
      "options": [
        { "key": "A", "text": "A2" },
        { "key": "B", "text": "B2" }
      ],
      "correctKey": "B",
      "explanation": "E2"
    }
  ]
}
\`\`\``

    const appended = parseLessonAppendJson(batch2Raw, initial.lesson, { now: 2000 })
    expect(appended.ok).toBe(true)
    if (!appended.ok) return

    expect(appended.addedCount).toBe(1)
    expect(appended.skippedDuplicateIds).toEqual(['q-1'])
    expect(appended.addedSectionCount).toBe(1)
    expect(appended.updatedLesson.questions).toHaveLength(2)
    expect(appended.updatedLesson.questions[1]?.order).toBe(2)
    expect(appended.updatedLesson.questions[1]?.sectionId).toBe('sec-2')
    // Immutability: original lesson untouched
    expect(initial.lesson.questions).toHaveLength(1)
    expect(initial.lesson.sections).toHaveLength(1)
  })

  it('rejects invalid JSON or mismatched correctKey with clear errors', () => {
    const syntaxErr = parseLessonJson('{ bad json')
    expect(syntaxErr.ok).toBe(false)

    const mismatchErr = parseLessonJson(
      JSON.stringify({
        title: 'Lỗi key',
        questions: [
          {
            prompt: 'Q1',
            options: [
              { key: 'A', text: 'Opt A' },
              { key: 'B', text: 'Opt B' },
            ],
            correctKey: 'D',
            explanation: 'E',
          },
        ],
      }),
    )
    expect(mismatchErr.ok).toBe(false)
    if (mismatchErr.ok) return
    expect(mismatchErr.errors.some((e) => e.includes('correctKey'))).toBe(true)
  })

  it('builds tora-quiz-builder Skill prompt (50 questions/batch) and AI source-citation prompts', () => {
    const skillPrompt = buildGeminiLessonPrompt()
    expect(skillPrompt).toContain('name: tora-quiz-builder')
    expect(skillPrompt).toContain('50 câu/lần')
    expect(skillPrompt).toContain('"schemaVersion": 1')
    expect(skillPrompt).toContain('"trapNote"')
    expect(skillPrompt).toContain('"source"')

    const aiPrompt = buildAiQuestionPrompt({
      question: {
        id: 'q-1',
        order: 1,
        sectionId: 'sec-1',
        prompt: 'Câu hỏi test',
        options: [
          { key: 'A', text: 'Đáp án A' },
          { key: 'B', text: 'Đáp án B' },
        ],
        correctKey: 'A',
        explanation: 'Giải thích',
        origin: 'minmin',
        trapNote: 'Bẫy từ khóa',
        source: {
          type: 'giao-trinh',
          citation: 'Giáo trình Nội khoa, tr. 50',
          quote: 'Trích nguyên văn.',
        },
      },
      userMessage: 'Giải thích cơ chế?',
    })
    expect(aiPrompt).toContain('Giáo trình Nội khoa, tr. 50')
    expect(aiPrompt).toContain('Bẫy từ khóa')
    expect(aiPrompt).toContain('📚 Nguồn:')

    const termPrompt = buildTermLookupPrompt({
      term: 'Khó thở kịch phát về đêm',
      source: { type: 'giao-trinh', citation: 'Nội khoa, tr. 12' },
    })
    expect(termPrompt).toContain('Nội khoa, tr. 12')
    expect(termPrompt).toContain('📚 Nguồn:')
  })

  it('resizes large image dimensions proportionally while preserving small ones and clamps widthPercent', () => {
    expect(computeResizedDimensions(2560, 1280, 1280)).toEqual({
      width: 1280,
      height: 640,
    })
    expect(computeResizedDimensions(800, 600, 1280)).toEqual({
      width: 800,
      height: 600,
    })
    expect(clampImageWidthPercent(10)).toBe(25)
    expect(clampImageWidthPercent(60)).toBe(60)
    expect(clampImageWidthPercent(140)).toBe(100)
    expect(clampImageWidthPercent(undefined)).toBe(100)
  })

  it('embeds note images with widthPercent in Word and Markdown exports (including image-only notes)', () => {
    const entries = [
      {
        lessonTitle: 'Tim mạch',
        subjectName: 'Nội khoa',
        questionPrompt: 'Hình ECG sau gợi ý gì?',
        correctAnswerText: 'A. Rung nhĩ',
        shortExplanation: 'Mất sóng P, RR không đều.',
        noteContent: '',
        noteImages: [
          {
            id: 'img-1',
            dataUrl: 'data:image/png;base64,AAAA',
            caption: 'ECG mẫu',
            widthPercent: 50,
          },
        ],
        updatedAt: 1700000000000,
      },
    ]

    const html = buildNotesWordHtml(entries)
    expect(html).toContain('width:50%')
    expect(html).toContain('data:image/png;base64,AAAA')
    expect(html).toContain('ECG mẫu')

    const md = buildNotesMarkdown(entries)
    expect(md).toContain('![ECG mẫu](data:image/png;base64,AAAA)')
  })
})
