import { useState, type ChangeEvent } from 'react'
import type { AuthSyncController } from '../../hooks/useAuthSync.ts'
import { triggerTextFileDownload } from '../../lib/exportNotes.ts'
import type { UserSettings } from '../../types/index.ts'
import { Badge, Button, Card, ErrorBanner, Icon } from '../ui/index.ts'
import { CloudSyncCard } from './CloudSyncCard.tsx'

export interface SettingsViewProps {
  settings: UserSettings
  geminiApiKey: string
  authSync: AuthSyncController
  onUpdateSettings: (patch: Partial<UserSettings>) => void
  onSaveGeminiApiKey: (apiKey: string) => void
  onClearGeminiApiKey: () => void
  onExportBackup: () => string
  onImportBackup: (rawJson: string) => { ok: true } | { ok: false; error: string }
}

export function SettingsView({
  settings,
  geminiApiKey,
  authSync,
  onUpdateSettings,
  onSaveGeminiApiKey,
  onClearGeminiApiKey,
  onExportBackup,
  onImportBackup,
}: SettingsViewProps) {
  const isDark = settings.theme === 'dark'
  const [apiKeyInput, setApiKeyInput] = useState<string>(geminiApiKey)
  const [showKey, setShowKey] = useState<boolean>(false)
  const [keySavedMessage, setKeySavedMessage] = useState<string | null>(null)
  const [backupMessage, setBackupMessage] = useState<{
    type: 'success' | 'error'
    text: string
  } | null>(null)

  const handleSaveKey = () => {
    onSaveGeminiApiKey(apiKeyInput)
    setKeySavedMessage('Đã lưu Gemini API Key cục bộ trên trình duyệt.')
    setTimeout(() => setKeySavedMessage(null), 2500)
  }

  const handleClearKey = () => {
    setApiKeyInput('')
    onClearGeminiApiKey()
    setKeySavedMessage('Đã xóa API Key khỏi thiết bị.')
    setTimeout(() => setKeySavedMessage(null), 2500)
  }

  const handleExport = () => {
    const json = onExportBackup()
    const stamp = new Date().toISOString().slice(0, 10)
    triggerTextFileDownload(json, `tora-backup-${stamp}.json`, 'application/json;charset=utf-8')
    setBackupMessage({ type: 'success', text: 'Đã tải xuống tệp sao lưu toàn bộ dữ liệu.' })
  }

  const handleBackupFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : ''
      const res = onImportBackup(content)
      if (res.ok) {
        setBackupMessage({ type: 'success', text: 'Khôi phục dữ liệu sao lưu thành công.' })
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

  return (
    <section className="space-y-5 max-w-2xl" aria-label="Cài đặt">
      <h1 className="text-[26px] sm:text-[32px] leading-[34px] sm:leading-[40px] font-bold tracking-[-0.02em] text-[var(--tora-text-primary)]">
        Cài đặt
      </h1>

      <Card radius="bento" className="space-y-4">
        <div>
          <h2 className="text-[18px] leading-[26px] font-semibold text-[var(--tora-text-primary)]">
            Giao diện đọc bài & Bảng màu
          </h2>
          <p className="text-[14px] leading-[22px] text-[var(--tora-text-secondary)]">
            Tùy chọn chế độ Sáng/Tối và bảng màu chủ đạo phù hợp với mắt bạn.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => onUpdateSettings({ theme: 'light' })}
            aria-pressed={!isDark}
            className={`tora-tap tora-focus min-h-[72px] p-4 rounded-[var(--tora-radius-option)] text-left flex items-center justify-between gap-3 cursor-pointer border-2 ${
              !isDark
                ? 'border-[var(--tora-accent-primary)] bg-[var(--tora-accent-soft-bg)]'
                : 'border-[var(--tora-border-subtle)] bg-[var(--tora-bg-surface-muted)] hover:bg-[var(--tora-bg-surface-hover)]'
            }`}
          >
            <div className="space-y-0.5">
              <div className="text-[15px] font-semibold text-[var(--tora-text-primary)]">
                Chế độ Sáng
              </div>
              <div className="text-[12px] text-[var(--tora-text-secondary)]">
                Nền dịu mắt ban ngày
              </div>
            </div>
            <Icon
              name="sun"
              size={22}
              className={!isDark ? 'text-[var(--tora-accent-fg)]' : 'text-[var(--tora-text-secondary)]'}
            />
          </button>

          <button
            type="button"
            onClick={() => onUpdateSettings({ theme: 'dark' })}
            aria-pressed={isDark}
            className={`tora-tap tora-focus min-h-[72px] p-4 rounded-[var(--tora-radius-option)] text-left flex items-center justify-between gap-3 cursor-pointer border-2 ${
              isDark
                ? 'border-[var(--tora-accent-primary)] bg-[var(--tora-accent-soft-bg)]'
                : 'border-[var(--tora-border-subtle)] bg-[var(--tora-bg-surface-muted)] hover:bg-[var(--tora-bg-surface-hover)]'
            }`}
          >
            <div className="space-y-0.5">
              <div className="text-[15px] font-semibold text-[var(--tora-text-primary)]">
                Chế độ Tối
              </div>
              <div className="text-[12px] text-[var(--tora-text-secondary)]">
                Giảm chói ban đêm
              </div>
            </div>
            <Icon
              name="moon"
              size={22}
              className={isDark ? 'text-[var(--tora-accent-fg)]' : 'text-[var(--tora-text-secondary)]'}
            />
          </button>
        </div>

        <div className="pt-2 border-t border-[var(--tora-border-subtle)] space-y-2.5">
          <div className="text-[13px] font-semibold text-[var(--tora-text-primary)]">
            Bảng màu chủ đạo
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => onUpdateSettings({ palette: 'berry' })}
              aria-pressed={settings.palette === 'berry'}
              className={`tora-tap tora-focus min-h-[76px] p-4 rounded-[var(--tora-radius-option)] text-left flex items-center justify-between gap-3 cursor-pointer border-2 ${
                settings.palette === 'berry'
                  ? 'border-[var(--tora-accent-primary)] bg-[var(--tora-accent-soft-bg)]'
                  : 'border-[var(--tora-border-subtle)] bg-[var(--tora-bg-surface-muted)] hover:bg-[var(--tora-bg-surface-hover)]'
              }`}
            >
              <div className="space-y-0.5">
                <div className="text-[15px] font-semibold text-[var(--tora-text-primary)]">
                  Magenta Berry
                </div>
                <div className="text-[12px] text-[var(--tora-text-secondary)]">
                  Hồng mận năng động (Mặc định)
                </div>
              </div>
              <span className="flex items-center gap-1 shrink-0" aria-hidden="true">
                <span className="w-5 h-5 rounded-full border border-black/10" style={{ backgroundColor: '#DB2777' }} />
                <span className="w-5 h-5 rounded-full border border-black/10" style={{ backgroundColor: isDark ? '#141113' : '#FFF8FA' }} />
              </span>
            </button>

            <button
              type="button"
              onClick={() => onUpdateSettings({ palette: 'sky' })}
              aria-pressed={settings.palette === 'sky'}
              className={`tora-tap tora-focus min-h-[76px] p-4 rounded-[var(--tora-radius-option)] text-left flex items-center justify-between gap-3 cursor-pointer border-2 ${
                settings.palette === 'sky'
                  ? 'border-[var(--tora-accent-primary)] bg-[var(--tora-accent-soft-bg)]'
                  : 'border-[var(--tora-border-subtle)] bg-[var(--tora-bg-surface-muted)] hover:bg-[var(--tora-bg-surface-hover)]'
              }`}
            >
              <div className="space-y-0.5">
                <div className="text-[15px] font-semibold text-[var(--tora-text-primary)]">
                  Sky Cerulean
                </div>
                <div className="text-[12px] text-[var(--tora-text-secondary)]">
                  Xanh thanh dịu, tập trung
                </div>
              </div>
              <span className="flex items-center gap-1 shrink-0" aria-hidden="true">
                <span className="w-5 h-5 rounded-full border border-black/10" style={{ backgroundColor: '#0284C7' }} />
                <span className="w-5 h-5 rounded-full border border-black/10" style={{ backgroundColor: isDark ? '#0F141A' : '#F5FAFF' }} />
              </span>
            </button>
          </div>
        </div>
      </Card>

      <CloudSyncCard authSync={authSync} />

      <Card radius="bento" className="space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-[18px] leading-[26px] font-semibold text-[var(--tora-text-primary)]">
              Gemini API Key cá nhân (BYOK)
            </h2>
            <p className="text-[13px] leading-[20px] text-[var(--tora-text-secondary)]">
              Key chỉ lưu cục bộ trên trình duyệt để dùng cho Hỏi AI, Tra thuật ngữ Y khoa và Nhận xét cuối bài.
            </p>
          </div>
          <Badge tone={geminiApiKey ? 'correct' : 'neutral'}>
            {geminiApiKey ? 'Đã gắn key' : 'Chưa có key'}
          </Badge>
        </div>

        <div className="flex items-center gap-2">
          <input
            type={showKey ? 'text' : 'password'}
            value={apiKeyInput}
            onChange={(e) => setApiKeyInput(e.target.value)}
            placeholder="Dán Gemini API Key..."
            aria-label="Gemini API Key"
            className="flex-1 min-h-[44px] px-3 rounded-[var(--tora-radius-control)] border border-[var(--tora-border-strong)] bg-[var(--tora-bg-surface)] text-[14px] tora-mono text-[var(--tora-text-primary)] placeholder:text-[var(--tora-text-muted)] tora-focus"
          />
          <Button
            variant="secondary"
            size="icon"
            aria-label={showKey ? 'Ẩn API Key' : 'Hiện API Key'}
            onClick={() => setShowKey((prev) => !prev)}
          >
            <Icon name={showKey ? 'eye-off' : 'eye'} size={18} />
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="primary" onClick={handleSaveKey}>
            Lưu API Key
          </Button>
          {geminiApiKey ? (
            <Button variant="secondary" onClick={handleClearKey}>
              Xóa Key
            </Button>
          ) : null}
          {keySavedMessage ? (
            <span className="text-[13px] font-medium text-[var(--tora-status-correct-fg)]">
              {keySavedMessage}
            </span>
          ) : null}
        </div>
      </Card>

      <Card radius="bento" className="space-y-4">
        <h2 className="text-[18px] leading-[26px] font-semibold text-[var(--tora-text-primary)]">
          Ngưỡng đánh giá bài học
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block space-y-1.5">
            <span className="text-[13px] font-semibold text-[var(--tora-text-primary)]">
              Mốc Đạt bài (%)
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

          <label className="block space-y-1.5">
            <span className="text-[13px] font-semibold text-[var(--tora-text-primary)]">
              Ngưỡng mục cần ôn ưu tiên (%)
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
      </Card>

      <Card radius="bento" className="space-y-4">
        <div>
          <h2 className="text-[18px] leading-[26px] font-semibold text-[var(--tora-text-primary)]">
            Sao lưu & Khôi phục dữ liệu
          </h2>
          <p className="text-[13px] leading-[20px] text-[var(--tora-text-secondary)]">
            Xuất hoặc nhập toàn bộ thư mục, bài học, lượt làm, câu đã lưu và ghi chú dưới dạng JSON.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="secondary"
            leftIcon={<Icon name="download" size={18} />}
            onClick={handleExport}
          >
            Xuất Backup JSON
          </Button>

          <label className="tora-tap tora-focus inline-flex items-center gap-2 min-h-[44px] px-4 rounded-[var(--tora-radius-control)] border border-[var(--tora-border-subtle)] bg-[var(--tora-bg-surface-muted)] hover:bg-[var(--tora-bg-surface-hover)] text-[14px] font-semibold text-[var(--tora-text-primary)] cursor-pointer">
            <Icon name="upload" size={18} />
            <span>Khôi phục từ JSON</span>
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
            <p className="text-[13px] font-medium text-[var(--tora-status-correct-fg)]">
              {backupMessage.text}
            </p>
          )
        ) : null}
      </Card>
    </section>
  )
}
