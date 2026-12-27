import { describe, expect, it } from 'vitest'
import {
  buildCloudImagePath,
  buildCloudSyncPayload,
  createEmptyTombstones,
  getImageExtensionFromDataUrl,
  mergeEntitiesByUpdatedAt,
  mergeSettingsByUpdatedAt,
  mergeSnapshotsWithTombstones,
  mergeTombstones,
  parseCloudSyncPayload,
  recordTombstones,
  stripImageDataUrlsForCloud,
} from '../lib/cloudSyncService.ts'
import { isValidSupabaseUrl } from '../lib/supabaseClient.ts'
import type {
  Folder,
  Lesson,
  QuestionNote,
  ToraDatabaseSnapshot,
  UserSettings,
} from '../types/index.ts'

const baseSettings: UserSettings = {
  schemaVersion: 1,
  theme: 'light',
  palette: 'berry',
  passThreshold: 80,
  weakSectionThreshold: 70,
}

function makeFolder(id: string, name: string, updatedAt: number): Folder {
  return { id, name, parentId: null, createdAt: 100, updatedAt }
}

function makeLesson(id: string, updatedAt: number, dataUrl = '', storagePath?: string): Lesson {
  return {
    schemaVersion: 1,
    id,
    title: `Lesson ${id}`,
    folderId: null,
    createdAt: 100,
    updatedAt,
    sections: [{ id: 's1', title: 'Mục 1', summary: 'Tóm tắt' }],
    questions: [
      {
        id: 'q1',
        order: 1,
        sectionId: 's1',
        prompt: 'Câu hỏi mẫu?',
        options: [
          { key: 'A', text: 'A' },
          { key: 'B', text: 'B' },
        ],
        correctKey: 'A',
        explanation: 'Giải thích',
        images: [
          {
            id: 'img-1',
            dataUrl,
            ...(storagePath ? { storagePath } : {}),
            caption: 'ECG',
            widthPercent: 75,
          },
        ],
      },
    ],
  }
}

