import type { HTMLAttributes, ReactNode } from 'react'

export type CardTone = 'surface' | 'muted'
export type CardRadius = 'card' | 'bento'

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  tone?: CardTone
  radius?: CardRadius
  padded?: boolean
  children: ReactNode
}

const TONE_CLASSES: Record<CardTone, string> = {
  surface:
    'bg-[var(--tora-bg-surface)] border border-[var(--tora-border-subtle)] shadow-[var(--tora-shadow-card)]',
  muted:
    'bg-[var(--tora-bg-surface-muted)] border border-[var(--tora-border-subtle)]',
}

const RADIUS_CLASSES: Record<CardRadius, string> = {
  card: 'rounded-[var(--tora-radius-card)]',
  bento: 'rounded-[var(--tora-radius-bento)]',
}

export function Card({
  tone = 'surface',
  radius = 'card',
  padded = true,
  className = '',
  children,
  ...rest
}: CardProps) {
  return (
    <div
      className={`${TONE_CLASSES[tone]} ${RADIUS_CLASSES[radius]} ${padded ? 'p-4 sm:p-5' : ''} ${className}`}
      {...rest}
    >
      {children}
    </div>
  )
}
