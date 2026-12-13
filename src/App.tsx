import { useMemo, useState } from 'react'
import { AppShell, type AppTab } from './components/layout/index.ts'
import { HomeLibraryView } from './components/library/HomeLibraryView.tsx'
import { ImportLessonModal } from './components/library/ImportLessonModal.tsx'
import { PreStartSheet } from './components/quiz/PreStartSheet.tsx'
import { QuizReadingView } from './components/quiz/QuizReadingView.tsx'
import { SettingsView } from './components/settings/SettingsView.tsx'
import { Badge, Button, Card, EmptyState, ErrorBanner, Icon } from './components/ui/index.ts'
import { useToraStore } from './hooks/useToraStore.ts'
import { getSavedQuestionIdSet } from './lib/quizStats.ts'
import type { Attempt, Lesson } from './types/index.ts'

export function App() {
  const store = useToraStore()
  const [activeTab, setActiveTab] = useState<AppTab>('library')
  const [importModalOpen, setImportModalOpen] = useState<boolean>(false)
  const [importDefaultFolderId, setImportDefaultFolderId] = useState<string | null>(null)
  const [dismissStorageBanner, setDismissStorageBanner] = useState<boolean>(false)
  const [preStartLesson, setPreStartLesson] = useState<Lesson | null>(null)
  const [activeAttemptId, setActiveAttemptId] = useState<string | null>(null)
  const [summaryAttemptId, setSummaryAttemptId] = useState<string | null>(null)

  const openImport = (folderId: string | null = null) => {
    setImportDefaultFolderId(folderId)
    setImportModalOpen(true)
  }

  const activeAttempt: Attempt | undefined = useMemo(
    () => store.snapshot.attempts.find((a) => a.id === activeAttemptId),
    [store.snapshot.attempts, activeAttemptId],
  )

  const activeLesson: Lesson | undefined = useMemo(
    () =>
      activeAttempt
        ? store.snapshot.lessons.find((l) => l.id === activeAttempt.lessonId)
        : undefined,
    [activeAttempt, store.snapshot.lessons],
  )

  const summaryAttempt: Attempt | undefined = useMemo(
    () => store.snapshot.attempts.find((a) => a.id === summaryAttemptId),
    [store.snapshot.attempts, summaryAttemptId],
  )

  const savedIdsForActiveLesson = useMemo(
    () =>
      activeLesson
        ? getSavedQuestionIdSet(store.snapshot.savedQuestions, activeLesson.id)
        : new Set<string>(),
    [activeLesson, store.snapshot.savedQuestions],
  )

  const startOrResumeAttempt = (attempt: Attempt) => {
    store.upsertAttempt(attempt)
    setSummaryAttemptId(null)
    setActiveAttemptId(attempt.id)
  }

  if (activeAttempt && activeLesson) {
    return (
      <QuizReadingView
        key={activeAttempt.id}
        lesson={activeLesson}
        attempt={activeAttempt}
        savedQuestionIds={savedIdsForActiveLesson}
        passThreshold={store.settings.passThreshold}
        noteCountForQuestion={(qId) =>
          store.snapshot.notes.filter(
            (n) => n.lessonId === activeLesson.id && n.questionId === qId,
          ).length
        }
        onExitToLibrary={() => {
          setActiveAttemptId(null)
        }}
        onUpdateAttempt={store.upsertAttempt}
        onCompleteAttempt={(completed) => {
          store.upsertAttempt(completed)
          setActiveAttemptId(null)
          setSummaryAttemptId(completed.id)
        }}
        onStartFreshAttempt={(fresh) => {
          store.upsertAttempt(fresh)
          setActiveAttemptId(fresh.id)
        }}
        onToggleSaved={(qId) => {
          store.toggleSavedQuestion(activeLesson.id, qId)
        }}
        onAskAi={() => {
          // Kết nối AiDrawer ở bước tiếp theo
        }}
      />
    )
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

      {summaryAttempt ? (
        <Card radius="bento" className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[18px] font-semibold text-[var(--tora-text-primary)]">
              Đã hoàn thành bài làm ({Object.keys(summaryAttempt.answers).length}/
              {summaryAttempt.questionIds.length} câu)
            </h2>
            <Button variant="secondary" onClick={() => setSummaryAttemptId(null)}>
              Đóng
            </Button>
          </div>
          <div className="flex gap-2">
            <Button
              variant="primary"
              onClick={() => {
                setActiveAttemptId(summaryAttempt.id)
                setSummaryAttemptId(null)
              }}
            >
              Xem lại đáp án chi tiết
            </Button>
          </div>
        </Card>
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
          onOpenPreStart={setPreStartLesson}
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

      <PreStartSheet
        key={preStartLesson?.id ?? 'none'}
        lesson={preStartLesson}
        attempts={store.snapshot.attempts}
        savedQuestions={store.snapshot.savedQuestions}
        onClose={() => setPreStartLesson(null)}
        onResumeAttempt={startOrResumeAttempt}
        onStartNewAttempt={startOrResumeAttempt}
      />
    </AppShell>
  )
}

export default App
