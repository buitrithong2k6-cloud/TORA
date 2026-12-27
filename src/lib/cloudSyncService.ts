import type { SupabaseClient } from '@supabase/supabase-js'
import type {
  Attempt,
  CloudSyncPayload,
  Folder,
  Lesson,
  QuestionImage,
  QuestionNote,
  SavedQuestion,
  SyncCollectionName,
  SyncTombstones,
  ToraDatabaseSnapshot,
  UserSettings,
} from '../types/index.ts'
import { DEFAULT_USER_SETTINGS, normalizeUserSettings } from './settings.ts'
import type { StorageLike } from './theme.ts'

export const CLOUD_SYNC_TABLE = 'user_cloud_states'
export const CLOUD_IMAGES_BUCKET = 'tora-images'
export const SYNC_TOMBSTONES_KEY = 'tora:sync_tombstones:v1'
export const SYNC_META_KEY = 'tora:sync_meta:v1'
export const TOMBSTONE_MAX_AGE_MS = 90 * 24 * 60 * 60 * 1000 // 90 ngày

export const SYNC_COLLECTIONS: readonly SyncCollectionName[] = [
  'folders',
  'lessons',
  'attempts',
  'savedQuestions',
  'notes',
]

export interface StoredSyncMeta {
  lastSyncedAt: number | null
  settingsUpdatedAt: number
}

export interface CloudSyncRow {
  user_id: string
  schema_version: number
  payload: unknown
  updated_at: string
}

export interface PullMergeResult {
  snapshot: ToraDatabaseSnapshot
  settings: UserSettings
  settingsUpdatedAt: number
  tombstones: SyncTombstones
  syncedAt: number
  hasRemote: boolean
}

export interface PushCloudResult {
  snapshotWithPaths: ToraDatabaseSnapshot
  syncedAt: number
  uploadedImages: number
  failedImages: number
}

