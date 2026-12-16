import type { ReactNode } from 'react'
import type { ThemeMode } from '../../lib/theme.ts'
import type { ColorPalette } from '../../types/index.ts'
import { BottomNavBar } from './BottomNavBar.tsx'
import type { AppTab } from './navigation.ts'
import { TopAppBar } from './TopAppBar.tsx'

export interface AppShellProps {
  activeTab: AppTab
  onTabChange: (tab: AppTab) => void
  theme: ThemeMode
  palette: ColorPalette
  onToggleTheme: () => void
  onTogglePalette: () => void
  onImportClick?: () => void
  maxWidthClass?: string
  children: ReactNode
}

export function AppShell({
  activeTab,
  onTabChange,
  theme,
  palette,
  onToggleTheme,
  onTogglePalette,
  onImportClick,
  maxWidthClass = 'max-w-5xl',
  children,
}: AppShellProps) {
  return (
    <div className="h-[100dvh] w-full flex flex-col overflow-hidden bg-[var(--tora-bg-canvas)] text-[var(--tora-text-primary)]">
      <TopAppBar
        activeTab={activeTab}
        onTabChange={onTabChange}
        theme={theme}
        palette={palette}
        onToggleTheme={onToggleTheme}
        onTogglePalette={onTogglePalette}
        onImportClick={onImportClick}
      />

      <main className="flex-1 overflow-y-auto overscroll-y-contain">
        <div className={`${maxWidthClass} mx-auto w-full px-4 py-5 sm:px-6 sm:py-6 space-y-5`}>
          {children}
        </div>
      </main>

      <BottomNavBar activeTab={activeTab} onTabChange={onTabChange} />
    </div>
  )
}
