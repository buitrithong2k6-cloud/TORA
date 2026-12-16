import { describe, expect, it } from 'vitest'
import { normalizeUserSettings } from '../lib/settings.ts'
import {
  DEFAULT_COLOR_PALETTE,
  getThemeColorHex,
  isColorPalette,
  isThemeMode,
  PALETTE_STORAGE_KEY,
  readStoredPalette,
  readStoredTheme,
  saveStoredPalette,
  saveStoredTheme,
  THEME_STORAGE_KEY,
  type StorageLike,
} from '../lib/theme.ts'

function createMemoryStorage(initial: Record<string, string> = {}): StorageLike {
  const store = new Map<string, string>(Object.entries(initial))
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value)
    },
  }
}

describe('theme & palette storage helpers', () => {
  it('validates ThemeMode and ColorPalette values strictly', () => {
    expect(isThemeMode('light')).toBe(true)
    expect(isThemeMode('dark')).toBe(true)
    expect(isThemeMode('espresso')).toBe(false)
    expect(isThemeMode(null)).toBe(false)

    expect(isColorPalette('berry')).toBe(true)
    expect(isColorPalette('sky')).toBe(true)
    expect(isColorPalette('amber')).toBe(false)
    expect(isColorPalette(undefined)).toBe(false)
  })

  it('defaults to light + berry when storage is empty or contains invalid data', () => {
    expect(readStoredTheme(createMemoryStorage())).toBe('light')
    expect(
      readStoredTheme(createMemoryStorage({ [THEME_STORAGE_KEY]: 'invalid' })),
    ).toBe('light')

    expect(readStoredPalette(createMemoryStorage())).toBe(DEFAULT_COLOR_PALETTE)
    expect(
      readStoredPalette(createMemoryStorage({ [PALETTE_STORAGE_KEY]: 'amber' })),
    ).toBe('berry')
  })

  it('persists and reads dark/light mode and berry/sky palettes safely', () => {
    const storage = createMemoryStorage()
    expect(saveStoredTheme('dark', storage)).toBe(true)
    expect(readStoredTheme(storage)).toBe('dark')
    expect(saveStoredTheme('light', storage)).toBe(true)
    expect(readStoredTheme(storage)).toBe('light')

    expect(saveStoredPalette('sky', storage)).toBe(true)
    expect(readStoredPalette(storage)).toBe('sky')
    expect(saveStoredPalette('berry', storage)).toBe(true)
    expect(readStoredPalette(storage)).toBe('berry')
  })

  it('returns accurate theme-color hex for all 4 palette/theme combinations', () => {
    expect(getThemeColorHex('light', 'berry')).toBe('#FFF8FA')
    expect(getThemeColorHex('dark', 'berry')).toBe('#141113')
    expect(getThemeColorHex('light', 'sky')).toBe('#F5FAFF')
    expect(getThemeColorHex('dark', 'sky')).toBe('#0F141A')
  })

  it('falls back to berry palette when normalizing legacy UserSettings without palette', () => {
    const legacy = normalizeUserSettings({
      schemaVersion: 1,
      theme: 'dark',
      passThreshold: 85,
      weakSectionThreshold: 65,
    })
    expect(legacy.theme).toBe('dark')
    expect(legacy.palette).toBe('berry')
    expect(legacy.passThreshold).toBe(85)
  })

  it('handles storage errors gracefully without throwing (Safari Private Mode)', () => {
    const throwingStorage: StorageLike = {
      getItem: () => {
        throw new Error('SecurityError')
      },
      setItem: () => {
        throw new Error('QuotaExceededError')
      },
    }

    expect(readStoredTheme(throwingStorage)).toBe('light')
    expect(saveStoredTheme('dark', throwingStorage)).toBe(false)
    expect(readStoredPalette(throwingStorage)).toBe('berry')
    expect(saveStoredPalette('sky', throwingStorage)).toBe(false)
  })
})