export function createEmptyTombstones(): SyncTombstones {
  return {
    folders: {},
    lessons: {},
    attempts: {},
    savedQuestions: {},
    notes: {},
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function resolveStorage(storage?: StorageLike): StorageLike | undefined {
  if (storage) return storage
  try {
    return typeof window !== 'undefined' ? window.localStorage : undefined
  } catch {
    return undefined
  }
}

export function normalizeTombstones(raw: unknown): SyncTombstones {
  const empty = createEmptyTombstones()
  if (!isRecord(raw)) {
    return empty
  }
  for (const collection of SYNC_COLLECTIONS) {
    const source = raw[collection]
    if (!isRecord(source)) continue
    const cleaned: Record<string, number> = {}
    for (const [id, ts] of Object.entries(source)) {
      if (typeof ts === 'number' && Number.isFinite(ts) && ts > 0) {
        cleaned[id] = ts
      }
    }
    empty[collection] = cleaned
  }
  return empty
}

export function readStoredTombstones(storage?: StorageLike): SyncTombstones {
  try {
    const target = resolveStorage(storage)
    if (!target) return createEmptyTombstones()
    const raw = target.getItem(SYNC_TOMBSTONES_KEY)
    if (!raw) return createEmptyTombstones()
    const parsed: unknown = JSON.parse(raw)
    return normalizeTombstones(parsed)
  } catch {
    return createEmptyTombstones()
  }
}

export function saveStoredTombstones(
  tombstones: SyncTombstones,
  storage?: StorageLike,
): boolean {
  try {
    const target = resolveStorage(storage)
    if (!target) return false
    target.setItem(SYNC_TOMBSTONES_KEY, JSON.stringify(tombstones))
    return true
  } catch {
    return false
  }
}

export function readStoredSyncMeta(storage?: StorageLike): StoredSyncMeta {
  try {
    const target = resolveStorage(storage)
    if (!target) return { lastSyncedAt: null, settingsUpdatedAt: 0 }
    const raw = target.getItem(SYNC_META_KEY)
    if (!raw) return { lastSyncedAt: null, settingsUpdatedAt: 0 }
    const parsed: unknown = JSON.parse(raw)
    if (!isRecord(parsed)) return { lastSyncedAt: null, settingsUpdatedAt: 0 }
    return {
      lastSyncedAt:
        typeof parsed.lastSyncedAt === 'number' && Number.isFinite(parsed.lastSyncedAt)
          ? parsed.lastSyncedAt
          : null,
      settingsUpdatedAt:
        typeof parsed.settingsUpdatedAt === 'number' &&
        Number.isFinite(parsed.settingsUpdatedAt)
          ? parsed.settingsUpdatedAt
          : 0,
    }
  } catch {
    return { lastSyncedAt: null, settingsUpdatedAt: 0 }
  }
}

export function saveStoredSyncMeta(
  meta: StoredSyncMeta,
  storage?: StorageLike,
): boolean {
  try {
    const target = resolveStorage(storage)
    if (!target) return false
    target.setItem(SYNC_META_KEY, JSON.stringify(meta))
    return true
  } catch {
    return false
  }
}

/**
 * Ghi nhận ID đã bị xóa vào tombstone (bất biến — không mutate object gốc).
 */
export function recordTombstones(
  current: SyncTombstones,
  collection: SyncCollectionName,
  ids: readonly string[],
  deletedAt = Date.now(),
): SyncTombstones {
  if (ids.length === 0) return current
  const nextCollectionMap: Record<string, number> = { ...current[collection] }
  for (const id of ids) {
    if (!id) continue
    nextCollectionMap[id] = Math.max(nextCollectionMap[id] ?? 0, deletedAt)
  }
  return {
    ...current,
    [collection]: nextCollectionMap,
  }
}

/**
 * Hợp nhất tombstone giữa local và remote, giữ timestamp lớn nhất và dọn bản ghi cũ quá hạn.
 */
export function mergeTombstones(
  local: SyncTombstones,
  remote: SyncTombstones,
  now = Date.now(),
  maxAgeMs = TOMBSTONE_MAX_AGE_MS,
): SyncTombstones {
  const cutoff = now - maxAgeMs
  const merged = createEmptyTombstones()
  for (const collection of SYNC_COLLECTIONS) {
    const bucket: Record<string, number> = {}
    const localMap = local[collection]
    const remoteMap = remote[collection]
    for (const [id, ts] of Object.entries(localMap)) {
      if (ts >= cutoff) {
        bucket[id] = ts
      }
    }
    for (const [id, ts] of Object.entries(remoteMap)) {
      if (ts >= cutoff) {
        bucket[id] = Math.max(bucket[id] ?? 0, ts)
      }
    }
    merged[collection] = bucket
  }
  return merged
}

/**
 * Merge bất biến danh sách entity theo id:
 * - Tombstone thắng nếu deletedAt >= entity.updatedAt.
 * - Nếu cùng tồn tại ở local & remote: bản có updatedAt lớn hơn thắng (hòa thì ưu tiên local).
 */
export function mergeEntitiesByUpdatedAt<
  T extends { id: string; updatedAt: number },
>(
  local: readonly T[],
  remote: readonly T[],
  tombstones: Readonly<Record<string, number>>,
): T[] {
  const byId = new Map<string, T>()

  const consider = (item: T, preferExistingOnTie: boolean) => {
    const deletedAt = tombstones[item.id] ?? 0
    if (deletedAt > 0 && deletedAt >= item.updatedAt) {
      return
    }
    const existing = byId.get(item.id)
    if (!existing) {
      byId.set(item.id, item)
      return
    }
    if (preferExistingOnTie) {
      if (item.updatedAt > existing.updatedAt) {
        byId.set(item.id, item)
      }
    } else if (item.updatedAt >= existing.updatedAt) {
      byId.set(item.id, item)
    }
  }

  for (const item of local) {
    consider(item, true)
  }
  for (const item of remote) {
    consider(item, true)
  }

  return Array.from(byId.values())
}

function hydrateImagesWithLocalDataUrls(
  remoteImages: readonly QuestionImage[] | undefined,
  localDataUrlById: ReadonlyMap<string, string>,
): QuestionImage[] | undefined {
  if (!remoteImages) return undefined
  return remoteImages.map((img) => {
    if (img.dataUrl) {
      return { ...img }
    }
    const localDataUrl = localDataUrlById.get(img.id)
    return localDataUrl ? { ...img, dataUrl: localDataUrl } : { ...img }
  })
}

function collectLessonImageDataUrls(lessons: readonly Lesson[]): Map<string, string> {
  const map = new Map<string, string>()
  for (const lesson of lessons) {
    for (const question of lesson.questions) {
      for (const img of question.images ?? []) {
        if (img.dataUrl) {
          map.set(img.id, img.dataUrl)
        }
      }
    }
  }
  return map
}

function collectNoteImageDataUrls(notes: readonly QuestionNote[]): Map<string, string> {
  const map = new Map<string, string>()
  for (const note of notes) {
    for (const img of note.images ?? []) {
      if (img.dataUrl) {
        map.set(img.id, img.dataUrl)
      }
    }
  }
  return map
}

export function mergeSnapshotsWithTombstones(
  localSnapshot: ToraDatabaseSnapshot,
  remoteSnapshot: ToraDatabaseSnapshot,
  localTombstones: SyncTombstones,
  remoteTombstones: SyncTombstones,
  now = Date.now(),
): { snapshot: ToraDatabaseSnapshot; tombstones: SyncTombstones } {
  const mergedTombstones = mergeTombstones(localTombstones, remoteTombstones, now)
  const localLessonImages = collectLessonImageDataUrls(localSnapshot.lessons)
  const localNoteImages = collectNoteImageDataUrls(localSnapshot.notes)

  const folders = mergeEntitiesByUpdatedAt<Folder>(
    localSnapshot.folders,
    remoteSnapshot.folders,
    mergedTombstones.folders,
  )

  const rawLessons = mergeEntitiesByUpdatedAt<Lesson>(
    localSnapshot.lessons,
    remoteSnapshot.lessons,
    mergedTombstones.lessons,
  )
  const lessons: Lesson[] = rawLessons.map((lesson) => ({
    ...lesson,
    sections: lesson.sections.map((sec) => ({ ...sec })),
    questions: lesson.questions.map((q) => ({
      ...q,
      options: q.options.map((opt) => ({ ...opt })),
      ...(q.source ? { source: { ...q.source } } : {}),
      ...(q.images
        ? { images: hydrateImagesWithLocalDataUrls(q.images, localLessonImages) }
        : {}),
    })),
  }))

  const attempts = mergeEntitiesByUpdatedAt<Attempt>(
    localSnapshot.attempts,
    remoteSnapshot.attempts,
    mergedTombstones.attempts,
  ).map((attempt) => ({
    ...attempt,
    questionIds: [...attempt.questionIds],
    answers: { ...attempt.answers },
  }))

  const savedQuestions = mergeEntitiesByUpdatedAt<SavedQuestion>(
    localSnapshot.savedQuestions,
    remoteSnapshot.savedQuestions,
    mergedTombstones.savedQuestions,
  ).map((saved) => ({ ...saved }))

  const rawNotes = mergeEntitiesByUpdatedAt<QuestionNote>(
    localSnapshot.notes,
    remoteSnapshot.notes,
    mergedTombstones.notes,
  )
  const notes: QuestionNote[] = rawNotes.map((note) => ({
    ...note,
    ...(note.images
      ? { images: hydrateImagesWithLocalDataUrls(note.images, localNoteImages) }
      : {}),
  }))

  return {
    snapshot: { folders, lessons, attempts, savedQuestions, notes },
    tombstones: mergedTombstones,
  }
}

export function mergeSettingsByUpdatedAt(
  localSettings: UserSettings,
  localUpdatedAt: number,
  remoteSettings: UserSettings | undefined,
  remoteUpdatedAt: number,
): { settings: UserSettings; updatedAt: number } {
  if (!remoteSettings) {
    return {
      settings: normalizeUserSettings(localSettings),
      updatedAt: localUpdatedAt,
    }
  }
  if (remoteUpdatedAt > localUpdatedAt) {
    return {
      settings: normalizeUserSettings(remoteSettings),
      updatedAt: remoteUpdatedAt,
    }
  }
  return {
    settings: normalizeUserSettings(localSettings),
    updatedAt: localUpdatedAt,
  }
}

/**
 * Loại bỏ dataUrl base64 trước khi đẩy JSONB lên Supabase để payload luôn nhẹ.
 * Không mutate snapshot gốc.
 */
export function stripImageDataUrlsForCloud(
  snapshot: ToraDatabaseSnapshot,
): ToraDatabaseSnapshot {
  const stripImage = (img: QuestionImage): QuestionImage => ({
    id: img.id,
    dataUrl: '',
    ...(img.storagePath ? { storagePath: img.storagePath } : {}),
    ...(img.caption !== undefined ? { caption: img.caption } : {}),
    ...(img.widthPercent !== undefined ? { widthPercent: img.widthPercent } : {}),
  })

  return {
    folders: snapshot.folders.map((f) => ({ ...f })),
    lessons: snapshot.lessons.map((lesson) => ({
      ...lesson,
      sections: lesson.sections.map((s) => ({ ...s })),
      questions: lesson.questions.map((q) => ({
        ...q,
        options: q.options.map((o) => ({ ...o })),
        ...(q.source ? { source: { ...q.source } } : {}),
        ...(q.images ? { images: q.images.map(stripImage) } : {}),
      })),
    })),
    attempts: snapshot.attempts.map((a) => ({
      ...a,
      questionIds: [...a.questionIds],
      answers: { ...a.answers },
    })),
    savedQuestions: snapshot.savedQuestions.map((s) => ({ ...s })),
    notes: snapshot.notes.map((n) => ({
      ...n,
      ...(n.images ? { images: n.images.map(stripImage) } : {}),
    })),
  }
}

export function buildCloudSyncPayload(
  snapshot: ToraDatabaseSnapshot,
  settings: UserSettings,
  settingsUpdatedAt: number,
  tombstones: SyncTombstones,
  now = Date.now(),
): CloudSyncPayload {
  const normalizedSettings = normalizeUserSettings(settings)
  return {
    schemaVersion: 1,
    syncedAt: now,
    settingsUpdatedAt,
    data: stripImageDataUrlsForCloud(snapshot),
    settings: {
      schemaVersion: 1,
      theme: normalizedSettings.theme,
      palette: normalizedSettings.palette,
      passThreshold: normalizedSettings.passThreshold,
      weakSectionThreshold: normalizedSettings.weakSectionThreshold,
    },
    deletedIds: tombstones,
  }
}

export function parseCloudSyncPayload(raw: unknown): CloudSyncPayload | null {
  if (!isRecord(raw)) return null
  const dataSource = isRecord(raw.data) ? raw.data : null
  if (!dataSource) return null

  const snapshot: ToraDatabaseSnapshot = {
    folders: Array.isArray(dataSource.folders) ? (dataSource.folders as Folder[]) : [],
    lessons: Array.isArray(dataSource.lessons) ? (dataSource.lessons as Lesson[]) : [],
    attempts: Array.isArray(dataSource.attempts) ? (dataSource.attempts as Attempt[]) : [],
    savedQuestions: Array.isArray(dataSource.savedQuestions)
      ? (dataSource.savedQuestions as SavedQuestion[])
      : [],
    notes: Array.isArray(dataSource.notes) ? (dataSource.notes as QuestionNote[]) : [],
  }

  return {
    schemaVersion: 1,
    syncedAt: typeof raw.syncedAt === 'number' && Number.isFinite(raw.syncedAt) ? raw.syncedAt : 0,
    settingsUpdatedAt:
      typeof raw.settingsUpdatedAt === 'number' && Number.isFinite(raw.settingsUpdatedAt)
        ? raw.settingsUpdatedAt
        : 0,
    data: snapshot,
    settings: isRecord(raw.settings)
      ? normalizeUserSettings(raw.settings)
      : { ...DEFAULT_USER_SETTINGS },
    deletedIds: normalizeTombstones(raw.deletedIds),
  }
}

export function getImageExtensionFromDataUrl(dataUrl: string): string {
  const match = /^data:image\/([a-zA-Z0-9+.-]+);base64,/i.exec(dataUrl)
  if (!match) return 'webp'
  const subtype = match[1].toLowerCase()
  if (subtype === 'jpeg') return 'jpg'
  if (subtype === 'webp' || subtype === 'png' || subtype === 'gif') return subtype
  return 'webp'
}

export function buildCloudImagePath(
  userId: string,
  imageId: string,
  dataUrl: string,
): string {
  const safeImageId = imageId.replace(/[^a-zA-Z0-9_-]/g, '_')
  const ext = getImageExtensionFromDataUrl(dataUrl)
  return `${userId}/${safeImageId}.${ext}`
}

export function dataUrlToBlob(dataUrl: string): Blob | null {
  try {
    const match = /^data:([^;]+);base64,(.+)$/i.exec(dataUrl)
    if (!match) return null
    const mimeType = match[1]
    const base64 = match[2]
    const binary = atob(base64)
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i)
    }
    return new Blob([bytes], { type: mimeType })
  } catch {
    return null
  }
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result)
      } else {
        reject(new Error('Không thể chuyển ảnh về định dạng cục bộ.'))
      }
    }
    reader.onerror = () => {
      reject(reader.error ?? new Error('Không thể đọc dữ liệu ảnh.'))
    }
    reader.readAsDataURL(blob)
  })
}

