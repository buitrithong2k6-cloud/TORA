import { useCallback, useEffect, useRef, useState } from 'react'
import type { User } from '@supabase/supabase-js'
import {
  pullAndMergeCloudState,
  pushLocalStateToCloud,
  readStoredSyncMeta,
  saveStoredSyncMeta,
} from '../lib/cloudSyncService.ts'
import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabaseClient.ts'
import type { CloudSyncState, CloudSyncUser } from '../types/index.ts'
import type { ToraStore } from './useToraStore.ts'

export const SYNC_PUSH_DEBOUNCE_MS = 2000
export const VISIBILITY_PULL_COOLDOWN_MS = 5000

export interface AuthSyncController {
  isConfigured: boolean
  user: CloudSyncUser | null
  syncState: CloudSyncState
  lastSyncedAt: number | null
  errorMessage: string | null
  pendingImageWarning: string | null
  signInWithGoogle: () => Promise<void>
  signOut: () => Promise<void>
  syncNow: () => Promise<void>
}

function mapSupabaseUser(user: User | null): CloudSyncUser | null {
  if (!user) return null
  const meta = user.user_metadata as Record<string, unknown> | undefined
  const fullName =
    typeof meta?.full_name === 'string'
      ? meta.full_name
      : typeof meta?.name === 'string'
        ? meta.name
        : null
  const avatarUrl =
    typeof meta?.avatar_url === 'string'
      ? meta.avatar_url
      : typeof meta?.picture === 'string'
        ? meta.picture
        : null
  return {
    id: user.id,
    email: user.email ?? null,
    fullName,
    avatarUrl,
  }
}

function getOAuthRedirectUrl(): string {
  if (typeof window === 'undefined') return ''
  return `${window.location.origin}${window.location.pathname}`
}

