import { sanitizeHttpUrl } from '../../lib/lessonParser.ts'
import type {
  Question,
  QuestionLevel,
  QuestionSourceType,
} from '../../types/index.ts'
import { Badge, Icon } from '../ui/index.ts'

export interface QuestionFeedbackMetaProps {
  question: Question
}

const LEVEL_LABELS: Record<QuestionLevel, string> = {
  nho: 'Nhớ',
  hieu: 'Thông hiểu',
  'van-dung': 'Vận dụng',
  'van-dung-cao': 'Vận dụng cao',
}

const SOURCE_TYPE_META: Record<
  QuestionSourceType,
  { label: string; tone: 'info' | 'neutral' | 'amber' | 'flag' }
> = {
  'giao-trinh': { label: 'Giáo trình', tone: 'info' },
  slide: { label: 'Slide', tone: 'neutral' },
  minmin: { label: 'MinMin', tone: 'amber' },
  ngoai: { label: 'Nguồn ngoài uy tín', tone: 'flag' },
}

export function QuestionFeedbackBadges({ question }: QuestionFeedbackMetaProps) {
  if (!question.origin && !question.level && !question.trapNote) {
    return null
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {question.origin === 'minmin' ? (
        <Badge tone="amber">MinMin</Badge>
      ) : question.origin === 'generated' ? (
        <Badge tone="neutral">
          {question.basedOn
            ? `Phát triển từ ${question.basedOn}`
            : 'Phát triển thêm'}
        </Badge>
      ) : null}

      {question.level ? (
        <Badge tone="neutral">{LEVEL_LABELS[question.level]}</Badge>
      ) : null}

      {question.trapNote ? (
        <Badge tone="flag" icon={<Icon name="alert" size={12} />}>
          Dễ nhầm
        </Badge>
      ) : null}
    </div>
  )
}

export function QuestionTrapAndSourceBlock({
  question,
}: QuestionFeedbackMetaProps) {
  const safeUrl = sanitizeHttpUrl(question.source?.url)
  const sourceMeta = question.source
    ? SOURCE_TYPE_META[question.source.type]
    : null

  if (!question.trapNote && !question.source) {
    return null
  }

  return (
    <div className="space-y-2.5 pt-2 border-t border-[var(--tora-border-subtle)]">
      {question.trapNote ? (
        <div className="rounded-[var(--tora-radius-control)] border border-[var(--tora-status-flag-border)] bg-[var(--tora-status-flag-bg)] px-3 py-2.5 space-y-1">
          <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[var(--tora-status-flag-fg)]">
            <Icon name="alert" size={14} />
            <span>Lưu ý dễ nhầm / Biến thể câu hỏi</span>
          </div>
          <p className="text-[13px] leading-[1.55] text-[var(--tora-text-primary)]">
            {question.trapNote}
          </p>
        </div>
      ) : null}

      {question.source && sourceMeta ? (
        <div className="rounded-[var(--tora-radius-control)] border border-[var(--tora-border-subtle)] bg-[var(--tora-bg-surface)] px-3 py-2.5 space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={sourceMeta.tone}>{sourceMeta.label}</Badge>
              <span className="text-[13px] font-medium text-[var(--tora-text-primary)]">
                {question.source.citation}
              </span>
            </div>

            {safeUrl ? (
              <a
                href={safeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="tora-focus inline-flex items-center gap-1 text-[12px] font-semibold text-[var(--tora-accent-fg)] hover:underline"
              >
                <span>Mở nguồn</span>
                <Icon name="external-link" size={13} />
              </a>
            ) : null}
          </div>

          {question.source.quote ? (
            <blockquote className="pl-2.5 border-l-2 border-[var(--tora-accent-primary)] text-[12.5px] leading-[1.5] text-[var(--tora-text-secondary)] italic">
              “{question.source.quote}”
            </blockquote>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