async function uploadMissingImages(
  client: SupabaseClient,
  userId: string,
  snapshot: ToraDatabaseSnapshot,
): Promise<{
  snapshotWithPaths: ToraDatabaseSnapshot
  uploadedImages: number
  failedImages: number
}> {
  let uploadedImages = 0
  let failedImages = 0

  const uploadOne = async (img: QuestionImage): Promise<QuestionImage> => {
    if (img.storagePath || !img.dataUrl.startsWith('data:image/')) {
      return img
    }
    const blob = dataUrlToBlob(img.dataUrl)
    if (!blob) {
      failedImages += 1
      return img
    }
    const storagePath = buildCloudImagePath(userId, img.id, img.dataUrl)
    const { error } = await client.storage
      .from(CLOUD_IMAGES_BUCKET)
      .upload(storagePath, blob, {
        contentType: blob.type || 'image/webp',
        upsert: true,
      })
    if (error) {
      failedImages += 1
      return img
    }
    uploadedImages += 1
    return { ...img, storagePath }
  }

  const nextLessons: Lesson[] = []
  for (const lesson of snapshot.lessons) {
    const nextQuestions = []
    for (const q of lesson.questions) {
      if (!q.images || q.images.length === 0) {
        nextQuestions.push(q)
        continue
      }
      const nextImages: QuestionImage[] = []
      for (const img of q.images) {
        nextImages.push(await uploadOne(img))
      }
      nextQuestions.push({ ...q, images: nextImages })
    }
    nextLessons.push({ ...lesson, questions: nextQuestions })
  }

  const nextNotes: QuestionNote[] = []
  for (const note of snapshot.notes) {
    if (!note.images || note.images.length === 0) {
      nextNotes.push(note)
      continue
    }
    const nextImages: QuestionImage[] = []
    for (const img of note.images) {
      nextImages.push(await uploadOne(img))
    }
    nextNotes.push({ ...note, images: nextImages })
  }

  return {
    snapshotWithPaths: {
      ...snapshot,
      lessons: nextLessons,
      notes: nextNotes,
    },
    uploadedImages,
    failedImages,
  }
}

