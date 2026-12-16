import type { ColorPalette } from '../types/index.ts'

export type ThemeMode = 'light' | 'dark'

export const THEME_STORAGE_KEY = 'tora:theme:v1'
export const PALETTE_STORAGE_KEY = 'tora:palette:v1'
export const DEFAULT_COLOR_PALETTE: ColorPalette = 'berry'

export interface StorageLike {
  getItem: (key: string) => string | null
  setItem: (key: string, value: string) => void
}

const THEME_COLOR_BY_PAIR: Record<ColorPalette, Record<ThemeMode, string>> = {
  berry: {
    light: '#FFF8FA',
    dark: '#141113',
  },
  sky: {
    light: '#F5FAFF',
    dark: '#0F141A',
  },
}

export function isThemeMode(value: unknown): value is ThemeMode {
  return value === 'light' || value === 'dark'
}

export function isColorPalette(value: unknown): value is ColorPalette {
  return value === 'berry' || value === 'sky'
}

export function getThemeColorHex(
  theme: ThemeMode,
  palette: ColorPalette = DEFAULT_COLOR_PALETTE,
): string {
  return THEME_COLOR_BY_PAIR[palette][theme]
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

export function readStoredPalette(storage?: StorageLike): ColorPalette {
  try {
    const target =
      storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined)
    if (!target) {
      return DEFAULT_COLOR_PALETTE
    }
    const raw = target.getItem(PALETTE_STORAGE_KEY)
    return isColorPalette(raw) ? raw : DEFAULT_COLOR_PALETTE
  } catch {
    return DEFAULT_COLOR_PALETTE
  }
}

export function saveStoredPalette(
  palette: ColorPalette,
  storage?: StorageLike,
): boolean {
  try {
    const target =
      storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined)
    if (!target) {
      return false
    }
    target.setItem(PALETTE_STORAGE_KEY, palette)
    return true
  } catch {
    return false
  }
}

export function applyThemeToDocument(
  theme: ThemeMode,
  doc?: Document,
  palette: ColorPalette = DEFAULT_COLOR_PALETTE,
): void {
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
  root.setAttribute('data-palette', palette)

  const meta = targetDoc.querySelector('meta[name="theme-color"]')
  if (meta) {
    meta.setAttribute('content', getThemeColorHex(theme, palette))
  }
}
