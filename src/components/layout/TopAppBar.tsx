import type { ThemeMode } from '../../lib/theme.ts'
import type { ColorPalette } from '../../types/index.ts'
import { Button, Icon } from '../ui/index.ts'
import { NAV_ITEMS, type AppTab } from './navigation.ts'

export interface TopAppBarProps {
  activeTab: AppTab
  onTabChange: (tab: AppTab) => void
  theme: ThemeMode
  palette: ColorPalette
  onToggleTheme: () => void
  onTogglePalette: () => void
  onImportClick?: () => void
}

export function TopAppBar({
  activeTab,
  onTabChange,
  theme,
  palette,
  onToggleTheme,
  onTogglePalette,
  onImportClick,
}: TopAppBarProps) {
  const isDark = theme === 'dark'
  const isBerry = palette === 'berry'

  return (
    <header className="shrink-0 z-40 w-full bg-[var(--tora-bg-surface)]/95 backdrop-blur-md border-b border-[var(--tora-border-subtle)]">
      <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => onTabChange('library')}
          className="tora-tap tora-focus flex items-center gap-2.5 min-h-[44px] pr-2 rounded-[var(--tora-radius-control)] cursor-pointer"
        >
          <span className="w-10 h-10 rounded-[var(--tora-radius-control)] bg-[var(--tora-accent-primary)] text-[var(--tora-text-on-accent)] flex items-center justify-center shadow-xs">
            <Icon name="medical" size={20} />
          </span>
          <span className="text-[20px] leading-[28px] font-bold tracking-[-0.02em] text-[var(--tora-text-primary)]">
            TORA
          </span>
        </button>

        <nav
          aria-label="Điều hướng chính"
          className="hidden md:flex items-center gap-1 rounded-[var(--tora-radius-control)] bg-[var(--tora-bg-surface-muted)] p-1 border border-[var(--tora-border-subtle)]"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = item.id === activeTab
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onTabChange(item.id)}
                className={`tora-tap tora-focus min-h-[44px] px-4 rounded-[10px] flex items-center gap-2 text-[14px] font-semibold cursor-pointer ${
                  isActive
                    ? 'bg-[var(--tora-accent-primary)] text-[var(--tora-text-on-accent)] shadow-xs'
                    : 'text-[var(--tora-text-secondary)] hover:text-[var(--tora-text-primary)] hover:bg-[var(--tora-bg-surface)]/70'
                }`}
              >
                <Icon name={item.icon} size={18} />
                <span>{item.label}</span>
              </button>
            )
          })}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={onTogglePalette}
            aria-label={
              isBerry
                ? 'Đổi bảng màu sang Sky Cerulean'
                : 'Đổi bảng màu sang Magenta Berry'
            }
            title={
              isBerry
                ? 'Bảng màu: Magenta Berry (bấm để đổi Sky Cerulean)'
                : 'Bảng màu: Sky Cerulean (bấm để đổi Magenta Berry)'
            }
          >
            <Icon name="palette" size={20} className="text-[var(--tora-accent-fg)]" />
          </Button>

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

          {onImportClick ? (
            <Button
              variant="primary"
              size="md"
              leftIcon={<Icon name="plus" size={18} />}
              onClick={onImportClick}
            >
              <span>Nạp JSON</span>
            </Button>
          ) : null}
        </div>
      </div>
    </header>
  )
}
