export type AiTier = 'fast' | 'advanced' | 'deep'

export const TORA_GEMINI_KEY_STORAGE = 'tora_gemini_api_key'

export const FAST_LOOKUP_TIMEOUT_MS = 10_000
export const HEAVY_JSON_TIMEOUT_MS = 28_000

export const TIER_TIMEOUT_MS: Record<AiTier, number> = {
  fast: 15_000,
  advanced: 30_000,
  deep: 35_000,
}

export const TIER_MODEL_KEYWORDS: Record<AiTier, readonly string[]> = {
  fast: [
    'gemini-3.1-flash-lite',
    'gemini-3.5-flash-lite',
    'gemini-2.5-flash-lite',
    'gemini-3-flash',
    'gemini-2.5-flash',
  ],
  advanced: [
    'gemini-3.8-flash',
    'gemini-3.6-flash',
    'gemini-3-flash',
    'gemini-3.1-flash-lite',
    'gemini-3.5-flash-lite',
  ],
  deep: [
    'gemini-4-hydrogen',
    'gemini-3.8-flash',
    'gemini-3.1-flash-lite',
    'gemini-3.5-flash-lite',
  ],
}

const EXCLUDED_SUBSTRINGS = [
  '-image',
  '-tts',
  '-live',
  '-audio',
  '-transcribe',
  'embedding',
  'imagen',
  'veo',
  'lyria',
  'robotics',
  'computer-use',
  'aqa',
  'gemini-1.0',
  'gemini-1.5',
  'gemini-2.0',
  'neon',
  'carbon',
  'argon',
] as const

const FAILOVER_BACKOFF_MS = 500
const MIN_ATTEMPT_BUDGET_MS = 1_500
const GEMINI_API_BASE =
  'https://generativelanguage.googleapis.com/v1beta/models'

export interface KeyStorageLike {
  getItem: (key: string) => string | null
  setItem: (key: string, value: string) => void
  removeItem: (key: string) => void
}

export type GeminiClientErrorCode =
  | 'MISSING_KEY'
  | 'AUTH_ERROR'
  | 'RATE_LIMIT'
  | 'TIMEOUT'
  | 'JSON_PARSE_ERROR'
  | 'NETWORK_ERROR'

export class GeminiClientError extends Error {
  readonly code: GeminiClientErrorCode
  readonly status?: number

  constructor(code: GeminiClientErrorCode, message: string, status?: number) {
    super(message)
    this.name = 'GeminiClientError'
    this.code = code
    this.status = status
  }
}

export function sanitizeApiKey(raw: string): string {
  return raw.trim().replace(/[^\x21-\x7E]/g, '')
}

export function getStoredGeminiApiKey(storage?: KeyStorageLike): string {
  try {
    const target =
      storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined)
    if (!target) return ''
    const raw = target.getItem(TORA_GEMINI_KEY_STORAGE)
    return typeof raw === 'string' ? sanitizeApiKey(raw) : ''
  } catch {
    return ''
  }
}

export function saveStoredGeminiApiKey(
  apiKey: string,
  storage?: KeyStorageLike,
): boolean {
  try {
    const target =
      storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined)
    if (!target) return false
    const cleaned = typeof apiKey === 'string' ? sanitizeApiKey(apiKey) : ''
    if (!cleaned) {
      target.removeItem(TORA_GEMINI_KEY_STORAGE)
    } else {
      target.setItem(TORA_GEMINI_KEY_STORAGE, cleaned)
    }
    return true
  } catch {
    return false
  }
}

export function clearStoredGeminiApiKey(storage?: KeyStorageLike): boolean {
  try {
    const target =
      storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined)
    if (!target) return false
    target.removeItem(TORA_GEMINI_KEY_STORAGE)
    return true
  } catch {
    return false
  }
}

export function resolveGeminiApiKey(
  explicitKey?: string,
  storage?: KeyStorageLike,
): string | null {
  const candidate =
    typeof explicitKey === 'string'
      ? sanitizeApiKey(explicitKey)
      : getStoredGeminiApiKey(storage)
  return candidate.length > 0 ? candidate : null
}

