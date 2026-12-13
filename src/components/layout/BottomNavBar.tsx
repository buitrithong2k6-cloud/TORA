import { Icon } from '../ui/index.ts'
import { NAV_ITEMS, type AppTab } from './navigation.ts'

export interface BottomNavBarProps {
  activeTab: AppTab
  onTabChange: (tab: AppTab) => void
}

export function BottomNavBar({ activeTab, onTabChange }: BottomNavBarProps) {
  return (
    <nav
      aria-label="Điều hướng di động"
      className="md:hidden shrink-0 z-50 w-full bg-[var(--tora-bg-surface)]/95 backdrop-blur-md border-t border-[var(--tora-border-subtle)] px-4 pt-2 tora-safe-bottom"
    >
      <div className="max-w-md mx-auto grid grid-cols-3 gap-2">
        {NAV_ITEMS.map((item) => {
          const isActive = item.id === activeTab
          return (
            <button
              key={item.id}
              type="button"
              aria-current={isActive ? 'page' : undefined}
              onClick={() => onTabChange(item.id)}
              className={`tora-tap tora-focus min-h-[48px] min-w-[44px] px-3 py-1.5 rounded-[var(--tora-radius-control)] flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                isActive
                  ? 'bg-[var(--tora-accent-primary)] text-[var(--tora-text-on-accent)] shadow-xs'
                  : 'text-[var(--tora-text-secondary)] hover:bg-[var(--tora-bg-surface-muted)] hover:text-[var(--tora-text-primary)]'
              }`}
            >
              <Icon name={item.icon} size={20} />
              <span className="text-[12px] leading-[16px] font-semibold">
                {item.label}
              </span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}
