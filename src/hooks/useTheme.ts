import { useCallback, useEffect, useState } from 'react'
import {
  applyThemeToDocument,
  readStoredTheme,
  saveStoredTheme,
  type ThemeMode,
} from '../lib/theme.ts'

export interface UseThemeResult {
  theme: ThemeMode
  isDark: boolean
  setTheme: (next: ThemeMode) => void
  toggleTheme: () => void
  storageWarning: boolean
}

export function useTheme(): UseThemeResult {
  const [theme, setThemeState] = useState<ThemeMode>(() => readStoredTheme())
  const [storageWarning, setStorageWarning] = useState<boolean>(false)

  useEffect(() => {
    applyThemeToDocument(theme)
  }, [theme])

  const setTheme = useCallback((next: ThemeMode) => {
    setThemeState(next)
    applyThemeToDocument(next)
    const persisted = saveStoredTheme(next)
    setStorageWarning(!persisted)
  }, [])

  const toggleTheme = useCallback(() => {
    setThemeState((current) => {
      const next: ThemeMode = current === 'dark' ? 'light' : 'dark'
      applyThemeToDocument(next)
      const persisted = saveStoredTheme(next)
      setStorageWarning(!persisted)
      return next
    })
  }, [])

  return {
    theme,
    isDark: theme === 'dark',
    setTheme,
    toggleTheme,
    storageWarning,
  }
}
