import { useEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Button } from './Button.tsx'
import { Icon } from './Icon.tsx'

export interface BottomSheetProps {
  open: boolean
  title: string
  subtitle?: string
  badge?: ReactNode
  onClose: () => void
  footer?: ReactNode
  children: ReactNode
}

export function BottomSheet({
  open,
  title,
  subtitle,
  badge,
  onClose,
  footer,
  children,
}: BottomSheetProps) {
  useEffect(() => {
    if (!open) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, onClose])

  if (!open || typeof document === 'undefined') {
    return null
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[700] flex items-end sm:items-center justify-center bg-[var(--tora-scrim)] backdrop-blur-[2px] sm:p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose()
        }
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="w-full max-w-lg max-h-[88dvh] flex flex-col rounded-t-[var(--tora-radius-bento)] sm:rounded-[var(--tora-radius-bento)] border border-[var(--tora-border-subtle)] bg-[var(--tora-bg-surface)] shadow-2xl overflow-hidden"
      >
        <div className="flex justify-center pt-3 pb-1 sm:hidden shrink-0">
          <div className="w-10 h-1 rounded-full bg-[var(--tora-border-strong)]" />
        </div>

        <header className="px-5 pt-3 pb-4 flex items-start justify-between gap-3 border-b border-[var(--tora-border-subtle)] shrink-0">
          <div className="space-y-1.5 min-w-0">
            {badge ? <div>{badge}</div> : null}
            <h2 className="text-[20px] leading-[28px] font-semibold text-[var(--tora-text-primary)] tracking-[-0.01em]">
              {title}
            </h2>
            {subtitle ? (
              <p className="text-[13px] leading-[18px] text-[var(--tora-text-secondary)]">
                {subtitle}
              </p>
            ) : null}
          </div>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Đóng"
            onClick={onClose}
            className="-mr-1.5 -mt-1"
          >
            <Icon name="close" size={20} />
          </Button>
        </header>

        <div className="px-5 py-4 overflow-y-auto flex-1 space-y-4">
          {children}
        </div>

        {footer ? (
          <div className="px-5 pt-3 pb-4 tora-safe-bottom border-t border-[var(--tora-border-subtle)] bg-[var(--tora-bg-surface)] shrink-0">
            {footer}
          </div>
        ) : null}
      </section>
    </div>,
    document.body,
  )
}
