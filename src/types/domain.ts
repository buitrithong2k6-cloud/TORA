export interface BaseEntity {
  id: string
  createdAt: number
  updatedAt: number
}

export interface Folder extends BaseEntity {
  name: string
  parentId: string | null // null = Môn học (cấp 1); string = Thư mục con (cấp 2)
}

export interface LessonSection {
  id: string
  title: string
  summary: string
}

export type QuestionOptionKey = 'A' | 'B' | 'C' | 'D' | 'E'

export interface QuestionOption {
  key: QuestionOptionKey
  text: string
  explanation?: string
}

export type QuestionOrigin = 'minmin' | 'generated'
export type QuestionLevel = 'nho' | 'hieu' | 'van-dung' | 'van-dung-cao'
export type QuestionSourceType = 'giao-trinh' | 'slide' | 'minmin' | 'ngoai'

export interface QuestionSource {
  type: QuestionSourceType
  citation: string
  quote?: string
  url?: string
}

export interface QuestionImage {
  id: string
  dataUrl: string
  storagePath?: string
  caption?: string
  widthPercent?: number
}

export interface Question {
  id: string
  order: number
  sectionId: string
  prompt: string
  options: QuestionOption[]
  correctKey: QuestionOptionKey
  explanation: string
  origin?: QuestionOrigin
  level?: QuestionLevel
  basedOn?: string
  trapNote?: string
  source?: QuestionSource
  images?: QuestionImage[]
}

export interface Lesson extends BaseEntity {
  schemaVersion: 1
  title: string
  description?: string
  folderId: string | null // null = Chưa phân loại
  sections: LessonSection[]
  questions: Question[]
}

export type QuizMode = 'practice' | 'exam'
export type QuizScope = 'all' | 'wrong' | 'saved'

export interface AttemptAnswer {
  questionId: string
  selectedKey: QuestionOptionKey
  isCorrect: boolean
  answeredAt: number
}

export interface Attempt extends BaseEntity {
  lessonId: string
  mode: QuizMode
  scope: QuizScope
  shuffled: boolean
  questionIds: string[]
  answers: Record<string, AttemptAnswer>
  timeLimitSeconds: number | null // null = Không giới hạn
  elapsedSeconds: number
  status: 'in_progress' | 'completed'
  completedAt: number | null
}

export interface SavedQuestion extends BaseEntity {
  lessonId: string
  questionId: string
}

export interface QuestionNote extends BaseEntity {
  lessonId: string
  questionId: string
  content: string
  images?: QuestionImage[]
}

export type ColorPalette = 'berry' | 'sky'

export interface UserSettings {
  schemaVersion: 1
  theme: 'light' | 'dark'
  palette: ColorPalette
  passThreshold: number
  weakSectionThreshold: number
}

export interface ToraDatabaseSnapshot {
  folders: Folder[]
  lessons: Lesson[]
  attempts: Attempt[]
  savedQuestions: SavedQuestion[]
  notes: QuestionNote[]
}

export interface ToraBackupPayload {
  schemaVersion: 1
  exportedAt: number
  data: ToraDatabaseSnapshot
  settings?: Partial<UserSettings>
}

export interface LessonSectionBreakdown {
  section: LessonSection
  total: number
  correct: number
  wrong: number
  unanswered: number
  accuracyPercent: number
  isWeak: boolean
}

export type SyncCollectionName =
  | 'folders'
  | 'lessons'
  | 'attempts'
  | 'savedQuestions'
  | 'notes'

export type SyncTombstones = Record<SyncCollectionName, Record<string, number>>

export interface CloudSyncPayload {
  schemaVersion: 1
  syncedAt: number
  settingsUpdatedAt: number
  data: ToraDatabaseSnapshot
  settings: UserSettings
  deletedIds: SyncTombstones
}

export type CloudSyncState =
  | 'unconfigured'
  | 'signed_out'
  | 'idle'
  | 'syncing'
  | 'synced'
  | 'error'

export interface CloudSyncUser {
  id: string
  email: string | null
  fullName: string | null
  avatarUrl: string | null
}

