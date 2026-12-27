import { useEffect, useState } from 'react'
import {
  getTourSteps,
  isTourCompleted,
  saveCompletedTour,
} from '../../lib/tour.ts'
import type {
  Attempt,
  Lesson,
  Question,
  QuestionImage,
  QuestionNote,
} from '../../types/index.ts'
import { TourOverlay } from '../ui/index.ts'
import { AiDrawer } from './AiDrawer.tsx'
import { QuestionNotePanel } from './QuestionNotePanel.tsx'
import { QuizReadingView } from './QuizReadingView.tsx'
import { TermLookupPopover } from './TermLookupPopover.tsx'

export interface QuizSessionContainerProps {
  lesson: Lesson
  attempt: Attempt
  savedQuestionIds: ReadonlySet<string>
  notes: readonly QuestionNote[]
  passThreshold: number
  apiKey: string
  onExitToLibrary: () => void
  onUpdateLesson: (updated: Lesson) => void
  onUpdateAttempt: (updated: Attempt) => void
  onCompleteAttempt: (completed: Attempt) => void
  onStartFreshAttempt: (nextAttempt: Attempt) => void
  onToggleSaved: (questionId: string) => void
  onSaveNote: (
    lessonId: string,
    questionId: string,
    content: string,
    existingNoteId?: string,
    images?: QuestionImage[],
  ) => void
  onDeleteNote: (noteId: string) => void
}

export function QuizSessionContainer({
  lesson,
  attempt,
  savedQuestionIds,
  notes,
  passThreshold,
  apiKey,
  onExitToLibrary,
  onUpdateLesson,
  onUpdateAttempt,
  onCompleteAttempt,
  onStartFreshAttempt,
  onToggleSaved,
  onSaveNote,
  onDeleteNote,
}: QuizSessionContainerProps) {
  const [aiQuestion, setAiQuestion] = useState<Question | null>(null)
  const [activeQuestion, setActiveQuestion] = useState<Question | null>(null)
  const [quizTourOpen, setQuizTourOpen] = useState<boolean>(false)
  const [quizTourStep, setQuizTourStep] = useState<number>(0)

  useEffect(() => {
    if (isTourCompleted('quiz')) return
    const timer = window.setTimeout(() => {
      setQuizTourStep(0)
      setQuizTourOpen(true)
    }, 350)
    return () => window.clearTimeout(timer)
  }, [])

  const targetSection = aiQuestion
    ? lesson.sections.find((sec) => sec.id === aiQuestion.sectionId)
    : undefined

  const lookupQuestion = activeQuestion ?? aiQuestion
  const lookupSection = lookupQuestion
    ? lesson.sections.find((sec) => sec.id === lookupQuestion.sectionId)
    : undefined

  const handleUpdateQuestionImages = (
    questionId: string,
    images: QuestionImage[],
  ) => {
    const updatedLesson: Lesson = {
      ...lesson,
      questions: lesson.questions.map((q) =>
        q.id === questionId
          ? { ...q, ...(images.length > 0 ? { images } : { images: undefined }) }
          : q,
      ),
      updatedAt: Date.now(),
    }
    onUpdateLesson(updatedLesson)
  }

  return (
    <>
      <QuizReadingView
        lesson={lesson}
        attempt={attempt}
        savedQuestionIds={savedQuestionIds}
        passThreshold={passThreshold}
        shortcutsDisabled={Boolean(aiQuestion) || quizTourOpen}
        noteCountForQuestion={(qId) =>
          notes.filter((n) => n.lessonId === lesson.id && n.questionId === qId)
            .length
        }
        renderQuestionNotePanel={(question) => (
          <QuestionNotePanel
            lessonId={lesson.id}
            questionId={question.id}
            notes={notes.filter(
              (n) => n.lessonId === lesson.id && n.questionId === question.id,
            )}
            onSaveNote={onSaveNote}
            onDeleteNote={onDeleteNote}
          />
        )}
        onExitToLibrary={onExitToLibrary}
        onUpdateAttempt={onUpdateAttempt}
        onCompleteAttempt={onCompleteAttempt}
        onStartFreshAttempt={onStartFreshAttempt}
        onToggleSaved={onToggleSaved}
        onAskAi={setAiQuestion}
        onUpdateQuestionImages={handleUpdateQuestionImages}
        onCurrentQuestionChange={setActiveQuestion}
      />

      <AiDrawer
        key={aiQuestion?.id ?? 'closed'}
        open={Boolean(aiQuestion)}
        question={aiQuestion}
        section={targetSection}
        apiKey={apiKey}
        onClose={() => setAiQuestion(null)}
        onSaveAnswerToNote={(questionId, content) => {
          onSaveNote(lesson.id, questionId, content)
        }}
      />

      <TermLookupPopover
        apiKey={apiKey}
        activeQuestionId={lookupQuestion?.id ?? null}
        contextPrompt={lookupQuestion?.prompt}
        sectionSummary={lookupSection?.summary}
        source={lookupQuestion?.source}
        onAddToNote={(questionId, content) => {
          onSaveNote(lesson.id, questionId, content)
        }}
      />

      <TourOverlay
        open={quizTourOpen}
        steps={getTourSteps('quiz')}
        stepIndex={quizTourStep}
        onStepChange={setQuizTourStep}
        onClose={() => {
          saveCompletedTour('quiz')
          setQuizTourOpen(false)
        }}
      />
    </>
  )
}
