import { useEffect, useMemo, useState } from 'react'
import {
  AppShell,
  PwaUpdateBanner,
  type AppTab,
} from './components/layout/index.ts'
import { HomeLibraryView } from './components/library/HomeLibraryView.tsx'
import { ImportLessonModal } from './components/library/ImportLessonModal.tsx'
import { NotesHubView } from './components/notes/NotesHubView.tsx'
import { LessonSummaryView } from './components/quiz/LessonSummaryView.tsx'
import { PreStartSheet } from './components/quiz/PreStartSheet.tsx'
import { QuizSessionContainer } from './components/quiz/QuizSessionContainer.tsx'
import { SettingsView } from './components/settings/SettingsView.tsx'
import { ErrorBanner } from './components/ui/index.ts'
import { useAuthSync } from './hooks/useAuthSync.ts'
import { useToraStore } from './hooks/useToraStore.ts'
import { registerToraServiceWorker } from './lib/pwa.ts'
import { getSavedQuestionIdSet } from './lib/quizStats.ts'
import type { Attempt, Lesson } from './types/index.ts'

export function App() {
  const store = useToraStore()
  const authSync = useAuthSync(store)
  const [activeTab, setActiveTab] = useState<AppTab>('library')
  const [importModalOpen, setImportModalOpen] = useState<boolean>(false)
  const [importDefaultFolderId, setImportDefaultFolderId] = useState<string | null>(null)
  const [dismissStorageBanner, setDismissStorageBanner] = useState<boolean>(false)
  const [preStartLesson, setPreStartLesson] = useState<Lesson | null>(null)
  const [activeAttemptId, setActiveAttemptId] = useState<string | null>(null)
  const [summaryAttemptId, setSummaryAttemptId] = useState<string | null>(null)
  const [notesLessonFilterId, setNotesLessonFilterId] = useState<string | null>(null)
  const [applyPwaUpdate, setApplyPwaUpdate] = useState<(() => void) | null>(null)

  useEffect(() => {
    return registerToraServiceWorker({
      onUpdateWaiting: (apply) => {
        setApplyPwaUpdate(() => apply)
      },
    })
  }, [])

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

  const summaryLesson: Lesson | undefined = useMemo(
    () =>
      summaryAttempt
        ? store.snapshot.lessons.find((l) => l.id === summaryAttempt.lessonId)
        : undefined,
    [summaryAttempt, store.snapshot.lessons],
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

  const updateBanner = (
    <PwaUpdateBanner
      open={Boolean(applyPwaUpdate)}
      onUpdateNow={() => {
        applyPwaUpdate?.()
      }}
      onDismiss={() => setApplyPwaUpdate(null)}
    />
  )

  if (activeAttempt && activeLesson) {
    return (
      <>
        <QuizSessionContainer
          key={activeAttempt.id}
          lesson={activeLesson}
          attempt={activeAttempt}
          savedQuestionIds={savedIdsForActiveLesson}
          notes={store.snapshot.notes}
          passThreshold={store.settings.passThreshold}
          apiKey={store.geminiApiKey}
          onExitToLibrary={() => {
            setActiveAttemptId(null)
          }}
          onUpdateLesson={store.updateLesson}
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
          onSaveNote={store.upsertNote}
          onDeleteNote={store.deleteNote}
        />
        {updateBanner}
      </>
    )
  }

  if (summaryAttempt && summaryLesson) {
    return (
      <>
        <LessonSummaryView
          key={summaryAttempt.id}
          lesson={summaryLesson}
          attempt={summaryAttempt}
          savedQuestions={store.snapshot.savedQuestions}
          settings={store.settings}
          apiKey={store.geminiApiKey}
          onBackToLibrary={() => {
            setSummaryAttemptId(null)
            setActiveTab('library')
          }}
          onReviewAnswers={() => {
            setActiveAttemptId(summaryAttempt.id)
            setSummaryAttemptId(null)
          }}
          onStartFreshAttempt={startOrResumeAttempt}
          onOpenLessonNotes={(lessonId) => {
            setNotesLessonFilterId(lessonId)
            setSummaryAttemptId(null)
            setActiveTab('notes')
          }}
        />
        {updateBanner}
      </>
    )
  }

  return (
    <>
      <AppShell
        activeTab={activeTab}
        onTabChange={(tab) => {
          if (tab === 'notes') {
            setNotesLessonFilterId(null)
          }
          setActiveTab(tab)
        }}
        theme={store.settings.theme}
        palette={store.settings.palette}
        onToggleTheme={store.toggleTheme}
        onTogglePalette={store.togglePalette}
        onImportClick={() => openImport(null)}
      >
        {store.storageWarning && !dismissStorageBanner ? (
          <ErrorBanner
            title="Lưu ý về bộ nhớ cục bộ"
            message={store.storageWarning}
            onDismiss={() => setDismissStorageBanner(true)}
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
            onOpenPreStart={setPreStartLesson}
          />
        ) : null}

        {activeTab === 'notes' ? (
          <NotesHubView
            key={notesLessonFilterId ?? 'all'}
            folders={store.snapshot.folders}
            lessons={store.snapshot.lessons}
            notes={store.snapshot.notes}
            initialLessonFilterId={notesLessonFilterId}
            onUpdateNote={store.upsertNote}
            onDeleteNote={store.deleteNote}
            onGoToLibrary={() => setActiveTab('library')}
          />
        ) : null}

        {activeTab === 'settings' ? (
          <SettingsView
            settings={store.settings}
            geminiApiKey={store.geminiApiKey}
            authSync={authSync}
            onUpdateSettings={store.updateSettings}
            onSaveGeminiApiKey={store.saveGeminiApiKey}
            onClearGeminiApiKey={store.clearGeminiApiKey}
            onExportBackup={store.exportBackupJson}
            onImportBackup={store.importBackupJson}
          />
        ) : null}

        <ImportLessonModal
          key={`${importModalOpen}-${importDefaultFolderId ?? 'none'}`}
          open={importModalOpen}
          folders={store.snapshot.folders}
          lessons={store.snapshot.lessons}
          defaultFolderId={importDefaultFolderId}
          onClose={() => setImportModalOpen(false)}
          onImport={store.importLesson}
          onAppendLesson={store.updateLesson}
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
      {updateBanner}
    </>
  )
}

export default App