async function downloadMissingImages(
  client: SupabaseClient,
  snapshot: ToraDatabaseSnapshot,
): Promise<ToraDatabaseSnapshot> {
  const downloadedCache = new Map<string, string>()

  const hydrateOne = async (img: QuestionImage): Promise<QuestionImage> => {
    if (img.dataUrl || !img.storagePath) {
      return img
    }
    const cached = downloadedCache.get(img.storagePath)
    if (cached) {
      return { ...img, dataUrl: cached }
    }
    try {
      const { data, error } = await client.storage
        .from(CLOUD_IMAGES_BUCKET)
        .download(img.storagePath)
      if (error || !data) {
        return img
      }
      const dataUrl = await blobToDataUrl(data)
      downloadedCache.set(img.storagePath, dataUrl)
      return { ...img, dataUrl }
    } catch {
      return img
    }
  }

  const nextLessons: Lesson[] = []
  for (const lesson of snapshot.lessons) {
    const nextQuestions = []
    for (const q of lesson.questions) {
      if (!q.images || q.images.length === 0) {
        nextQuestions.push(q)
        continue
      }
      const nextImages: QuestionImage[] = []
      for (const img of q.images) {
        nextImages.push(await hydrateOne(img))
      }
      nextQuestions.push({ ...q, images: nextImages })
    }
    nextLessons.push({ ...lesson, questions: nextQuestions })
  }

  const nextNotes: QuestionNote[] = []
  for (const note of snapshot.notes) {
    if (!note.images || note.images.length === 0) {
      nextNotes.push(note)
      continue
    }
    const nextImages: QuestionImage[] = []
    for (const img of note.images) {
      nextImages.push(await hydrateOne(img))
    }
    nextNotes.push({ ...note, images: nextImages })
  }

  return {
    ...snapshot,
    lessons: nextLessons,
    notes: nextNotes,
  }
}

