import { describe, expect, it } from 'vitest'
import { buildNotesMarkdown, buildNotesWordHtml } from '../lib/exportNotes.ts'
import {
  buildRedoWrongAttempt,
  computeLessonAttemptStats,
  computeSectionBreakdown,
  formatDurationClock,
} from '../lib/quizStats.ts'
import type { Attempt, Lesson } from '../types/index.ts'

const SAMPLE_LESSON: Lesson = {
  id: 'l-1',
  schemaVersion: 1,
  title: 'Tim mạch',
  folderId: null,
  createdAt: 1,
  updatedAt: 1,
  sections: [
    { id: 'sec-1', title: 'Phần 1', summary: 'Tóm tắt 1' },
    { id: 'sec-2', title: 'Phần 2', summary: 'Tóm tắt 2' },
  ],
  questions: [
    {
      id: 'q-1',
      order: 1,
      sectionId: 'sec-1',
      prompt: 'Câu 1?',
      options: [
        { key: 'A', text: 'Đúng 1' },
        { key: 'B', text: 'Sai 1' },
      ],
      correctKey: 'A',
      explanation: 'Giải thích 1',
    },
    {
      id: 'q-2',
      order: 2,
      sectionId: 'sec-2',
      prompt: 'Câu 2?',
      options: [
        { key: 'A', text: 'Sai 2' },
        { key: 'B', text: 'Đúng 2' },
      ],
      correctKey: 'B',
      explanation: 'Giải thích 2',
    },
  ],
}

describe('quizStats & exportNotes', () => {
  it('computes per-lesson attempt stats and weak section breakdown accurately', () => {
    const attempt: Attempt = {
      id: 'a-1',
      lessonId: 'l-1',
      mode: 'practice',
      scope: 'all',
      shuffled: false,
      questionIds: ['q-1', 'q-2'],
      answers: {
        'q-1': { questionId: 'q-1', selectedKey: 'A', isCorrect: true, answeredAt: 10 },
        'q-2': { questionId: 'q-2', selectedKey: 'A', isCorrect: false, answeredAt: 20 },
      },
      timeLimitSeconds: null,
      elapsedSeconds: 65,
      status: 'completed',
      completedAt: 20,
      createdAt: 1,
      updatedAt: 20,
    }

    const stats = computeLessonAttemptStats(
      SAMPLE_LESSON,
      attempt,
      new Set(['q-2']),
      80,
    )
    expect(stats.total).toBe(2)
    expect(stats.correct).toBe(1)
    expect(stats.wrong).toBe(1)
    expect(stats.saved).toBe(1)
    expect(stats.scorePercent).toBe(50)
    expect(stats.passed).toBe(false)

    const sections = computeSectionBreakdown(SAMPLE_LESSON, attempt, 70)
    expect(sections).toHaveLength(2)
    expect(sections[0]?.isWeak).toBe(false)
    expect(sections[1]?.isWeak).toBe(true)
    expect(formatDurationClock(65)).toBe('01:05')
  })

  it('exports notes to UTF-8 Word (.doc) HTML and Markdown including all required fields', () => {
    const entries = [
      {
        lessonTitle: 'Tim mạch',
        subjectName: 'Nội khoa',
        questionPrompt: 'Chủ nhịp sinh lý?',
        correctAnswerText: 'A. Nút xoang nhĩ',
        shortExplanation: 'Phát 60-100 lần/phút',
        noteContent: 'Nhớ phân biệt với nút AV (40-60)',
        updatedAt: 1700000000000,
      },
    ]

    const md = buildNotesMarkdown(entries)
    expect(md).toContain('Tim mạch')
    expect(md).toContain('Chủ nhịp sinh lý?')
    expect(md).toContain('A. Nút xoang nhĩ')
    expect(md).toContain('Phát 60-100 lần/phút')
    expect(md).toContain('Nhớ phân biệt với nút AV (40-60)')

    const doc = buildNotesWordHtml(entries)
    expect(doc).toContain('<meta charset="utf-8" />')
    expect(doc).toContain('Tim mạch')
    expect(doc).toContain('Nhớ phân biệt với nút AV (40-60)')

    const richDoc = buildNotesWordHtml([
      {
        ...entries[0]!,
        noteContent:
          '### Bảng ổ van tim\n\n| Ổ van | Vị trí |\n| :--- | :--- |\n| **Hai lá** | Mỏm tim $\\rightarrow$ T1 |\n\n* **Pha 0:** Na+ tràn vào',
      },
    ])
    expect(richDoc).toContain('<table class="md-table">')
    expect(richDoc).toContain('<strong>Hai lá</strong>')
    expect(richDoc).toContain('Mỏm tim → T1')
    expect(richDoc).toContain('<li><strong>Pha 0:</strong> Na+ tràn vào</li>')
    expect(richDoc).not.toContain('###')
    expect(richDoc).not.toContain('\\rightarrow')
  })

  it('clears only wrong answers on redo-wrong while keeping correct and unanswered questions', () => {
    const attempt: Attempt = {
      id: 'a-redo',
      lessonId: 'l-1',
      mode: 'practice',
      scope: 'all',
      shuffled: false,
      questionIds: ['q-1', 'q-2', 'q-3', 'q-4'],
      answers: {
        'q-1': { questionId: 'q-1', selectedKey: 'A', isCorrect: true, answeredAt: 10 },
        'q-2': { questionId: 'q-2', selectedKey: 'A', isCorrect: false, answeredAt: 20 },
      },
      timeLimitSeconds: null,
      elapsedSeconds: 30,
      status: 'in_progress',
      completedAt: null,
      createdAt: 1,
      updatedAt: 20,
    }

    const res = buildRedoWrongAttempt(attempt, 999)
    expect(res).not.toBeNull()
    if (!res) return
    expect(res.firstWrongIndex).toBe(1)
    expect(res.updatedAttempt.questionIds).toEqual(['q-1', 'q-2', 'q-3', 'q-4'])
    expect(Object.keys(res.updatedAttempt.answers)).toEqual(['q-1'])
    expect(res.updatedAttempt.status).toBe('in_progress')
    expect(res.updatedAttempt.updatedAt).toBe(999)
    // Original attempt must not be mutated
    expect(Object.keys(attempt.answers)).toEqual(['q-1', 'q-2'])
  })
})
