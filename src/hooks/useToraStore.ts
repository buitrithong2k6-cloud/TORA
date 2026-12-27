import { useCallback, useEffect, useRef, useState } from 'react'
import { createBackupPayload, parseBackupPayload } from '../lib/backup.ts'
import {
  clearStoredGeminiApiKey,
  getStoredGeminiApiKey,
  sanitizeApiKey,
  saveStoredGeminiApiKey,
} from '../lib/geminiClient.ts'
import { createId } from '../lib/id.ts'
import { createSampleMedicalSeed } from '../lib/sampleLesson.ts'
import {
  DEFAULT_USER_SETTINGS,
  readUserSettings,
  saveUserSettings,
} from '../lib/settings.ts'
import {
  applyDeleteFolderSafe,
  applyDeleteLessonCascade,
  applyToggleSavedQuestion,
  createEmptySnapshot,
  createToraStorage,
  upsertById,
  type ToraStorage,
} from '../lib/storage.ts'
import {
  readStoredSyncMeta,
  readStoredTombstones,
  recordTombstones,
  saveStoredSyncMeta,
  saveStoredTombstones,
} from '../lib/cloudSyncService.ts'
import { applyThemeToDocument } from '../lib/theme.ts'
import type {
  Attempt,
  Folder,
  Lesson,
  QuestionImage,
  QuestionNote,
  SyncCollectionName,
  SyncTombstones,
  ToraDatabaseSnapshot,
  UserSettings,
} from '../types/index.ts'

export interface ToraStore {
  snapshot: ToraDatabaseSnapshot
  settings: UserSettings
  geminiApiKey: string
  loading: boolean
  loadError: string | null
  storageWarning: string | null
  retryLoad: () => void
  createFolder: (name: string, parentId: string | null) => Folder
  renameFolder: (folderId: string, newName: string) => void
  deleteFolderSafe: (folderId: string) => void
  importLesson: (lesson: Lesson, newSubjectName?: string) => Lesson
  updateLesson: (lesson: Lesson) => void
  deleteLessonCascade: (lessonId: string) => void
  seedSampleMedicalLesson: () => Lesson
  upsertAttempt: (attempt: Attempt) => void
  deleteAttempt: (attemptId: string) => void
  toggleSavedQuestion: (lessonId: string, questionId: string) => boolean
  upsertNote: (
    lessonId: string,
    questionId: string,
    content: string,
    existingNoteId?: string,
    images?: QuestionImage[],
  ) => QuestionNote
  deleteNote: (noteId: string) => void
  updateSettings: (patch: Partial<UserSettings>) => void
  saveGeminiApiKey: (rawKey: string) => void
  clearGeminiApiKey: () => void
  toggleTheme: () => void
  togglePalette: () => void
  exportBackupJson: () => string
  importBackupJson: (rawJson: string) => { ok: true } | { ok: false; error: string }
  dataRevision: number
  settingsUpdatedAt: number
  tombstones: SyncTombstones
  getLatestSyncState: () => {
    snapshot: ToraDatabaseSnapshot
    settings: UserSettings
    settingsUpdatedAt: number
    tombstones: SyncTombstones
  }
  applySyncedState: (params: {
    snapshot: ToraDatabaseSnapshot
    settings?: UserSettings
    settingsUpdatedAt?: number
    tombstones?: SyncTombstones
  }) => void
}

