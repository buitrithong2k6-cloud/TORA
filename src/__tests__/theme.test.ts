import { describe, expect, it } from 'vitest'
import {
  isThemeMode,
  readStoredTheme,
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

describe('theme storage helpers', () => {
  it('validates ThemeMode values strictly', () => {
    expect(isThemeMode('light')).toBe(true)
    expect(isThemeMode('dark')).toBe(true)
    expect(isThemeMode('espresso')).toBe(false)
    expect(isThemeMode(null)).toBe(false)
  })

  it('defaults to light when storage is empty or contains invalid data', () => {
    expect(readStoredTheme(createMemoryStorage())).toBe('light')
    expect(
      readStoredTheme(createMemoryStorage({ [THEME_STORAGE_KEY]: 'invalid' })),
    ).toBe('light')
  })

  it('persists and reads dark/light mode safely', () => {
    const storage = createMemoryStorage()
    expect(saveStoredTheme('dark', storage)).toBe(true)
    expect(readStoredTheme(storage)).toBe('dark')
    expect(saveStoredTheme('light', storage)).toBe(true)
    expect(readStoredTheme(storage)).toBe('light')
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
  })
})
