import { useState } from 'react'
import { createId } from '../../lib/id.ts'
import { shuffleIdsImmutable } from '../../lib/quizStats.ts'
import type {
  Attempt,
  Lesson,
  QuizMode,
  QuizScope,
  SavedQuestion,
} from '../../types/index.ts'
import { Badge, BottomSheet, Button, Icon } from '../ui/index.ts'

export interface PreStartSheetProps {
  lesson: Lesson | null
  attempts: readonly Attempt[]
  savedQuestions: readonly SavedQuestion[]
  onClose: () => void
  onResumeAttempt: (attempt: Attempt) => void
  onStartNewAttempt: (attempt: Attempt) => void
}

export function PreStartSheet({
  lesson,
  attempts,
  savedQuestions,
  onClose,
  onResumeAttempt,
  onStartNewAttempt,
}: PreStartSheetProps) {
  const [mode, setMode] = useState<QuizMode>('practice')
  const [scope, setScope] = useState<QuizScope>('all')
  const [shuffled, setShuffled] = useState<boolean>(false)
  const [unlimitedTime, setUnlimitedTime] = useState<boolean>(false)
  const [examMinutes, setExamMinutes] = useState<number>(() =>
    lesson ? Math.max(1, lesson.questions.length) : 10,
  )

  if (!lesson) return null

  const lessonAttempts = attempts
    .filter((a) => a.lessonId === lesson.id)
    .sort((a, b) => b.updatedAt - a.updatedAt)

  const latestDraft = lessonAttempts.find((a) => a.status === 'in_progress')

  // Wrong question IDs from most recent attempt that had answers
  const wrongIdSet = new Set<string>()
  const latestWithAnswers = lessonAttempts.find(
    (a) => Object.keys(a.answers).length > 0,
  )
  if (latestWithAnswers) {
    for (const ans of Object.values(latestWithAnswers.answers)) {
      if (!ans.isCorrect) wrongIdSet.add(ans.questionId)
    }
  }

  const savedIdSet = new Set(
    savedQuestions
      .filter((s) => s.lessonId === lesson.id)
      .map((s) => s.questionId),
  )

  const allIds = lesson.questions.map((q) => q.id)
  const wrongIds = allIds.filter((id) => wrongIdSet.has(id))
  const savedIds = allIds.filter((id) => savedIdSet.has(id))

  const effectiveScope: QuizScope =
    scope === 'wrong' && wrongIds.length > 0
      ? 'wrong'
      : scope === 'saved' && savedIds.length > 0
        ? 'saved'
        : 'all'

  const handleStart = () => {
    const baseIds =
      effectiveScope === 'wrong'
        ? wrongIds
        : effectiveScope === 'saved'
          ? savedIds
          : allIds
    const orderedIds = shuffled ? shuffleIdsImmutable(baseIds) : baseIds
    const now = Date.now()
    const timeLimitSeconds =
      mode === 'exam' && !unlimitedTime
        ? Math.max(60, Math.round(examMinutes) * 60)
        : null

    const attempt: Attempt = {
      id: createId('attempt'),
      lessonId: lesson.id,
      mode,
      scope: effectiveScope,
      shuffled,
      questionIds: orderedIds,
      answers: {},
      timeLimitSeconds,
      elapsedSeconds: 0,
      status: 'in_progress',
      completedAt: null,
      createdAt: now,
      updatedAt: now,
    }
    onStartNewAttempt(attempt)
    onClose()
  }

  return (
    <BottomSheet
      open={Boolean(lesson)}
      title={lesson.title}
      subtitle={`${lesson.questions.length} câu hỏi · Chọn chế độ trước khi vào bài`}
      badge={<Badge tone="amber">Chuẩn bị làm bài</Badge>}
      onClose={onClose}
      footer={
        <Button
          variant="primary"
          size="lg"
          fullWidth
          leftIcon={<Icon name="play" size={18} />}
          onClick={handleStart}
        >
          Bắt đầu
        </Button>
      }
    >
      {latestDraft ? (
        <div className="rounded-[var(--tora-radius-card)] border border-[var(--tora-accent-primary)] bg-[var(--tora-accent-soft-bg)] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <p className="text-[14px] font-semibold text-[var(--tora-text-primary)]">
              Đang có bài làm dở ({Object.keys(latestDraft.answers).length}/
              {latestDraft.questionIds.length} câu)
            </p>
            <p className="text-[12px] text-[var(--tora-text-secondary)]">
              Chế độ: {latestDraft.mode === 'practice' ? 'Luyện tập nhanh' : 'Thi thử'}
            </p>
          </div>
          <Button
            variant="primary"
            size="md"
            onClick={() => {
              onResumeAttempt(latestDraft)
              onClose()
            }}
          >
            Tiếp tục làm dở
          </Button>
        </div>
      ) : null}

      <div className="space-y-2">
        <span className="text-[13px] font-semibold text-[var(--tora-text-primary)]">
          Chế độ làm bài
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => setMode('practice')}
            aria-pressed={mode === 'practice'}
            className={`tora-tap tora-focus min-h-[76px] p-3.5 rounded-[var(--tora-radius-option)] text-left flex items-start gap-3 cursor-pointer border-2 ${
              mode === 'practice'
                ? 'border-[var(--tora-accent-primary)] bg-[var(--tora-accent-soft-bg)]'
                : 'border-[var(--tora-border-subtle)] bg-[var(--tora-bg-surface-muted)] hover:bg-[var(--tora-bg-surface-hover)]'
            }`}
          >
            <Icon
              name="bolt"
              size={20}
              className={
                mode === 'practice'
                  ? 'text-[var(--tora-accent-fg)] mt-0.5'
                  : 'text-[var(--tora-text-secondary)] mt-0.5'
              }
            />
            <div className="space-y-0.5">
              <div className="text-[14px] font-semibold text-[var(--tora-text-primary)]">
                Luyện tập nhanh
              </div>
              <div className="text-[12px] leading-[17px] text-[var(--tora-text-secondary)]">
                Hiện ngay đúng/sai, giải thích & phần giáo trình sau mỗi câu.
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setMode('exam')}
            aria-pressed={mode === 'exam'}
            className={`tora-tap tora-focus min-h-[76px] p-3.5 rounded-[var(--tora-radius-option)] text-left flex items-start gap-3 cursor-pointer border-2 ${
              mode === 'exam'
                ? 'border-[var(--tora-accent-primary)] bg-[var(--tora-accent-soft-bg)]'
                : 'border-[var(--tora-border-subtle)] bg-[var(--tora-bg-surface-muted)] hover:bg-[var(--tora-bg-surface-hover)]'
            }`}
          >
            <Icon
              name="timer"
              size={20}
              className={
                mode === 'exam'
                  ? 'text-[var(--tora-accent-fg)] mt-0.5'
                  : 'text-[var(--tora-text-secondary)] mt-0.5'
              }
            />
            <div className="space-y-0.5">
              <div className="text-[14px] font-semibold text-[var(--tora-text-primary)]">
                Thi thử
              </div>
              <div className="text-[12px] leading-[17px] text-[var(--tora-text-secondary)]">
                Đếm ngược thời gian, chấm điểm một lần sau khi nộp bài.
              </div>
            </div>
          </button>
        </div>
      </div>

      {mode === 'exam' ? (
        <div className="rounded-[var(--tora-radius-card)] border border-[var(--tora-border-subtle)] bg-[var(--tora-bg-surface-muted)] p-3.5 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[13px] font-semibold text-[var(--tora-text-primary)]">
              Thời gian làm bài (phút)
            </span>
            <button
              type="button"
              onClick={() => setUnlimitedTime((prev) => !prev)}
              aria-pressed={unlimitedTime}
              className={`tora-tap tora-focus min-h-[44px] px-3 rounded-[var(--tora-radius-control)] text-[13px] font-semibold border cursor-pointer ${
                unlimitedTime
                  ? 'border-[var(--tora-accent-primary)] bg-[var(--tora-accent-soft-bg)] text-[var(--tora-accent-fg)]'
                  : 'border-[var(--tora-border-subtle)] bg-[var(--tora-bg-surface)] text-[var(--tora-text-secondary)]'
              }`}
            >
              {unlimitedTime ? 'Đang tắt giới hạn' : 'Không giới hạn'}
            </button>
          </div>
          {!unlimitedTime ? (
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={1}
                max={300}
                value={examMinutes}
                onChange={(e) => setExamMinutes(Math.max(1, Number(e.target.value) || 1))}
                aria-label="Số phút thi thử"
                className="w-28 min-h-[44px] px-3 rounded-[var(--tora-radius-control)] border border-[var(--tora-border-strong)] bg-[var(--tora-bg-surface)] text-[14px] tora-mono text-[var(--tora-text-primary)] tora-focus"
              />
              <span className="text-[13px] text-[var(--tora-text-secondary)]">
                phút (mặc định 1 phút/câu)
              </span>
            </div>
          ) : null}
        </div>
      ) : null}

      <div className="space-y-2">
        <span className="text-[13px] font-semibold text-[var(--tora-text-primary)]">
          Phạm vi câu hỏi
        </span>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setScope('all')}
            aria-pressed={effectiveScope === 'all'}
            className={`tora-tap tora-focus min-h-[44px] px-3.5 rounded-[var(--tora-radius-pill)] text-[13px] font-semibold border cursor-pointer ${
              effectiveScope === 'all'
                ? 'border-[var(--tora-accent-primary)] bg-[var(--tora-accent-soft-bg)] text-[var(--tora-accent-fg)]'
                : 'border-[var(--tora-border-subtle)] bg-[var(--tora-bg-surface-muted)] text-[var(--tora-text-secondary)]'
            }`}
          >
            Tất cả ({allIds.length})
          </button>

          <button
            type="button"
            disabled={wrongIds.length === 0}
            onClick={() => setScope('wrong')}
            aria-pressed={effectiveScope === 'wrong'}
            className={`tora-tap tora-focus min-h-[44px] px-3.5 rounded-[var(--tora-radius-pill)] text-[13px] font-semibold border cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
              effectiveScope === 'wrong'
                ? 'border-[var(--tora-accent-primary)] bg-[var(--tora-accent-soft-bg)] text-[var(--tora-accent-fg)]'
                : 'border-[var(--tora-border-subtle)] bg-[var(--tora-bg-surface-muted)] text-[var(--tora-text-secondary)]'
            }`}
          >
            Làm lại câu sai ({wrongIds.length})
          </button>

          <button
            type="button"
            disabled={savedIds.length === 0}
            onClick={() => setScope('saved')}
            aria-pressed={effectiveScope === 'saved'}
            className={`tora-tap tora-focus min-h-[44px] px-3.5 rounded-[var(--tora-radius-pill)] text-[13px] font-semibold border cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
              effectiveScope === 'saved'
                ? 'border-[var(--tora-accent-primary)] bg-[var(--tora-accent-soft-bg)] text-[var(--tora-accent-fg)]'
                : 'border-[var(--tora-border-subtle)] bg-[var(--tora-bg-surface-muted)] text-[var(--tora-text-secondary)]'
            }`}
          >
            Làm câu đã lưu ({savedIds.length})
          </button>
        </div>
      </div>

      <button
        type="button"
        onClick={() => setShuffled((prev) => !prev)}
        aria-pressed={shuffled}
        className="tora-tap tora-focus w-full min-h-[52px] px-4 rounded-[var(--tora-radius-control)] border border-[var(--tora-border-subtle)] bg-[var(--tora-bg-surface-muted)] flex items-center justify-between gap-3 cursor-pointer"
      >
        <div className="flex items-center gap-2.5 text-left">
          <Icon name="shuffle" size={18} className="text-[var(--tora-text-secondary)]" />
          <span className="text-[14px] font-semibold text-[var(--tora-text-primary)]">
            Xáo trộn thứ tự câu hỏi
          </span>
        </div>
        <span
          className={`px-2.5 py-1 rounded-[var(--tora-radius-pill)] text-[12px] font-semibold ${
            shuffled
              ? 'bg-[var(--tora-accent-primary)] text-[var(--tora-text-on-accent)]'
              : 'bg-[var(--tora-bg-surface)] text-[var(--tora-text-secondary)] border border-[var(--tora-border-subtle)]'
          }`}
        >
          {shuffled ? 'Bật' : 'Tắt'}
        </span>
      </button>
    </BottomSheet>
  )
}
