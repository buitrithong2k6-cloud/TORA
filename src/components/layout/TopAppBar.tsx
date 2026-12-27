import type { ThemeMode } from '../../lib/theme.ts'
import { Button, Icon } from '../ui/index.ts'

export interface TopAppBarProps {
  onGoHome: () => void
  theme: ThemeMode
  onToggleTheme: () => void
  onOpenSettings: () => void
  settingsOpen?: boolean
}

export function TopAppBar({
  onGoHome,
  theme,
  onToggleTheme,
  onOpenSettings,
  settingsOpen = false,
}: TopAppBarProps) {
  const isDark = theme === 'dark'

  return (
    <header className="shrink-0 z-40 w-full bg-[var(--tora-bg-surface)]/95 backdrop-blur-md border-b border-[var(--tora-border-subtle)]">
      <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
        <button
          type="button"
          data-tour="home-logo"
          onClick={onGoHome}
          aria-label="Về trang chủ Thư viện"
          className="tora-tap tora-focus flex items-center gap-2.5 min-h-[44px] pr-2 rounded-[var(--tora-radius-control)] cursor-pointer"
        >
          <span className="w-10 h-10 rounded-[var(--tora-radius-control)] bg-[var(--tora-accent-primary)] text-[var(--tora-text-on-accent)] flex items-center justify-center shadow-xs">
            <Icon name="medical" size={20} />
          </span>
          <span className="text-[20px] leading-[28px] font-bold tracking-[-0.02em] text-[var(--tora-text-primary)]">
            TORA
          </span>
        </button>

        <div className="flex items-center gap-1.5">
          <div data-tour="theme-toggle">
            <Button
              variant="ghost"
              size="icon"
              onClick={onToggleTheme}
              aria-label={
                isDark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'
              }
              title={isDark ? 'Chế độ sáng' : 'Chế độ tối'}
            >
              <Icon name={isDark ? 'sun' : 'moon'} size={20} />
            </Button>
          </div>

          <div data-tour="settings-btn">
            <Button
              variant={settingsOpen ? 'secondary' : 'ghost'}
              size="icon"
              onClick={onOpenSettings}
              aria-label="Mở cài đặt"
              aria-expanded={settingsOpen}
              title="Cài đặt"
            >
              <Icon name="settings" size={20} />
            </Button>
          </div>
        </div>
      </div>
    </header>
  )
}
