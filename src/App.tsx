import { useState } from 'react'
import { AppShell, type AppTab } from './components/layout/index.ts'
import { HomeLibraryView } from './components/library/HomeLibraryView.tsx'
import { ImportLessonModal } from './components/library/ImportLessonModal.tsx'
import { SettingsView } from './components/settings/SettingsView.tsx'
import { Badge, Button, EmptyState, ErrorBanner, Icon } from './components/ui/index.ts'
import { useToraStore } from './hooks/useToraStore.ts'
import type { Lesson } from './types/index.ts'

export function App() {
  const store = useToraStore()
  const [activeTab, setActiveTab] = useState<AppTab>('library')
  const [importModalOpen, setImportModalOpen] = useState<boolean>(false)
  const [importDefaultFolderId, setImportDefaultFolderId] = useState<string | null>(null)
  const [dismissStorageBanner, setDismissStorageBanner] = useState<boolean>(false)
  const [selectedPreStartLesson, setSelectedPreStartLesson] = useState<Lesson | null>(null)

  const openImport = (folderId: string | null = null) => {
    setImportDefaultFolderId(folderId)
    setImportModalOpen(true)
  }

  return (
    <AppShell
      activeTab={activeTab}
      onTabChange={setActiveTab}
      theme={store.settings.theme}
      onToggleTheme={store.toggleTheme}
      onImportClick={() => openImport(null)}
    >
      {store.storageWarning && !dismissStorageBanner ? (
        <ErrorBanner
          title="Lưu ý về bộ nhớ cục bộ"
          message={store.storageWarning}
          onDismiss={() => setDismissStorageBanner(true)}
        />
      ) : null}

      {selectedPreStartLesson ? (
        <ErrorBanner
          title={`Đã chọn bài: ${selectedPreStartLesson.title}`}
          message="Màn hình Pre-Start và làm bài sẽ được kết nối ngay ở bước tiếp theo."
          onDismiss={() => setSelectedPreStartLesson(null)}
        />
      ) : null}

      {activeTab === 'library' ? (
        <HomeLibraryView
          folders={store.snapshot.folders}
          lessons={store.snapshot.lessons}
          attempts={store.snapshot.attempts}
          loading={store.loading}
          loadError={store.loadError}
          onRetryLoad={store.retryLoad}
          onOpenImport={openImport}
          onSeedSample={() => {
            store.seedSampleMedicalLesson()
          }}
          onCreateFolder={store.createFolder}
          onRenameFolder={store.renameFolder}
          onDeleteFolder={store.deleteFolderSafe}
          onUpdateLesson={store.updateLesson}
          onDeleteLesson={store.deleteLessonCascade}
          onOpenPreStart={setSelectedPreStartLesson}
        />
      ) : null}

      {activeTab === 'notes' ? (
        <section className="space-y-5" aria-label="Kho Ghi chú">
          <div className="flex items-baseline justify-between gap-3">
            <h1 className="text-[26px] sm:text-[32px] leading-[34px] sm:leading-[40px] font-bold tracking-[-0.02em] text-[var(--tora-text-primary)]">
              Kho Ghi chú
            </h1>
            <Badge tone="neutral" mono>
              {store.snapshot.notes.length} ghi chú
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
        <SettingsView
          settings={store.settings}
          onUpdateSettings={store.updateSettings}
          onExportBackup={store.exportBackupJson}
          onImportBackup={store.importBackupJson}
        />
      ) : null}

      <ImportLessonModal
        key={`${importModalOpen}-${importDefaultFolderId ?? 'none'}`}
        open={importModalOpen}
        folders={store.snapshot.folders}
        defaultFolderId={importDefaultFolderId}
        onClose={() => setImportModalOpen(false)}
        onImport={store.importLesson}
      />
    </AppShell>
  )
}

export default App
