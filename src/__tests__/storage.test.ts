import { describe, expect, it } from 'vitest'
import { createSampleMedicalSeed } from '../lib/sampleLesson.ts'
import {
  applyDeleteFolderSafe,
  applyDeleteLessonCascade,
  applyToggleSavedQuestion,
  createEmptySnapshot,
  createToraStorage,
} from '../lib/storage.ts'
import type { Folder, Lesson, ToraDatabaseSnapshot } from '../types/index.ts'

function createTestLesson(id: string, folderId: string | null): Lesson {
  return {
    id,
    schemaVersion: 1,
    title: `Lesson ${id}`,
    folderId,
    sections: [{ id: 's1', title: 'S1', summary: '' }],
    questions: [
      {
        id: 'q1',
        order: 1,
        sectionId: 's1',
        prompt: 'P1',
        options: [
          { key: 'A', text: 'A' },
          { key: 'B', text: 'B' },
        ],
        correctKey: 'A',
        explanation: 'E1',
      },
    ],
    createdAt: 100,
    updatedAt: 100,
  }
}

describe('storage domain safety rules', () => {
  it('preserves 100% lessons when deleting a child folder (moves to parent subject)', () => {
    const parent: Folder = {
      id: 'f-parent',
      name: 'Nội khoa',
      parentId: null,
      createdAt: 1,
      updatedAt: 1,
    }
    const child: Folder = {
      id: 'f-child',
      name: 'Chương 1',
      parentId: 'f-parent',
      createdAt: 2,
      updatedAt: 2,
    }
    const snapshot: ToraDatabaseSnapshot = {
      ...createEmptySnapshot(),
      folders: [parent, child],
      lessons: [createTestLesson('l-1', 'f-child')],
    }

    const next = applyDeleteFolderSafe(snapshot, 'f-child', 999)
    expect(next.folders).toHaveLength(1)
    expect(next.folders[0]?.id).toBe('f-parent')
    expect(next.lessons).toHaveLength(1)
    expect(next.lessons[0]?.folderId).toBe('f-parent')
    expect(next.lessons[0]?.updatedAt).toBe(999)
    // Immutability check
    expect(snapshot.lessons[0]?.folderId).toBe('f-child')
  })

  it('preserves 100% lessons when deleting a parent subject (moves to uncategorized null)', () => {
    const parent: Folder = {
      id: 'f-parent',
      name: 'Nội khoa',
      parentId: null,
      createdAt: 1,
      updatedAt: 1,
    }
    const child: Folder = {
      id: 'f-child',
      name: 'Chương 1',
      parentId: 'f-parent',
      createdAt: 2,
      updatedAt: 2,
    }
    const snapshot: ToraDatabaseSnapshot = {
      ...createEmptySnapshot(),
      folders: [parent, child],
      lessons: [
        createTestLesson('l-in-parent', 'f-parent'),
        createTestLesson('l-in-child', 'f-child'),
      ],
    }

    const next = applyDeleteFolderSafe(snapshot, 'f-parent', 500)
    expect(next.folders).toHaveLength(0)
    expect(next.lessons).toHaveLength(2)
    expect(next.lessons.every((l) => l.folderId === null)).toBe(true)
  })

  it('deletes a lesson along with its dependent attempts, saved questions, and notes only', () => {
    const snapshot: ToraDatabaseSnapshot = {
      folders: [],
      lessons: [createTestLesson('l-1', null), createTestLesson('l-2', null)],
      attempts: [
        {
          id: 'a-1',
          lessonId: 'l-1',
          mode: 'practice',
          scope: 'all',
          shuffled: false,
          questionIds: ['q1'],
          answers: {},
          timeLimitSeconds: null,
          elapsedSeconds: 10,
          status: 'in_progress',
          completedAt: null,
          createdAt: 1,
          updatedAt: 1,
        },
        {
          id: 'a-2',
          lessonId: 'l-2',
          mode: 'exam',
          scope: 'all',
          shuffled: false,
          questionIds: ['q1'],
          answers: {},
          timeLimitSeconds: 60,
          elapsedSeconds: 5,
          status: 'in_progress',
          completedAt: null,
          createdAt: 1,
          updatedAt: 1,
        },
      ],
      savedQuestions: [
        { id: 's-1', lessonId: 'l-1', questionId: 'q1', createdAt: 1, updatedAt: 1 },
        { id: 's-2', lessonId: 'l-2', questionId: 'q1', createdAt: 1, updatedAt: 1 },
      ],
      notes: [
        {
          id: 'n-1',
          lessonId: 'l-1',
          questionId: 'q1',
          content: 'Note 1',
          createdAt: 1,
          updatedAt: 1,
        },
        {
          id: 'n-2',
          lessonId: 'l-2',
          questionId: 'q1',
          content: 'Note 2',
          createdAt: 1,
          updatedAt: 1,
        },
      ],
    }

    const next = applyDeleteLessonCascade(snapshot, 'l-1')
    expect(next.lessons.map((l) => l.id)).toEqual(['l-2'])
    expect(next.attempts.map((a) => a.id)).toEqual(['a-2'])
    expect(next.savedQuestions.map((s) => s.id)).toEqual(['s-2'])
    expect(next.notes.map((n) => n.id)).toEqual(['n-2'])
  })

  it('toggles saved question cleanly and falls back to memory mode when IndexedDB is unavailable', async () => {
    const base = createEmptySnapshot()
    const first = applyToggleSavedQuestion(base, 'l-1', 'q-1', 100)
    expect(first.saved).toBe(true)
    expect(first.nextSnapshot.savedQuestions).toHaveLength(1)

    const second = applyToggleSavedQuestion(first.nextSnapshot, 'l-1', 'q-1', 200)
    expect(second.saved).toBe(false)
    expect(second.nextSnapshot.savedQuestions).toHaveLength(0)

    const storage = createToraStorage(undefined)
    const { status } = await storage.init()
    expect(status.mode).toBe('memory')
    expect(status.warning).toBeTruthy()
  })

  it('creates sample medical seed with Nội khoa folder and Tim mạch lesson', () => {
    const seed = createSampleMedicalSeed([])
    expect(seed.newFolder?.name).toBe('Nội khoa')
    expect(seed.lesson.title).toContain('Tim mạch')
    expect(seed.lesson.questions.length).toBeGreaterThanOrEqual(5)
  })
})
