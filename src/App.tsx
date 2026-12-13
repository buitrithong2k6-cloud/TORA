import { useState } from 'react'
import { AppShell, type AppTab } from './components/layout/index.ts'
import {
  Badge,
  BottomSheet,
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  Icon,
} from './components/ui/index.ts'
import { useTheme } from './hooks/useTheme.ts'

export function App() {
  const { theme, isDark, setTheme, toggleTheme, storageWarning } = useTheme()
  const [activeTab, setActiveTab] = useState<AppTab>('library')
  const [importSheetOpen, setImportSheetOpen] = useState<boolean>(false)
  const [dismissStorageBanner, setDismissStorageBanner] = useState<boolean>(false)

  return (
    <AppShell
      activeTab={activeTab}
      onTabChange={setActiveTab}
      theme={theme}
      onToggleTheme={toggleTheme}
      onImportClick={() => setImportSheetOpen(true)}
    >
      {storageWarning && !dismissStorageBanner ? (
        <ErrorBanner
          title="Trình duyệt đang hạn chế bộ nhớ cục bộ"
          message="Cài đặt giao diện vẫn hoạt động trong phiên hiện tại nhưng không thể lưu lâu dài (VD: Safari Private Mode)."
          onDismiss={() => setDismissStorageBanner(true)}
        />
      ) : null}

      {activeTab === 'library' ? (
        <section className="space-y-5" aria-label="Thư viện môn học">
          <h1 className="text-[26px] sm:text-[32px] leading-[34px] sm:leading-[40px] font-bold tracking-[-0.02em] text-[var(--tora-text-primary)]">
            Thư viện môn học
          </h1>

          <EmptyState
            icon="upload"
            title="Chưa có bộ câu hỏi nào"
            description="Nạp file JSON được tạo từ NotebookLM + Gemini để bắt đầu luyện tập, ghi chú thuật ngữ Y khoa và xem phân tích điểm yếu theo chuyên mục."
            actions={
              <>
                <Button
                  variant="primary"
                  size="lg"
                  fullWidth
                  leftIcon={<Icon name="upload" size={18} />}
                  onClick={() => setImportSheetOpen(true)}
                >
                  Nạp file JSON
                </Button>
                <Button
                  variant="secondary"
                  size="lg"
                  fullWidth
                  leftIcon={<Icon name="copy" size={18} />}
                  onClick={() => setImportSheetOpen(true)}
                >
                  Copy Prompt mẫu cho Gemini
                </Button>
              </>
            }
          />
        </section>
      ) : null}

      {activeTab === 'notes' ? (
        <section className="space-y-5" aria-label="Kho Ghi chú">
          <div className="flex items-baseline justify-between gap-3">
            <h1 className="text-[26px] sm:text-[32px] leading-[34px] sm:leading-[40px] font-bold tracking-[-0.02em] text-[var(--tora-text-primary)]">
              Kho Ghi chú
            </h1>
            <Badge tone="neutral" mono>
              0 ghi chú
            </Badge>
          </div>

          <EmptyState
            icon="notes"
            title="Chưa có ghi chú thuật ngữ nào"
            description="Khi luyện tập câu hỏi Y khoa, bạn có thể bôi đen thuật ngữ để tra cứu AI và lưu trực tiếp vào ghi chú, sau đó xuất file Word (.doc) hoặc Markdown (.md)."
            actions={
              <Button
                variant="primary"
                size="lg"
                leftIcon={<Icon name="library" size={18} />}
                onClick={() => setActiveTab('library')}
              >
                Quay lại Thư viện
              </Button>
            }
          />
        </section>
      ) : null}

      {activeTab === 'settings' ? (
        <section className="space-y-5 max-w-2xl" aria-label="Cài đặt">
          <h1 className="text-[26px] sm:text-[32px] leading-[34px] sm:leading-[40px] font-bold tracking-[-0.02em] text-[var(--tora-text-primary)]">
            Cài đặt
          </h1>

          <Card radius="bento" className="space-y-4">
            <div>
              <h2 className="text-[18px] leading-[26px] font-semibold text-[var(--tora-text-primary)]">
                Giao diện đọc bài
              </h2>
              <p className="text-[14px] leading-[22px] text-[var(--tora-text-secondary)]">
                Chọn chế độ Giấy ấm ban ngày hoặc Espresso Charcoal dịu mắt ban đêm.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setTheme('light')}
                aria-pressed={!isDark}
                className={`tora-tap tora-focus min-h-[72px] p-4 rounded-[var(--tora-radius-option)] text-left flex items-center justify-between gap-3 cursor-pointer border-2 ${
                  !isDark
                    ? 'border-[var(--tora-accent-primary)] bg-[var(--tora-accent-soft-bg)]'
                    : 'border-[var(--tora-border-subtle)] bg-[var(--tora-bg-surface-muted)] hover:bg-[var(--tora-bg-surface-hover)]'
                }`}
              >
                <div className="space-y-0.5">
                  <div className="text-[15px] font-semibold text-[var(--tora-text-primary)]">
                    Giấy ấm (Sáng)
                  </div>
                  <div className="text-[12px] text-[var(--tora-text-secondary)]">
                    Dịu mắt ban ngày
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
                onClick={() => setTheme('dark')}
                aria-pressed={isDark}
                className={`tora-tap tora-focus min-h-[72px] p-4 rounded-[var(--tora-radius-option)] text-left flex items-center justify-between gap-3 cursor-pointer border-2 ${
                  isDark
                    ? 'border-[var(--tora-accent-primary)] bg-[var(--tora-accent-soft-bg)]'
                    : 'border-[var(--tora-border-subtle)] bg-[var(--tora-bg-surface-muted)] hover:bg-[var(--tora-bg-surface-hover)]'
                }`}
              >
                <div className="space-y-0.5">
                  <div className="text-[15px] font-semibold text-[var(--tora-text-primary)]">
                    Espresso Charcoal (Tối)
                  </div>
                  <div className="text-[12px] text-[var(--tora-text-secondary)]">
                    Dịu mắt ban đêm
                  </div>
                </div>
                <Icon
                  name="moon"
                  size={22}
                  className={isDark ? 'text-[var(--tora-accent-fg)]' : 'text-[var(--tora-text-secondary)]'}
                />
              </button>
            </div>
          </Card>
        </section>
      ) : null}

      <BottomSheet
        open={importSheetOpen}
        title="Nạp bộ câu hỏi JSON"
        onClose={() => setImportSheetOpen(false)}
        footer={
          <Button
            variant="primary"
            size="lg"
            fullWidth
            onClick={() => setImportSheetOpen(false)}
          >
            Đóng
          </Button>
        }
      >
        <p className="text-[14px] leading-[22px] text-[var(--tora-text-secondary)]">
          Chức năng chọn tệp JSON và dán nội dung đề thi đang được hoàn thiện.
        </p>
      </BottomSheet>
    </AppShell>
  )
}

export default App
