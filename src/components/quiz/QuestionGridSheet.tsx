import type { Attempt } from '../../types/index.ts'
import { BottomSheet } from '../ui/index.ts'

export interface QuestionGridSheetProps {
  open: boolean
  attempt: Attempt
  currentIndex: number
  savedQuestionIds: ReadonlySet<string>
  onSelectIndex: (index: number) => void
  onClose: () => void
}

export function QuestionNumberGrid({
  attempt,
  currentIndex,
  savedQuestionIds,
  onSelectIndex,
}: Omit<QuestionGridSheetProps, 'open' | 'onClose'>) {
  const revealResult = attempt.mode === 'practice' || attempt.status === 'completed'

  return (
    <div className="grid grid-cols-5 sm:grid-cols-8 gap-2" role="list" aria-label="Danh sách ký hiệu số câu">
      {attempt.questionIds.map((qId, index) => {
        const answer = attempt.answers[qId]
        const isCurrent = index === currentIndex
        const isSaved = savedQuestionIds.has(qId)

        let toneClass =
          'border-[var(--tora-border-subtle)] bg-[var(--tora-bg-surface-muted)] text-[var(--tora-text-secondary)]'

        if (answer) {
          if (!revealResult) {
            toneClass =
              'border-[var(--tora-accent-primary)] bg-[var(--tora-accent-soft-bg)] text-[var(--tora-accent-fg)]'
          } else if (answer.isCorrect) {
            toneClass =
              'border-[var(--tora-status-correct-border)] bg-[var(--tora-status-correct-bg)] text-[var(--tora-status-correct-fg)]'
          } else {
            toneClass =
              'border-[var(--tora-status-wrong-border)] bg-[var(--tora-status-wrong-bg)] text-[var(--tora-status-wrong-fg)]'
          }
        }

        return (
          <button
            key={qId}
            type="button"
            onClick={() => onSelectIndex(index)}
            aria-label={`Câu ${index + 1}${isSaved ? ', đã lưu' : ''}`}
            aria-current={isCurrent ? 'step' : undefined}
            className={`tora-tap tora-focus relative min-h-[44px] min-w-[44px] rounded-[var(--tora-radius-control)] border text-[14px] font-semibold tora-mono flex items-center justify-center cursor-pointer ${toneClass} ${
              isCurrent ? 'ring-2 ring-[var(--tora-accent-primary)] ring-offset-1 ring-offset-[var(--tora-bg-surface)]' : ''
            }`}
          >
            <span>{index + 1}</span>
            {isSaved ? (
              <span
                aria-hidden="true"
                className="absolute top-1 right-1 w-2 h-2 rounded-full bg-[var(--tora-status-flag-fg)]"
              />
            ) : null}
          </button>
        )
      })}
    </div>
  )
}

export function QuestionGridSheet({
  open,
  attempt,
  currentIndex,
  savedQuestionIds,
  onSelectIndex,
  onClose,
}: QuestionGridSheetProps) {
  return (
    <BottomSheet
      open={open}
      title="Danh sách ký hiệu câu hỏi"
      subtitle="Bấm số câu để chuyển nhanh · Chấm màu vàng là câu đã lưu"
      onClose={onClose}
    >
      <QuestionNumberGrid
        attempt={attempt}
        currentIndex={currentIndex}
        savedQuestionIds={savedQuestionIds}
        onSelectIndex={(idx) => {
          onSelectIndex(idx)
          onClose()
        }}
      />
    </BottomSheet>
  )
}
