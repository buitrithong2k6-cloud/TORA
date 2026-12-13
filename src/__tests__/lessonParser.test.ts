import { describe, expect, it } from 'vitest'
import { parseLessonJson } from '../lib/lessonParser.ts'
import { buildGeminiLessonPrompt } from '../lib/prompts.ts'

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

  it('builds non-empty Gemini lesson prompt matching schemaVersion 1', () => {
    const prompt = buildGeminiLessonPrompt()
    expect(prompt).toContain('"schemaVersion": 1')
    expect(prompt).toContain('"sections"')
    expect(prompt).toContain('"correctKey"')
  })
})