export function useAuthSync(store: ToraStore): AuthSyncController {
  const isConfigured = isSupabaseConfigured()
  const [user, setUser] = useState<CloudSyncUser | null>(null)
  const [syncState, setSyncState] = useState<CloudSyncState>(() =>
    isConfigured ? 'signed_out' : 'unconfigured',
  )
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(
    () => readStoredSyncMeta().lastSyncedAt,
  )
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [pendingImageWarning, setPendingImageWarning] = useState<string | null>(null)

  const syncingRef = useRef<boolean>(false)
  const initialPullDoneForUserRef = useRef<string | null>(null)
  const lastVisibilityPullAtRef = useRef<number>(0)
  const pushTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const userIdRef = useRef<string | null>(null)
  const getLatestSyncStateRef = useRef(store.getLatestSyncState)
  const applySyncedStateRef = useRef(store.applySyncedState)

  useEffect(() => {
    getLatestSyncStateRef.current = store.getLatestSyncState
    applySyncedStateRef.current = store.applySyncedState
  }, [store.applySyncedState, store.getLatestSyncState])

  useEffect(() => {
    userIdRef.current = user?.id ?? null
  }, [user])

  const persistLastSyncedAt = useCallback((syncedAt: number) => {
    setLastSyncedAt(syncedAt)
    const meta = readStoredSyncMeta()
    saveStoredSyncMeta({ ...meta, lastSyncedAt: syncedAt })
  }, [])

  const runPullAndPush = useCallback(
    async (targetUserId: string, pushIfLocalOnly: boolean) => {
      const client = getSupabaseClient()
      if (!client || syncingRef.current) return

      syncingRef.current = true
      setSyncState('syncing')
      setErrorMessage(null)

      try {
        const latest = getLatestSyncStateRef.current()
        const pulled = await pullAndMergeCloudState(
          client,
          targetUserId,
          latest.snapshot,
          latest.settings,
          latest.settingsUpdatedAt,
          latest.tombstones,
        )

        applySyncedStateRef.current({
          snapshot: pulled.snapshot,
          settings: pulled.settings,
          settingsUpdatedAt: pulled.settingsUpdatedAt,
          tombstones: pulled.tombstones,
        })

        const hasLocalData =
          pulled.snapshot.folders.length > 0 ||
          pulled.snapshot.lessons.length > 0 ||
          pulled.snapshot.attempts.length > 0 ||
          pulled.snapshot.savedQuestions.length > 0 ||
          pulled.snapshot.notes.length > 0

        if (pulled.hasRemote || (pushIfLocalOnly && hasLocalData)) {
          const pushed = await pushLocalStateToCloud(
            client,
            targetUserId,
            pulled.snapshot,
            pulled.settings,
            pulled.settingsUpdatedAt,
            pulled.tombstones,
          )
          if (pushed.uploadedImages > 0) {
            applySyncedStateRef.current({
              snapshot: pushed.snapshotWithPaths,
            })
          }
          setPendingImageWarning(
            pushed.failedImages > 0
              ? `Có ${pushed.failedImages} ảnh chưa tải lên được Supabase Storage. Ảnh vẫn được giữ cục bộ trên máy này.`
              : null,
          )
          persistLastSyncedAt(pushed.syncedAt)
        } else {
          setPendingImageWarning(null)
          persistLastSyncedAt(pulled.syncedAt)
        }

        initialPullDoneForUserRef.current = targetUserId
        lastVisibilityPullAtRef.current = Date.now()
        setSyncState('synced')
      } catch (error) {
        const msg =
          error instanceof Error ? error.message : 'Đồng bộ đám mây thất bại.'
        setErrorMessage(msg)
        setSyncState('error')
      } finally {
        syncingRef.current = false
      }
    },
    [persistLastSyncedAt],
  )

  const runPushOnly = useCallback(
    async (targetUserId: string) => {
      const client = getSupabaseClient()
      if (!client || syncingRef.current) return

      syncingRef.current = true
      setSyncState('syncing')
      setErrorMessage(null)

      try {
        const latest = getLatestSyncStateRef.current()
        const pushed = await pushLocalStateToCloud(
          client,
          targetUserId,
          latest.snapshot,
          latest.settings,
          latest.settingsUpdatedAt,
          latest.tombstones,
        )
        if (pushed.uploadedImages > 0) {
          applySyncedStateRef.current({
            snapshot: pushed.snapshotWithPaths,
          })
        }
        setPendingImageWarning(
          pushed.failedImages > 0
            ? `Có ${pushed.failedImages} ảnh chưa tải lên được Supabase Storage. Ảnh vẫn được giữ cục bộ trên máy này.`
            : null,
        )
        persistLastSyncedAt(pushed.syncedAt)
        setSyncState('synced')
      } catch (error) {
        const msg =
          error instanceof Error ? error.message : 'Không thể đẩy dữ liệu lên đám mây.'
        setErrorMessage(msg)
        setSyncState('error')
      } finally {
        syncingRef.current = false
      }
    },
    [persistLastSyncedAt],
  )

  // Lắng nghe phiên đăng nhập Supabase (PKCE)
  useEffect(() => {
    const client = getSupabaseClient()
    if (!client) {
      return
    }

    let active = true

    void client.auth
      .getSession()
      .then(({ data, error }) => {
        if (!active) return
        if (error) {
          setErrorMessage(error.message)
          setSyncState('error')
          return
        }
        const mapped = mapSupabaseUser(data.session?.user ?? null)
        setUser(mapped)
        setSyncState(mapped ? 'idle' : 'signed_out')
      })
      .catch(() => {
        if (!active) return
        setSyncState('signed_out')
      })

    const { data: authListener } = client.auth.onAuthStateChange((_event, session) => {
      if (!active) return
      const mapped = mapSupabaseUser(session?.user ?? null)
      setUser(mapped)
      if (!mapped) {
        initialPullDoneForUserRef.current = null
        setPendingImageWarning(null)
        setErrorMessage(null)
        setSyncState('signed_out')
      } else {
        setSyncState((prev) => (prev === 'signed_out' || prev === 'unconfigured' ? 'idle' : prev))
      }
    })

    return () => {
      active = false
      authListener.subscription.unsubscribe()
    }
  }, [])

  // Tự động Pull & Merge lần đầu ngay khi dữ liệu IndexedDB local tải xong và đã đăng nhập
  useEffect(() => {
    if (!isConfigured || !user || store.loading) return
    if (initialPullDoneForUserRef.current === user.id) return
    void runPullAndPush(user.id, true)
  }, [isConfigured, runPullAndPush, store.loading, user])

  // Debounce 2000ms tự động Push sau thao tác học tập
  useEffect(() => {
    if (!isConfigured || !user || store.loading) return
    if (initialPullDoneForUserRef.current !== user.id) return
    if (store.dataRevision === 0) return

    if (pushTimerRef.current) {
      clearTimeout(pushTimerRef.current)
    }

    pushTimerRef.current = setTimeout(() => {
      pushTimerRef.current = null
      const activeUserId = userIdRef.current
      if (activeUserId) {
        void runPushOnly(activeUserId)
      }
    }, SYNC_PUSH_DEBOUNCE_MS)

    return () => {
      if (pushTimerRef.current) {
        clearTimeout(pushTimerRef.current)
        pushTimerRef.current = null
      }
    }
  }, [isConfigured, runPushOnly, store.dataRevision, store.loading, user])

  // Tự động Pull & Merge khi người dùng quay lại tab / app (iPadOS PWA)
  useEffect(() => {
    if (!isConfigured || !user || typeof document === 'undefined') return

    const handleVisibilityChange = () => {
      if (document.visibilityState !== 'visible') return
      const activeUserId = userIdRef.current
      if (!activeUserId || initialPullDoneForUserRef.current !== activeUserId) return
      if (Date.now() - lastVisibilityPullAtRef.current < VISIBILITY_PULL_COOLDOWN_MS) {
        return
      }
      void runPullAndPush(activeUserId, true)
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [isConfigured, runPullAndPush, user])

  const signInWithGoogle = useCallback(async () => {
    const client = getSupabaseClient()
    if (!client) {
      setErrorMessage('Chưa cấu hình biến môi trường Supabase.')
      setSyncState('unconfigured')
      return
    }
    setErrorMessage(null)
    const { error } = await client.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: getOAuthRedirectUrl(),
      },
    })
    if (error) {
      setErrorMessage(`Không thể đăng nhập Google: ${error.message}`)
      setSyncState('error')
    }
  }, [])

  const signOut = useCallback(async () => {
    const client = getSupabaseClient()
    if (pushTimerRef.current) {
      clearTimeout(pushTimerRef.current)
      pushTimerRef.current = null
    }
    if (!client) return
    setErrorMessage(null)
    const { error } = await client.auth.signOut()
    if (error) {
      setErrorMessage(`Không thể đăng xuất: ${error.message}`)
      setSyncState('error')
      return
    }
    initialPullDoneForUserRef.current = null
    setUser(null)
    setPendingImageWarning(null)
    setSyncState('signed_out')
  }, [])

  const syncNow = useCallback(async () => {
    const activeUserId = userIdRef.current
    if (!activeUserId) return
    if (pushTimerRef.current) {
      clearTimeout(pushTimerRef.current)
      pushTimerRef.current = null
    }
    await runPullAndPush(activeUserId, true)
  }, [runPullAndPush])

  return {
    isConfigured,
    user,
    syncState,
    lastSyncedAt,
    errorMessage,
    pendingImageWarning,
    signInWithGoogle,
    signOut,
    syncNow,
  }
}
