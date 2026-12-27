import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { createId } from '../../lib/id.ts'
import {
  buildRedoWrongAttempt,
  computeLessonAttemptStats,
  formatDurationClock,
} from '../../lib/quizStats.ts'
import type {
  Attempt,
  AttemptAnswer,
  Lesson,
  Question,
  QuestionImage,
  QuestionOptionKey,
} from '../../types/index.ts'
import { Badge, Button, Card, ConfirmModal, Icon } from '../ui/index.ts'
import {
  QuestionFeedbackBadges,
  QuestionTrapAndSourceBlock,
} from './QuestionFeedbackMeta.tsx'
import { QuestionGridSheet, QuestionNumberGrid } from './QuestionGridSheet.tsx'
import { QuestionImagesBlock } from './QuestionImagesBlock.tsx'

export interface QuizReadingViewProps {
  lesson: Lesson
  attempt: Attempt
  savedQuestionIds: ReadonlySet<string>
  passThreshold: number
  shortcutsDisabled?: boolean
  noteCountForQuestion: (questionId: string) => number
  renderQuestionNotePanel?: (question: Question) => ReactNode
  onExitToLibrary: () => void
  onUpdateAttempt: (updated: Attempt) => void
  onCompleteAttempt: (completed: Attempt) => void
  onStartFreshAttempt: (nextAttempt: Attempt) => void
  onToggleSaved: (questionId: string) => void
  onAskAi: (question: Question) => void
  onUpdateQuestionImages?: (questionId: string, images: QuestionImage[]) => void
  onCurrentQuestionChange?: (question: Question | null) => void
}

