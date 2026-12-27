import { createClient, type SupabaseClient, type SupportedStorage } from '@supabase/supabase-js'

export interface SupabaseEnvConfig {
  url: string
  anonKey: string
}

const memoryAuthStorage = new Map<string, string>()

/**
 * Storage wrapper an toàn cho Safari Private Mode hoặc trình duyệt chặn localStorage.
 */
function createSafeAuthStorage(): SupportedStorage {
  return {
    getItem(key: string): string | null {
      try {
        if (typeof window !== 'undefined' && window.localStorage) {
          return window.localStorage.getItem(key)
        }
      } catch {
        // Fallback sang bộ nhớ tạm
      }
      return memoryAuthStorage.get(key) ?? null
    },
    setItem(key: string, value: string): void {
      try {
        if (typeof window !== 'undefined' && window.localStorage) {
          window.localStorage.setItem(key, value)
          return
        }
      } catch {
        // Fallback sang bộ nhớ tạm
      }
      memoryAuthStorage.set(key, value)
    },
    removeItem(key: string): void {
      try {
        if (typeof window !== 'undefined' && window.localStorage) {
          window.localStorage.removeItem(key)
        }
      } catch {
        // Ignore storage errors
      }
      memoryAuthStorage.delete(key)
    },
  }
}

export function isValidSupabaseUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim()
  if (!trimmed) return false
  try {
    const parsed = new URL(trimmed)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
  } catch {
    return false
  }
}

export function getSupabaseEnvConfig(): SupabaseEnvConfig | null {
  const rawUrl = String(import.meta.env.VITE_SUPABASE_URL ?? '').trim()
  const rawKey = String(import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim()

  if (!isValidSupabaseUrl(rawUrl) || !rawKey) {
    return null
  }
  if (rawUrl.includes('YOUR_PROJECT_REF') || rawKey.includes('YOUR_SUPABASE_ANON_KEY')) {
    return null
  }

  return {
    url: rawUrl,
    anonKey: rawKey,
  }
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseEnvConfig() !== null
}

let cachedClient: SupabaseClient | null = null

export function getSupabaseClient(): SupabaseClient | null {
  if (cachedClient) {
    return cachedClient
  }
  const config = getSupabaseEnvConfig()
  if (!config) {
    return null
  }
  cachedClient = createClient(config.url, config.anonKey, {
    auth: {
      flowType: 'pkce',
      detectSessionInUrl: true,
      persistSession: true,
      autoRefreshToken: true,
      storage: createSafeAuthStorage(),
    },
  })
  return cachedClient
}
