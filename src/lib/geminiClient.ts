import { readUserSettings } from './settings.ts'

export type AiTier = 'fast' | 'advanced' | 'deep'

export const FAST_LOOKUP_TIMEOUT_MS = 10_000
export const HEAVY_JSON_TIMEOUT_MS = 28_000

export const TIER_TIMEOUT_MS: Record<AiTier, number> = {
  fast: 12_000,
  advanced: 16_000,
  deep: 18_000,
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

const DEFAULT_TIER_CANDIDATES: Record<AiTier, readonly string[]> = {
  fast: ['gemini-2.5-flash-lite', 'gemini-2.5-flash'],
  advanced: ['gemini-2.5-flash', 'gemini-2.5-pro'],
  deep: ['gemini-2.5-pro', 'gemini-2.5-flash'],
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

export function resolveGeminiApiKey(explicitKey?: string): string | null {
  const candidate =
    typeof explicitKey === 'string'
      ? explicitKey.trim()
      : readUserSettings().geminiApiKey.trim()
  return candidate.length > 0 ? candidate : null
}

export interface CallGeminiOptions {
  tier: AiTier
  prompt: string
  systemInstruction?: string
  apiKey?: string
  timeoutMs?: number
  modelsOverride?: readonly string[]
  fetchImpl?: typeof fetch
}

export type GeminiErrorCode = 'missing_key' | 'auth' | 'network' | 'exhausted'

export type CallGeminiResult =
  | {
      ok: true
      text: string
      model: string
    }
  | {
      ok: false
      code: GeminiErrorCode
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
  error?: {
    message?: string
  }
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

async function fetchWithTimeout(
  fetchImpl: typeof fetch,
  url: string,
  init: RequestInit,
  timeoutMs: number,
): Promise<Response> {
  const controller = new AbortController()
  const timerId = setTimeout(() => controller.abort(), timeoutMs)
  try {
    return await fetchImpl(url, {
      ...init,
      signal: controller.signal,
    })
  } finally {
    clearTimeout(timerId)
  }
}

export async function callGeminiWithFallback(
  options: CallGeminiOptions,
): Promise<CallGeminiResult> {
  const apiKey = resolveGeminiApiKey(options.apiKey)
  if (!apiKey) {
    return {
      ok: false,
      code: 'missing_key',
      retryable: false,
      message:
        'Chưa nhập Gemini API Key. Bạn có thể thêm key trong mục Cài đặt hoặc dùng nút Copy Prompt để hỏi trên Gemini.',
    }
  }

  const candidateSource = options.modelsOverride ?? DEFAULT_TIER_CANDIDATES[options.tier]
  const models = filterAllowedGeminiModels(candidateSource)
  if (models.length === 0) {
    return {
      ok: false,
      code: 'exhausted',
      retryable: false,
      message: 'Không có model Gemini text hợp lệ khả dụng.',
    }
  }

  const timeoutMs = options.timeoutMs ?? TIER_TIMEOUT_MS[options.tier]
  const fetchImpl = options.fetchImpl ?? fetch

  let lastStatusCode: number | undefined
  let lastErrorMessage = 'Không nhận được phản hồi từ Gemini.'

  for (const model of models) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model,
    )}:generateContent`

    const bodyPayload: Record<string, unknown> = {
      contents: [
        {
          role: 'user',
          parts: [{ text: options.prompt }],
        },
      ],
    }

    if (options.systemInstruction && options.systemInstruction.trim()) {
      bodyPayload.systemInstruction = {
        parts: [{ text: options.systemInstruction.trim() }],
      }
    }

    try {
      const response = await fetchWithTimeout(
        fetchImpl,
        endpoint,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey,
          },
          body: JSON.stringify(bodyPayload),
        },
        timeoutMs,
      )

      if (response.status === 401 || response.status === 403) {
        return {
          ok: false,
          code: 'auth',
          statusCode: response.status,
          retryable: false,
          message:
            'Gemini API Key không hợp lệ hoặc không có quyền truy cập (401/403). Hãy kiểm tra lại key trong Cài đặt.',
        }
      }

      if (response.status === 429 || response.status >= 500) {
        lastStatusCode = response.status
        lastErrorMessage = `Model ${model} tạm quá tải hoặc lỗi máy chủ (${response.status}).`
        continue
      }

      if (!response.ok) {
        lastStatusCode = response.status
        lastErrorMessage = `Yêu cầu tới ${model} thất bại (${response.status}).`
        continue
      }

      const data = (await response.json()) as GeminiGenerateResponse
      const text = extractTextFromResponse(data)
      if (!text) {
        lastErrorMessage = `Model ${model} trả về nội dung trống.`
        continue
      }

      return {
        ok: true,
        text,
        model,
      }
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        lastErrorMessage = `Quá thời gian chờ (${Math.round(timeoutMs / 1000)}s) khi gọi ${model}.`
      } else {
        lastErrorMessage =
          'Không thể kết nối tới Gemini (kiểm tra mạng hoặc dùng nút Copy Prompt).'
      }
    }
  }

  return {
    ok: false,
    code: lastStatusCode ? 'exhausted' : 'network',
    ...(lastStatusCode !== undefined ? { statusCode: lastStatusCode } : {}),
    retryable: true,
    message: lastErrorMessage,
  }
}