export function normalizeModelId(rawModel: string): string {
  return rawModel.trim().replace(/^models\//i, '').toLowerCase()
}

export function isAllowedGeminiModel(rawModel: string): boolean {
  const normalized = normalizeModelId(rawModel)
  if (!normalized || !normalized.includes('gemini')) {
    return false
  }
  if (normalized === 'gemini-pro' || normalized.startsWith('gemini-pro-')) {
    return false
  }
  for (const blocked of EXCLUDED_SUBSTRINGS) {
    if (normalized.includes(blocked)) {
      return false
    }
  }
  return true
}

export function filterAllowedGeminiModels(models: readonly string[]): string[] {
  const seen = new Set<string>()
  const result: string[] = []
  for (const raw of models) {
    const id = normalizeModelId(raw)
    if (isAllowedGeminiModel(id) && !seen.has(id)) {
      seen.add(id)
      result.push(id)
    }
  }
  return result
}

export function rankModelsForTier(
  availableModels: readonly string[],
  tier: AiTier,
): string[] {
  const allowed = filterAllowedGeminiModels(availableModels)
  if (allowed.length === 0) return []

  const keywords = TIER_MODEL_KEYWORDS[tier]
  const ordered: string[] = []
  const used = new Set<string>()

  for (const keyword of keywords) {
    const kw = keyword.toLowerCase()
    for (const modelId of allowed) {
      if (!used.has(modelId) && modelId.includes(kw)) {
        used.add(modelId)
        ordered.push(modelId)
      }
    }
  }

  // Fallback sang các model flash hợp lệ còn lại, rồi tới các model text hợp lệ khác
  for (const modelId of allowed) {
    if (!used.has(modelId) && modelId.includes('flash')) {
      used.add(modelId)
      ordered.push(modelId)
    }
  }
  for (const modelId of allowed) {
    if (!used.has(modelId)) {
      used.add(modelId)
      ordered.push(modelId)
    }
  }

  return ordered
}

interface DiscoveredModelsCacheEntry {
  models: string[]
  expiresAt: number
}

const DISCOVERY_CACHE_TTL_MS = 5 * 60_000
const DISCOVERY_TIMEOUT_MS = 4_000
const discoveredModelsCache = new Map<string, DiscoveredModelsCacheEntry>()

export function clearDiscoveredModelsCache(): void {
  discoveredModelsCache.clear()
}

interface GeminiListModelsResponse {
  models?: Array<{
    name?: string
    supportedGenerationMethods?: string[]
  }>
}

type DiscoveryResult =
  | { ok: true; models: string[] }
  | { ok: false; authStatus?: number }

async function discoverAvailableModels(
  apiKey: string,
  fetchImpl: typeof fetch,
): Promise<DiscoveryResult> {
  const cached = discoveredModelsCache.get(apiKey)
  if (cached && cached.expiresAt > Date.now()) {
    return { ok: true, models: cached.models }
  }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), DISCOVERY_TIMEOUT_MS)

  try {
    const response = await fetchImpl(
      `${GEMINI_API_BASE}?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'GET',
        signal: controller.signal,
      },
    )

    if (response.status === 401 || response.status === 403) {
      return { ok: false, authStatus: response.status }
    }
    if (!response.ok) {
      return { ok: false }
    }

    const payload = (await response.json()) as GeminiListModelsResponse
    if (!Array.isArray(payload.models)) {
      return { ok: false }
    }

    const rawNames = payload.models
      .filter(
        (m) =>
          typeof m.name === 'string' &&
          (!Array.isArray(m.supportedGenerationMethods) ||
            m.supportedGenerationMethods.includes('generateContent')),
      )
      .map((m) => m.name as string)

    const allowed = filterAllowedGeminiModels(rawNames)
    if (allowed.length === 0) {
      return { ok: false }
    }

    discoveredModelsCache.set(apiKey, {
      models: allowed,
      expiresAt: Date.now() + DISCOVERY_CACHE_TTL_MS,
    })
    return { ok: true, models: allowed }
  } catch {
    return { ok: false }
  } finally {
    clearTimeout(timer)
  }
}

export function cleanGeminiJsonText(rawText: string): string {
  return rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim()
}

function defaultSleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms)
  })
}

export interface CallGeminiOptions {
  prompt: string
  systemInstruction?: string
  tier?: AiTier
  apiKey?: string
  timeoutMs?: number
  responseMimeType?: 'text/plain' | 'application/json'
  temperature?: number
  modelsOverride?: readonly string[]
  skipModelDiscovery?: boolean
  fetchImpl?: typeof fetch
  sleepImpl?: (ms: number) => Promise<void>
}

export type CallGeminiResult =
  | {
      ok: true
      text: string
      model: string
      usedModel: string
      tier: AiTier
      latencyMs: number
    }
  | {
      ok: false
      code: GeminiClientErrorCode
      message: string
      retryable: boolean
      statusCode?: number
    }

interface GeminiGenerateResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{
        text?: string
      }>
    }
  }>
}

function extractTextFromResponse(payload: GeminiGenerateResponse): string {
  const parts = payload.candidates?.[0]?.content?.parts
  if (!Array.isArray(parts)) {
    return ''
  }
  return parts
    .map((part) => (typeof part.text === 'string' ? part.text : ''))
    .join('')
    .trim()
}

export async function callGeminiWithFallback(
  options: CallGeminiOptions,
): Promise<CallGeminiResult> {
  const apiKey = resolveGeminiApiKey(options.apiKey)
  if (!apiKey) {
    return {
      ok: false,
      code: 'MISSING_KEY',
      retryable: false,
      message:
        'Chưa có Gemini API Key. Vui lòng nhập API Key cá nhân trong phần Cài đặt hoặc dùng nút Copy Prompt.',
    }
  }

  const tier: AiTier = options.tier ?? 'fast'
  const fetchImpl = options.fetchImpl ?? fetch
  const sleepImpl = options.sleepImpl ?? defaultSleep

  let models: string[]
  if (options.modelsOverride) {
    models = filterAllowedGeminiModels(options.modelsOverride)
  } else if (options.skipModelDiscovery) {
    models = filterAllowedGeminiModels(TIER_MODEL_KEYWORDS[tier])
  } else {
    const discovered = await discoverAvailableModels(apiKey, fetchImpl)
    if (!discovered.ok && discovered.authStatus) {
      return {
        ok: false,
        code: 'AUTH_ERROR',
        statusCode: discovered.authStatus,
        retryable: false,
        message:
          'API Key không hợp lệ hoặc đã bị thu hồi (401/403). Vui lòng kiểm tra lại trong Cài đặt.',
      }
    }
    models = discovered.ok
      ? rankModelsForTier(discovered.models, tier)
      : filterAllowedGeminiModels(TIER_MODEL_KEYWORDS[tier])
  }

  if (models.length === 0) {
    return {
      ok: false,
      code: 'NETWORK_ERROR',
      retryable: false,
      message: 'Không có model Gemini text hợp lệ khả dụng.',
    }
  }

  const totalTimeoutMs = options.timeoutMs ?? TIER_TIMEOUT_MS[tier]
  const startedAt = Date.now()
  const deadline = startedAt + totalTimeoutMs

  let lastFailure: {
    code: GeminiClientErrorCode
    message: string
    statusCode?: number
  } | null = null

  const generationConfig: Record<string, unknown> = {}
  if (options.responseMimeType) {
    generationConfig.responseMimeType = options.responseMimeType
  }
  if (typeof options.temperature === 'number') {
    generationConfig.temperature = options.temperature
  }

  const bodyPayload: Record<string, unknown> = {
    contents: [{ role: 'user', parts: [{ text: options.prompt }] }],
  }
  if (options.systemInstruction && options.systemInstruction.trim()) {
    bodyPayload.systemInstruction = {
      parts: [{ text: options.systemInstruction.trim() }],
    }
  }
  if (Object.keys(generationConfig).length > 0) {
    bodyPayload.generationConfig = generationConfig
  }

  for (let i = 0; i < models.length; i += 1) {
    const modelId = models[i]!
    const remainingMs = deadline - Date.now()
    if (remainingMs < MIN_ATTEMPT_BUDGET_MS) {
      return {
        ok: false,
        code: lastFailure?.code ?? 'TIMEOUT',
        ...(lastFailure?.statusCode !== undefined
          ? { statusCode: lastFailure.statusCode }
          : {}),
        retryable: true,
        message:
          lastFailure?.message ??
          'Kết nối AI quá thời gian chờ. Vui lòng thử lại.',
      }
    }

    const attemptTimeoutMs =
      i < models.length - 1
        ? Math.min(
            remainingMs,
            Math.min(14_000, Math.max(8_000, Math.floor(remainingMs * 0.5))),
          )
        : remainingMs

    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), attemptTimeoutMs)

    try {
      const endpoint = `${GEMINI_API_BASE}/${encodeURIComponent(
        modelId,
      )}:generateContent?key=${encodeURIComponent(apiKey)}`

      const response = await fetchImpl(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify(bodyPayload),
      })

      if (response.status === 401 || response.status === 403) {
        return {
          ok: false,
          code: 'AUTH_ERROR',
          statusCode: response.status,
          retryable: false,
          message:
            'API Key không hợp lệ hoặc đã bị thu hồi (401/403). Vui lòng kiểm tra lại trong Cài đặt.',
        }
      }

      if (response.status === 404) {
        lastFailure = {
          code: 'NETWORK_ERROR',
          statusCode: 404,
          message: `Model ${modelId} không tồn tại trên tài khoản này (404).`,
        }
        continue
      }

      if (response.status === 429) {
        lastFailure = {
          code: 'RATE_LIMIT',
          statusCode: 429,
          message:
            'API Key đã chạm giới hạn lượt gọi (429). Vui lòng đợi ít phút hoặc đổi Key khác.',
        }
        if (
          i < models.length - 1 &&
          deadline - Date.now() > FAILOVER_BACKOFF_MS + MIN_ATTEMPT_BUDGET_MS
        ) {
          await sleepImpl(FAILOVER_BACKOFF_MS)
        }
        continue
      }

      if (!response.ok) {
        lastFailure = {
          code: 'NETWORK_ERROR',
          statusCode: response.status,
          message: `Máy chủ Gemini phản hồi lỗi (${response.status}).`,
        }
        if (
          i < models.length - 1 &&
          deadline - Date.now() > FAILOVER_BACKOFF_MS + MIN_ATTEMPT_BUDGET_MS
        ) {
          await sleepImpl(FAILOVER_BACKOFF_MS)
        }
        continue
      }

      const data = (await response.json()) as GeminiGenerateResponse
      const text = extractTextFromResponse(data)
      if (!text) {
        lastFailure = {
          code: 'NETWORK_ERROR',
          message: `Model ${modelId} trả về nội dung rỗng.`,
        }
        continue
      }

      return {
        ok: true,
        text,
        model: modelId,
        usedModel: modelId,
        tier,
        latencyMs: Date.now() - startedAt,
      }
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        lastFailure = {
          code: 'TIMEOUT',
          message: 'Kết nối AI bị quá thời gian (Timeout).',
        }
        if (!modelId.includes('flash-lite')) {
          const nextLiteIdx = models.findIndex(
            (candidate, idx) => idx > i && candidate.includes('flash-lite'),
          )
          if (nextLiteIdx > i) {
            i = nextLiteIdx - 1
            continue
          }
        }
      } else {
        lastFailure = {
          code: 'NETWORK_ERROR',
          message:
            'Lỗi kết nối mạng tới Gemini AI (kiểm tra mạng hoặc dùng nút Copy Prompt).',
        }
      }

      if (
        i < models.length - 1 &&
        deadline - Date.now() > FAILOVER_BACKOFF_MS + MIN_ATTEMPT_BUDGET_MS
      ) {
        await sleepImpl(FAILOVER_BACKOFF_MS)
      }
    } finally {
      clearTimeout(timer)
    }
  }

  return {
    ok: false,
    code: lastFailure?.code ?? 'NETWORK_ERROR',
    ...(lastFailure?.statusCode !== undefined
      ? { statusCode: lastFailure.statusCode }
      : {}),
    retryable: true,
    message:
      lastFailure?.message ??
      'Không thể kết nối tới các model Gemini. Vui lòng thử lại.',
  }
}

export async function callGeminiJson<T>(
  options: Omit<CallGeminiOptions, 'responseMimeType'>,
): Promise<T> {
  const result = await callGeminiWithFallback({
    ...options,
    responseMimeType: 'application/json',
  })

  if (!result.ok) {
    throw new GeminiClientError(result.code, result.message, result.statusCode)
  }

  const cleaned = cleanGeminiJsonText(result.text)
  try {
    return JSON.parse(cleaned) as T
  } catch {
    throw new GeminiClientError(
      'JSON_PARSE_ERROR',
      'AI trả về dữ liệu không đúng định dạng JSON. Vui lòng thử lại.',
    )
  }
}
