import type { UserSettings } from '../types/index.ts'
import { isThemeMode, saveStoredTheme, type StorageLike } from './theme.ts'

export const SETTINGS_STORAGE_KEY = 'tora:settings:v1'

export const DEFAULT_USER_SETTINGS: UserSettings = {
  schemaVersion: 1,
  theme: 'light',
  geminiApiKey: '',
  passThreshold: 80,
  weakSectionThreshold: 70,
}

function clampThreshold(value: unknown, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fallback
  }
  return Math.min(100, Math.max(1, Math.round(value)))
}

export function normalizeUserSettings(raw: unknown): UserSettings {
  if (typeof raw !== 'object' || raw === null) {
    return { ...DEFAULT_USER_SETTINGS }
  }
  const obj = raw as Record<string, unknown>
  return {
    schemaVersion: 1,
    theme: isThemeMode(obj.theme) ? obj.theme : DEFAULT_USER_SETTINGS.theme,
    geminiApiKey: typeof obj.geminiApiKey === 'string' ? obj.geminiApiKey.trim() : '',
    passThreshold: clampThreshold(obj.passThreshold, DEFAULT_USER_SETTINGS.passThreshold),
    weakSectionThreshold: clampThreshold(
      obj.weakSectionThreshold,
      DEFAULT_USER_SETTINGS.weakSectionThreshold,
    ),
  }
}

export function readUserSettings(storage?: StorageLike): UserSettings {
  try {
    const target =
      storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined)
    if (!target) {
      return { ...DEFAULT_USER_SETTINGS }
    }
    const raw = target.getItem(SETTINGS_STORAGE_KEY)
    if (!raw) {
      return { ...DEFAULT_USER_SETTINGS }
    }
    const parsed: unknown = JSON.parse(raw)
    return normalizeUserSettings(parsed)
  } catch {
    return { ...DEFAULT_USER_SETTINGS }
  }
}

export function saveUserSettings(
  settings: UserSettings,
  storage?: StorageLike,
): boolean {
  const normalized = normalizeUserSettings(settings)
  try {
    const target =
      storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined)
    if (!target) {
      return false
    }
    target.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(normalized))
    saveStoredTheme(normalized.theme, target)
    return true
  } catch {
    return false
  }
}