export function useToraStore(): ToraStore {
  const [storage] = useState<ToraStorage>(() => createToraStorage())

  const [snapshot, setSnapshot] = useState<ToraDatabaseSnapshot>(() =>
    createEmptySnapshot(),
  )
  const snapshotRef = useRef<ToraDatabaseSnapshot>(snapshot)

  const [settings, setSettings] = useState<UserSettings>(() => {
    const initial = readUserSettings()
    return initial
  })
  const settingsRef = useRef<UserSettings>(settings)
  const [geminiApiKey, setGeminiApiKey] = useState<string>(() =>
    getStoredGeminiApiKey(),
  )

  const [loading, setLoading] = useState<boolean>(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [storageWarning, setStorageWarning] = useState<string | null>(null)

  const [dataRevision, setDataRevision] = useState<number>(0)
  const [tombstones, setTombstones] = useState<SyncTombstones>(() =>
    readStoredTombstones(),
  )
  const tombstonesRef = useRef<SyncTombstones>(tombstones)

  const [settingsUpdatedAt, setSettingsUpdatedAt] = useState<number>(
    () => readStoredSyncMeta().settingsUpdatedAt,
  )
  const settingsUpdatedAtRef = useRef<number>(settingsUpdatedAt)

  const markDeleted = useCallback(
    (collection: SyncCollectionName, ids: readonly string[], deletedAt = Date.now()) => {
      if (ids.length === 0) return
      const next = recordTombstones(tombstonesRef.current, collection, ids, deletedAt)
      tombstonesRef.current = next
      setTombstones(next)
      saveStoredTombstones(next)
    },
    [],
  )

  const clearRestoredTombstones = useCallback(
    (restoredSnapshot: ToraDatabaseSnapshot) => {
      const current = tombstonesRef.current
      const stripIds = (
        map: Readonly<Record<string, number>>,
        items: readonly { id: string }[],
      ): Record<string, number> => {
        const next: Record<string, number> = { ...map }
        for (const item of items) {
          delete next[item.id]
        }
        return next
      }
      const next: SyncTombstones = {
        folders: stripIds(current.folders, restoredSnapshot.folders),
        lessons: stripIds(current.lessons, restoredSnapshot.lessons),
        attempts: stripIds(current.attempts, restoredSnapshot.attempts),
        savedQuestions: stripIds(current.savedQuestions, restoredSnapshot.savedQuestions),
        notes: stripIds(current.notes, restoredSnapshot.notes),
      }
      tombstonesRef.current = next
      setTombstones(next)
      saveStoredTombstones(next)
    },
    [],
  )

  const runLoad = useCallback(async () => {
    try {
      const result = await storage.init()
      snapshotRef.current = result.snapshot
      setSnapshot(result.snapshot)
      setStorageWarning(result.status.warning)
      setLoadError(null)
    } catch {
      setLoadError('Không thể khởi tạo dữ liệu cục bộ trên trình duyệt.')
    } finally {
      setLoading(false)
    }
  }, [storage])

  const retryLoad = useCallback(() => {
    setLoading(true)
    setLoadError(null)
    void runLoad()
  }, [runLoad])

  useEffect(() => {
    applyThemeToDocument(settings.theme, undefined, settings.palette)
  }, [settings.theme, settings.palette])

  useEffect(() => {
    let active = true
    void storage
      .init()
      .then((result) => {
        if (!active) return
        snapshotRef.current = result.snapshot
        setSnapshot(result.snapshot)
        setStorageWarning(result.status.warning)
        setLoadError(null)
      })
      .catch(() => {
        if (!active) return
        setLoadError('Không thể khởi tạo dữ liệu cục bộ trên trình duyệt.')
      })
      .finally(() => {
        if (!active) return
        setLoading(false)
      })
    return () => {
      active = false
    }
  }, [storage])

  const commitSnapshot = useCallback(
    (updater: (prev: ToraDatabaseSnapshot) => ToraDatabaseSnapshot) => {
      const next = updater(snapshotRef.current)
      snapshotRef.current = next
      setSnapshot(next)
      setDataRevision((prev) => prev + 1)
      void storage.persistSnapshot(next).then((status) => {
        setStorageWarning(status.warning)
      })
      return next
    },
    [storage],
  )

  const applySyncedState = useCallback(
    (params: {
      snapshot: ToraDatabaseSnapshot
      settings?: UserSettings
      settingsUpdatedAt?: number
      tombstones?: SyncTombstones
    }) => {
      snapshotRef.current = params.snapshot
      setSnapshot(params.snapshot)
      void storage.persistSnapshot(params.snapshot).then((status) => {
        setStorageWarning(status.warning)
      })

      if (params.tombstones) {
        tombstonesRef.current = params.tombstones
        setTombstones(params.tombstones)
        saveStoredTombstones(params.tombstones)
      }

      if (params.settings) {
        settingsRef.current = params.settings
        setSettings(params.settings)
        saveUserSettings(params.settings)
      }

      if (params.settingsUpdatedAt !== undefined) {
        settingsUpdatedAtRef.current = params.settingsUpdatedAt
        setSettingsUpdatedAt(params.settingsUpdatedAt)
        const meta = readStoredSyncMeta()
        saveStoredSyncMeta({
          ...meta,
          settingsUpdatedAt: params.settingsUpdatedAt,
        })
      }
    },
    [storage],
  )

  const getLatestSyncState = useCallback(
    () => ({
      snapshot: snapshotRef.current,
      settings: settingsRef.current,
      settingsUpdatedAt: settingsUpdatedAtRef.current,
      tombstones: tombstonesRef.current,
    }),
    [],
  )

  const updateSettings = useCallback((patch: Partial<UserSettings>) => {
    const now = Date.now()
    const next: UserSettings = {
      ...settingsRef.current,
      ...patch,
      schemaVersion: 1,
    }
    settingsRef.current = next
    setSettings(next)
    settingsUpdatedAtRef.current = now
    setSettingsUpdatedAt(now)
    const meta = readStoredSyncMeta()
    saveStoredSyncMeta({ ...meta, settingsUpdatedAt: now })
    setDataRevision((prev) => prev + 1)
    const ok = saveUserSettings(next)
    if (!ok) {
      setStorageWarning(
        'Trình duyệt đang hạn chế bộ nhớ cục bộ. Cài đặt chỉ lưu tạm trong phiên hiện tại.',
      )
    }
  }, [])

  const toggleTheme = useCallback(() => {
    const nextTheme = settingsRef.current.theme === 'dark' ? 'light' : 'dark'
    updateSettings({ theme: nextTheme })
  }, [updateSettings])

  const togglePalette = useCallback(() => {
    const nextPalette = settingsRef.current.palette === 'berry' ? 'sky' : 'berry'
    updateSettings({ palette: nextPalette })
  }, [updateSettings])

  const createFolder = useCallback(
    (name: string, parentId: string | null): Folder => {
      const now = Date.now()
      const folder: Folder = {
        id: createId('folder'),
        name: name.trim(),
        parentId,
        createdAt: now,
        updatedAt: now,
      }
      commitSnapshot((prev) => ({
        ...prev,
        folders: [...prev.folders, folder],
      }))
      return folder
    },
    [commitSnapshot],
  )

  const renameFolder = useCallback(
    (folderId: string, newName: string) => {
      const trimmed = newName.trim()
      if (!trimmed) return
      const now = Date.now()
      commitSnapshot((prev) => ({
        ...prev,
        folders: prev.folders.map((folder) =>
          folder.id === folderId
            ? { ...folder, name: trimmed, updatedAt: now }
            : folder,
        ),
      }))
    },
    [commitSnapshot],
  )

  const deleteFolderSafe = useCallback(
    (folderId: string) => {
      const now = Date.now()
      const currentFolders = snapshotRef.current.folders
      const target = currentFolders.find((f) => f.id === folderId)
      const removedIds: string[] = []
      if (target) {
        removedIds.push(target.id)
        if (target.parentId === null) {
          for (const child of currentFolders) {
            if (child.parentId === target.id) {
              removedIds.push(child.id)
            }
          }
        }
      }
      if (removedIds.length > 0) {
        markDeleted('folders', removedIds, now)
      }
      commitSnapshot((prev) => applyDeleteFolderSafe(prev, folderId, now))
    },
    [commitSnapshot, markDeleted],
  )

  const importLesson = useCallback(
    (lesson: Lesson, newSubjectName?: string): Lesson => {
      const trimmedSubject = newSubjectName?.trim() ?? ''
      let resolvedLesson = lesson

      commitSnapshot((prev) => {
        let nextFolders = prev.folders
        if (trimmedSubject) {
          const existing = prev.folders.find(
            (f) =>
              f.parentId === null &&
              f.name.trim().toLowerCase() === trimmedSubject.toLowerCase(),
          )
          if (existing) {
            resolvedLesson = { ...lesson, folderId: existing.id }
          } else {
            const now = Date.now()
            const createdFolder: Folder = {
              id: createId('folder'),
              name: trimmedSubject,
              parentId: null,
              createdAt: now,
              updatedAt: now,
            }
            nextFolders = [...prev.folders, createdFolder]
            resolvedLesson = { ...lesson, folderId: createdFolder.id }
          }
        }

        return {
          ...prev,
          folders: nextFolders,
          lessons: [...prev.lessons, resolvedLesson],
        }
      })

      return resolvedLesson
    },
    [commitSnapshot],
  )

  const updateLesson = useCallback(
    (lesson: Lesson) => {
      const updated: Lesson = {
        ...lesson,
        updatedAt: Date.now(),
      }
      commitSnapshot((prev) => ({
        ...prev,
        lessons: upsertById(prev.lessons, updated),
      }))
    },
    [commitSnapshot],
  )

  const deleteLessonCascade = useCallback(
    (lessonId: string) => {
      const now = Date.now()
      const current = snapshotRef.current
      const attemptIds = current.attempts
        .filter((a) => a.lessonId === lessonId)
        .map((a) => a.id)
      const savedIds = current.savedQuestions
        .filter((s) => s.lessonId === lessonId)
        .map((s) => s.id)
      const noteIds = current.notes
        .filter((n) => n.lessonId === lessonId)
        .map((n) => n.id)
      markDeleted('lessons', [lessonId], now)
      markDeleted('attempts', attemptIds, now)
      markDeleted('savedQuestions', savedIds, now)
      markDeleted('notes', noteIds, now)
      commitSnapshot((prev) => applyDeleteLessonCascade(prev, lessonId))
    },
    [commitSnapshot, markDeleted],
  )

  const seedSampleMedicalLesson = useCallback((): Lesson => {
    const seed = createSampleMedicalSeed(snapshotRef.current.folders)
    commitSnapshot((prev) => {
      const existsSameFolder = prev.folders.some(
        (f) =>
          f.parentId === null &&
          f.name.trim().toLowerCase() === 'nội khoa',
      )
      const folderToAdd =
        seed.newFolder && !existsSameFolder ? [seed.newFolder] : []
      return {
        ...prev,
        folders: [...prev.folders, ...folderToAdd],
        lessons: [...prev.lessons, seed.lesson],
      }
    })
    return seed.lesson
  }, [commitSnapshot])

  const upsertAttempt = useCallback(
    (attempt: Attempt) => {
      commitSnapshot((prev) => ({
        ...prev,
        attempts: upsertById(prev.attempts, attempt),
      }))
    },
    [commitSnapshot],
  )

  const deleteAttempt = useCallback(
    (attemptId: string) => {
      markDeleted('attempts', [attemptId])
      commitSnapshot((prev) => ({
        ...prev,
        attempts: prev.attempts.filter((a) => a.id !== attemptId),
      }))
    },
    [commitSnapshot, markDeleted],
  )

  const toggleSavedQuestion = useCallback(
    (lessonId: string, questionId: string): boolean => {
      const existing = snapshotRef.current.savedQuestions.find(
        (item) => item.lessonId === lessonId && item.questionId === questionId,
      )
      if (existing) {
        markDeleted('savedQuestions', [existing.id])
      }
      let resultSaved = false
      commitSnapshot((prev) => {
        const toggled = applyToggleSavedQuestion(prev, lessonId, questionId)
        resultSaved = toggled.saved
        return toggled.nextSnapshot
      })
      return resultSaved
    },
    [commitSnapshot, markDeleted],
  )

  const upsertNote = useCallback(
    (
      lessonId: string,
      questionId: string,
      content: string,
      existingNoteId?: string,
      images?: QuestionImage[],
    ): QuestionNote => {
      const now = Date.now()
      const existing = existingNoteId
        ? snapshotRef.current.notes.find((n) => n.id === existingNoteId)
        : undefined
      const resolvedImages =
        images !== undefined
          ? images.length > 0
            ? images.map((img) => ({ ...img }))
            : undefined
          : existing?.images
      const note: QuestionNote = existing
        ? {
            ...existing,
            content: content.trim(),
            ...(resolvedImages ? { images: resolvedImages } : { images: undefined }),
            updatedAt: now,
          }
        : {
            id: createId('note'),
            lessonId,
            questionId,
            content: content.trim(),
            ...(resolvedImages ? { images: resolvedImages } : {}),
            createdAt: now,
            updatedAt: now,
          }
      commitSnapshot((prev) => ({
        ...prev,
        notes: upsertById(prev.notes, note),
      }))
      return note
    },
    [commitSnapshot],
  )

  const deleteNote = useCallback(
    (noteId: string) => {
      markDeleted('notes', [noteId])
      commitSnapshot((prev) => ({
        ...prev,
        notes: prev.notes.filter((n) => n.id !== noteId),
      }))
    },
    [commitSnapshot, markDeleted],
  )

  const exportBackupJson = useCallback((): string => {
    const payload = createBackupPayload(snapshotRef.current, settingsRef.current)
    return JSON.stringify(payload, null, 2)
  }, [])

  const importBackupJson = useCallback(
    (rawJson: string): { ok: true } | { ok: false; error: string } => {
      const parsed = parseBackupPayload(rawJson)
      if (!parsed.ok) {
        return parsed
      }
      clearRestoredTombstones(parsed.snapshot)
      commitSnapshot(() => parsed.snapshot)
      if (parsed.settings) {
        updateSettings({
          ...DEFAULT_USER_SETTINGS,
          ...settingsRef.current,
          ...parsed.settings,
        })
      }
      return { ok: true }
    },
    [clearRestoredTombstones, commitSnapshot, updateSettings],
  )

  const saveGeminiApiKey = useCallback((rawKey: string) => {
    const cleaned = sanitizeApiKey(rawKey)
    setGeminiApiKey(cleaned)
    const ok = saveStoredGeminiApiKey(cleaned)
    if (!ok) {
      setStorageWarning(
        'Trình duyệt đang hạn chế bộ nhớ cục bộ. API Key chỉ dùng tạm trong phiên hiện tại.',
      )
    }
  }, [])

  const clearGeminiApiKey = useCallback(() => {
    setGeminiApiKey('')
    clearStoredGeminiApiKey()
  }, [])

  return {
    snapshot,
    settings,
    geminiApiKey,
    loading,
    loadError,
    storageWarning,
    retryLoad,
    createFolder,
    renameFolder,
    deleteFolderSafe,
    importLesson,
    updateLesson,
    deleteLessonCascade,
    seedSampleMedicalLesson,
    upsertAttempt,
    deleteAttempt,
    toggleSavedQuestion,
    upsertNote,
    deleteNote,
    updateSettings,
    saveGeminiApiKey,
    clearGeminiApiKey,
    toggleTheme,
    togglePalette,
    exportBackupJson,
    importBackupJson,
    dataRevision,
    settingsUpdatedAt,
    tombstones,
    getLatestSyncState,
    applySyncedState,
  }
}
