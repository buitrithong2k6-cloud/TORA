import type { AuthSyncController } from '../../hooks/useAuthSync.ts'
import { Badge, Button, Card, ErrorBanner, Icon } from '../ui/index.ts'

export interface CloudSyncCardProps {
  authSync: AuthSyncController
}

function formatSyncTime(timestamp: number): string {
  try {
    return new Intl.DateTimeFormat('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
    }).format(new Date(timestamp))
  } catch {
    return ''
  }
}

export function CloudSyncCard({ authSync }: CloudSyncCardProps) {
  const {
    isConfigured,
    user,
    syncState,
    lastSyncedAt,
    errorMessage,
    pendingImageWarning,
    signInWithGoogle,
    signOut,
    syncNow,
  } = authSync

  const badgeInfo = (() => {
    if (!isConfigured || syncState === 'unconfigured') {
      return { tone: 'neutral' as const, label: 'Chưa cấu hình' }
    }
    if (!user || syncState === 'signed_out') {
      return { tone: 'neutral' as const, label: 'Chưa đăng nhập' }
    }
    if (syncState === 'syncing') {
      return { tone: 'info' as const, label: 'Đang đồng bộ...' }
    }
    if (syncState === 'error') {
      return { tone: 'wrong' as const, label: 'Lỗi đồng bộ' }
    }
    if (syncState === 'synced') {
      return { tone: 'correct' as const, label: 'Đã đồng bộ' }
    }
    return { tone: 'info' as const, label: 'Sẵn sàng' }
  })()

  return (
    <Card radius="bento" className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Icon name="cloud" size={20} className="text-[var(--tora-accent-fg)]" />
            <h2 className="text-[18px] leading-[26px] font-semibold text-[var(--tora-text-primary)]">
              Đồng bộ tài khoản Google (Supabase)
            </h2>
          </div>
          <p className="text-[13px] leading-[20px] text-[var(--tora-text-secondary)]">
            Tự động đồng bộ 2 chiều thư mục, bài học, lượt làm, câu đã lưu, ghi chú và ảnh minh họa qua tài khoản Gmail.
            Gemini API Key cá nhân <strong>không bao giờ</strong> được gửi lên đám mây.
          </p>
        </div>
        <Badge tone={badgeInfo.tone}>{badgeInfo.label}</Badge>
      </div>

      {!isConfigured ? (
        <div className="p-3.5 rounded-[var(--tora-radius-option)] border border-[var(--tora-border-subtle)] bg-[var(--tora-bg-surface-muted)] text-[13px] leading-[20px] text-[var(--tora-text-secondary)] space-y-1.5">
          <p className="font-semibold text-[var(--tora-text-primary)]">
            Chế độ Local-first đang hoạt động bình thường
          </p>
          <p>
            Để bật đồng bộ Gmail, hãy chạy <code className="tora-mono text-[12px]">supabase/schema.sql</code> trên project Supabase mới của bạn,
            rồi điền <code className="tora-mono text-[12px]">VITE_SUPABASE_URL</code> và{' '}
            <code className="tora-mono text-[12px]">VITE_SUPABASE_ANON_KEY</code> vào <code className="tora-mono text-[12px]">.env.local</code>{' '}
            (hoặc GitHub Actions Secrets khi deploy Pages).
          </p>
        </div>
      ) : user ? (
        <div className="space-y-3">
          <div className="p-3.5 rounded-[var(--tora-radius-option)] border border-[var(--tora-border-subtle)] bg-[var(--tora-bg-surface-muted)] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {user.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.fullName ?? user.email ?? 'Google avatar'}
                  className="w-10 h-10 rounded-full object-cover border border-[var(--tora-border-subtle)] shrink-0"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-10 h-10 rounded-full bg-[var(--tora-accent-soft-bg)] text-[var(--tora-accent-fg)] flex items-center justify-center font-bold text-[15px] shrink-0">
                  {(user.email ?? 'G').slice(0, 1).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <div className="text-[14px] font-semibold text-[var(--tora-text-primary)] truncate">
                  {user.fullName ?? 'Tài khoản Google'}
                </div>
                <div className="text-[12px] text-[var(--tora-text-secondary)] truncate">
                  {user.email ?? user.id}
                </div>
              </div>
            </div>

            {lastSyncedAt ? (
              <span className="text-[12px] tora-mono text-[var(--tora-text-muted)]">
                Lần cuối: {formatSyncTime(lastSyncedAt)}
              </span>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="primary"
              leftIcon={<Icon name="refresh" size={18} />}
              disabled={syncState === 'syncing'}
              onClick={() => {
                void syncNow()
              }}
            >
              {syncState === 'syncing' ? 'Đang đồng bộ...' : 'Đồng bộ ngay'}
            </Button>

            <Button
              variant="secondary"
              leftIcon={<Icon name="logout" size={18} />}
              disabled={syncState === 'syncing'}
              onClick={() => {
                void signOut()
              }}
            >
              Đăng xuất
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="primary"
            leftIcon={<Icon name="cloud" size={18} />}
            onClick={() => {
              void signInWithGoogle()
            }}
          >
            Đăng nhập bằng Google
          </Button>
          <span className="text-[12px] text-[var(--tora-text-muted)]">
            Dùng chuẩn PKCE tương thích Safari iPadOS PWA.
          </span>
        </div>
      )}

      {pendingImageWarning ? (
        <p className="text-[13px] font-medium text-[var(--tora-status-flag-fg)]">
          {pendingImageWarning}
        </p>
      ) : null}

      {errorMessage ? (
        <ErrorBanner
          title="Không thể đồng bộ đám mây"
          message={errorMessage}
          onRetry={user ? () => { void syncNow() } : undefined}
        />
      ) : null}
    </Card>
  )
}
