import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { Button } from './Button.tsx'
import { Icon } from './Icon.tsx'

export interface ConfirmModalProps {
  open: boolean
  title: string
  description: string
  safetyNote?: string
  confirmLabel?: string
  cancelLabel?: string
  destructive?: boolean
  onConfirm: () => void
  onCancel: () => void
}

export function ConfirmModal({
  open,
  title,
  description,
  safetyNote,
  confirmLabel = 'Xác nhận xóa',
  cancelLabel = 'Hủy',
  destructive = true,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  useEffect(() => {
    if (!open) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onCancel()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, onCancel])

  if (!open || typeof document === 'undefined') {
    return null
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-[var(--tora-scrim)] backdrop-blur-[2px]"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onCancel()
        }
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="tora-confirm-title"
        aria-describedby="tora-confirm-desc"
        className="w-full max-w-md rounded-[var(--tora-radius-bento)] border border-[var(--tora-border-subtle)] bg-[var(--tora-bg-surface)] p-5 sm:p-6 shadow-xl space-y-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-[var(--tora-radius-control)] flex items-center justify-center shrink-0 ${
                destructive
                  ? 'bg-[var(--tora-status-wrong-bg)] text-[var(--tora-status-wrong-fg)]'
                  : 'bg-[var(--tora-accent-soft-bg)] text-[var(--tora-accent-fg)]'
              }`}
            >
              <Icon name={destructive ? 'trash' : 'alert'} size={20} />
            </div>
            <h2
              id="tora-confirm-title"
              className="text-[18px] leading-[24px] font-semibold text-[var(--tora-text-primary)]"
            >
              {title}
            </h2>
          </div>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Đóng hộp thoại"
            onClick={onCancel}
            className="-mt-1 -mr-1"
          >
            <Icon name="close" size={18} />
          </Button>
        </div>

        <p
          id="tora-confirm-desc"
          className="text-[14px] leading-[22px] text-[var(--tora-text-secondary)]"
        >
          {description}
        </p>

        {safetyNote ? (
          <div className="rounded-[var(--tora-radius-control)] bg-[var(--tora-bg-surface-muted)] border border-[var(--tora-border-subtle)] px-3.5 py-2.5 text-[13px] leading-[20px] text-[var(--tora-text-primary)]">
            {safetyNote}
          </div>
        ) : null}

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <Button variant="secondary" onClick={onCancel}>
            {cancelLabel}
          </Button>
          <Button
            variant={destructive ? 'danger' : 'primary'}
            onClick={onConfirm}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
