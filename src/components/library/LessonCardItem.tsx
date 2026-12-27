import type { Attempt, Lesson } from '../../types/index.ts'
import { ActionMenu, Badge, Button, Card, Icon } from '../ui/index.ts'

export interface LessonCardItemProps {
  lesson: Lesson
  draftAttempt?: Attempt
  onStart: (lesson: Lesson) => void
  onEdit: (lesson: Lesson) => void
  onDelete: (lesson: Lesson) => void
}

export function LessonCardItem({
  lesson,
  draftAttempt,
  onStart,
  onEdit,
  onDelete,
}: LessonCardItemProps) {
  const answeredCount = draftAttempt
    ? Object.keys(draftAttempt.answers).length
    : 0
  const totalInDraft = draftAttempt
    ? draftAttempt.questionIds.length
    : lesson.questions.length

  return (
    <Card
      tone="surface"
      radius="card"
      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3"
    >
      <div className="min-w-0 space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <h4 className="text-[16px] leading-[22px] font-semibold text-[var(--tora-text-primary)] truncate">
            {lesson.title}
          </h4>
          <Badge tone="neutral" mono>
            {lesson.questions.length} câu
          </Badge>
          {draftAttempt ? (
            <Badge tone="amber" mono>
              Đang làm dở {answeredCount}/{totalInDraft}
            </Badge>
          ) : null}
        </div>
        {lesson.description ? (
          <p className="text-[13px] leading-[19px] text-[var(--tora-text-secondary)] line-clamp-2">
            {lesson.description}
          </p>
        ) : null}
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <div data-tour="lesson-start">
          <Button
            variant="primary"
            size="md"
            leftIcon={<Icon name="play" size={16} />}
            onClick={() => onStart(lesson)}
          >
            Ôn tập
          </Button>
        </div>
        <ActionMenu
          ariaLabel={`Thao tác bài ${lesson.title}`}
          items={[
            {
              id: 'edit',
              label: 'Sửa bài tập',
              icon: 'edit',
              onSelect: () => onEdit(lesson),
            },
            {
              id: 'delete',
              label: 'Xóa bài tập',
              icon: 'trash',
              destructive: true,
              onSelect: () => onDelete(lesson),
            },
          ]}
        />
      </div>
    </Card>
  )
}
