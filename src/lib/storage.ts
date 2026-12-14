import type {
  Attempt,
  Folder,
  Lesson,
  QuestionNote,
  SavedQuestion,
  ToraDatabaseSnapshot,
} from '../types/index.ts'
import { createId } from './id.ts'

export const TORA_DB_NAME = 'tora-db'
export const TORA_DB_VERSION = 1

export type StorageBackendMode = 'indexeddb' | 'memory'

export const STORE_NAMES = [
  'folders',
  'lessons',
  'attempts',
  'savedQuestions',
  'notes',
] as const

export type StoreName = (typeof STORE_NAMES)[number]

export function createEmptySnapshot(): ToraDatabaseSnapshot {
  return {
    folders: [],
    lessons: [],
    attempts: [],
    savedQuestions: [],
    notes: [],
  }
}

export function cloneSnapshot(snapshot: ToraDatabaseSnapshot): ToraDatabaseSnapshot {
  return {
    folders: snapshot.folders.map((item) => ({ ...item })),
    lessons: snapshot.lessons.map((item) => ({
      ...item,
      sections: item.sections.map((sec) => ({ ...sec })),
      questions: item.questions.map((q) => ({
        ...q,
        options: q.options.map((opt) => ({ ...opt })),
        ...(q.source ? { source: { ...q.source } } : {}),
        ...(q.images ? { images: q.images.map((img) => ({ ...img })) } : {}),
      })),
    })),
    attempts: snapshot.attempts.map((item) => ({
      ...item,
      questionIds: [...item.questionIds],
      answers: { ...item.answers },
    })),
    savedQuestions: snapshot.savedQuestions.map((item) => ({ ...item })),
    notes: snapshot.notes.map((item) => ({
      ...item,
      ...(item.images ? { images: item.images.map((img) => ({ ...img })) } : {}),
    })),
  }
}

export function upsertById<T extends { id: string }>(list: readonly T[], item: T): T[] {
  const index = list.findIndex((existing) => existing.id === item.id)
  if (index === -1) {
    return [...list, item]
  }
  return list.map((existing, idx) => (idx === index ? item : existing))
}

/**
 * Xóa thư mục luôn bảo toàn 100% bài học bên trong:
 * - Nếu xóa thư mục con (level 2): bài bên trong chuyển lên Môn học cha (folder.parentId).
 * - Nếu xóa Môn học cha (level 1): thư mục con của môn đó bị gỡ, toàn bộ bài bên trong
 *   (của môn cha và các thư mục con) chuyển sang mục "Chưa phân loại" (folderId: null).
 */
export function applyDeleteFolderSafe(
  snapshot: ToraDatabaseSnapshot,
  folderId: string,
  now = Date.now(),
): ToraDatabaseSnapshot {
  const target = snapshot.folders.find((folder) => folder.id === folderId)
  if (!target) {
    return snapshot
  }

  const isParentFolder = target.parentId === null
  const childIds = isParentFolder
    ? new Set(
        snapshot.folders
          .filter((folder) => folder.parentId === target.id)
          .map((folder) => folder.id),
      )
    : new Set<string>()

  const removedFolderIds = new Set<string>([target.id, ...childIds])
  const destinationFolderId = isParentFolder ? null : target.parentId

  const nextFolders = snapshot.folders.filter(
    (folder) => !removedFolderIds.has(folder.id),
  )

  const nextLessons = snapshot.lessons.map((lesson) => {
    if (lesson.folderId !== null && removedFolderIds.has(lesson.folderId)) {
      return {
        ...lesson,
        folderId: destinationFolderId,
        updatedAt: now,
      }
    }
    return lesson
  })

  return {
    ...snapshot,
    folders: nextFolders,
    lessons: nextLessons,
  }
}

/**
 * Xóa bài học kèm dữ liệu phụ thuộc của chính bài đó (lượt làm, câu đã lưu, ghi chú).
 */
export function applyDeleteLessonCascade(
  snapshot: ToraDatabaseSnapshot,
  lessonId: string,
): ToraDatabaseSnapshot {
  return {
    ...snapshot,
    lessons: snapshot.lessons.filter((lesson) => lesson.id !== lessonId),
    attempts: snapshot.attempts.filter((attempt) => attempt.lessonId !== lessonId),
    savedQuestions: snapshot.savedQuestions.filter(
      (saved) => saved.lessonId !== lessonId,
    ),
    notes: snapshot.notes.filter((note) => note.lessonId !== lessonId),
  }
}

export function applyToggleSavedQuestion(
  snapshot: ToraDatabaseSnapshot,
  lessonId: string,
  questionId: string,
  now = Date.now(),
): { nextSnapshot: ToraDatabaseSnapshot; saved: boolean } {
  const existing = snapshot.savedQuestions.find(
    (item) => item.lessonId === lessonId && item.questionId === questionId,
  )

  if (existing) {
    return {
      saved: false,
      nextSnapshot: {
        ...snapshot,
        savedQuestions: snapshot.savedQuestions.filter(
          (item) => item.id !== existing.id,
        ),
      },
    }
  }

  const created: SavedQuestion = {
    id: createId('saved'),
    lessonId,
    questionId,
    createdAt: now,
    updatedAt: now,
  }

  return {
    saved: true,
    nextSnapshot: {
      ...snapshot,
      savedQuestions: [...snapshot.savedQuestions, created],
    },
  }
}

