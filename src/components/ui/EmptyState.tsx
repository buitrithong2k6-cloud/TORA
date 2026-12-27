import type { ReactNode } from 'react'
import { Card } from './Card.tsx'
import { Icon, type IconName } from './Icon.tsx'

export interface EmptyStateProps {
  icon?: IconName
  title: string
  description?: string
  actions?: ReactNode
  className?: string
}

export function EmptyState({
  icon = 'upload',
  title,
  description,
  actions,
  className = '',
}: EmptyStateProps) {
  return (
    <Card
      radius="bento"
      className={`text-center flex flex-col items-center gap-4 py-8 px-5 ${className}`}
    >
      <div className="w-12 h-12 rounded-[var(--tora-radius-control)] bg-[var(--tora-accent-soft-bg)] text-[var(--tora-accent-fg)] flex items-center justify-center">
        <Icon name={icon} size={24} />
      </div>
      <div className="space-y-1.5 max-w-sm">
        <h3 className="text-[18px] leading-[26px] font-semibold text-[var(--tora-text-primary)]">
          {title}
        </h3>
        {description ? (
          <p className="text-[14px] leading-[22px] text-[var(--tora-text-secondary)]">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5 w-full max-w-md pt-1">
          {actions}
        </div>
      ) : null}
    </Card>
  )
}