export function QuizReadingView({
  lesson,
  attempt,
  savedQuestionIds,
  passThreshold,
  shortcutsDisabled = false,
  noteCountForQuestion,
  renderQuestionNotePanel,
  onExitToLibrary,
  onUpdateAttempt,
  onCompleteAttempt,
  onStartFreshAttempt,
  onToggleSaved,
  onAskAi,
  onUpdateQuestionImages,
  onCurrentQuestionChange,
}: QuizReadingViewProps) {
  const [currentIndex, setCurrentIndex] = useState<number>(() => {
    const firstUnanswered = attempt.questionIds.findIndex(
      (id) => !attempt.answers[id],
    )
    return firstUnanswered >= 0 ? firstUnanswered : 0
  })
  const [gridOpen, setGridOpen] = useState<boolean>(false)
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState<boolean>(false)
  const [confirmRedoAllOpen, setConfirmRedoAllOpen] = useState<boolean>(false)
  const [imageEditorQuestionId, setImageEditorQuestionId] = useState<string | null>(null)

  const attemptRef = useRef<Attempt>(attempt)
  useEffect(() => {
    attemptRef.current = attempt
  }, [attempt])

  const questionMap = useMemo(() => {
    const map = new Map<string, Question>()
    for (const q of lesson.questions) {
      map.set(q.id, q)
    }
    return map
  }, [lesson.questions])

  const sectionMap = useMemo(() => {
    const map = new Map<string, string>()
    for (const sec of lesson.sections) {
      map.set(sec.id, sec.title)
    }
    return map
  }, [lesson.sections])

  const safeIndex = Math.min(
    Math.max(0, currentIndex),
    Math.max(0, attempt.questionIds.length - 1),
  )
  const currentQuestionId = attempt.questionIds[safeIndex]
  const currentQuestion = currentQuestionId
    ? questionMap.get(currentQuestionId)
    : undefined

  useEffect(() => {
    onCurrentQuestionChange?.(currentQuestion ?? null)
  }, [currentQuestion, onCurrentQuestionChange])

  const stats = useMemo(
    () =>
      computeLessonAttemptStats(
        lesson,
        attempt,
        savedQuestionIds,
        passThreshold,
      ),
    [lesson, attempt, savedQuestionIds, passThreshold],
  )

  const revealResult = attempt.mode === 'practice' || attempt.status === 'completed'
  const currentAnswer = currentQuestion ? attempt.answers[currentQuestion.id] : undefined
  const revealCurrentFeedback =
    attempt.status === 'completed' ||
    (attempt.mode === 'practice' && Boolean(currentAnswer))

  const handleFinishAttempt = useCallback(() => {
    const latest = attemptRef.current
    const now = Date.now()
    const completed: Attempt = {
      ...latest,
      status: 'completed',
      completedAt: latest.completedAt ?? now,
      updatedAt: now,
    }
    onCompleteAttempt(completed)
  }, [onCompleteAttempt])

  // Timer tick every second while attempt is in_progress
  useEffect(() => {
    if (attempt.status !== 'in_progress') return
    const timer = window.setInterval(() => {
      const latest = attemptRef.current
      if (latest.status !== 'in_progress') return
      const nextElapsed = latest.elapsedSeconds + 1
      const updated: Attempt = {
        ...latest,
        elapsedSeconds: nextElapsed,
        updatedAt: Date.now(),
      }
      if (
        latest.mode === 'exam' &&
        latest.timeLimitSeconds !== null &&
        nextElapsed >= latest.timeLimitSeconds
      ) {
        onCompleteAttempt({
          ...updated,
          status: 'completed',
          completedAt: Date.now(),
        })
      } else {
        onUpdateAttempt(updated)
      }
    }, 1000)

    return () => window.clearInterval(timer)
  }, [attempt.id, attempt.status, onCompleteAttempt, onUpdateAttempt])

  const handleSelectOption = useCallback(
    (question: Question, key: QuestionOptionKey) => {
      const latest = attemptRef.current
      if (latest.status === 'completed') return
      if (latest.mode === 'practice' && latest.answers[question.id]) {
        return
      }

      const now = Date.now()
      const answer: AttemptAnswer = {
        questionId: question.id,
        selectedKey: key,
        isCorrect: key === question.correctKey,
        answeredAt: now,
      }

      const updated: Attempt = {
        ...latest,
        answers: {
          ...latest.answers,
          [question.id]: answer,
        },
        updatedAt: now,
      }
      onUpdateAttempt(updated)
    },
    [onUpdateAttempt],
  )

  const handleRedoWrong = useCallback(() => {
    const result = buildRedoWrongAttempt(attemptRef.current)
    if (!result) return
    onUpdateAttempt(result.updatedAttempt)
    if (result.firstWrongIndex >= 0) {
      setCurrentIndex(result.firstWrongIndex)
    }
  }, [onUpdateAttempt])

  const startRedoAll = useCallback(() => {
    const allIds = lesson.questions.map((q) => q.id)
    const now = Date.now()
    const nextAttempt: Attempt = {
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
    }
    setCurrentIndex(0)
    onStartFreshAttempt(nextAttempt)
  }, [attempt.mode, attempt.timeLimitSeconds, lesson.id, lesson.questions, onStartFreshAttempt])

  // Keyboard shortcuts (A-E, 1-5, ArrowLeft, ArrowRight, S)
  useEffect(() => {
    if (shortcutsDisabled || gridOpen || confirmSubmitOpen || confirmRedoAllOpen) {
      return
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      if (target) {
        const tag = target.tagName.toLowerCase()
        if (
          tag === 'input' ||
          tag === 'textarea' ||
          tag === 'select' ||
          target.isContentEditable
        ) {
          return
        }
      }

      if (event.metaKey || event.ctrlKey || event.altKey) return

      if (event.key === 'ArrowLeft') {
        event.preventDefault()
        setCurrentIndex((prev) => Math.max(0, prev - 1))
        return
      }
      if (event.key === 'ArrowRight') {
        event.preventDefault()
        setCurrentIndex((prev) =>
          Math.min(attempt.questionIds.length - 1, prev + 1),
        )
        return
      }

      if (!currentQuestion) return

      const lower = event.key.toLowerCase()
      if (lower === 's') {
        event.preventDefault()
        onToggleSaved(currentQuestion.id)
        return
      }

      const keyMap: Record<string, QuestionOptionKey> = {
        a: 'A',
        b: 'B',
        c: 'C',
        d: 'D',
        e: 'E',
        '1': 'A',
        '2': 'B',
        '3': 'C',
        '4': 'D',
        '5': 'E',
      }
      const mappedKey = keyMap[lower]
      if (
        mappedKey &&
        currentQuestion.options.some((opt) => opt.key === mappedKey)
      ) {
        event.preventDefault()
        handleSelectOption(currentQuestion, mappedKey)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [
    attempt.questionIds.length,
    confirmRedoAllOpen,
    confirmSubmitOpen,
    currentQuestion,
    gridOpen,
    handleSelectOption,
    onToggleSaved,
    shortcutsDisabled,
  ])

  const remainingSeconds =
    attempt.mode === 'exam' && attempt.timeLimitSeconds !== null
      ? Math.max(0, attempt.timeLimitSeconds - attempt.elapsedSeconds)
      : null
  const isLowTime = remainingSeconds !== null && remainingSeconds <= 60

  return (
    <div className="h-[100dvh] w-full flex flex-col overflow-hidden bg-[var(--tora-bg-canvas)] text-[var(--tora-text-primary)]">
      <header className="shrink-0 z-40 border-b border-[var(--tora-border-subtle)] bg-[var(--tora-bg-surface)]/95 backdrop-blur-md">
        <div className="max-w-4xl mx-auto px-3 sm:px-5 h-16 flex items-center justify-between gap-2">
          <div data-tour="quiz-exit">
            <Button
              variant="ghost"
              size="md"
              leftIcon={<Icon name="arrow-left" size={18} />}
              onClick={onExitToLibrary}
            >
              <span className="hidden sm:inline">Thư viện</span>
            </Button>
          </div>

          <div className="min-w-0 flex-1 text-center px-1">
            <p className="text-[14px] sm:text-[15px] font-semibold text-[var(--tora-text-primary)] truncate">
              {lesson.title}
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Badge tone={isLowTime ? 'wrong' : 'neutral'} mono icon={<Icon name="timer" size={14} />}>
              {remainingSeconds !== null
                ? formatDurationClock(remainingSeconds)
                : formatDurationClock(attempt.elapsedSeconds)}
            </Badge>

            <Button
              variant="secondary"
              size="icon"
              aria-label="Mở bảng ký hiệu câu hỏi"
              title="Danh sách ký hiệu số câu"
              onClick={() => setGridOpen(true)}
            >
              <Icon name="grid" size={18} />
            </Button>
          </div>
        </div>

        <div data-tour="quiz-progress" className="max-w-4xl mx-auto px-3 sm:px-5 pb-3 space-y-2">
          <div className="flex items-center justify-between gap-2 text-[12px] sm:text-[13px] text-[var(--tora-text-secondary)]">
            <div className="flex flex-wrap items-center gap-2 sm:gap-3 tora-mono">
              <span>Tổng: {stats.total}</span>
              {revealResult ? (
                <>
                  <span className="text-[var(--tora-status-correct-fg)]">
                    Đúng: {stats.correct}
                  </span>
                  <span className="text-[var(--tora-status-wrong-fg)]">
                    Sai: {stats.wrong}
                  </span>
                </>
              ) : (
                <>
                  <span>Đã chọn: {stats.answered}</span>
                  <span>Còn lại: {stats.total - stats.answered}</span>
                </>
              )}
              <span className="text-[var(--tora-status-flag-fg)]">
                Đã lưu: {stats.saved}
              </span>
            </div>
            <span className="tora-mono font-semibold text-[var(--tora-accent-fg)]">
              {stats.percentComplete}%
            </span>
          </div>

          <div
            className="w-full h-2 rounded-[var(--tora-radius-pill)] bg-[var(--tora-bg-surface-muted)] overflow-hidden"
            role="progressbar"
            aria-valuenow={stats.percentComplete}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="h-full rounded-[var(--tora-radius-pill)] bg-[var(--tora-accent-primary)] transition-[width] duration-200 ease-out"
              style={{ width: `${stats.percentComplete}%` }}
            />
          </div>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto overscroll-y-contain">
        <div className="max-w-[760px] mx-auto px-4 py-5 sm:px-6 space-y-4">
          {currentQuestion ? (
            <Card radius="bento" tone="surface" className="space-y-5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Badge tone="amber" mono>
                    Câu {safeIndex + 1} / {attempt.questionIds.length}
                  </Badge>
                  <Badge tone="neutral">
                    {attempt.mode === 'practice' ? 'Luyện tập' : 'Thi thử'}
                  </Badge>
                </div>

                <div data-tour="quiz-save">
                  <Button
                    variant={savedQuestionIds.has(currentQuestion.id) ? 'secondary' : 'ghost'}
                    size="md"
                    leftIcon={
                      <Icon
                        name="bookmark"
                        size={17}
                        filled={savedQuestionIds.has(currentQuestion.id)}
                        className={
                          savedQuestionIds.has(currentQuestion.id)
                            ? 'text-[var(--tora-status-flag-fg)]'
                            : ''
                        }
                      />
                    }
                    onClick={() => onToggleSaved(currentQuestion.id)}
                  >
                    {savedQuestionIds.has(currentQuestion.id) ? 'Đã lưu' : 'Lưu câu'}
                  </Button>
                </div>
              </div>

              <div
                data-tora-selectable="true"
                data-tour="quiz-prompt"
                className="max-w-[68ch] text-[17px] sm:text-[18px] leading-[1.6] font-medium text-[var(--tora-text-primary)] select-text"
              >
                {currentQuestion.prompt}
              </div>

              {onUpdateQuestionImages ||
              (currentQuestion.images && currentQuestion.images.length > 0) ? (
                <div className="space-y-2.5">
                  {onUpdateQuestionImages ? (
                    <div data-tour="quiz-image" className="flex items-center justify-between gap-2">
                      <Button
                        variant={
                          imageEditorQuestionId === currentQuestion.id
                            ? 'secondary'
                            : 'ghost'
                        }
                        size="md"
                        leftIcon={<Icon name="image" size={16} />}
                        onClick={() =>
                          setImageEditorQuestionId((prev) =>
                            prev === currentQuestion.id
                              ? null
                              : currentQuestion.id,
                          )
                        }
                      >
                        {imageEditorQuestionId === currentQuestion.id
                          ? 'Xong ảnh'
                          : currentQuestion.images &&
                              currentQuestion.images.length > 0
                            ? `Sửa / chỉnh cỡ ảnh (${currentQuestion.images.length})`
                            : 'Chèn ảnh câu hỏi'}
                      </Button>
                    </div>
                  ) : null}

                  {(currentQuestion.images &&
                    currentQuestion.images.length > 0) ||
                  imageEditorQuestionId === currentQuestion.id ? (
                    <QuestionImagesBlock
                      images={currentQuestion.images}
                      editable={
                        Boolean(onUpdateQuestionImages) &&
                        imageEditorQuestionId === currentQuestion.id
                      }
                      onChangeImages={
                        onUpdateQuestionImages
                          ? (nextImages) =>
                              onUpdateQuestionImages(
                                currentQuestion.id,
                                nextImages,
                              )
                          : undefined
                      }
                    />
                  ) : null}
                </div>
              ) : null}

              <div data-tour="quiz-options" className="space-y-2.5" role="radiogroup" aria-label={`Phương án câu ${safeIndex + 1}`}>
                {currentQuestion.options.map((opt) => {
                  const isSelected = currentAnswer?.selectedKey === opt.key
                  const isCorrectOption = opt.key === currentQuestion.correctKey

                  let cardStyle =
                    'border-[var(--tora-border-subtle)] bg-[var(--tora-bg-surface-muted)] hover:bg-[var(--tora-bg-surface-hover)] hover:border-[var(--tora-border-strong)]'
                  let keycapStyle =
                    'bg-[var(--tora-bg-surface)] text-[var(--tora-text-primary)] border border-[var(--tora-border-subtle)]'

                  if (revealCurrentFeedback) {
                    if (isCorrectOption) {
                      cardStyle =
                        'border-[var(--tora-status-correct-border)] bg-[var(--tora-status-correct-bg)]'
                      keycapStyle =
                        'bg-[var(--tora-status-correct-fg)] text-[var(--tora-status-correct-on)] border border-transparent'
                    } else if (isSelected && !isCorrectOption) {
                      cardStyle =
                        'border-[var(--tora-status-wrong-border)] bg-[var(--tora-status-wrong-bg)]'
                      keycapStyle =
                        'bg-[var(--tora-status-wrong-fg)] text-[var(--tora-status-wrong-on)] border border-transparent'
                    }
                  } else if (isSelected) {
                    cardStyle =
                      'border-[var(--tora-accent-primary)] bg-[var(--tora-accent-soft-bg)]'
                    keycapStyle =
                      'bg-[var(--tora-accent-primary)] text-[var(--tora-text-on-accent)] border border-transparent'
                  }

                  return (
                    <button
                      key={opt.key}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      disabled={
                        attempt.status === 'completed' ||
                        (attempt.mode === 'practice' && Boolean(currentAnswer))
                      }
                      onClick={() => handleSelectOption(currentQuestion, opt.key)}
                      className={`tora-tap tora-focus w-full min-h-[52px] p-3.5 rounded-[var(--tora-radius-option)] border-2 text-left flex items-start gap-3 cursor-pointer disabled:cursor-default ${cardStyle}`}
                    >
                      <span
                        className={`w-8 h-8 rounded-[10px] text-[14px] font-semibold tora-mono flex items-center justify-center shrink-0 ${keycapStyle}`}
                      >
                        {opt.key}
                      </span>
                      <span
                        data-tora-selectable="true"
                        className="flex-1 text-[15px] sm:text-[16px] leading-[1.5] text-[var(--tora-text-primary)] pt-0.5 select-text"
                      >
                        {opt.text}
                      </span>
                    </button>
                  )
                })}
              </div>

              {revealCurrentFeedback ? (
                <div
                  data-tora-selectable="true"
                  className="rounded-[var(--tora-radius-card)] border border-[var(--tora-border-subtle)] bg-[var(--tora-bg-surface-muted)] p-4 space-y-3 select-text"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Icon
                        name={currentAnswer?.isCorrect ? 'check-circle' : 'x-circle'}
                        size={19}
                        className={
                          currentAnswer?.isCorrect
                            ? 'text-[var(--tora-status-correct-fg)]'
                            : 'text-[var(--tora-status-wrong-fg)]'
                        }
                      />
                      <span
                        className={`text-[14px] font-semibold ${
                          currentAnswer?.isCorrect
                            ? 'text-[var(--tora-status-correct-fg)]'
                            : 'text-[var(--tora-status-wrong-fg)]'
                        }`}
                      >
                        {currentAnswer
                          ? currentAnswer.isCorrect
                            ? 'Chính xác'
                            : `Chưa đúng (Đáp án đúng: ${currentQuestion.correctKey})`
                          : `Chưa chọn đáp án (Đáp án đúng: ${currentQuestion.correctKey})`}
                      </span>
                    </div>

                    <Badge tone="info">
                      {sectionMap.get(currentQuestion.sectionId) ?? 'Nội dung chung'}
                    </Badge>
                  </div>

                  <QuestionFeedbackBadges question={currentQuestion} />

                  {currentQuestion.explanation ? (
                    <p className="text-[14px] sm:text-[15px] leading-[1.6] text-[var(--tora-text-primary)]">
                      {currentQuestion.explanation}
                    </p>
                  ) : null}

                  {currentQuestion.options.some((o) => Boolean(o.explanation)) ? (
                    <ul className="space-y-1.5 pt-1 border-t border-[var(--tora-border-subtle)]">
                      {currentQuestion.options.map((opt) =>
                        opt.explanation ? (
                          <li
                            key={opt.key}
                            className="text-[13px] leading-[1.5] text-[var(--tora-text-secondary)]"
                          >
                            <strong className="tora-mono text-[var(--tora-text-primary)]">
                              {opt.key}:
                            </strong>{' '}
                            {opt.explanation}
                          </li>
                        ) : null,
                      )}
                    </ul>
                  ) : null}

                  <QuestionTrapAndSourceBlock question={currentQuestion} />
                </div>
              ) : null}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[var(--tora-border-subtle)]">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="neutral" mono>
                    Ghi chú: {noteCountForQuestion(currentQuestion.id)}
                  </Badge>
                </div>

                {attempt.mode === 'practice' || attempt.status === 'completed' ? (
                  <div data-tour="quiz-ai">
                    <Button
                      variant="secondary"
                      size="md"
                      leftIcon={<Icon name="sparkle" size={16} />}
                      onClick={() => onAskAi(currentQuestion)}
                    >
                      Hỏi AI câu này
                    </Button>
                  </div>
                ) : null}
              </div>

              {renderQuestionNotePanel ? renderQuestionNotePanel(currentQuestion) : null}
            </Card>
          ) : null}

          <Card radius="card" tone="surface" className="hidden md:block space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-semibold text-[var(--tora-text-secondary)]">
                Bảng ký hiệu câu hỏi
              </span>
              <span className="text-[12px] text-[var(--tora-text-muted)]">
                Phím tắt: A–D / 1–4 chọn · ←/→ chuyển câu · S lưu câu
              </span>
            </div>
            <QuestionNumberGrid
              attempt={attempt}
              currentIndex={safeIndex}
              savedQuestionIds={savedQuestionIds}
              onSelectIndex={setCurrentIndex}
            />
          </Card>
        </div>
      </main>

      <footer className="shrink-0 z-40 border-t border-[var(--tora-border-subtle)] bg-[var(--tora-bg-surface)]/95 backdrop-blur-md tora-safe-bottom">
        <div className="max-w-[760px] mx-auto px-3 sm:px-4 py-2.5 flex items-center justify-between gap-2">
          <Button
            variant="secondary"
            size="md"
            disabled={safeIndex === 0}
            leftIcon={<Icon name="chevron-left" size={18} />}
            onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
            className="shrink-0"
          >
            <span className="hidden xs:inline sm:inline">Câu trước</span>
            <span className="xs:hidden sm:hidden">Trước</span>
          </Button>

          <div data-tour="quiz-redo" className="flex items-center justify-center gap-1.5 shrink-0">
            {revealResult && stats.wrong > 0 ? (
              <Button
                variant="danger"
                size="icon"
                aria-label={`Làm lại câu sai (${stats.wrong})`}
                title={`Làm lại câu sai (${stats.wrong})`}
                onClick={handleRedoWrong}
                className="relative"
              >
                <Icon name="x-circle" size={18} />
                <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--tora-status-wrong-fg)] text-[var(--tora-status-wrong-on)] text-[11px] font-bold tora-mono flex items-center justify-center leading-none">
                  {stats.wrong}
                </span>
              </Button>
            ) : null}

            <Button
              variant="secondary"
              size="icon"
              aria-label="Làm lại tất cả"
              title="Làm lại tất cả"
              onClick={() => {
                if (stats.answered > 0 && attempt.status === 'in_progress') {
                  setConfirmRedoAllOpen(true)
                } else {
                  startRedoAll()
                }
              }}
            >
              <Icon name="refresh" size={18} />
            </Button>
          </div>

          {safeIndex < attempt.questionIds.length - 1 ? (
            <Button
              variant="primary"
              size="md"
              rightIcon={<Icon name="chevron-right" size={18} />}
              onClick={() =>
                setCurrentIndex((prev) =>
                  Math.min(attempt.questionIds.length - 1, prev + 1),
                )
              }
              className="shrink-0"
            >
              <span className="hidden xs:inline sm:inline">Câu tiếp</span>
              <span className="xs:hidden sm:hidden">Tiếp</span>
            </Button>
          ) : attempt.status === 'completed' ? (
            <Button variant="primary" size="md" onClick={handleFinishAttempt} className="shrink-0">
              Xem tổng kết
            </Button>
          ) : (
            <Button
              variant="primary"
              size="md"
              onClick={() => {
                if (attempt.mode === 'exam' && stats.answered < stats.total) {
                  setConfirmSubmitOpen(true)
                } else {
                  handleFinishAttempt()
                }
              }}
              className="shrink-0"
            >
              {attempt.mode === 'exam' ? (
                'Nộp bài'
              ) : (
                <>
                  <span className="sm:hidden">Tổng kết</span>
                  <span className="hidden sm:inline">Hoàn thành & Tổng kết</span>
                </>
              )}
            </Button>
          )}
        </div>
      </footer>

      <QuestionGridSheet
        open={gridOpen}
        attempt={attempt}
        currentIndex={safeIndex}
        savedQuestionIds={savedQuestionIds}
        onSelectIndex={setCurrentIndex}
        onClose={() => setGridOpen(false)}
      />

      <ConfirmModal
        open={confirmSubmitOpen}
        title="Nộp bài thi thử ngay?"
        description={`Bạn mới chọn ${stats.answered}/${stats.total} câu. Các câu chưa chọn sẽ tính là chưa đúng.`}
        confirmLabel="Nộp bài"
        destructive={false}
        onConfirm={() => {
          setConfirmSubmitOpen(false)
          handleFinishAttempt()
        }}
        onCancel={() => setConfirmSubmitOpen(false)}
      />

      <ConfirmModal
        open={confirmRedoAllOpen}
        title="Làm lại toàn bộ bài này?"
        description="TORA sẽ tạo lượt làm mới từ đầu cho bài học này."
        safetyNote="Toàn bộ Ghi chú và Câu đã lưu của bạn vẫn được giữ nguyên 100%."
        confirmLabel="Bắt đầu lượt mới"
        destructive={false}
        onConfirm={() => {
          setConfirmRedoAllOpen(false)
          startRedoAll()
        }}
        onCancel={() => setConfirmRedoAllOpen(false)}
      />
    </div>
  )
}
