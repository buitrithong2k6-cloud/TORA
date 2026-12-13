import type { ReactNode } from 'react'

export type BadgeTone = 'neutral' | 'amber' | 'info' | 'correct' | 'wrong' | 'flag'

export interface BadgeProps {
  tone?: BadgeTone
  mono?: boolean
  icon?: ReactNode
  children: ReactNode
  className?: string
}

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral:
    'bg-[var(--tora-bg-surface-muted)] text-[var(--tora-text-secondary)] border border-[var(--tora-border-subtle)]',
  amber:
    'bg-[var(--tora-accent-soft-bg)] text-[var(--tora-accent-fg)] border border-transparent',
  info: 'bg-[var(--tora-accent-info-bg)] text-[var(--tora-accent-info)] border border-transparent',
  correct:
    'bg-[var(--tora-status-correct-bg)] text-[var(--tora-status-correct-fg)] border border-[var(--tora-status-correct-border)]',
  wrong:
    'bg-[var(--tora-status-wrong-bg)] text-[var(--tora-status-wrong-fg)] border border-[var(--tora-status-wrong-border)]',
  flag: 'bg-[var(--tora-status-flag-bg)] text-[var(--tora-status-flag-fg)] border border-[var(--tora-status-flag-border)]',
}

export function Badge({
  tone = 'neutral',
  mono = false,
  icon,
  children,
  className = '',
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-[var(--tora-radius-pill)] px-2.5 py-1 text-[12px] leading-[16px] font-semibold ${mono ? 'tora-mono font-medium' : ''} ${TONE_CLASSES[tone]} ${className}`}
    >
      {icon}
      {children}
    </span>
  )
}
