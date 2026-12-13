import { Button } from './Button.tsx'
import { Icon } from './Icon.tsx'

export interface ErrorBannerProps {
  title?: string
  message: string
  onRetry?: () => void
  onDismiss?: () => void
  retryLabel?: string
  className?: string
}

export function ErrorBanner({
  title = 'Đã xảy ra lỗi',
  message,
  onRetry,
  onDismiss,
  retryLabel = 'Thử lại',
  className = '',
}: ErrorBannerProps) {
  return (
    <div
      role="alert"
      className={`rounded-[var(--tora-radius-card)] border border-[var(--tora-status-wrong-border)] bg-[var(--tora-status-wrong-bg)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${className}`}
    >
      <div className="flex items-start gap-3 min-w-0">
        <span className="mt-0.5 text-[var(--tora-status-wrong-fg)]">
          <Icon name="alert" size={20} />
        </span>
        <div className="min-w-0 space-y-0.5">
          <p className="text-[14px] leading-[20px] font-semibold text-[var(--tora-text-primary)]">
            {title}
          </p>
          <p className="text-[13px] leading-[20px] text-[var(--tora-text-secondary)]">
            {message}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {onRetry ? (
          <Button
            variant="secondary"
            size="md"
            leftIcon={<Icon name="refresh" size={16} />}
            onClick={onRetry}
          >
            {retryLabel}
          </Button>
        ) : null}
        {onDismiss ? (
          <Button
            variant="ghost"
            size="icon"
            aria-label="Đóng thông báo lỗi"
            onClick={onDismiss}
          >
            <Icon name="close" size={18} />
          </Button>
        ) : null}
      </div>
    </div>
  )
}
