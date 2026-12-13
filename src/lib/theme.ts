export type ThemeMode = 'light' | 'dark'

export const THEME_STORAGE_KEY = 'tora:theme:v1'

export interface StorageLike {
  getItem: (key: string) => string | null
  setItem: (key: string, value: string) => void
}

const LIGHT_THEME_COLOR = '#FAF8F5'
const DARK_THEME_COLOR = '#141311'

export function isThemeMode(value: unknown): value is ThemeMode {
  return value === 'light' || value === 'dark'
}

export function readStoredTheme(storage?: StorageLike): ThemeMode {
  try {
    const target =
      storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined)
    if (!target) {
      return 'light'
    }
    const raw = target.getItem(THEME_STORAGE_KEY)
    return isThemeMode(raw) ? raw : 'light'
  } catch {
    return 'light'
  }
}

export function saveStoredTheme(theme: ThemeMode, storage?: StorageLike): boolean {
  try {
    const target =
      storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined)
    if (!target) {
      return false
    }
    target.setItem(THEME_STORAGE_KEY, theme)
    return true
  } catch {
    return false
  }
}

export function applyThemeToDocument(theme: ThemeMode, doc?: Document): void {
  const targetDoc = doc ?? (typeof document !== 'undefined' ? document : undefined)
  if (!targetDoc) {
    return
  }

  const root = targetDoc.documentElement
  if (theme === 'dark') {
    root.classList.add('dark')
  } else {
    root.classList.remove('dark')
  }

  const meta = targetDoc.querySelector('meta[name="theme-color"]')
  if (meta) {
    meta.setAttribute(
      'content',
      theme === 'dark' ? DARK_THEME_COLOR : LIGHT_THEME_COLOR,
    )
  }
}
