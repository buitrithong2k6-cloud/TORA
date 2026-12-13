import { describe, expect, it, vi } from 'vitest'
import {
  callGeminiJson,
  callGeminiWithFallback,
  cleanGeminiJsonText,
  clearDiscoveredModelsCache,
  clearStoredGeminiApiKey,
  FAST_LOOKUP_TIMEOUT_MS,
  filterAllowedGeminiModels,
  GeminiClientError,
  getStoredGeminiApiKey,
  isAllowedGeminiModel,
  rankModelsForTier,
  resolveGeminiApiKey,
  saveStoredGeminiApiKey,
  TIER_MODEL_KEYWORDS,
  TIER_TIMEOUT_MS,
  TORA_GEMINI_KEY_STORAGE,
  type KeyStorageLike,
} from '../lib/geminiClient.ts'

function createMemoryKeyStorage(): KeyStorageLike {
  const map = new Map<string, string>()
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value)
    },
    removeItem: (key) => {
      map.delete(key)
    },
  }
}

describe('geminiClient (NEWone Client-side BYOK)', () => {
  it('filters out non-text, legacy, and locked models strictly and exposes exact tier chains', () => {
    const allowed = filterAllowedGeminiModels([
      'models/gemini-3.1-flash-lite',
      'gemini-2.5-flash',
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

    expect(allowed).toEqual(['gemini-3.1-flash-lite', 'gemini-2.5-flash'])
    expect(isAllowedGeminiModel('gemini-4-hydrogen')).toBe(true)
    expect(isAllowedGeminiModel('gemini-2.0-flash-exp')).toBe(false)
    expect(TIER_MODEL_KEYWORDS.fast[0]).toBe('gemini-3.1-flash-lite')
    expect(TIER_MODEL_KEYWORDS.advanced[0]).toBe('gemini-3.8-flash')
    expect(TIER_MODEL_KEYWORDS.deep[0]).toBe('gemini-4-hydrogen')
    expect(FAST_LOOKUP_TIMEOUT_MS).toBe(10_000)
    expect(TIER_TIMEOUT_MS.fast).toBe(15_000)
    expect(TIER_TIMEOUT_MS.advanced).toBe(30_000)
    expect(TIER_TIMEOUT_MS.deep).toBe(35_000)
  })

  it('sanitizes invisible characters when storing/reading API key and handles storage errors safely', () => {
    const storage = createMemoryKeyStorage()
    expect(saveStoredGeminiApiKey('  AIza-Test\u200B\n123  ', storage)).toBe(true)
    expect(storage.getItem(TORA_GEMINI_KEY_STORAGE)).toBe('AIza-Test123')
    expect(getStoredGeminiApiKey(storage)).toBe('AIza-Test123')
    expect(clearStoredGeminiApiKey(storage)).toBe(true)
    expect(getStoredGeminiApiKey(storage)).toBe('')

    const throwingStorage: KeyStorageLike = {
      getItem: () => {
        throw new Error('SecurityError')
      },
      setItem: () => {
        throw new Error('QuotaExceededError')
      },
      removeItem: () => {
        throw new Error('SecurityError')
      },
    }
    expect(getStoredGeminiApiKey(throwingStorage)).toBe('')
    expect(saveStoredGeminiApiKey('abc', throwingStorage)).toBe(false)
    expect(clearStoredGeminiApiKey(throwingStorage)).toBe(false)
  })

  it('returns MISSING_KEY immediately when no API key is provided', async () => {
    expect(resolveGeminiApiKey('   ')).toBeNull()
    const result = await callGeminiWithFallback({
      tier: 'fast',
      prompt: 'test',
      apiKey: '',
    })
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.code).toBe('MISSING_KEY')
  })

  it('discovers real available models via ListModels and ranks them by tier keywords', async () => {
    clearDiscoveredModelsCache()

    const ranked = rankModelsForTier(
      [
        'models/gemini-2.5-flash',
        'models/gemini-3.1-flash-lite-preview',
        'models/gemini-2.0-flash',
        'models/gemini-2.5-flash-image',
      ],
      'advanced',
    )
    expect(ranked).toEqual([
      'gemini-3.1-flash-lite-preview',
      'gemini-2.5-flash',
    ])

    const fetchMock = vi.fn(async (url: string | URL | Request) => {
      const urlStr = String(url)
      if (!urlStr.includes(':generateContent')) {
        return new Response(
          JSON.stringify({
            models: [
              {
                name: 'models/gemini-2.5-flash',
                supportedGenerationMethods: ['generateContent'],
              },
              {
                name: 'models/gemini-3.1-flash-lite-preview',
                supportedGenerationMethods: ['generateContent'],
              },
            ],
          }),
          { status: 200 },
        )
      }
      return new Response(
        JSON.stringify({
          candidates: [
            { content: { parts: [{ text: 'Khoảng PR bình thường 0.12-0.20s.' }] } },
          ],
        }),
        { status: 200 },
      )
    })

    const result = await callGeminiWithFallback({
      tier: 'advanced',
      prompt: 'Giải thích khoảng PR',
      apiKey: 'AIza-DiscoveryKey',
      fetchImpl: fetchMock as unknown as typeof fetch,
      sleepImpl: async () => {},
    })

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.model).toBe('gemini-3.1-flash-lite-preview')
    expect(result.text).toContain('Khoảng PR')
  })

  it('sends ?key= query param without x-goog-api-key header and fast-fails on 401/403', async () => {
    const fetchMock = vi.fn(
      async () =>
        new Response(JSON.stringify({ error: { message: 'Invalid key' } }), {
          status: 403,
        }),
    )

    const result = await callGeminiWithFallback({
      tier: 'fast',
      prompt: 'Giải thích nút xoang',
      apiKey: 'AIza-FakeKey',
      skipModelDiscovery: true,
      fetchImpl: fetchMock as unknown as typeof fetch,
      sleepImpl: async () => {},
    })

    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [calledUrl, calledInit] = fetchMock.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ]
    expect(calledUrl).toContain('?key=AIza-FakeKey')
    expect(calledInit.headers).toEqual({ 'Content-Type': 'application/json' })
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.code).toBe('AUTH_ERROR')
    expect(result.retryable).toBe(false)
  })

  it('skips 404 immediately without sleep, backs off on 429, and falls back cleanly', async () => {
    let callCount = 0
    const sleepMock = vi.fn(async () => {})
    const fetchMock = vi.fn(async () => {
      callCount += 1
      if (callCount === 1) {
        return new Response('not found', { status: 404 })
      }
      if (callCount === 2) {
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
      skipModelDiscovery: true,
      fetchImpl: fetchMock as unknown as typeof fetch,
      sleepImpl: sleepMock,
    })

    expect(fetchMock).toHaveBeenCalledTimes(3)
    expect(sleepMock).toHaveBeenCalledTimes(1)
    expect(sleepMock).toHaveBeenCalledWith(500)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.model).toBe('gemini-2.5-flash-lite')
    expect(result.usedModel).toBe('gemini-2.5-flash-lite')
    expect(result.latencyMs).toBeGreaterThanOrEqual(0)
    expect(result.text).toContain('Nút xoang')
  })

  it('jumps directly to flash-lite when a heavier model hits AbortError timeout', async () => {
    const calledModels: string[] = []
    const fetchMock = vi.fn(async (url: string | URL | Request) => {
      const urlStr = String(url)
      calledModels.push(urlStr)
      if (urlStr.includes('gemini-3.8-flash')) {
        const abortErr = new Error('Aborted')
        abortErr.name = 'AbortError'
        throw abortErr
      }
      return new Response(
        JSON.stringify({
          candidates: [
            { content: { parts: [{ text: 'Đóng van nhĩ thất tạo tiếng T1.' }] } },
          ],
        }),
        { status: 200 },
      )
    })

    const result = await callGeminiWithFallback({
      tier: 'advanced',
      prompt: 'Tiếng T1 là gì?',
      apiKey: 'AIza-Key',
      skipModelDiscovery: true,
      fetchImpl: fetchMock as unknown as typeof fetch,
      sleepImpl: async () => {},
    })

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(calledModels).toHaveLength(2)
    expect(result.model).toBe('gemini-3.1-flash-lite')
  })

  it('cleans markdown code fences and parses structured JSON via callGeminiJson', async () => {
    expect(cleanGeminiJsonText('```json\n{"ok":true}\n```')).toBe('{"ok":true}')

    const fetchMock = vi.fn(
      async () =>
        new Response(
          JSON.stringify({
            candidates: [
              {
                content: {
                  parts: [{ text: '```json\n{"term":"SA node","score":95}\n```' }],
                },
              },
            ],
          }),
          { status: 200 },
        ),
    )

    const parsed = await callGeminiJson<{ term: string; score: number }>({
      tier: 'fast',
      prompt: 'return json',
      apiKey: 'key-1',
      skipModelDiscovery: true,
      fetchImpl: fetchMock as unknown as typeof fetch,
      sleepImpl: async () => {},
    })

    expect(parsed).toEqual({ term: 'SA node', score: 95 })

    const badJsonFetch = vi.fn(
      async () =>
        new Response(
          JSON.stringify({
            candidates: [{ content: { parts: [{ text: 'not valid json' }] } }],
          }),
          { status: 200 },
        ),
    )

    await expect(
      callGeminiJson({
        tier: 'fast',
        prompt: 'return json',
        apiKey: 'key-1',
        skipModelDiscovery: true,
        fetchImpl: badJsonFetch as unknown as typeof fetch,
        sleepImpl: async () => {},
      }),
    ).rejects.toThrow(GeminiClientError)
  })
})
