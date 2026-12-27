import { describe, expect, it } from 'vitest'
import {
  computeTooltipPosition,
  getTourSteps,
  isTourCompleted,
  readCompletedTours,
  saveCompletedTour,
  TOUR_STORAGE_KEY,
} from '../lib/tour.ts'
import type { StorageLike } from '../lib/theme.ts'

function createMemoryStorage(): StorageLike {
  const data = new Map<string, string>()
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value)
    },
  }
}

describe('tour engine', () => {
  it('defines non-empty steps for library, quiz, and notes tours with unique ids', () => {
    for (const id of ['library', 'quiz', 'notes'] as const) {
      const steps = getTourSteps(id)
      expect(steps.length).toBeGreaterThan(0)
      const uniqueIds = new Set(steps.map((s) => s.id))
      expect(uniqueIds.size).toBe(steps.length)
      for (const step of steps) {
        expect(step.title.trim().length).toBeGreaterThan(0)
        expect(step.description.trim().length).toBeGreaterThan(0)
        expect(step.target.trim().length).toBeGreaterThan(0)
      }
    }
  })

  it('persists and reads completed tour flags safely', () => {
    const storage = createMemoryStorage()
    expect(isTourCompleted('library', storage)).toBe(false)
    expect(isTourCompleted('quiz', storage)).toBe(false)
    expect(isTourCompleted('notes', storage)).toBe(false)

    saveCompletedTour('library', storage)
    expect(isTourCompleted('library', storage)).toBe(true)
    expect(isTourCompleted('quiz', storage)).toBe(false)

    // Corrupt JSON fallback
    storage.setItem(TOUR_STORAGE_KEY, '{bad-json')
    expect(readCompletedTours(storage)).toEqual({
      library: false,
      quiz: false,
      notes: false,
    })
  })

  it('handles throwing localStorage gracefully', () => {
    const broken: StorageLike = {
      getItem: () => {
        throw new Error('denied')
      },
      setItem: () => {
        throw new Error('quota')
      },
    }
    expect(readCompletedTours(broken)).toEqual({
      library: false,
      quiz: false,
      notes: false,
    })
    expect(() => saveCompletedTour('notes', broken)).not.toThrow()
  })

  it('positions tooltip below target when space allows, above when near bottom, and clamps to edges', () => {
    const viewport = { width: 390, height: 844 }
    const tip = { width: 320, height: 180 }

    const below = computeTooltipPosition(
      { top: 40, left: 10, width: 80, height: 44 },
      viewport,
      tip,
      12,
    )
    expect(below.top).toBe(96)
    expect(below.left).toBe(12)

    const above = computeTooltipPosition(
      { top: 760, left: 300, width: 80, height: 44 },
      viewport,
      tip,
      12,
    )
    expect(above.top).toBe(568)
    expect(above.left).toBe(58)

    const centered = computeTooltipPosition(null, viewport, tip, 12)
    expect(centered.left).toBe(35)
    expect(centered.top).toBe(332)
  })
})
