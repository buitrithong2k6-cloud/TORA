import { useEffect, useState, type ChangeEvent } from 'react'
import type { AuthSyncController } from '../../hooks/useAuthSync.ts'
import { triggerTextFileDownload } from '../../lib/exportNotes.ts'
import type { UserSettings } from '../../types/index.ts'
import { Button, ErrorBanner, Icon, type IconName } from '../ui/index.ts'

export interface SettingsDrawerProps {
  open: boolean
  onClose: () => void
  onOpenNotes: () => void
  onStartGuide: () => void
  notesCount: number
  settings: UserSettings
  geminiApiKey: string
  authSync: AuthSyncController
  onUpdateSettings: (patch: Partial<UserSettings>) => void
  onSaveGeminiApiKey: (apiKey: string) => void
  onClearGeminiApiKey: () => void
  onExportBackup: () => string
  onImportBackup: (rawJson: string) => { ok: true } | { ok: false; error: string }
}

type AccordionSection =
  | 'appearance'
  | 'sync'
  | 'apikey'
  | 'thresholds'
  | 'backup'
  | null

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

export function SettingsDrawer({
  open,
  onClose,
  onOpenNotes,
  onStartGuide,
  notesCount,
  settings,
  geminiApiKey,
  authSync,
  onUpdateSettings,
  onSaveGeminiApiKey,
  onClearGeminiApiKey,
  onExportBackup,
  onImportBackup,
}: SettingsDrawerProps) {
  const [expanded, setExpanded] = useState<AccordionSection>(null)
  const [apiKeyInput, setApiKeyInput] = useState<string>(geminiApiKey)
  const [showKey, setShowKey] = useState<boolean>(false)
  const [keySavedMessage, setKeySavedMessage] = useState<string | null>(null)
  const [backupMessage, setBackupMessage] = useState<{
    type: 'success' | 'error'
    text: string
  } | null>(null)

  useEffect(() => {
    if (!open) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [open, onClose])

  if (!open) return null

  const isDark = settings.theme === 'dark'

  const toggleSection = (section: Exclude<AccordionSection, null>) => {
    setExpanded((prev) => (prev === section ? null : section))
  }

  const syncDotAndLabel = (() => {
    if (!authSync.isConfigured || authSync.syncState === 'unconfigured') {
      return { dot: 'bg-[var(--tora-text-muted)]', label: 'Chưa cấu hình' }
    }
    if (!authSync.user || authSync.syncState === 'signed_out') {
      return { dot: 'bg-[var(--tora-text-muted)]', label: 'Chưa đăng nhập' }
    }
    if (authSync.syncState === 'syncing') {
      return { dot: 'bg-[var(--tora-accent-info)]', label: 'Đang đồng bộ' }
    }
    if (authSync.syncState === 'error') {
      return { dot: 'bg-[var(--tora-status-wrong-fg)]', label: 'Lỗi' }
    }
    if (authSync.syncState === 'synced') {
      return { dot: 'bg-[var(--tora-status-correct-fg)]', label: 'Đã đồng bộ' }
    }
    return { dot: 'bg-[var(--tora-accent-info)]', label: 'Sẵn sàng' }
  })()

  const handleSaveKey = () => {
    onSaveGeminiApiKey(apiKeyInput)
    setKeySavedMessage('Đã lưu.')
    setTimeout(() => setKeySavedMessage(null), 2000)
  }

  const handleClearKey = () => {
    setApiKeyInput('')
    onClearGeminiApiKey()
    setKeySavedMessage('Đã xóa.')
    setTimeout(() => setKeySavedMessage(null), 2000)
  }

  const handleExport = () => {
    const json = onExportBackup()
    const stamp = new Date().toISOString().slice(0, 10)
    triggerTextFileDownload(
      json,
      `tora-backup-${stamp}.json`,
      'application/json;charset=utf-8',
    )
    setBackupMessage({ type: 'success', text: 'Đã tải xuống tệp sao lưu.' })
  }

  const handleBackupFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : ''
      const res = onImportBackup(content)
      if (res.ok) {
        setBackupMessage({ type: 'success', text: 'Khôi phục dữ liệu thành công.' })
      } else {
        setBackupMessage({ type: 'error', text: res.error })
      }
    }
    reader.onerror = () => {
      setBackupMessage({ type: 'error', text: 'Không thể đọc tệp sao lưu.' })
    }
    reader.readAsText(file, 'utf-8')
    event.target.value = ''
  }

  const renderAccordionHeader = (
    section: Exclude<AccordionSection, null>,
    icon: IconName,
    title: string,
    statusDotClass?: string,
    statusLabel?: string,
  ) => {
    const isOpen = expanded === section
    return (
      <button
        type="button"
        onClick={() => toggleSection(section)}
        aria-expanded={isOpen}
        className="tora-tap tora-focus w-full min-h-[52px] px-4 flex items-center justify-between gap-3 text-left hover:bg-[var(--tora-bg-surface-muted)] cursor-pointer"
      >
        <span className="flex items-center gap-3 min-w-0">
          <Icon name={icon} size={18} className="text-[var(--tora-accent-fg)]" />
          <span className="text-[15px] font-semibold text-[var(--tora-text-primary)] truncate">
            {title}
          </span>
        </span>
        <span className="flex items-center gap-2 shrink-0">
          {statusLabel ? (
            <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--tora-text-secondary)] whitespace-nowrap">
              {statusDotClass ? (
                <span className={`w-2 h-2 rounded-full shrink-0 ${statusDotClass}`} />
              ) : null}
              <span>{statusLabel}</span>
            </span>
          ) : null}
          <Icon
            name={isOpen ? 'chevron-down' : 'chevron-right'}
            size={16}
            className="text-[var(--tora-text-muted)]"
          />
        </span>
      </button>
    )
  }

  return (
    <div className="fixed inset-0 z-[750] flex justify-end" role="dialog" aria-modal="true" aria-label="Cài đặt">
      <div
        className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside className="relative z-10 w-full sm:max-w-sm h-full bg-[var(--tora-bg-surface)] border-l border-[var(--tora-border-subtle)] shadow-2xl flex flex-col tora-safe-bottom">
        <div className="h-16 px-4 border-b border-[var(--tora-border-subtle)] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <Icon name="settings" size={18} className="text-[var(--tora-accent-fg)]" />
            <h2 className="text-[17px] font-bold text-[var(--tora-text-primary)]">
              Cài đặt
            </h2>
          </div>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Đóng cài đặt"
            onClick={onClose}
          >
            <Icon name="close" size={20} />
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-[var(--tora-border-subtle)]">
          {/* 1. Ghi chú */}
          <button
            type="button"
            data-tour="drawer-notes"
            onClick={() => {
              onClose()
              onOpenNotes()
            }}
            className="tora-tap tora-focus w-full min-h-[52px] px-4 flex items-center justify-between gap-3 text-left hover:bg-[var(--tora-bg-surface-muted)] cursor-pointer"
          >
            <span className="flex items-center gap-3 min-w-0">
              <Icon name="notes" size={18} className="text-[var(--tora-accent-fg)]" />
              <span className="text-[15px] font-semibold text-[var(--tora-text-primary)]">
                Ghi chú
              </span>
            </span>
            <span className="flex items-center gap-2 shrink-0">
              <span className="text-[12px] tora-mono text-[var(--tora-text-secondary)] whitespace-nowrap">
                {notesCount}
              </span>
              <Icon name="chevron-right" size={16} className="text-[var(--tora-text-muted)]" />
            </span>
          </button>

          {/* 2. Giao diện */}
          <div data-tour="drawer-appearance">
            {renderAccordionHeader(
              'appearance',
              'palette',
              'Giao diện',
              undefined,
              `${isDark ? 'Tối' : 'Sáng'} · ${settings.palette === 'berry' ? 'Berry' : 'Sky'}`,
            )}
            {expanded === 'appearance' ? (
              <div className="px-4 pb-4 pt-1 space-y-3 bg-[var(--tora-bg-surface-muted)]/45">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ theme: 'light' })}
                    aria-pressed={!isDark}
                    className={`tora-tap tora-focus min-h-[44px] px-3 rounded-[var(--tora-radius-control)] border flex items-center justify-center gap-2 text-[13px] font-semibold cursor-pointer ${
                      !isDark
                        ? 'border-[var(--tora-accent-primary)] bg-[var(--tora-accent-soft-bg)] text-[var(--tora-accent-fg)]'
                        : 'border-[var(--tora-border-subtle)] bg-[var(--tora-bg-surface)] text-[var(--tora-text-primary)]'
                    }`}
                  >
                    <Icon name="sun" size={16} />
                    <span>Sáng</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ theme: 'dark' })}
                    aria-pressed={isDark}
                    className={`tora-tap tora-focus min-h-[44px] px-3 rounded-[var(--tora-radius-control)] border flex items-center justify-center gap-2 text-[13px] font-semibold cursor-pointer ${
                      isDark
                        ? 'border-[var(--tora-accent-primary)] bg-[var(--tora-accent-soft-bg)] text-[var(--tora-accent-fg)]'
                        : 'border-[var(--tora-border-subtle)] bg-[var(--tora-bg-surface)] text-[var(--tora-text-primary)]'
                    }`}
                  >
                    <Icon name="moon" size={16} />
                    <span>Tối</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ palette: 'berry' })}
                    aria-pressed={settings.palette === 'berry'}
                    className={`tora-tap tora-focus min-h-[44px] px-3 rounded-[var(--tora-radius-control)] border flex items-center justify-center gap-2 text-[13px] font-semibold cursor-pointer ${
                      settings.palette === 'berry'
                        ? 'border-[var(--tora-accent-primary)] bg-[var(--tora-accent-soft-bg)] text-[var(--tora-accent-fg)]'
                        : 'border-[var(--tora-border-subtle)] bg-[var(--tora-bg-surface)] text-[var(--tora-text-primary)]'
                    }`}
                  >
                    <span className="w-3.5 h-3.5 rounded-full" style={{ backgroundColor: '#DB2777' }} />
                    <span>Berry</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ palette: 'sky' })}
                    aria-pressed={settings.palette === 'sky'}
                    className={`tora-tap tora-focus min-h-[44px] px-3 rounded-[var(--tora-radius-control)] border flex items-center justify-center gap-2 text-[13px] font-semibold cursor-pointer ${
                      settings.palette === 'sky'
                        ? 'border-[var(--tora-accent-primary)] bg-[var(--tora-accent-soft-bg)] text-[var(--tora-accent-fg)]'
                        : 'border-[var(--tora-border-subtle)] bg-[var(--tora-bg-surface)] text-[var(--tora-text-primary)]'
                    }`}
                  >
                    <span className="w-3.5 h-3.5 rounded-full" style={{ backgroundColor: '#0284C7' }} />
                    <span>Sky</span>
                  </button>
                </div>
              </div>
            ) : null}
          </div>

          {/* 3. Đồng bộ Google */}
          <div data-tour="drawer-sync">
            {renderAccordionHeader(
              'sync',
              'cloud',
              'Đồng bộ Google',
              syncDotAndLabel.dot,
              syncDotAndLabel.label,
            )}
            {expanded === 'sync' ? (
              <div className="px-4 pb-4 pt-1 space-y-3 bg-[var(--tora-bg-surface-muted)]/45">
                {!authSync.isConfigured ? (
                  <p className="text-[12px] leading-[18px] text-[var(--tora-text-secondary)]">
                    Chưa cấu hình <code className="tora-mono">VITE_SUPABASE_URL</code> và{' '}
                    <code className="tora-mono">VITE_SUPABASE_ANON_KEY</code>.
                  </p>
                ) : authSync.user ? (
                  <>
                    <div className="flex items-center justify-between gap-2 text-[13px]">
                      <span className="font-medium text-[var(--tora-text-primary)] truncate">
                        {authSync.user.email ?? authSync.user.fullName ?? 'Google'}
                      </span>
                      {authSync.lastSyncedAt ? (
                        <span className="text-[11px] tora-mono text-[var(--tora-text-muted)] whitespace-nowrap">
                          {formatSyncTime(authSync.lastSyncedAt)}
                        </span>
                      ) : null}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        variant="primary"
                        size="md"
                        leftIcon={<Icon name="refresh" size={16} />}
                        disabled={authSync.syncState === 'syncing'}
                        onClick={() => {
                          void authSync.syncNow()
                        }}
                      >
                        Đồng bộ ngay
                      </Button>
                      <Button
                        variant="secondary"
                        size="md"
                        leftIcon={<Icon name="logout" size={16} />}
                        disabled={authSync.syncState === 'syncing'}
                        onClick={() => {
                          void authSync.signOut()
                        }}
                      >
                        Đăng xuất
                      </Button>
                    </div>
                  </>
                ) : (
                  <Button
                    variant="primary"
                    size="md"
                    fullWidth
                    leftIcon={<Icon name="cloud" size={16} />}
                    onClick={() => {
                      void authSync.signInWithGoogle()
                    }}
                  >
                    Đăng nhập bằng Google
                  </Button>
                )}

                {authSync.pendingImageWarning ? (
                  <p className="text-[12px] text-[var(--tora-status-flag-fg)]">
                    {authSync.pendingImageWarning}
                  </p>
                ) : null}
                {authSync.errorMessage ? (
                  <ErrorBanner
                    message={authSync.errorMessage}
                    onRetry={authSync.user ? () => { void authSync.syncNow() } : undefined}
                  />
                ) : null}
              </div>
            ) : null}
          </div>

          {/* 4. Gemini API Key */}
          <div data-tour="drawer-apikey">
            {renderAccordionHeader(
              'apikey',
              'sparkle',
              'Gemini API Key',
              geminiApiKey
                ? 'bg-[var(--tora-status-correct-fg)]'
                : 'bg-[var(--tora-text-muted)]',
              geminiApiKey ? 'Đã gắn' : 'Chưa có',
            )}
            {expanded === 'apikey' ? (
              <div className="px-4 pb-4 pt-1 space-y-2.5 bg-[var(--tora-bg-surface-muted)]/45">
                <div className="flex items-center gap-2">
                  <input
                    type={showKey ? 'text' : 'password'}
                    value={apiKeyInput}
                    onChange={(e) => setApiKeyInput(e.target.value)}
                    placeholder="Dán Gemini API Key..."
                    aria-label="Gemini API Key"
                    className="flex-1 min-h-[44px] px-3 rounded-[var(--tora-radius-control)] border border-[var(--tora-border-strong)] bg-[var(--tora-bg-surface)] text-[13px] tora-mono text-[var(--tora-text-primary)] placeholder:text-[var(--tora-text-muted)] tora-focus"
                  />
                  <Button
                    variant="secondary"
                    size="icon"
                    aria-label={showKey ? 'Ẩn API Key' : 'Hiện API Key'}
                    onClick={() => setShowKey((prev) => !prev)}
                  >
                    <Icon name={showKey ? 'eye-off' : 'eye'} size={16} />
                  </Button>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="primary" size="md" onClick={handleSaveKey}>
                    Lưu Key
                  </Button>
                  {geminiApiKey ? (
                    <Button variant="secondary" size="md" onClick={handleClearKey}>
                      Xóa Key
                    </Button>
                  ) : null}
                  {keySavedMessage ? (
                    <span className="text-[12px] font-medium text-[var(--tora-status-correct-fg)]">
                      {keySavedMessage}
                    </span>
                  ) : null}
                </div>
              </div>
            ) : null}
          </div>

          {/* 5. Ngưỡng chấm điểm */}
          <div data-tour="drawer-thresholds">
            {renderAccordionHeader(
              'thresholds',
              'check-circle',
              'Ngưỡng chấm điểm',
              undefined,
              `${settings.passThreshold}% / ${settings.weakSectionThreshold}%`,
            )}
            {expanded === 'thresholds' ? (
              <div className="px-4 pb-4 pt-1 grid grid-cols-2 gap-3 bg-[var(--tora-bg-surface-muted)]/45">
                <label className="block space-y-1">
                  <span className="text-[12px] font-semibold text-[var(--tora-text-secondary)]">
                    Đạt bài (%)
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={settings.passThreshold}
                    onChange={(e) =>
                      onUpdateSettings({ passThreshold: Number(e.target.value) || 80 })
                    }
                    className="w-full min-h-[44px] px-3 rounded-[var(--tora-radius-control)] border border-[var(--tora-border-strong)] bg-[var(--tora-bg-surface)] text-[14px] tora-mono text-[var(--tora-text-primary)] tora-focus"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[12px] font-semibold text-[var(--tora-text-secondary)]">
                    Ôn ưu tiên (%)
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={settings.weakSectionThreshold}
                    onChange={(e) =>
                      onUpdateSettings({
                        weakSectionThreshold: Number(e.target.value) || 70,
                      })
                    }
                    className="w-full min-h-[44px] px-3 rounded-[var(--tora-radius-control)] border border-[var(--tora-border-strong)] bg-[var(--tora-bg-surface)] text-[14px] tora-mono text-[var(--tora-text-primary)] tora-focus"
                  />
                </label>
              </div>
            ) : null}
          </div>

          {/* 6. Sao lưu JSON */}
          <div data-tour="drawer-backup">
            {renderAccordionHeader('backup', 'download', 'Sao lưu JSON')}
            {expanded === 'backup' ? (
              <div className="px-4 pb-4 pt-1 space-y-2.5 bg-[var(--tora-bg-surface-muted)]/45">
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="secondary"
                    size="md"
                    leftIcon={<Icon name="download" size={16} />}
                    onClick={handleExport}
                  >
                    Xuất JSON
                  </Button>
                  <label className="tora-tap tora-focus inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-[var(--tora-radius-control)] border border-[var(--tora-border-subtle)] bg-[var(--tora-bg-surface)] hover:bg-[var(--tora-bg-surface-hover)] text-[13px] font-semibold text-[var(--tora-text-primary)] cursor-pointer">
                    <Icon name="upload" size={16} />
                    <span>Khôi phục</span>
                    <input
                      type="file"
                      accept=".json,application/json"
                      onChange={handleBackupFile}
                      className="sr-only"
                    />
                  </label>
                </div>
                {backupMessage ? (
                  backupMessage.type === 'error' ? (
                    <ErrorBanner message={backupMessage.text} />
                  ) : (
                    <p className="text-[12px] font-medium text-[var(--tora-status-correct-fg)]">
                      {backupMessage.text}
                    </p>
                  )
                ) : null}
              </div>
            ) : null}
          </div>

          {/* 7. Hướng dẫn */}
          <button
            type="button"
            data-tour="drawer-guide"
            onClick={() => {
              onClose()
              onStartGuide()
            }}
            className="tora-tap tora-focus w-full min-h-[52px] px-4 flex items-center justify-between gap-3 text-left hover:bg-[var(--tora-bg-surface-muted)] cursor-pointer"
          >
            <span className="flex items-center gap-3 min-w-0">
              <Icon name="help" size={18} className="text-[var(--tora-accent-fg)]" />
              <span className="text-[15px] font-semibold text-[var(--tora-text-primary)]">
                Hướng dẫn
              </span>
            </span>
            <Icon name="chevron-right" size={16} className="text-[var(--tora-text-muted)]" />
          </button>
        </div>
      </aside>
    </div>
  )
}
