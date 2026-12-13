import type {
  Attempt,
  Lesson,
  LessonSectionBreakdown,
  Question,
  SavedQuestion,
} from '../types/index.ts'

export interface LessonAttemptStats {
  total: number
  answered: number
  correct: number
  wrong: number
  saved: number
  percentComplete: number
  scorePercent: number
  passed: boolean
}

export function shuffleIdsImmutable(ids: readonly string[]): string[] {
  const copy = [...ids]
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    const temp = copy[i]!
    copy[i] = copy[j]!
    copy[j] = temp
  }
  return copy
}

export function getSavedQuestionIdSet(
  savedQuestions: readonly SavedQuestion[],
  lessonId: string,
): Set<string> {
  const result = new Set<string>()
  for (const item of savedQuestions) {
    if (item.lessonId === lessonId) {
      result.add(item.questionId)
    }
  }
  return result
}

export function computeLessonAttemptStats(
  lesson: Lesson,
  attempt: Attempt,
  savedQuestionIds: ReadonlySet<string>,
  passThreshold: number,
): LessonAttemptStats {
  const total = attempt.questionIds.length
  let answered = 0
  let correct = 0
  let wrong = 0

  for (const qId of attempt.questionIds) {
    const answer = attempt.answers[qId]
    if (answer) {
      answered += 1
      if (answer.isCorrect) {
        correct += 1
      } else {
        wrong += 1
      }
    }
  }

  const lessonSavedCount = lesson.questions.filter((q) =>
    savedQuestionIds.has(q.id),
  ).length

  const percentComplete = total > 0 ? Math.round((answered / total) * 100) : 0
  const scorePercent = total > 0 ? Math.round((correct / total) * 100) : 0
  const passed = scorePercent >= passThreshold

  return {
    total,
    answered,
    correct,
    wrong,
    saved: lessonSavedCount,
    percentComplete,
    scorePercent,
    passed,
  }
}

export function computeSectionBreakdown(
  lesson: Lesson,
  attempt: Attempt,
  weakSectionThreshold: number,
): LessonSectionBreakdown[] {
  const questionMap = new Map<string, Question>()
  for (const q of lesson.questions) {
    questionMap.set(q.id, q)
  }

  const activeQuestions: Question[] = []
  for (const qId of attempt.questionIds) {
    const q = questionMap.get(qId)
    if (q) {
      activeQuestions.push(q)
    }
  }

  return lesson.sections
    .map((section) => {
      const secQuestions = activeQuestions.filter((q) => q.sectionId === section.id)
      const total = secQuestions.length
      let correct = 0
      let wrong = 0
      let unanswered = 0

      for (const q of secQuestions) {
        const answer = attempt.answers[q.id]
        if (!answer) {
          unanswered += 1
        } else if (answer.isCorrect) {
          correct += 1
        } else {
          wrong += 1
        }
      }

      const accuracyPercent = total > 0 ? Math.round((correct / total) * 100) : 0
      const isWeak = total > 0 && accuracyPercent < weakSectionThreshold

      return {
        section,
        total,
        correct,
        wrong,
        unanswered,
        accuracyPercent,
        isWeak,
      }
    })
    .filter((item) => item.total > 0)
}

export function formatDurationClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds))
  const hours = Math.floor(safe / 3600)
  const minutes = Math.floor((safe % 3600) / 60)
  const seconds = safe % 60
  const pad = (n: number) => String(n).padStart(2, '0')
  if (hours > 0) {
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
  }
  return `${pad(minutes)}:${pad(seconds)}`
}

export function buildRedoWrongAttempt(
  attempt: Attempt,
  now = Date.now(),
): { updatedAttempt: Attempt; firstWrongIndex: number } | null {
  const wrongIds = attempt.questionIds.filter((qId) => {
    const ans = attempt.answers[qId]
    return Boolean(ans && !ans.isCorrect)
  })
  if (wrongIds.length === 0) {
    return null
  }

  const wrongSet = new Set(wrongIds)
  const nextAnswers: Attempt['answers'] = {}
  for (const [qId, ans] of Object.entries(attempt.answers)) {
    if (!wrongSet.has(qId)) {
      nextAnswers[qId] = ans
    }
  }

  const firstWrongIndex = attempt.questionIds.findIndex((qId) =>
    wrongSet.has(qId),
  )

  return {
    firstWrongIndex,
    updatedAttempt: {
      ...attempt,
      answers: nextAnswers,
      status: 'in_progress',
      completedAt: null,
      updatedAt: now,
    },
  }
}
