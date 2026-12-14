import { useState, type ChangeEvent } from 'react'
import {
  parseLessonAppendJson,
  parseLessonJson,
} from '../../lib/lessonParser.ts'
import { buildGeminiLessonPrompt } from '../../lib/prompts.ts'
import type { Folder, Lesson } from '../../types/index.ts'
import { Button, ErrorBanner, Icon, Modal } from '../ui/index.ts'

export type ImportMode = 'create' | 'append'

export interface ImportLessonModalProps {
  open: boolean
  folders: readonly Folder[]
  lessons?: readonly Lesson[]
  defaultFolderId?: string | null
  onClose: () => void
  onImport: (lesson: Lesson, newSubjectName?: string) => void
  onAppendLesson?: (updatedLesson: Lesson) => void
}

export function ImportLessonModal({
  open,
  folders,
  lessons = [],
  defaultFolderId = null,
  onClose,
  onImport,
  onAppendLesson,
}: ImportLessonModalProps) {
  const [mode, setMode] = useState<ImportMode>('create')
  const [rawJson, setRawJson] = useState<string>('')
  const [selectedFolderId, setSelectedFolderId] = useState<string>(defaultFolderId ?? '')
  const [newSubjectName, setNewSubjectName] = useState<string>('')
  const [targetLessonId, setTargetLessonId] = useState<string>(
    () => lessons[lessons.length - 1]?.id ?? '',
  )
  const [errors, setErrors] = useState<string[]>([])
  const [notice, setNotice] = useState<string | null>(null)
  const [copiedPrompt, setCopiedPrompt] = useState<boolean>(false)

  const parentFolders = folders.filter((f) => f.parentId === null)
  const canAppend = Boolean(onAppendLesson) && lessons.length > 0

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(buildGeminiLessonPrompt())
      setCopiedPrompt(true)
      setTimeout(() => setCopiedPrompt(false), 2000)
    } catch {
      setErrors(['Trình duyệt không cho phép tự động sao chép vào clipboard.'])
    }
  }

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : ''
      setRawJson(content)
      setErrors([])
      setNotice(null)
    }
    reader.onerror = () => {
      setErrors(['Không thể đọc tệp đã chọn.'])
    }
    reader.readAsText(file, 'utf-8')
    event.target.value = ''
  }

  const handleSubmit = () => {
    setErrors([])
    setNotice(null)

    if (mode === 'append' && onAppendLesson) {
      const targetLesson = lessons.find((l) => l.id === targetLessonId)
      if (!targetLesson) {
        setErrors(['Vui lòng chọn bài học có sẵn để nạp nối tiếp.'])
        return
      }
      const appended = parseLessonAppendJson(rawJson, targetLesson)
      if (!appended.ok) {
        setErrors(appended.errors)
        return
      }
      if (appended.addedCount === 0) {
        setNotice(
          `0 câu mới được thêm (tất cả ${appended.skippedDuplicateIds.length} ID câu hỏi đã tồn tại trong "${targetLesson.title}").`,
        )
        return
      }
      onAppendLesson(appended.updatedLesson)
      setRawJson('')
      setNotice(
        `Đã nối thêm ${appended.addedCount} câu vào "${targetLesson.title}"${
          appended.skippedDuplicateIds.length > 0
            ? ` (bỏ qua ${appended.skippedDuplicateIds.length} câu trùng ID)`
            : ''
        }. Tổng hiện tại: ${appended.updatedLesson.questions.length} câu.`,
      )
      return
    }

    const trimmedSubject = newSubjectName.trim()
    const targetFolderId = trimmedSubject
      ? null
      : selectedFolderId
        ? selectedFolderId
        : null

    const parsed = parseLessonJson(rawJson, { folderId: targetFolderId })
    if (!parsed.ok) {
      setErrors(parsed.errors)
      return
    }

    onImport(parsed.lesson, trimmedSubject || undefined)
    setRawJson('')
    setNewSubjectName('')
    setErrors([])
    setNotice(null)
    onClose()
  }

  return (
    <Modal
      open={open}
      title="Nạp bộ câu hỏi JSON"
      subtitle="Tạo bài học mới hoặc nạp nối tiếp các đợt 50 câu từ Gemini Skill vào bài có sẵn."
      onClose={onClose}
      footer={
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5">
          <Button variant="secondary" onClick={onClose}>
            Đóng
          </Button>
          <Button
            variant="primary"
            leftIcon={<Icon name="upload" size={18} />}
            onClick={handleSubmit}
          >
            {mode === 'append' ? 'Nối câu hỏi vào bài' : 'Nạp bài học mới'}
          </Button>
        </div>
      }
    >
      <div className="rounded-[var(--tora-radius-card)] border border-[var(--tora-border-subtle)] bg-[var(--tora-bg-surface-muted)] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-0.5">
          <p className="text-[14px] font-semibold text-[var(--tora-text-primary)]">
            Tạo đề chuẩn MinMin bằng Gemini Skill
          </p>
          <p className="text-[12px] text-[var(--tora-text-secondary)]">
            Sao chép hướng dẫn Skill (tora-quiz-builder) để dán vào Gemini kèm giáo trình, slide và MinMin.
          </p>
        </div>
        <Button
          variant="secondary"
          size="md"
          leftIcon={<Icon name={copiedPrompt ? 'check-circle' : 'copy'} size={16} />}
          onClick={() => {
            void handleCopyPrompt()
          }}
        >
          {copiedPrompt ? 'Đã sao chép Skill' : 'Copy Prompt Skill Gemini'}
        </Button>
      </div>

      {canAppend ? (
        <div
          role="tablist"
          aria-label="Chế độ nạp JSON"
          className="grid grid-cols-2 gap-1.5 p-1 rounded-[var(--tora-radius-control)] bg-[var(--tora-bg-surface-muted)] border border-[var(--tora-border-subtle)]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'create'}
            onClick={() => {
              setMode('create')
              setErrors([])
              setNotice(null)
            }}
            className={`tora-tap tora-focus min-h-[44px] px-3 rounded-[10px] text-[13px] font-semibold cursor-pointer ${
              mode === 'create'
                ? 'bg-[var(--tora-bg-surface)] text-[var(--tora-text-primary)] shadow-xs'
                : 'text-[var(--tora-text-secondary)] hover:text-[var(--tora-text-primary)]'
            }`}
          >
            Tạo bài học mới
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'append'}
            onClick={() => {
              setMode('append')
              setErrors([])
              setNotice(null)
              if (!targetLessonId && lessons.length > 0) {
                setTargetLessonId(lessons[lessons.length - 1]!.id)
              }
            }}
            className={`tora-tap tora-focus min-h-[44px] px-3 rounded-[10px] text-[13px] font-semibold cursor-pointer ${
              mode === 'append'
                ? 'bg-[var(--tora-bg-surface)] text-[var(--tora-text-primary)] shadow-xs'
                : 'text-[var(--tora-text-secondary)] hover:text-[var(--tora-text-primary)]'
            }`}
          >
            Import nối tiếp vào bài có sẵn
          </button>
        </div>
      ) : null}

      {mode === 'create' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="block space-y-1.5">
            <span className="text-[13px] font-semibold text-[var(--tora-text-primary)]">
              Chọn môn học / thư mục
            </span>
            <select
              value={selectedFolderId}
              onChange={(e) => setSelectedFolderId(e.target.value)}
              disabled={newSubjectName.trim().length > 0}
              className="w-full min-h-[44px] px-3 rounded-[var(--tora-radius-control)] border border-[var(--tora-border-strong)] bg-[var(--tora-bg-surface)] text-[14px] text-[var(--tora-text-primary)] tora-focus disabled:opacity-50"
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

          <label className="block space-y-1.5">
            <span className="text-[13px] font-semibold text-[var(--tora-text-primary)]">
              Hoặc gõ tên môn mới
            </span>
            <input
              type="text"
              value={newSubjectName}
              onChange={(e) => setNewSubjectName(e.target.value)}
              placeholder="VD: Giải phẫu, Dược lý..."
              className="w-full min-h-[44px] px-3 rounded-[var(--tora-radius-control)] border border-[var(--tora-border-strong)] bg-[var(--tora-bg-surface)] text-[14px] text-[var(--tora-text-primary)] placeholder:text-[var(--tora-text-muted)] tora-focus"
            />
          </label>
        </div>
      ) : (
        <label className="block space-y-1.5">
          <span className="text-[13px] font-semibold text-[var(--tora-text-primary)]">
            Chọn bài học đích để nối tiếp câu hỏi
          </span>
          <select
            value={targetLessonId}
            onChange={(e) => {
              setTargetLessonId(e.target.value)
              setNotice(null)
              setErrors([])
            }}
            className="w-full min-h-[44px] px-3 rounded-[var(--tora-radius-control)] border border-[var(--tora-border-strong)] bg-[var(--tora-bg-surface)] text-[14px] text-[var(--tora-text-primary)] tora-focus"
          >
            {lessons.map((lesson) => (
              <option key={lesson.id} value={lesson.id}>
                {lesson.title} ({lesson.questions.length} câu hiện có)
              </option>
            ))}
          </select>
          <p className="text-[12px] text-[var(--tora-text-secondary)]">
            Chấp nhận JSON Đợt 2 trở đi chỉ gồm <code>questions</code>; tự động bỏ qua ID trùng và giữ nguyên câu cũ, ghi chú, câu đã lưu.
          </p>
        </label>
      )}

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[13px] font-semibold text-[var(--tora-text-primary)]">
            Nội dung JSON đề bài
          </span>
          <label className="tora-tap tora-focus inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-[var(--tora-radius-control)] border border-[var(--tora-border-subtle)] bg-[var(--tora-bg-surface-muted)] hover:bg-[var(--tora-bg-surface-hover)] text-[13px] font-semibold text-[var(--tora-text-primary)] cursor-pointer">
            <Icon name="document" size={16} />
            <span>Chọn file .json</span>
            <input
              type="file"
              accept=".json,application/json"
              onChange={handleFileChange}
              className="sr-only"
            />
          </label>
        </div>

        <textarea
          value={rawJson}
          onChange={(e) => {
            setRawJson(e.target.value)
            if (errors.length > 0) setErrors([])
            if (notice) setNotice(null)
          }}
          rows={8}
          placeholder={
            mode === 'append'
              ? '{ "schemaVersion": 1, "questions": [ { "id": "q-51", ... } ] }'
              : '{ "schemaVersion": 1, "title": "...", "sections": [...], "questions": [...] }'
          }
          className="w-full p-3 rounded-[var(--tora-radius-control)] border border-[var(--tora-border-strong)] bg-[var(--tora-bg-surface)] text-[13px] leading-[20px] tora-mono text-[var(--tora-text-primary)] placeholder:text-[var(--tora-text-muted)] tora-focus"
        />
      </div>

      {notice ? (
        <div className="rounded-[var(--tora-radius-control)] border border-[var(--tora-status-correct-border)] bg-[var(--tora-status-correct-bg)] px-3.5 py-2.5 text-[13px] font-medium text-[var(--tora-status-correct-fg)] flex items-start gap-2">
          <Icon name="check-circle" size={18} className="shrink-0 mt-0.5" />
          <span>{notice}</span>
        </div>
      ) : null}

      {errors.length > 0 ? (
        <ErrorBanner
          title="Không thể nạp JSON"
          message={errors.slice(0, 4).join(' • ')}
        />
      ) : null}
    </Modal>
  )
}