describe('cloudSyncService', () => {
  it('validates Supabase URLs strictly', () => {
    expect(isValidSupabaseUrl('https://abcxyz.supabase.co')).toBe(true)
    expect(isValidSupabaseUrl('http://localhost:54321')).toBe(true)
    expect(isValidSupabaseUrl('ftp://example.com')).toBe(false)
    expect(isValidSupabaseUrl('')).toBe(false)
    expect(isValidSupabaseUrl('not-a-url')).toBe(false)
  })

  it('merges entities with Last-Write-Wins, tie preferring local, and tombstone handling', () => {
    const local = [
      makeFolder('f1', 'Local New', 300),
      makeFolder('f2', 'Remote New Local', 150),
      makeFolder('f3', 'Tie Local', 200),
      makeFolder('f4', 'Resurrected', 500),
    ]
    const remote = [
      makeFolder('f1', 'Remote Old', 200),
      makeFolder('f2', 'Remote Wins', 400),
      makeFolder('f3', 'Tie Remote', 200),
      makeFolder('f4', 'Deleted Earlier', 250),
      makeFolder('f5', 'Deleted On Local', 200),
      makeFolder('f6', 'Only Remote', 300),
    ]
    const tombstones = {
      f4: 300, // older than local updatedAt 500 -> keep f4
      f5: 250, // newer than remote updatedAt 200 -> remove f5
    }

    const merged = mergeEntitiesByUpdatedAt(local, remote, tombstones)
    const byId = new Map(merged.map((item) => [item.id, item.name]))

    expect(byId.get('f1')).toBe('Local New')
    expect(byId.get('f2')).toBe('Remote Wins')
    expect(byId.get('f3')).toBe('Tie Local')
    expect(byId.get('f4')).toBe('Resurrected')
    expect(byId.has('f5')).toBe(false)
    expect(byId.get('f6')).toBe('Only Remote')
  })

  it('prunes expired tombstones and keeps max deletedAt', () => {
    const now = 1_000_000
    const local = recordTombstones(
      recordTombstones(createEmptyTombstones(), 'notes', ['n1'], now - 500),
      'notes',
      ['n-old'],
      100,
    )
    const remote = recordTombstones(createEmptyTombstones(), 'notes', ['n1', 'n2'], now - 100)

    const merged = mergeTombstones(local, remote, now, 10_000)

    expect(merged.notes['n1']).toBe(now - 100)
    expect(merged.notes['n2']).toBe(now - 100)
    expect(merged.notes['n-old']).toBeUndefined()
  })

  it('strips image dataUrls for cloud payload without mutating local snapshot and excludes geminiApiKey', () => {
    const localSnapshot: ToraDatabaseSnapshot = {
      folders: [],
      lessons: [makeLesson('l1', 100, 'data:image/webp;base64,AAA', 'u1/img-1.webp')],
      attempts: [],
      savedQuestions: [],
      notes: [
        {
          id: 'n1',
          lessonId: 'l1',
          questionId: 'q1',
          content: 'Note',
          createdAt: 10,
          updatedAt: 20,
          images: [
            {
              id: 'nimg-1',
              dataUrl: 'data:image/jpeg;base64,BBB',
              storagePath: 'u1/nimg-1.jpg',
              widthPercent: 50,
            },
          ],
        } satisfies QuestionNote,
      ],
    }

    const stripped = stripImageDataUrlsForCloud(localSnapshot)
    expect(stripped.lessons[0].questions[0].images?.[0].dataUrl).toBe('')
    expect(stripped.lessons[0].questions[0].images?.[0].storagePath).toBe('u1/img-1.webp')
    expect(stripped.lessons[0].questions[0].images?.[0].widthPercent).toBe(75)
    expect(stripped.notes[0].images?.[0].dataUrl).toBe('')
    expect(stripped.notes[0].images?.[0].storagePath).toBe('u1/nimg-1.jpg')

    // Original local snapshot remains intact
    expect(localSnapshot.lessons[0].questions[0].images?.[0].dataUrl).toBe(
      'data:image/webp;base64,AAA',
    )

    const payload = buildCloudSyncPayload(
      localSnapshot,
      baseSettings,
      1234,
      createEmptyTombstones(),
      5678,
    )
    const raw = JSON.stringify(payload)
    expect(raw).not.toContain('geminiApiKey')
    expect(raw).not.toContain('data:image/webp;base64,AAA')

    const parsed = parseCloudSyncPayload(JSON.parse(raw) as unknown)
    expect(parsed).not.toBeNull()
    expect(parsed?.settingsUpdatedAt).toBe(1234)
    expect(parsed?.settings.palette).toBe('berry')
  })

  it('preserves local image dataUrl when remote lesson wins with stripped image', () => {
    const localSnapshot: ToraDatabaseSnapshot = {
      folders: [],
      lessons: [makeLesson('l1', 100, 'data:image/webp;base64,LOCAL', 'u1/img-1.webp')],
      attempts: [],
      savedQuestions: [],
      notes: [],
    }
    const remoteSnapshot: ToraDatabaseSnapshot = {
      folders: [],
      lessons: [makeLesson('l1', 500, '', 'u1/img-1.webp')],
      attempts: [],
      savedQuestions: [],
      notes: [],
    }

    const merged = mergeSnapshotsWithTombstones(
      localSnapshot,
      remoteSnapshot,
      createEmptyTombstones(),
      createEmptyTombstones(),
    )

    expect(merged.snapshot.lessons[0].updatedAt).toBe(500)
    expect(merged.snapshot.lessons[0].questions[0].images?.[0].dataUrl).toBe(
      'data:image/webp;base64,LOCAL',
    )
  })

  it('merges settings by settingsUpdatedAt', () => {
    const remoteSettings: UserSettings = {
      ...baseSettings,
      theme: 'dark',
      palette: 'sky',
    }

    const remoteWins = mergeSettingsByUpdatedAt(baseSettings, 100, remoteSettings, 200)
    expect(remoteWins.settings.theme).toBe('dark')
    expect(remoteWins.settings.palette).toBe('sky')
    expect(remoteWins.updatedAt).toBe(200)

    const localWins = mergeSettingsByUpdatedAt(baseSettings, 300, remoteSettings, 200)
    expect(localWins.settings.theme).toBe('light')
    expect(localWins.settings.palette).toBe('berry')
    expect(localWins.updatedAt).toBe(300)
  })

  it('derives safe cloud storage paths and extensions from dataUrls', () => {
    expect(getImageExtensionFromDataUrl('data:image/jpeg;base64,abc')).toBe('jpg')
    expect(getImageExtensionFromDataUrl('data:image/webp;base64,abc')).toBe('webp')
    expect(getImageExtensionFromDataUrl('data:image/png;base64,abc')).toBe('png')
    expect(buildCloudImagePath('user-1', 'img/1:a', 'data:image/jpeg;base64,abc')).toBe(
      'user-1/img_1_a.jpg',
    )
  })
})
