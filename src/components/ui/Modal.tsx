import { useEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Button } from './Button.tsx'
import { Icon } from './Icon.tsx'

export interface ModalProps {
  open: boolean
  title: string
  subtitle?: string
  maxWidthClass?: string
  onClose: () => void
  footer?: ReactNode
  children: ReactNode
}

export function Modal({
  open,
  title,
  subtitle,
  maxWidthClass = 'max-w-xl',
  onClose,
  footer,
  children,
}: ModalProps) {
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
      className="fixed inset-0 z-[1000] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[var(--tora-scrim)] backdrop-blur-[2px]"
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
        className={`w-full ${maxWidthClass} max-h-[92dvh] flex flex-col rounded-t-[var(--tora-radius-bento)] sm:rounded-[var(--tora-radius-bento)] border border-[var(--tora-border-subtle)] bg-[var(--tora-bg-surface)] shadow-2xl overflow-hidden`}
      >
        <header className="px-5 py-4 flex items-start justify-between gap-3 border-b border-[var(--tora-border-subtle)] shrink-0">
          <div className="space-y-1 min-w-0">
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
