import type {
  Attempt,
  Folder,
  Lesson,
  QuestionNote,
  SavedQuestion,
  ToraBackupPayload,
  ToraDatabaseSnapshot,
  UserSettings,
} from '../types/index.ts'
import { normalizeUserSettings } from './settings.ts'

export function createBackupPayload(
  snapshot: ToraDatabaseSnapshot,
  settings: UserSettings,
  now = Date.now(),
): ToraBackupPayload {
  return {
    schemaVersion: 1,
    exportedAt: now,
    data: snapshot,
    settings: {
      schemaVersion: 1,
      theme: settings.theme,
      palette: settings.palette,
      passThreshold: settings.passThreshold,
      weakSectionThreshold: settings.weakSectionThreshold,
      // Không xuất geminiApiKey ra file backup để bảo mật key cá nhân
    },
  }
}

export type BackupParseResult =
  | { ok: true; snapshot: ToraDatabaseSnapshot; settings?: Partial<UserSettings> }
  | { ok: false; error: string }

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function parseBackupPayload(rawJson: string): BackupParseResult {
  const trimmed = rawJson.trim()
  if (!trimmed) {
    return { ok: false, error: 'Tệp sao lưu đang trống.' }
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(trimmed)
  } catch (error) {
    const detail = error instanceof Error ? error.message : 'Cú pháp JSON không hợp lệ'
    return { ok: false, error: `Không đọc được JSON sao lưu: ${detail}` }
  }

  if (!isRecord(parsed)) {
    return { ok: false, error: 'Cấu trúc tệp sao lưu không hợp lệ.' }
  }

  if (
    parsed.schemaVersion !== undefined &&
    parsed.schemaVersion !== 1 &&
    parsed.schemaVersion !== '1'
  ) {
    return {
      ok: false,
      error: `Phiên bản sao lưu (${String(parsed.schemaVersion)}) không được hỗ trợ.`,
    }
  }

  const dataSource = isRecord(parsed.data) ? parsed.data : parsed

  const folders = Array.isArray(dataSource.folders)
    ? (dataSource.folders as Folder[])
    : []
  const lessons = Array.isArray(dataSource.lessons)
    ? (dataSource.lessons as Lesson[])
    : []
  const attempts = Array.isArray(dataSource.attempts)
    ? (dataSource.attempts as Attempt[])
    : []
  const savedQuestions = Array.isArray(dataSource.savedQuestions)
    ? (dataSource.savedQuestions as SavedQuestion[])
    : []
  const notes = Array.isArray(dataSource.notes)
    ? (dataSource.notes as QuestionNote[])
    : []

  if (
    !Array.isArray(dataSource.folders) &&
    !Array.isArray(dataSource.lessons) &&
    !Array.isArray(dataSource.notes)
  ) {
    return {
      ok: false,
      error: 'Tệp JSON không phải định dạng sao lưu toàn bộ dữ liệu TORA.',
    }
  }

  let importedSettings: Partial<UserSettings> | undefined
  if (isRecord(parsed.settings)) {
    const normalized = normalizeUserSettings(parsed.settings)
    importedSettings = {
      theme: normalized.theme,
      palette: normalized.palette,
      passThreshold: normalized.passThreshold,
      weakSectionThreshold: normalized.weakSectionThreshold,
    }
  }

  return {
    ok: true,
    snapshot: {
      folders,
      lessons,
      attempts,
      savedQuestions,
      notes,
    },
    ...(importedSettings ? { settings: importedSettings } : {}),
  }
}
