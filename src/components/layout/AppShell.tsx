import type { ReactNode } from 'react'
import type { ThemeMode } from '../../lib/theme.ts'
import { TopAppBar } from './TopAppBar.tsx'

export interface AppShellProps {
  onGoHome: () => void
  theme: ThemeMode
  onToggleTheme: () => void
  onOpenSettings: () => void
  settingsOpen?: boolean
  maxWidthClass?: string
  children: ReactNode
}

export function AppShell({
  onGoHome,
  theme,
  onToggleTheme,
  onOpenSettings,
  settingsOpen = false,
  maxWidthClass = 'max-w-5xl',
  children,
}: AppShellProps) {
  return (
    <div className="h-[100dvh] w-full flex flex-col overflow-hidden bg-[var(--tora-bg-canvas)] text-[var(--tora-text-primary)]">
      <TopAppBar
        onGoHome={onGoHome}
        theme={theme}
        onToggleTheme={onToggleTheme}
        onOpenSettings={onOpenSettings}
        settingsOpen={settingsOpen}
      />

      <main className="flex-1 overflow-y-auto overscroll-y-contain tora-safe-bottom">
        <div className={`${maxWidthClass} mx-auto w-full px-4 py-5 sm:px-6 sm:py-6 space-y-5`}>
          {children}
        </div>
      </main>
    </div>
  )
}
