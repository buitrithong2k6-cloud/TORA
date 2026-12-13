import { useState } from 'react'
import type { QuestionNote } from '../../types/index.ts'
import { Button, ConfirmModal, Icon, RichAiText } from '../ui/index.ts'

export interface QuestionNotePanelProps {
  lessonId: string
  questionId: string
  notes: readonly QuestionNote[]
  onSaveNote: (
    lessonId: string,
    questionId: string,
    content: string,
    existingNoteId?: string,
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
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null)
  const [editingText, setEditingText] = useState<string>('')
  const [deletingNote, setDeletingNote] = useState<QuestionNote | null>(null)

  const handleAdd = () => {
    const trimmed = newContent.trim()
    if (!trimmed) return
    onSaveNote(lessonId, questionId, trimmed)
    setNewContent('')
    setComposerOpen(false)
  }

  const handleSaveEdit = (noteId: string) => {
    const trimmed = editingText.trim()
    if (!trimmed) return
    onSaveNote(lessonId, questionId, trimmed, noteId)
    setEditingNoteId(null)
    setEditingText('')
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
            onClick={() => setComposerOpen(true)}
          >
            Thêm ghi chú
          </Button>
        ) : null}
      </div>

      {composerOpen ? (
        <div className="rounded-[var(--tora-radius-control)] border border-[var(--tora-border-strong)] bg-[var(--tora-bg-surface-muted)] p-3 space-y-2.5">
          <textarea
            rows={3}
            value={newContent}
            onChange={(e) => setNewContent(e.target.value)}
            placeholder="Ghi lại điểm cần nhớ, thuật ngữ Y khoa hoặc bẫy thường gặp..."
            aria-label="Nội dung ghi chú mới"
            className="w-full p-2.5 rounded-[var(--tora-radius-control)] border border-[var(--tora-border-subtle)] bg-[var(--tora-bg-surface)] text-[14px] text-[var(--tora-text-primary)] placeholder:text-[var(--tora-text-muted)] tora-focus"
          />
          <div className="flex items-center justify-end gap-2">
            <Button
              variant="secondary"
              size="md"
              onClick={() => {
                setComposerOpen(false)
                setNewContent('')
              }}
            >
              Hủy
            </Button>
            <Button
              variant="primary"
              size="md"
              disabled={!newContent.trim()}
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
                className="rounded-[var(--tora-radius-control)] border border-[var(--tora-border-subtle)] bg-[var(--tora-bg-surface-muted)] p-3 space-y-2"
              >
                {isEditing ? (
                  <>
                    <textarea
                      rows={3}
                      value={editingText}
                      onChange={(e) => setEditingText(e.target.value)}
                      aria-label="Chỉnh sửa ghi chú"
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
                        onClick={() => handleSaveEdit(note.id)}
                      >
                        Lưu sửa
                      </Button>
                    </div>
                  </>
                ) : (
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <RichAiText
                        text={note.content}
                        className="text-[14px] leading-[1.55]"
                      />
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label="Chỉnh sửa ghi chú"
                        onClick={() => {
                          setEditingNoteId(note.id)
                          setEditingText(note.content)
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