function openToraIdb(factory?: IDBFactory): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    try {
      const idb =
        factory ?? (typeof window !== 'undefined' ? window.indexedDB : undefined)
      if (!idb) {
        reject(new Error('IndexedDB is unavailable'))
        return
      }
      const request = idb.open(TORA_DB_NAME, TORA_DB_VERSION)
      request.onupgradeneeded = () => {
        const db = request.result
        for (const storeName of STORE_NAMES) {
          if (!db.objectStoreNames.contains(storeName)) {
            db.createObjectStore(storeName, { keyPath: 'id' })
          }
        }
      }
      request.onsuccess = () => {
        resolve(request.result)
      }
      request.onerror = () => {
        reject(request.error ?? new Error('Failed to open IndexedDB'))
      }
      request.onblocked = () => {
        reject(new Error('IndexedDB open blocked'))
      }
    } catch (error) {
      reject(error)
    }
  })
}

function readStoreAll<T>(db: IDBDatabase, storeName: StoreName): Promise<T[]> {
  return new Promise((resolve, reject) => {
    try {
      const tx = db.transaction(storeName, 'readonly')
      const store = tx.objectStore(storeName)
      const request = store.getAll()
      request.onsuccess = () => {
        resolve((request.result as T[]) ?? [])
      }
      request.onerror = () => {
        reject(request.error ?? new Error(`Failed reading ${storeName}`))
      }
    } catch (error) {
      reject(error)
    }
  })
}

function syncSnapshotToIdb(
  db: IDBDatabase,
  snapshot: ToraDatabaseSnapshot,
): Promise<void> {
  return new Promise((resolve, reject) => {
    try {
      const tx = db.transaction([...STORE_NAMES], 'readwrite')
      const writeStore = <T extends { id: string }>(
        name: StoreName,
        items: readonly T[],
      ) => {
        const store = tx.objectStore(name)
        store.clear()
        for (const item of items) {
          store.put(item)
        }
      }

      writeStore<Folder>('folders', snapshot.folders)
      writeStore<Lesson>('lessons', snapshot.lessons)
      writeStore<Attempt>('attempts', snapshot.attempts)
      writeStore<SavedQuestion>('savedQuestions', snapshot.savedQuestions)
      writeStore<QuestionNote>('notes', snapshot.notes)

      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error ?? new Error('IndexedDB transaction failed'))
      tx.onabort = () => reject(tx.error ?? new Error('IndexedDB transaction aborted'))
    } catch (error) {
      reject(error)
    }
  })
}

export interface ToraStorageStatus {
  mode: StorageBackendMode
  warning: string | null
}

export interface ToraStorage {
  init: () => Promise<{ snapshot: ToraDatabaseSnapshot; status: ToraStorageStatus }>
  getStatus: () => ToraStorageStatus
  persistSnapshot: (snapshot: ToraDatabaseSnapshot) => Promise<ToraStorageStatus>
}

export function createToraStorage(idbFactory?: IDBFactory): ToraStorage {
  let db: IDBDatabase | null = null
  let memorySnapshot: ToraDatabaseSnapshot = createEmptySnapshot()
  let status: ToraStorageStatus = { mode: 'indexeddb', warning: null }

  return {
    getStatus: () => status,

    async init() {
      try {
        db = await openToraIdb(idbFactory)
        const [folders, lessons, attempts, savedQuestions, notes] =
          await Promise.all([
            readStoreAll<Folder>(db, 'folders'),
            readStoreAll<Lesson>(db, 'lessons'),
            readStoreAll<Attempt>(db, 'attempts'),
            readStoreAll<SavedQuestion>(db, 'savedQuestions'),
            readStoreAll<QuestionNote>(db, 'notes'),
          ])
        memorySnapshot = { folders, lessons, attempts, savedQuestions, notes }
        status = { mode: 'indexeddb', warning: null }
        return { snapshot: cloneSnapshot(memorySnapshot), status }
      } catch {
        db = null
        status = {
          mode: 'memory',
          warning:
            'Trình duyệt đang hạn chế IndexedDB (VD: Safari Private Mode). Dữ liệu đang lưu tạm trong phiên hiện tại — hãy Xuất Backup JSON để tránh mất dữ liệu.',
        }
        return { snapshot: cloneSnapshot(memorySnapshot), status }
      }
    },

    async persistSnapshot(snapshot: ToraDatabaseSnapshot) {
      memorySnapshot = cloneSnapshot(snapshot)
      if (!db) {
        return status
      }
      try {
        await syncSnapshotToIdb(db, memorySnapshot)
        status = { mode: 'indexeddb', warning: null }
        return status
      } catch {
        status = {
          mode: 'memory',
          warning:
            'Không thể ghi vào bộ nhớ trình duyệt (có thể đầy dung lượng). Hãy Xuất Backup JSON để bảo toàn dữ liệu.',
        }
        return status
      }
    },
  }
}
