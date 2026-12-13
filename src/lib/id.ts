let fallbackCounter = 0

export function createId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`
  }
  fallbackCounter += 1
  const timePart = Date.now().toString(36)
  const randPart = Math.random().toString(36).slice(2, 8)
  return `${prefix}-${timePart}-${fallbackCounter}-${randPart}`
}
