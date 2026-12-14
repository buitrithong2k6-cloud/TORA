import { useState, type ClipboardEvent } from 'react'
import {
  compressImageFileToQuestionImage,
  extractImageFilesFromClipboard,
  MAX_IMAGES_PER_QUESTION,
} from '../../lib/imageUtils.ts'
import type { QuestionImage, QuestionNote } from '../../types/index.ts'
import { Button, ConfirmModal, ErrorBanner, Icon, RichAiText } from '../ui/index.ts'
import { QuestionImagesBlock } from './QuestionImagesBlock.tsx'

export interface QuestionNotePanelProps {
  lessonId: string
  questionId: string
  notes: readonly QuestionNote[]
  onSaveNote: (
    lessonId: string,
    questionId: string,
    content: string,
    existingNoteId?: string,
    images?: QuestionImage[],
  ) => void
  onDeleteNote: (noteId: string) => void
}

export function QuestionNotePanel({
  lessonId,
  questionId,
  notes,
  onSaveNote,
  onDeleteNote,
}: QuestionNotePanelProps) {
  const [composerOpen, setComposerOpen] = useState<boolean>(false)
  const [newContent, setNewContent] = useState<string>('')
  const [newImages, setNewImages] = useState<QuestionImage[]>([])
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null)
  const [editingText, setEditingText] = useState<string>('')
  const [editingImages, setEditingImages] = useState<QuestionImage[]>([])
  const [pasteError, setPasteError] = useState<string | null>(null)
  const [deletingNote, setDeletingNote] = useState<QuestionNote | null>(null)

  const handlePasteImagesInto = async (
    event: ClipboardEvent<HTMLTextAreaElement>,
    current: readonly QuestionImage[],
    setter: (next: QuestionImage[]) => void,
  ) => {
    const files = extractImageFilesFromClipboard(event.clipboardData)
    if (files.length === 0) return
    event.preventDefault()
    setPasteError(null)
    const remaining = MAX_IMAGES_PER_QUESTION - current.length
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
      setter([...current, ...added])
    }
  }

  const handleAdd = () => {
    const trimmed = newContent.trim()
    if (!trimmed && newImages.length === 0) return
    onSaveNote(lessonId, questionId, trimmed, undefined, newImages)
    setNewContent('')
    setNewImages([])
    setPasteError(null)
    setComposerOpen(false)
  }

  const handleSaveEdit = (noteId: string) => {
    const trimmed = editingText.trim()
    if (!trimmed && editingImages.length === 0) return
    onSaveNote(lessonId, questionId, trimmed, noteId, editingImages)
    setEditingNoteId(null)
    setEditingText('')
    setEditingImages([])
    setPasteError(null)
  }

  return (
    <div className="space-y-3 pt-1">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[13px] font-semibold text-[var(--tora-text-primary)] flex items-center gap-1.5">
          <Icon name="notes" size={16} className="text-[var(--tora-accent-fg)]" />
          Ghi chú câu này
        </span>
        {!composerOpen ? (
          <Button
            variant="ghost"
            size="md"
            leftIcon={<Icon name="plus" size={16} />}
            onClick={() => {
              setComposerOpen(true)
              setPasteError(null)
            }}
          >
            Thêm ghi chú
          </Button>
        ) : null}
      </div>

      {pasteError ? (
        <ErrorBanner message={pasteError} onDismiss={() => setPasteError(null)} />
      ) : null}

      {composerOpen ? (
        <div className="rounded-[var(--tora-radius-control)] border border-[var(--tora-border-strong)] bg-[var(--tora-bg-surface-muted)] p-3 space-y-2.5">
          <textarea
            rows={3}
            value={newContent}
            onChange={(e) => setNewContent(e.target.value)}
            onPaste={(e) => {
              void handlePasteImagesInto(e, newImages, setNewImages)
            }}
            placeholder="Ghi lại điểm cần nhớ, thuật ngữ Y khoa hoặc dán ảnh trực tiếp (Ctrl+V)..."
            aria-label="Nội dung ghi chú mới"
            className="w-full p-2.5 rounded-[var(--tora-radius-control)] border border-[var(--tora-border-subtle)] bg-[var(--tora-bg-surface)] text-[14px] text-[var(--tora-text-primary)] placeholder:text-[var(--tora-text-muted)] tora-focus"
          />

          <QuestionImagesBlock
            images={newImages}
            editable
            compact
            addLabel="Chèn ảnh ghi chú"
            helperText="Dán ảnh (Ctrl+V) trực tiếp vào ô ghi chú hoặc chọn ảnh từ máy/iPad."
            onChangeImages={setNewImages}
          />

          <div className="flex items-center justify-end gap-2">
            <Button
              variant="secondary"
              size="md"
              onClick={() => {
                setComposerOpen(false)
                setNewContent('')
                setNewImages([])
                setPasteError(null)
              }}
            >
              Hủy
            </Button>
            <Button
              variant="primary"
              size="md"
              disabled={!newContent.trim() && newImages.length === 0}
              onClick={handleAdd}
            >
              Lưu ghi chú
            </Button>
          </div>
        </div>
      ) : null}

      {notes.length > 0 ? (
        <ul className="space-y-2">
          {notes.map((note) => {
            const isEditing = editingNoteId === note.id
            return (
              <li
                key={note.id}
                className="rounded-[var(--tora-radius-control)] border border-[var(--tora-border-subtle)] bg-[var(--tora-bg-surface-muted)] p-3 space-y-2.5"
              >
                {isEditing ? (
                  <>
                    <textarea
                      rows={3}
                      value={editingText}
                      onChange={(e) => setEditingText(e.target.value)}
                      onPaste={(e) => {
                        void handlePasteImagesInto(
                          e,
                          editingImages,
                          setEditingImages,
                        )
                      }}
                      placeholder="Sửa ghi chú hoặc dán thêm ảnh (Ctrl+V)..."
                      aria-label="Chỉnh sửa ghi chú"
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
                        onClick={() => handleSaveEdit(note.id)}
                      >
                        Lưu sửa
                      </Button>
                    </div>
                  </>
                ) : (
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        {note.content.trim() ? (
                          <RichAiText
                            text={note.content}
                            className="text-[14px] leading-[1.55]"
                          />
                        ) : (
                          <span className="text-[12px] text-[var(--tora-text-muted)] italic">
                            Ghi chú hình ảnh
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label="Chỉnh sửa ghi chú"
                          onClick={() => {
                            setEditingNoteId(note.id)
                            setEditingText(note.content)
                            setEditingImages(
                              note.images
                                ? note.images.map((img) => ({ ...img }))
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
                          onClick={() => setDeletingNote(note)}
                          className="text-[var(--tora-status-wrong-fg)]"
                        >
                          <Icon name="trash" size={16} />
                        </Button>
                      </div>
                    </div>

                    {note.images && note.images.length > 0 ? (
                      <QuestionImagesBlock images={note.images} compact />
                    ) : null}
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      ) : null}

      <ConfirmModal
        open={Boolean(deletingNote)}
        title="Xóa ghi chú này?"
        description="Ghi chú này sẽ bị xóa vĩnh viễn khỏi bài học và Kho Ghi chú."
        confirmLabel="Xóa ghi chú"
        onConfirm={() => {
          if (deletingNote) onDeleteNote(deletingNote.id)
          setDeletingNote(null)
        }}
        onCancel={() => setDeletingNote(null)}
      />
    </div>
  )
}
