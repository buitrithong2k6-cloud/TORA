import { useCallback, useEffect, useMemo, useState } from 'react'
import { callGeminiWithFallback } from '../../lib/geminiClient.ts'
import { createId } from '../../lib/id.ts'
import { buildGeminiSummaryReviewPrompt } from '../../lib/prompts.ts'
import {
  computeLessonAttemptStats,
  computeSectionBreakdown,
  formatDurationClock,
} from '../../lib/quizStats.ts'
import type {
  Attempt,
  Lesson,
  SavedQuestion,
  UserSettings,
} from '../../types/index.ts'
import { Badge, Button, Card, ErrorBanner, Icon } from '../ui/index.ts'

export interface LessonSummaryViewProps {
  lesson: Lesson
  attempt: Attempt
  savedQuestions: readonly SavedQuestion[]
  settings: UserSettings
  onBackToLibrary: () => void
  onReviewAnswers: () => void
  onStartFreshAttempt: (nextAttempt: Attempt) => void
  onOpenLessonNotes: (lessonId: string) => void
}

export function LessonSummaryView({
  lesson,
  attempt,
  savedQuestions,
  settings,
  onBackToLibrary,
  onReviewAnswers,
  onStartFreshAttempt,
  onOpenLessonNotes,
}: LessonSummaryViewProps) {
  const savedSet = useMemo(
    () =>
      new Set(
        savedQuestions
          .filter((s) => s.lessonId === lesson.id)
          .map((s) => s.questionId),
      ),
    [lesson.id, savedQuestions],
  )

  const stats = useMemo(
    () =>
      computeLessonAttemptStats(
        lesson,
        attempt,
        savedSet,
        settings.passThreshold,
      ),
    [lesson, attempt, savedSet, settings.passThreshold],
  )

  const breakdowns = useMemo(
    () =>
      computeSectionBreakdown(
        lesson,
        attempt,
        settings.weakSectionThreshold,
      ),
    [lesson, attempt, settings.weakSectionThreshold],
  )

  const reviewPrompt = useMemo(() => {
    const questionMap = new Map(lesson.questions.map((q) => [q.id, q]))
    const sectionMap = new Map(lesson.sections.map((s) => [s.id, s.title]))
    const wrongQuestions = attempt.questionIds
      .map((qId) => {
        const q = questionMap.get(qId)
        const ans = attempt.answers[qId]
        if (!q) return null
        if (ans && ans.isCorrect) return null
        const selectedOpt = ans
          ? q.options.find((o) => o.key === ans.selectedKey)
          : undefined
        const correctOpt = q.options.find((o) => o.key === q.correctKey)
        return {
          prompt: q.prompt,
          selectedText: selectedOpt
            ? `${selectedOpt.key}. ${selectedOpt.text}`
            : 'Chưa chọn đáp án',
          correctText: correctOpt
            ? `${correctOpt.key}. ${correctOpt.text}`
            : q.correctKey,
          sectionTitle: sectionMap.get(q.sectionId) ?? 'Nội dung chung',
        }
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)

    return buildGeminiSummaryReviewPrompt({
      lesson,
      scorePercent: stats.scorePercent,
      correctCount: stats.correct,
      totalCount: stats.total,
      passThreshold: settings.passThreshold,
      weakThreshold: settings.weakSectionThreshold,
      breakdowns,
      wrongQuestions,
    })
  }, [
    attempt.answers,
    attempt.questionIds,
    breakdowns,
    lesson,
    settings.passThreshold,
    settings.weakSectionThreshold,
    stats.correct,
    stats.scorePercent,
    stats.total,
  ])

  const [aiLoading, setAiLoading] = useState<boolean>(() =>
    Boolean(settings.geminiApiKey.trim()),
  )
  const [aiText, setAiText] = useState<string>('')
  const [aiModel, setAiModel] = useState<string>('')
  const [aiError, setAiError] = useState<string | null>(null)
  const [copiedPrompt, setCopiedPrompt] = useState<boolean>(false)

  const runAiReview = useCallback(async () => {
    setAiLoading(true)
    setAiError(null)
    const res = await callGeminiWithFallback({
      tier: 'deep',
      apiKey: settings.geminiApiKey,
      prompt: reviewPrompt,
    })
    setAiLoading(false)
    if (!res.ok) {
      setAiError(res.message)
      return
    }
    setAiText(res.text)
    setAiModel(res.model)
  }, [reviewPrompt, settings.geminiApiKey])

  useEffect(() => {
    if (!settings.geminiApiKey.trim()) return
    let active = true
    void callGeminiWithFallback({
      tier: 'deep',
      apiKey: settings.geminiApiKey,
      prompt: reviewPrompt,
    }).then((res) => {
      if (!active) return
      if (res.ok) {
        setAiText(res.text)
        setAiModel(res.model)
        setAiError(null)
      } else {
        setAiError(res.message)
      }
      setAiLoading(false)
    })
    return () => {
      active = false
    }
  }, [reviewPrompt, settings.geminiApiKey])

  const handleRedoWrong = () => {
    const wrongIds = attempt.questionIds.filter((qId) => {
      const ans = attempt.answers[qId]
      return !ans || !ans.isCorrect
    })
    if (wrongIds.length === 0) return
    const now = Date.now()
    onStartFreshAttempt({
      id: createId('attempt'),
      lessonId: lesson.id,
      mode: attempt.mode,
      scope: 'wrong',
      shuffled: false,
      questionIds: wrongIds,
      answers: {},
      timeLimitSeconds:
        attempt.mode === 'exam' && attempt.timeLimitSeconds !== null
          ? wrongIds.length * 60
          : null,
      elapsedSeconds: 0,
      status: 'in_progress',
      completedAt: null,
      createdAt: now,
      updatedAt: now,
    })
  }

  const handleRedoAll = () => {
    const allIds = lesson.questions.map((q) => q.id)
    const now = Date.now()
    onStartFreshAttempt({
      id: createId('attempt'),
      lessonId: lesson.id,
      mode: attempt.mode,
      scope: 'all',
      shuffled: false,
      questionIds: allIds,
      answers: {},
      timeLimitSeconds:
        attempt.mode === 'exam' && attempt.timeLimitSeconds !== null
          ? allIds.length * 60
          : null,
      elapsedSeconds: 0,
      status: 'in_progress',
      completedAt: null,
      createdAt: now,
      updatedAt: now,
    })
  }

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(reviewPrompt)
      setCopiedPrompt(true)
      setTimeout(() => setCopiedPrompt(false), 2000)
    } catch {
      setAiError('Không thể sao chép vào clipboard.')
    }
  }

  return (
    <div className="min-h-[100dvh] bg-[var(--tora-bg-canvas)] text-[var(--tora-text-primary)]">
      <header className="sticky top-0 z-40 border-b border-[var(--tora-border-subtle)] bg-[var(--tora-bg-surface)]/95 backdrop-blur-md">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
          <Button
            variant="ghost"
            size="md"
            leftIcon={<Icon name="arrow-left" size={18} />}
            onClick={onBackToLibrary}
          >
            Thư viện
          </Button>
          <span className="text-[15px] font-semibold text-[var(--tora-text-primary)] truncate">
            Tổng kết bài học
          </span>
          <Button variant="secondary" size="md" onClick={onReviewAnswers}>
            Xem đáp án
          </Button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-6 sm:px-6 space-y-5 pb-12">
        <Card radius="bento" tone="surface" className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={stats.passed ? 'correct' : 'wrong'}>
                  {stats.passed
                    ? `Đạt (≥ ${settings.passThreshold}%)`
                    : `Chưa đạt (< ${settings.passThreshold}%)`}
                </Badge>
                <Badge tone="neutral" mono icon={<Icon name="timer" size={13} />}>
                  {formatDurationClock(attempt.elapsedSeconds)}
                </Badge>
              </div>
              <h1 className="text-[22px] sm:text-[26px] leading-[30px] font-bold text-[var(--tora-text-primary)]">
                {lesson.title}
              </h1>
            </div>

            <div className="rounded-[var(--tora-radius-card)] bg-[var(--tora-bg-surface-muted)] border border-[var(--tora-border-subtle)] px-5 py-3 text-center shrink-0">
              <div
                className={`text-[32px] leading-[38px] font-bold tora-mono ${
                  stats.passed
                    ? 'text-[var(--tora-status-correct-fg)]'
                    : 'text-[var(--tora-status-wrong-fg)]'
                }`}
              >
                {stats.scorePercent}%
              </div>
              <div className="text-[12px] text-[var(--tora-text-secondary)] tora-mono">
                {stats.correct}/{stats.total} câu đúng
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="rounded-[var(--tora-radius-control)] bg-[var(--tora-bg-surface-muted)] p-3">
              <div className="text-[12px] text-[var(--tora-text-secondary)]">Tổng số câu</div>
              <div className="text-[18px] font-bold tora-mono text-[var(--tora-text-primary)]">
                {stats.total}
              </div>
            </div>
            <div className="rounded-[var(--tora-radius-control)] bg-[var(--tora-status-correct-bg)] p-3">
              <div className="text-[12px] text-[var(--tora-status-correct-fg)]">Số câu đúng</div>
              <div className="text-[18px] font-bold tora-mono text-[var(--tora-status-correct-fg)]">
                {stats.correct}
              </div>
            </div>
            <div className="rounded-[var(--tora-radius-control)] bg-[var(--tora-status-wrong-bg)] p-3">
              <div className="text-[12px] text-[var(--tora-status-wrong-fg)]">Số câu sai</div>
              <div className="text-[18px] font-bold tora-mono text-[var(--tora-status-wrong-fg)]">
                {stats.total - stats.correct}
              </div>
            </div>
            <div className="rounded-[var(--tora-radius-control)] bg-[var(--tora-status-flag-bg)] p-3">
              <div className="text-[12px] text-[var(--tora-status-flag-fg)]">Câu đã lưu</div>
              <div className="text-[18px] font-bold tora-mono text-[var(--tora-status-flag-fg)]">
                {stats.saved}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            {stats.total - stats.correct > 0 ? (
              <Button
                variant="primary"
                size="md"
                leftIcon={<Icon name="refresh" size={16} />}
                onClick={handleRedoWrong}
              >
                Làm lại câu sai ({stats.total - stats.correct})
              </Button>
            ) : null}
            <Button
              variant="secondary"
              size="md"
              leftIcon={<Icon name="refresh" size={16} />}
              onClick={handleRedoAll}
            >
              Làm lại tất cả
            </Button>
            <Button
              variant="secondary"
              size="md"
              leftIcon={<Icon name="notes" size={16} />}
              onClick={() => onOpenLessonNotes(lesson.id)}
            >
              Xem & Xuất Ghi chú bài này
            </Button>
          </div>
        </Card>

        <Card radius="bento" tone="surface" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[18px] leading-[24px] font-semibold text-[var(--tora-text-primary)]">
              Phân tích theo phần giáo trình
            </h2>
            <span className="text-[12px] text-[var(--tora-text-secondary)] tora-mono">
              Mục &lt; {settings.weakSectionThreshold}% cần ôn ưu tiên
            </span>
          </div>

          <div className="space-y-3">
            {breakdowns.map((item) => (
              <div
                key={item.section.id}
                className="rounded-[var(--tora-radius-card)] border border-[var(--tora-border-subtle)] bg-[var(--tora-bg-surface-muted)] p-3.5 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[15px] font-semibold text-[var(--tora-text-primary)]">
                    {item.section.title}
                  </span>
                  <div className="flex items-center gap-2">
                    {item.isWeak ? (
                      <Badge tone="wrong">Cần ôn tập ưu tiên</Badge>
                    ) : (
                      <Badge tone="correct">Ổn định</Badge>
                    )}
                    <Badge tone="neutral" mono>
                      {item.correct}/{item.total} ({item.accuracyPercent}%)
                    </Badge>
                  </div>
                </div>

                <div className="w-full h-2 rounded-[var(--tora-radius-pill)] bg-[var(--tora-bg-surface)] overflow-hidden">
                  <div
                    className={`h-full rounded-[var(--tora-radius-pill)] ${
                      item.isWeak
                        ? 'bg-[var(--tora-status-wrong-fg)]'
                        : 'bg-[var(--tora-status-correct-fg)]'
                    }`}
                    style={{ width: `${item.accuracyPercent}%` }}
                  />
                </div>

                {item.section.summary ? (
                  <p className="text-[13px] leading-[19px] text-[var(--tora-text-secondary)]">
                    {item.section.summary}
                  </p>
                ) : null}
              </div>
            ))}
          </div>
        </Card>

        <Card radius="bento" tone="surface" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Icon name="sparkle" size={20} className="text-[var(--tora-accent-fg)]" />
              <h2 className="text-[18px] leading-[24px] font-semibold text-[var(--tora-text-primary)]">
                AI Chấm & Nhận xét cuối bài
              </h2>
            </div>

            <Button
              variant="secondary"
              size="md"
              leftIcon={<Icon name={copiedPrompt ? 'check-circle' : 'copy'} size={16} />}
              onClick={() => {
                void handleCopyPrompt()
              }}
            >
              {copiedPrompt ? 'Đã sao chép Prompt' : 'Copy Prompt nhận xét cho Gemini'}
            </Button>
          </div>

          {!settings.geminiApiKey.trim() ? (
            <div className="rounded-[var(--tora-radius-card)] border border-[var(--tora-border-subtle)] bg-[var(--tora-bg-surface-muted)] p-4 space-y-2">
              <p className="text-[14px] text-[var(--tora-text-primary)]">
                Chưa gắn Gemini API Key trong Cài đặt. Bạn vẫn có thể bấm nút{' '}
                <strong>Copy Prompt nhận xét cho Gemini</strong> ở trên để dán trực tiếp sang Gemini.
              </p>
            </div>
          ) : null}

          {aiLoading ? (
            <div className="space-y-2.5 animate-pulse py-2">
              <div className="h-4 w-1/2 rounded bg-[var(--tora-bg-surface-muted)]" />
              <div className="h-4 w-full rounded bg-[var(--tora-bg-surface-muted)]" />
              <div className="h-4 w-5/6 rounded bg-[var(--tora-bg-surface-muted)]" />
            </div>
          ) : null}

          {aiError ? (
            <ErrorBanner
              message={aiError}
              onRetry={() => {
                void runAiReview()
              }}
            />
          ) : null}

          {!aiLoading && aiText ? (
            <div className="space-y-2">
              <div className="rounded-[var(--tora-radius-card)] border border-[var(--tora-border-subtle)] bg-[var(--tora-bg-surface-muted)] p-4 text-[14px] sm:text-[15px] leading-[1.6] text-[var(--tora-text-primary)] whitespace-pre-wrap">
                {aiText}
              </div>
              {aiModel ? (
                <div className="flex items-center justify-between text-[12px] text-[var(--tora-text-muted)]">
                  <span className="tora-mono">{aiModel}</span>
                  <Button
                    variant="ghost"
                    size="md"
                    leftIcon={<Icon name="refresh" size={14} />}
                    onClick={() => {
                      void runAiReview()
                    }}
                  >
                    Tạo lại nhận xét
                  </Button>
                </div>
              ) : null}
            </div>
          ) : null}
        </Card>
      </main>
    </div>
  )
}
