import { useState } from 'react'
import type {
  Folder,
  Lesson,
  Question,
  QuestionImage,
  QuestionOptionKey,
} from '../../types/index.ts'
import { QuestionImagesBlock } from '../quiz/QuestionImagesBlock.tsx'
import { Button, ErrorBanner, Icon, Modal } from '../ui/index.ts'

export interface EditLessonModalProps {
  lesson: Lesson | null
  folders: readonly Folder[]
  onClose: () => void
  onSave: (updated: Lesson) => void
}

export function EditLessonModal({
  lesson,
  folders,
  onClose,
  onSave,
}: EditLessonModalProps) {
  const [title, setTitle] = useState<string>(() => lesson?.title ?? '')
  const [description, setDescription] = useState<string>(
    () => lesson?.description ?? '',
  )
  const [folderId, setFolderId] = useState<string>(() => lesson?.folderId ?? '')
  const [questions, setQuestions] = useState<Question[]>(() =>
    lesson
      ? lesson.questions.map((q) => ({
          ...q,
          options: q.options.map((o) => ({ ...o })),
          ...(q.source ? { source: { ...q.source } } : {}),
          ...(q.images ? { images: q.images.map((img) => ({ ...img })) } : {}),
        }))
      : [],
  )
  const [error, setError] = useState<string | null>(null)

  if (!lesson) return null

  const parentFolders = folders.filter((f) => f.parentId === null)

  const updateQuestionField = (
    questionId: string,
    patch: Partial<Question>,
  ) => {
    setQuestions((prev) =>
      prev.map((q) => (q.id === questionId ? { ...q, ...patch } : q)),
    )
  }

  const updateOptionText = (
    questionId: string,
    key: QuestionOptionKey,
    text: string,
  ) => {
    setQuestions((prev) =>
      prev.map((q) => {
        if (q.id !== questionId) return q
        return {
          ...q,
          options: q.options.map((opt) =>
            opt.key === key ? { ...opt, text } : opt,
          ),
        }
      }),
    )
  }

  const handleSave = () => {
    const trimmedTitle = title.trim()
    if (!trimmedTitle) {
      setError('Tên bài học không được để trống.')
      return
    }
    for (let i = 0; i < questions.length; i += 1) {
      const q = questions[i]!
      if (!q.prompt.trim()) {
        setError(`Câu ${i + 1} đang trống nội dung câu hỏi.`)
        return
      }
      if (q.options.some((opt) => !opt.text.trim())) {
        setError(`Câu ${i + 1} có phương án trả lời bị để trống.`)
        return
      }
    }

    const updated: Lesson = {
      ...lesson,
      title: trimmedTitle,
      ...(description.trim() ? { description: description.trim() } : { description: undefined }),
      folderId: folderId || null,
      questions: questions.map((q, idx) => ({
        ...q,
        order: idx + 1,
        prompt: q.prompt.trim(),
        explanation: q.explanation.trim(),
        options: q.options.map((opt) => ({
          ...opt,
          text: opt.text.trim(),
        })),
      })),
      updatedAt: Date.now(),
    }

    onSave(updated)
    onClose()
  }

  return (
    <Modal
      open={Boolean(lesson)}
      title="Chỉnh sửa bài học"
      subtitle="ID câu hỏi được giữ nguyên để bảo toàn ghi chú và câu đã lưu của bạn."
      maxWidthClass="max-w-2xl"
      onClose={onClose}
      footer={
        <div className="flex items-center justify-end gap-2.5">
          <Button variant="secondary" onClick={onClose}>
            Hủy
          </Button>
          <Button
            variant="primary"
            leftIcon={<Icon name="check-circle" size={18} />}
            onClick={handleSave}
          >
            Lưu thay đổi
          </Button>
        </div>
      }
    >
      {error ? <ErrorBanner message={error} /> : null}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label className="block space-y-1.5">
          <span className="text-[13px] font-semibold text-[var(--tora-text-primary)]">
            Tên bài học
          </span>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full min-h-[44px] px-3 rounded-[var(--tora-radius-control)] border border-[var(--tora-border-strong)] bg-[var(--tora-bg-surface)] text-[14px] text-[var(--tora-text-primary)] tora-focus"
          />
        </label>

        <label className="block space-y-1.5">
          <span className="text-[13px] font-semibold text-[var(--tora-text-primary)]">
            Chuyển sang thư mục
          </span>
          <select
            value={folderId}
            onChange={(e) => setFolderId(e.target.value)}
            className="w-full min-h-[44px] px-3 rounded-[var(--tora-radius-control)] border border-[var(--tora-border-strong)] bg-[var(--tora-bg-surface)] text-[14px] text-[var(--tora-text-primary)] tora-focus"
          >
            <option value="">Chưa phân loại</option>
            {parentFolders.map((subject) => {
              const children = folders.filter((c) => c.parentId === subject.id)
              return (
                <optgroup key={subject.id} label={subject.name}>
                  <option value={subject.id}>{subject.name} (Thư mục gốc)</option>
                  {children.map((child) => (
                    <option key={child.id} value={child.id}>
                      ↳ {child.name}
                    </option>
                  ))}
                </optgroup>
              )
            })}
          </select>
        </label>
      </div>

      <label className="block space-y-1.5">
        <span className="text-[13px] font-semibold text-[var(--tora-text-primary)]">
          Mô tả ngắn (tùy chọn)
        </span>
        <input
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Ghi chú ngắn về phạm vi bài học..."
          className="w-full min-h-[44px] px-3 rounded-[var(--tora-radius-control)] border border-[var(--tora-border-strong)] bg-[var(--tora-bg-surface)] text-[14px] text-[var(--tora-text-primary)] placeholder:text-[var(--tora-text-muted)] tora-focus"
        />
      </label>

      <div className="space-y-3 pt-1">
        <h3 className="text-[14px] font-semibold text-[var(--tora-text-primary)]">
          Nội dung câu hỏi ({questions.length} câu)
        </h3>

        <div className="space-y-4">
          {questions.map((question, qIndex) => (
            <div
              key={question.id}
              className="rounded-[var(--tora-radius-card)] border border-[var(--tora-border-subtle)] bg-[var(--tora-bg-surface-muted)] p-3.5 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[13px] font-semibold tora-mono text-[var(--tora-accent-fg)]">
                  Câu {qIndex + 1}
                </span>

                <div className="flex items-center gap-2">
                  <select
                    aria-label={`Phần giáo trình câu ${qIndex + 1}`}
                    value={question.sectionId}
                    onChange={(e) =>
                      updateQuestionField(question.id, { sectionId: e.target.value })
                    }
                    className="min-h-[44px] max-w-[200px] px-2.5 rounded-[var(--tora-radius-control)] border border-[var(--tora-border-subtle)] bg-[var(--tora-bg-surface)] text-[12px] text-[var(--tora-text-primary)] tora-focus"
                  >
                    {lesson.sections.map((sec) => (
                      <option key={sec.id} value={sec.id}>
                        {sec.title}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label={`Đáp án đúng câu ${qIndex + 1}`}
                    value={question.correctKey}
                    onChange={(e) =>
                      updateQuestionField(question.id, {
                        correctKey: e.target.value as QuestionOptionKey,
                      })
                    }
                    className="min-h-[44px] px-2.5 rounded-[var(--tora-radius-control)] border border-[var(--tora-border-subtle)] bg-[var(--tora-bg-surface)] text-[13px] font-semibold tora-mono text-[var(--tora-status-correct-fg)] tora-focus"
                  >
                    {question.options.map((opt) => (
                      <option key={opt.key} value={opt.key}>
                        Đúng: {opt.key}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <textarea
                rows={2}
                value={question.prompt}
                onChange={(e) =>
                  updateQuestionField(question.id, { prompt: e.target.value })
                }
                aria-label={`Nội dung câu ${qIndex + 1}`}
                className="w-full p-2.5 rounded-[var(--tora-radius-control)] border border-[var(--tora-border-subtle)] bg-[var(--tora-bg-surface)] text-[14px] text-[var(--tora-text-primary)] tora-focus"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {question.options.map((opt) => (
                  <div key={opt.key} className="flex items-center gap-2">
                    <span className="w-7 text-center text-[13px] font-semibold tora-mono text-[var(--tora-text-secondary)]">
                      {opt.key}
                    </span>
                    <input
                      type="text"
                      value={opt.text}
                      onChange={(e) =>
                        updateOptionText(question.id, opt.key, e.target.value)
                      }
                      aria-label={`Câu ${qIndex + 1} phương án ${opt.key}`}
                      className="flex-1 min-h-[44px] px-2.5 rounded-[var(--tora-radius-control)] border border-[var(--tora-border-subtle)] bg-[var(--tora-bg-surface)] text-[13px] text-[var(--tora-text-primary)] tora-focus"
                    />
                  </div>
                ))}
              </div>

              <textarea
                rows={2}
                value={question.explanation}
                onChange={(e) =>
                  updateQuestionField(question.id, { explanation: e.target.value })
                }
                placeholder="Giải thích tổng quan câu hỏi..."
                aria-label={`Giải thích câu ${qIndex + 1}`}
                className="w-full p-2.5 rounded-[var(--tora-radius-control)] border border-[var(--tora-border-subtle)] bg-[var(--tora-bg-surface)] text-[13px] text-[var(--tora-text-secondary)] tora-focus"
              />

              <QuestionImagesBlock
                images={question.images}
                editable
                compact
                onChangeImages={(nextImages: QuestionImage[]) =>
                  updateQuestionField(question.id, {
                    images: nextImages.length > 0 ? nextImages : undefined,
                  })
                }
              />
            </div>
          ))}
        </div>
      </div>
    </Modal>
  )
}
