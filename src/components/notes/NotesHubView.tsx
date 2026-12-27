import { useMemo, useState, type ClipboardEvent } from 'react'
import {
  buildNotesMarkdown,
  buildNotesWordHtml,
  triggerTextFileDownload,
  type ExportNoteEntry,
} from '../../lib/exportNotes.ts'
import {
  compressImageFileToQuestionImage,
  extractImageFilesFromClipboard,
  MAX_IMAGES_PER_QUESTION,
} from '../../lib/imageUtils.ts'
import type {
  Folder,
  Lesson,
  QuestionImage,
  QuestionNote,
} from '../../types/index.ts'
import { QuestionImagesBlock } from '../quiz/QuestionImagesBlock.tsx'
import {
  ActionMenu,
  Badge,
  Button,
  Card,
  ConfirmModal,
  EmptyState,
  ErrorBanner,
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
    images?: QuestionImage[],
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
  const [editingImages, setEditingImages] = useState<QuestionImage[]>([])
  const [pasteError, setPasteError] = useState<string | null>(null)
  const [deletingNote, setDeletingNote] = useState<QuestionNote | null>(null)

  const handlePasteEditImages = async (
    event: ClipboardEvent<HTMLTextAreaElement>,
  ) => {
    const files = extractImageFilesFromClipboard(event.clipboardData)
    if (files.length === 0) return
    event.preventDefault()
    setPasteError(null)
    const remaining = MAX_IMAGES_PER_QUESTION - editingImages.length
    if (remaining <= 0) {
      setPasteError(`Mỗi ghi chú chỉ hỗ trợ tối đa ${MAX_IMAGES_PER_QUESTION} ảnh.`)
      return
    }
    const added: QuestionImage[] = []
    for (const file of files.slice(0, remaining)) {
      const res = await compressImageFileToQuestionImage(file)
      if (res.ok) {
        added.push(res.image)
      } else {
        setPasteError(res.error)
      }
    }
    if (added.length > 0) {
      setEditingImages((prev) => [...prev, ...added])
    }
  }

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
          noteImages: note.images,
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
      <div
        data-tour="notes-header"
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3"
      >
        <div className="flex items-baseline gap-3">
          <h1 className="text-[26px] sm:text-[32px] leading-[34px] sm:leading-[40px] font-bold tracking-[-0.02em] text-[var(--tora-text-primary)]">
            Kho Ghi chú
          </h1>
          <Badge tone="neutral" mono>
            {filteredNotes.length} ghi chú
          </Badge>
        </div>

        {filteredNotes.length > 0 ? (
          <div data-tour="notes-export">
            <ActionMenu
              ariaLabel="Xuất ghi chú"
              trigger={
                <Button
                  variant="primary"
                  size="md"
                  leftIcon={<Icon name="download" size={17} />}
                  rightIcon={<Icon name="chevron-down" size={15} />}
                >
                  Xuất
                </Button>
              }
              items={[
                {
                  id: 'export-word',
                  label: 'Xuất Word (.doc)',
                  icon: 'document',
                  onSelect: handleExportWord,
                },
                {
                  id: 'export-markdown',
                  label: 'Xuất Markdown (.md)',
                  icon: 'download',
                  onSelect: handleExportMarkdown,
                },
              ]}
            />
          </div>
        ) : null}
      </div>

      {notes.length === 0 ? (
        <EmptyState
          icon="notes"
          title="Chưa có ghi chú thuật ngữ nào"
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
          <div data-tour="notes-search" className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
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
                            setEditingImages(
                              item.note.images
                                ? item.note.images.map((img) => ({ ...img }))
                                : [],
                            )
                            setPasteError(null)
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
                        {pasteError ? (
                          <ErrorBanner
                            message={pasteError}
                            onDismiss={() => setPasteError(null)}
                          />
                        ) : null}
                        <textarea
                          rows={3}
                          value={editingText}
                          onChange={(e) => setEditingText(e.target.value)}
                          onPaste={(e) => {
                            void handlePasteEditImages(e)
                          }}
                          placeholder="Sửa ghi chú hoặc dán thêm ảnh (Ctrl+V)..."
                          aria-label="Sửa nội dung ghi chú"
                          className="w-full p-2.5 rounded-[var(--tora-radius-control)] border border-[var(--tora-border-strong)] bg-[var(--tora-bg-surface)] text-[14px] text-[var(--tora-text-primary)] tora-focus"
                        />
                        <QuestionImagesBlock
                          images={editingImages}
                          editable
                          compact
                          addLabel="Chèn ảnh ghi chú"
                          helperText="Dán ảnh (Ctrl+V) trực tiếp hoặc chọn ảnh từ máy/iPad."
                          onChangeImages={setEditingImages}
                        />
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="secondary"
                            size="md"
                            onClick={() => {
                              setEditingNoteId(null)
                              setEditingText('')
                              setEditingImages([])
                              setPasteError(null)
                            }}
                          >
                            Hủy
                          </Button>
                          <Button
                            variant="primary"
                            size="md"
                            disabled={
                              !editingText.trim() && editingImages.length === 0
                            }
                            onClick={() => {
                              onUpdateNote(
                                item.note.lessonId,
                                item.note.questionId,
                                editingText,
                                item.note.id,
                                editingImages,
                              )
                              setEditingNoteId(null)
                              setEditingText('')
                              setEditingImages([])
                              setPasteError(null)
                            }}
                          >
                            Lưu thay đổi
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="rounded-[var(--tora-radius-control)] border-l-4 border-[var(--tora-accent-primary)] bg-[var(--tora-bg-surface-muted)] px-3.5 py-2.5 space-y-2.5">
                        {item.note.content.trim() ? (
                          <RichAiText
                            text={item.note.content}
                            className="text-[14px] leading-[1.6]"
                          />
                        ) : (
                          <span className="text-[12px] text-[var(--tora-text-muted)] italic">
                            Ghi chú hình ảnh
                          </span>
                        )}
                        {item.note.images && item.note.images.length > 0 ? (
                          <QuestionImagesBlock
                            images={item.note.images}
                            compact
                          />
                        ) : null}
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
