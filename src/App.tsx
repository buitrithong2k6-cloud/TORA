import { useEffect, useMemo, useState } from 'react'
import {
  AppShell,
  PwaUpdateBanner,
} from './components/layout/index.ts'
import { HomeLibraryView } from './components/library/HomeLibraryView.tsx'
import { ImportLessonModal } from './components/library/ImportLessonModal.tsx'
import { NotesHubView } from './components/notes/NotesHubView.tsx'
import { LessonSummaryView } from './components/quiz/LessonSummaryView.tsx'
import { PreStartSheet } from './components/quiz/PreStartSheet.tsx'
import { QuizSessionContainer } from './components/quiz/QuizSessionContainer.tsx'
import { SettingsDrawer } from './components/settings/SettingsDrawer.tsx'
import { ErrorBanner, TourOverlay } from './components/ui/index.ts'
import { useAuthSync } from './hooks/useAuthSync.ts'
import { useToraStore } from './hooks/useToraStore.ts'
import { registerToraServiceWorker } from './lib/pwa.ts'
import { getSavedQuestionIdSet } from './lib/quizStats.ts'
import {
  getTourSteps,
  isTourCompleted,
  saveCompletedTour,
  type TourId,
} from './lib/tour.ts'
import type { Attempt, Lesson } from './types/index.ts'

export function App() {
  const store = useToraStore()
  const authSync = useAuthSync(store)
  const [activeView, setActiveView] = useState<'library' | 'notes'>('library')
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false)
  const [importModalOpen, setImportModalOpen] = useState<boolean>(false)
  const [importDefaultFolderId, setImportDefaultFolderId] = useState<string | null>(null)
  const [dismissStorageBanner, setDismissStorageBanner] = useState<boolean>(false)
  const [preStartLesson, setPreStartLesson] = useState<Lesson | null>(null)
  const [activeAttemptId, setActiveAttemptId] = useState<string | null>(null)
  const [summaryAttemptId, setSummaryAttemptId] = useState<string | null>(null)
  const [notesLessonFilterId, setNotesLessonFilterId] = useState<string | null>(null)
  const [applyPwaUpdate, setApplyPwaUpdate] = useState<(() => void) | null>(null)
  const [activeTourId, setActiveTourId] = useState<TourId | null>(null)
  const [tourStepIndex, setTourStepIndex] = useState<number>(0)

  useEffect(() => {
    return registerToraServiceWorker({
      onUpdateWaiting: (apply) => {
        setApplyPwaUpdate(() => apply)
      },
    })
  }, [])

  // Tự động chạy hướng dẫn 1 lần khi vào Thư viện hoặc Kho Ghi chú lần đầu
  useEffect(() => {
    if (store.loading || activeAttemptId || summaryAttemptId || activeTourId) return
    const targetTour: TourId = activeView === 'notes' ? 'notes' : 'library'
    if (isTourCompleted(targetTour)) return
    const timer = window.setTimeout(() => {
      setTourStepIndex(0)
      setActiveTourId(targetTour)
    }, 450)
    return () => window.clearTimeout(timer)
  }, [store.loading, activeView, activeAttemptId, summaryAttemptId, activeTourId])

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
            setActiveView('library')
          }}
          onReviewAnswers={() => {
            setActiveAttemptId(summaryAttempt.id)
            setSummaryAttemptId(null)
          }}
          onStartFreshAttempt={startOrResumeAttempt}
          onOpenLessonNotes={(lessonId) => {
            setNotesLessonFilterId(lessonId)
            setSummaryAttemptId(null)
            setActiveView('notes')
          }}
        />
        {updateBanner}
      </>
    )
  }

  return (
    <>
      <AppShell
        onGoHome={() => {
          setSettingsOpen(false)
          setNotesLessonFilterId(null)
          setActiveView('library')
        }}
        theme={store.settings.theme}
        onToggleTheme={store.toggleTheme}
        onOpenSettings={() => setSettingsOpen((prev) => !prev)}
        settingsOpen={settingsOpen}
      >
        {store.storageWarning && !dismissStorageBanner ? (
          <ErrorBanner
            title="Lưu ý về bộ nhớ cục bộ"
            message={store.storageWarning}
            onDismiss={() => setDismissStorageBanner(true)}
          />
        ) : null}

        {activeView === 'library' ? (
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

        {activeView === 'notes' ? (
          <NotesHubView
            key={notesLessonFilterId ?? 'all'}
            folders={store.snapshot.folders}
            lessons={store.snapshot.lessons}
            notes={store.snapshot.notes}
            initialLessonFilterId={notesLessonFilterId}
            onUpdateNote={store.upsertNote}
            onDeleteNote={store.deleteNote}
            onGoToLibrary={() => {
              setNotesLessonFilterId(null)
              setActiveView('library')
            }}
          />
        ) : null}

        <SettingsDrawer
          open={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          onOpenNotes={() => {
            setNotesLessonFilterId(null)
            setActiveView('notes')
          }}
          onStartGuide={() => {
            setTourStepIndex(0)
            setActiveTourId(activeView === 'notes' ? 'notes' : 'library')
          }}
          notesCount={store.snapshot.notes.length}
          settings={store.settings}
          geminiApiKey={store.geminiApiKey}
          authSync={authSync}
          onUpdateSettings={store.updateSettings}
          onSaveGeminiApiKey={store.saveGeminiApiKey}
          onClearGeminiApiKey={store.clearGeminiApiKey}
          onExportBackup={store.exportBackupJson}
          onImportBackup={store.importBackupJson}
        />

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

      <TourOverlay
        open={Boolean(activeTourId)}
        steps={activeTourId ? getTourSteps(activeTourId) : []}
        stepIndex={tourStepIndex}
        hasLessons={store.snapshot.lessons.length > 0}
        onStepChange={setTourStepIndex}
        onRequestSettingsDrawer={(shouldOpen) => {
          setSettingsOpen(shouldOpen)
        }}
        onSeedSample={() => {
          store.seedSampleMedicalLesson()
        }}
        onClose={() => {
          if (activeTourId) {
            saveCompletedTour(activeTourId)
          }
          setActiveTourId(null)
          setSettingsOpen(false)
        }}
      />

      {updateBanner}
    </>
  )
}

export default App
