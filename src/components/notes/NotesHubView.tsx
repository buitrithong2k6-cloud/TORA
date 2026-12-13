import { useMemo, useState } from 'react'
import {
  buildNotesMarkdown,
  buildNotesWordHtml,
  triggerTextFileDownload,
  type ExportNoteEntry,
} from '../../lib/exportNotes.ts'
import type { Folder, Lesson, QuestionNote } from '../../types/index.ts'
import {
  Badge,
  Button,
  Card,
  ConfirmModal,
  EmptyState,
  Icon,
  RichAiText,
} from '../ui/index.ts'

export interface NotesHubViewProps {
  folders: readonly Folder[]
  lessons: readonly Lesson[]
  notes: readonly QuestionNote[]
  initialLessonFilterId?: string | null
  onUpdateNote: (
    lessonId: string,
    questionId: string,
    content: string,
    existingNoteId?: string,
  ) => void
  onDeleteNote: (noteId: string) => void
  onGoToLibrary: () => void
}

export function NotesHubView({
  folders,
  lessons,
  notes,
  initialLessonFilterId = null,
  onUpdateNote,
  onDeleteNote,
  onGoToLibrary,
}: NotesHubViewProps) {
  const [searchQuery, setSearchQuery] = useState<string>('')
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('all')
  const [selectedLessonId, setSelectedLessonId] = useState<string>(
    initialLessonFilterId ?? 'all',
  )
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null)
  const [editingText, setEditingText] = useState<string>('')
  const [deletingNote, setDeletingNote] = useState<QuestionNote | null>(null)

  const folderMap = useMemo(
    () => new Map(folders.map((f) => [f.id, f])),
    [folders],
  )
  const lessonMap = useMemo(
    () => new Map(lessons.map((l) => [l.id, l])),
    [lessons],
  )

  const resolveSubjectForLesson = useMemo(() => {
    return (lesson: Lesson | undefined): { id: string; name: string } => {
      if (!lesson || !lesson.folderId) {
        return { id: 'uncategorized', name: 'Chưa phân loại' }
      }
      const folder = folderMap.get(lesson.folderId)
      if (!folder) return { id: 'uncategorized', name: 'Chưa phân loại' }
      if (folder.parentId === null) {
        return { id: folder.id, name: folder.name }
      }
      const parent = folderMap.get(folder.parentId)
      return parent
        ? { id: parent.id, name: parent.name }
        : { id: folder.id, name: folder.name }
    }
  }, [folderMap])

  const enrichedNotes = useMemo(() => {
    return [...notes]
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .map((note) => {
        const lesson = lessonMap.get(note.lessonId)
        const question = lesson?.questions.find((q) => q.id === note.questionId)
        const subject = resolveSubjectForLesson(lesson)
        const correctOpt = question?.options.find(
          (o) => o.key === question.correctKey,
        )
        const correctAnswerText = correctOpt
          ? `${correctOpt.key}. ${correctOpt.text}`
          : question?.correctKey ?? ''

        const entry: ExportNoteEntry & {
          note: QuestionNote
          subjectId: string
          lessonId: string
        } = {
          note,
          subjectId: subject.id,
          lessonId: note.lessonId,
          lessonTitle: lesson?.title ?? 'Bài học đã xóa',
          subjectName: subject.name,
          questionPrompt: question?.prompt ?? 'Không tìm thấy nội dung câu hỏi',
          correctAnswerText,
          shortExplanation: question?.explanation ?? '',
          noteContent: note.content,
          updatedAt: note.updatedAt,
        }
        return entry
      })
  }, [lessonMap, notes, resolveSubjectForLesson])

  const subjects = useMemo(
    () => folders.filter((f) => f.parentId === null),
    [folders],
  )

  const filteredNotes = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    return enrichedNotes.filter((item) => {
      if (selectedLessonId !== 'all' && item.lessonId !== selectedLessonId) {
        return false
      }
      if (selectedSubjectId !== 'all' && item.subjectId !== selectedSubjectId) {
        return false
      }
      if (!query) return true
      return (
        item.noteContent.toLowerCase().includes(query) ||
        item.questionPrompt.toLowerCase().includes(query) ||
        item.lessonTitle.toLowerCase().includes(query)
      )
    })
  }, [enrichedNotes, searchQuery, selectedLessonId, selectedSubjectId])

  const handleExportWord = () => {
    const title =
      selectedLessonId !== 'all'
        ? lessonMap.get(selectedLessonId)?.title ?? 'Ghi chú TORA'
        : 'Ghi chú ôn tập TORA'
    const html = buildNotesWordHtml(filteredNotes, title)
    const stamp = new Date().toISOString().slice(0, 10)
    triggerTextFileDownload(
      html,
      `tora-ghi-chu-${stamp}.doc`,
      'application/msword;charset=utf-8',
    )
  }

  const handleExportMarkdown = () => {
    const title =
      selectedLessonId !== 'all'
        ? lessonMap.get(selectedLessonId)?.title ?? 'Ghi chú TORA'
        : 'Ghi chú ôn tập TORA'
    const md = buildNotesMarkdown(filteredNotes, title)
    const stamp = new Date().toISOString().slice(0, 10)
    triggerTextFileDownload(
      md,
      `tora-ghi-chu-${stamp}.md`,
      'text/markdown;charset=utf-8',
    )
  }

  return (
    <section className="space-y-5" aria-label="Kho Ghi chú">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-baseline gap-3">
          <h1 className="text-[26px] sm:text-[32px] leading-[34px] sm:leading-[40px] font-bold tracking-[-0.02em] text-[var(--tora-text-primary)]">
            Kho Ghi chú
          </h1>
          <Badge tone="neutral" mono>
            {filteredNotes.length} ghi chú
          </Badge>
        </div>

        {filteredNotes.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="primary"
              size="md"
              leftIcon={<Icon name="document" size={17} />}
              onClick={handleExportWord}
            >
              Xuất Word (.doc)
            </Button>
            <Button
              variant="secondary"
              size="md"
              leftIcon={<Icon name="download" size={17} />}
              onClick={handleExportMarkdown}
            >
              Xuất Markdown (.md)
            </Button>
          </div>
        ) : null}
      </div>

      {notes.length === 0 ? (
        <EmptyState
          icon="notes"
          title="Chưa có ghi chú thuật ngữ nào"
          description="Khi luyện tập câu hỏi Y khoa, bạn có thể bôi đen thuật ngữ để tra cứu AI và lưu trực tiếp vào ghi chú, sau đó xuất file Word (.doc) hoặc Markdown (.md)."
          actions={
            <Button
              variant="primary"
              size="lg"
              leftIcon={<Icon name="library" size={18} />}
              onClick={onGoToLibrary}
            >
              Quay lại Thư viện
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="relative sm:col-span-2">
              <Icon
                name="search"
                size={18}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--tora-text-muted)] pointer-events-none"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm trong ghi chú, câu hỏi hoặc bài học..."
                aria-label="Tìm kiếm ghi chú"
                className="w-full min-h-[44px] pl-10 pr-4 rounded-[var(--tora-radius-control)] border border-[var(--tora-border-subtle)] bg-[var(--tora-bg-surface)] text-[14px] text-[var(--tora-text-primary)] placeholder:text-[var(--tora-text-muted)] tora-focus"
              />
            </div>

            <select
              value={selectedLessonId}
              onChange={(e) => setSelectedLessonId(e.target.value)}
              aria-label="Lọc theo bài học"
              className="w-full min-h-[44px] px-3 rounded-[var(--tora-radius-control)] border border-[var(--tora-border-subtle)] bg-[var(--tora-bg-surface)] text-[14px] text-[var(--tora-text-primary)] tora-focus"
            >
              <option value="all">Tất cả bài học</option>
              {lessons.map((lesson) => (
                <option key={lesson.id} value={lesson.id}>
                  {lesson.title}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedSubjectId('all')}
              aria-pressed={selectedSubjectId === 'all'}
              className={`tora-tap tora-focus min-h-[44px] px-3.5 rounded-[var(--tora-radius-pill)] text-[13px] font-semibold border cursor-pointer ${
                selectedSubjectId === 'all'
                  ? 'border-[var(--tora-accent-primary)] bg-[var(--tora-accent-soft-bg)] text-[var(--tora-accent-fg)]'
                  : 'border-[var(--tora-border-subtle)] bg-[var(--tora-bg-surface-muted)] text-[var(--tora-text-secondary)]'
              }`}
            >
              Tất cả môn
            </button>
            {subjects.map((subj) => (
              <button
                key={subj.id}
                type="button"
                onClick={() => setSelectedSubjectId(subj.id)}
                aria-pressed={selectedSubjectId === subj.id}
                className={`tora-tap tora-focus min-h-[44px] px-3.5 rounded-[var(--tora-radius-pill)] text-[13px] font-semibold border cursor-pointer ${
                  selectedSubjectId === subj.id
                    ? 'border-[var(--tora-accent-primary)] bg-[var(--tora-accent-soft-bg)] text-[var(--tora-accent-fg)]'
                    : 'border-[var(--tora-border-subtle)] bg-[var(--tora-bg-surface-muted)] text-[var(--tora-text-secondary)]'
                }`}
              >
                {subj.name}
              </button>
            ))}
          </div>

          {filteredNotes.length === 0 ? (
            <EmptyState
              icon="search"
              title="Không có ghi chú phù hợp"
              description="Thử xóa bộ lọc bài học hoặc từ khóa tìm kiếm."
              actions={
                <Button
                  variant="secondary"
                  onClick={() => {
                    setSearchQuery('')
                    setSelectedSubjectId('all')
                    setSelectedLessonId('all')
                  }}
                >
                  Xóa bộ lọc
                </Button>
              }
            />
          ) : (
            <div className="space-y-3">
              {filteredNotes.map((item) => {
                const isEditing = editingNoteId === item.note.id
                return (
                  <Card key={item.note.id} radius="card" tone="surface" className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 min-w-0">
                        <Badge tone="amber">{item.subjectName}</Badge>
                        <span className="text-[13px] font-semibold text-[var(--tora-text-secondary)] truncate">
                          {item.lessonTitle}
                        </span>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label="Chỉnh sửa ghi chú"
                          onClick={() => {
                            setEditingNoteId(item.note.id)
                            setEditingText(item.note.content)
                          }}
                        >
                          <Icon name="edit" size={16} />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label="Xóa ghi chú"
                          onClick={() => setDeletingNote(item.note)}
                          className="text-[var(--tora-status-wrong-fg)]"
                        >
                          <Icon name="trash" size={16} />
                        </Button>
                      </div>
                    </div>

                    <div className="space-y-1.5 text-[13px] leading-[1.55]">
                      <p className="text-[var(--tora-text-primary)] font-medium">
                        {item.questionPrompt}
                      </p>
                      {item.correctAnswerText ? (
                        <p className="text-[var(--tora-status-correct-fg)] font-medium">
                          Đáp án đúng: {item.correctAnswerText}
                        </p>
                      ) : null}
                      {item.shortExplanation ? (
                        <p className="text-[var(--tora-text-secondary)]">
                          {item.shortExplanation}
                        </p>
                      ) : null}
                    </div>

                    {isEditing ? (
                      <div className="space-y-2.5 pt-1">
                        <textarea
                          rows={3}
                          value={editingText}
                          onChange={(e) => setEditingText(e.target.value)}
                          aria-label="Sửa nội dung ghi chú"
                          className="w-full p-2.5 rounded-[var(--tora-radius-control)] border border-[var(--tora-border-strong)] bg-[var(--tora-bg-surface)] text-[14px] text-[var(--tora-text-primary)] tora-focus"
                        />
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="secondary"
                            size="md"
                            onClick={() => {
                              setEditingNoteId(null)
                              setEditingText('')
                            }}
                          >
                            Hủy
                          </Button>
                          <Button
                            variant="primary"
                            size="md"
                            disabled={!editingText.trim()}
                            onClick={() => {
                              onUpdateNote(
                                item.note.lessonId,
                                item.note.questionId,
                                editingText,
                                item.note.id,
                              )
                              setEditingNoteId(null)
                              setEditingText('')
                            }}
                          >
                            Lưu thay đổi
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="rounded-[var(--tora-radius-control)] border-l-4 border-[var(--tora-accent-primary)] bg-[var(--tora-bg-surface-muted)] px-3.5 py-2.5">
                        <RichAiText
                          text={item.note.content}
                          className="text-[14px] leading-[1.6]"
                        />
                      </div>
                    )}
                  </Card>
                )
              })}
            </div>
          )}
        </div>
      )}

      <ConfirmModal
        open={Boolean(deletingNote)}
        title="Xóa ghi chú này?"
        description="Ghi chú sẽ bị xóa vĩnh viễn khỏi Kho Ghi chú và bài học tương ứng."
        confirmLabel="Xóa ghi chú"
        onConfirm={() => {
          if (deletingNote) onDeleteNote(deletingNote.id)
          setDeletingNote(null)
        }}
        onCancel={() => setDeletingNote(null)}
      />
    </section>
  )
}
