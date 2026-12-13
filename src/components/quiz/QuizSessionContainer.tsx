import { useState } from 'react'
import type {
  Attempt,
  Lesson,
  Question,
  QuestionNote,
} from '../../types/index.ts'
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
  onUpdateAttempt: (updated: Attempt) => void
  onCompleteAttempt: (completed: Attempt) => void
  onStartFreshAttempt: (nextAttempt: Attempt) => void
  onToggleSaved: (questionId: string) => void
  onSaveNote: (
    lessonId: string,
    questionId: string,
    content: string,
    existingNoteId?: string,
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
  onUpdateAttempt,
  onCompleteAttempt,
  onStartFreshAttempt,
  onToggleSaved,
  onSaveNote,
  onDeleteNote,
}: QuizSessionContainerProps) {
  const [aiQuestion, setAiQuestion] = useState<Question | null>(null)
  const [activeQuestion, setActiveQuestion] = useState<Question | null>(null)

  const targetSection = aiQuestion
    ? lesson.sections.find((sec) => sec.id === aiQuestion.sectionId)
    : undefined

  return (
    <>
      <QuizReadingView
        lesson={lesson}
        attempt={attempt}
        savedQuestionIds={savedQuestionIds}
        passThreshold={passThreshold}
        shortcutsDisabled={Boolean(aiQuestion)}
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
        activeQuestionId={activeQuestion?.id ?? aiQuestion?.id ?? null}
        contextPrompt={activeQuestion?.prompt ?? aiQuestion?.prompt}
        onAddToNote={(questionId, content) => {
          onSaveNote(lesson.id, questionId, content)
        }}
      />
    </>
  )
}