export async function pullAndMergeCloudState(
  client: SupabaseClient,
  userId: string,
  localSnapshot: ToraDatabaseSnapshot,
  localSettings: UserSettings,
  localSettingsUpdatedAt: number,
  localTombstones: SyncTombstones,
  now = Date.now(),
): Promise<PullMergeResult> {
  const { data, error } = await client
    .from(CLOUD_SYNC_TABLE)
    .select('user_id, schema_version, payload, updated_at')
    .eq('user_id', userId)
    .maybeSingle<CloudSyncRow>()

  if (error) {
    throw new Error(`Không thể tải dữ liệu đám mây: ${error.message}`)
  }

  if (!data) {
    return {
      snapshot: localSnapshot,
      settings: normalizeUserSettings(localSettings),
      settingsUpdatedAt: localSettingsUpdatedAt,
      tombstones: localTombstones,
      syncedAt: now,
      hasRemote: false,
    }
  }

  const remotePayload = parseCloudSyncPayload(data.payload)
  if (!remotePayload) {
    return {
      snapshot: localSnapshot,
      settings: normalizeUserSettings(localSettings),
      settingsUpdatedAt: localSettingsUpdatedAt,
      tombstones: localTombstones,
      syncedAt: now,
      hasRemote: false,
    }
  }

  const merged = mergeSnapshotsWithTombstones(
    localSnapshot,
    remotePayload.data,
    localTombstones,
    remotePayload.deletedIds,
    now,
  )

  const hydratedSnapshot = await downloadMissingImages(client, merged.snapshot)
  const mergedSettings = mergeSettingsByUpdatedAt(
    localSettings,
    localSettingsUpdatedAt,
    remotePayload.settings,
    remotePayload.settingsUpdatedAt,
  )

  return {
    snapshot: hydratedSnapshot,
    settings: mergedSettings.settings,
    settingsUpdatedAt: mergedSettings.updatedAt,
    tombstones: merged.tombstones,
    syncedAt: now,
    hasRemote: true,
  }
}

export async function pushLocalStateToCloud(
  client: SupabaseClient,
  userId: string,
  localSnapshot: ToraDatabaseSnapshot,
  localSettings: UserSettings,
  localSettingsUpdatedAt: number,
  localTombstones: SyncTombstones,
  now = Date.now(),
): Promise<PushCloudResult> {
  const { snapshotWithPaths, uploadedImages, failedImages } = await uploadMissingImages(
    client,
    userId,
    localSnapshot,
  )

  const payload = buildCloudSyncPayload(
    snapshotWithPaths,
    localSettings,
    localSettingsUpdatedAt,
    localTombstones,
    now,
  )

  const { error } = await client.from(CLOUD_SYNC_TABLE).upsert(
    {
      user_id: userId,
      schema_version: 1,
      payload,
      updated_at: new Date(now).toISOString(),
    },
    { onConflict: 'user_id' },
  )

  if (error) {
    throw new Error(`Không thể lưu dữ liệu lên đám mây: ${error.message}`)
  }

  return {
    snapshotWithPaths,
    syncedAt: now,
    uploadedImages,
    failedImages,
  }
}
