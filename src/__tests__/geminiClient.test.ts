import { describe, expect, it, vi } from 'vitest'
import {
  callGeminiWithFallback,
  FAST_LOOKUP_TIMEOUT_MS,
  filterAllowedGeminiModels,
  isAllowedGeminiModel,
  resolveGeminiApiKey,
  TIER_TIMEOUT_MS,
} from '../lib/geminiClient.ts'

describe('geminiClient', () => {
  it('filters out non-text, legacy, and locked models strictly', () => {
    const allowed = filterAllowedGeminiModels([
      'models/gemini-2.5-flash',
      'gemini-2.5-pro',
      'gemini-1.5-flash',
      'gemini-2.0-flash',
      'gemini-1.0-pro',
      'gemini-pro',
      'gemini-2.5-flash-image',
      'gemini-2.5-flash-tts',
      'gemini-2.5-live',
      'gemini-neon-exp',
      'gemini-carbon',
      'gemini-argon',
      'text-embedding-004',
      'imagen-3.0',
    ])

    expect(allowed).toEqual(['gemini-2.5-flash', 'gemini-2.5-pro'])
    expect(isAllowedGeminiModel('gemini-2.5-flash-lite')).toBe(true)
    expect(isAllowedGeminiModel('gemini-2.0-flash-exp')).toBe(false)
    expect(FAST_LOOKUP_TIMEOUT_MS).toBe(10_000)
    expect(TIER_TIMEOUT_MS.fast).toBe(12_000)
    expect(TIER_TIMEOUT_MS.advanced).toBe(16_000)
    expect(TIER_TIMEOUT_MS.deep).toBe(18_000)
  })

  it('returns missing_key immediately when no API key is provided', async () => {
    expect(resolveGeminiApiKey('   ')).toBeNull()
    const result = await callGeminiWithFallback({
      tier: 'fast',
      prompt: 'test',
      apiKey: '',
    })
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.code).toBe('missing_key')
  })

  it('fast-fails immediately on 401/403 without falling back to secondary models', async () => {
    const fetchMock = vi.fn(
      async () =>
        new Response(JSON.stringify({ error: { message: 'Invalid key' } }), {
          status: 403,
        }),
    )

    const result = await callGeminiWithFallback({
      tier: 'fast',
      prompt: 'Giải thích nút xoang',
      apiKey: 'fake-key',
      fetchImpl: fetchMock as unknown as typeof fetch,
    })

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.code).toBe('auth')
    expect(result.retryable).toBe(false)
  })

  it('falls back to secondary model on 429 and returns success', async () => {
    let callCount = 0
    const fetchMock = vi.fn(async () => {
      callCount += 1
      if (callCount === 1) {
        return new Response('rate limit', { status: 429 })
      }
      return new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [{ text: 'Nút xoang là chủ nhịp sinh lý của tim.' }],
              },
            },
          ],
        }),
        { status: 200 },
      )
    })

    const result = await callGeminiWithFallback({
      tier: 'fast',
      prompt: 'Giải thích nút xoang',
      apiKey: 'valid-looking-key',
      fetchImpl: fetchMock as unknown as typeof fetch,
    })

    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.model).toBe('gemini-2.5-flash')
    expect(result.text).toContain('Nút xoang')
  })
})
