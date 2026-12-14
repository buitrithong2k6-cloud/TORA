import { Button, Icon } from '../ui/index.ts'

export interface PwaUpdateBannerProps {
  open: boolean
  onUpdateNow: () => void
  onDismiss: () => void
}

export function PwaUpdateBanner({
  open,
  onUpdateNow,
  onDismiss,
}: PwaUpdateBannerProps) {
  if (!open) return null

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 md:bottom-5 inset-x-4 sm:left-auto sm:right-5 sm:w-[380px] z-[600] rounded-[var(--tora-radius-card)] border border-[var(--tora-border-strong)] bg-[var(--tora-bg-surface)] p-3.5 shadow-[var(--tora-shadow-card)] flex flex-col gap-3"
    >
      <div className="flex items-start gap-2.5">
        <span className="w-9 h-9 rounded-[var(--tora-radius-control)] bg-[var(--tora-accent-soft-bg)] text-[var(--tora-accent-fg)] flex items-center justify-center shrink-0">
          <Icon name="sparkle" size={18} />
        </span>
        <div className="min-w-0 flex-1 space-y-0.5">
          <p className="text-[14px] font-semibold text-[var(--tora-text-primary)]">
            Đã có phiên bản TORA mới
          </p>
          <p className="text-[12px] leading-[17px] text-[var(--tora-text-secondary)]">
            Tải lại để cập nhật giao diện và tính năng mới nhất.
          </p>
        </div>
      </div>

      <div className="flex items-center justify-end gap-2">
        <Button variant="ghost" size="md" onClick={onDismiss}>
          Để sau
        </Button>
        <Button
          variant="primary"
          size="md"
          leftIcon={<Icon name="refresh" size={16} />}
          onClick={onUpdateNow}
        >
          Cập nhật ngay
        </Button>
      </div>
    </div>
  )
}
