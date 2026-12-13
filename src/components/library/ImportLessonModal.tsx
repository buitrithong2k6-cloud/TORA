import { useState, type ChangeEvent } from 'react'
import { parseLessonJson } from '../../lib/lessonParser.ts'
import { buildGeminiLessonPrompt } from '../../lib/prompts.ts'
import type { Folder, Lesson } from '../../types/index.ts'
import { Button, ErrorBanner, Icon, Modal } from '../ui/index.ts'

export interface ImportLessonModalProps {
  open: boolean
  folders: readonly Folder[]
  defaultFolderId?: string | null
  onClose: () => void
  onImport: (lesson: Lesson, newSubjectName?: string) => void
}

export function ImportLessonModal({
  open,
  folders,
  defaultFolderId = null,
  onClose,
  onImport,
}: ImportLessonModalProps) {
  const [rawJson, setRawJson] = useState<string>('')
  const [selectedFolderId, setSelectedFolderId] = useState<string>(defaultFolderId ?? '')
  const [newSubjectName, setNewSubjectName] = useState<string>('')
  const [errors, setErrors] = useState<string[]>([])
  const [copiedPrompt, setCopiedPrompt] = useState<boolean>(false)

  const parentFolders = folders.filter((f) => f.parentId === null)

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
    }
    reader.onerror = () => {
      setErrors(['Không thể đọc tệp đã chọn.'])
    }
    reader.readAsText(file, 'utf-8')
    event.target.value = ''
  }

  const handleSubmit = () => {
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
    onClose()
  }

  return (
    <Modal
      open={open}
      title="Nạp bộ câu hỏi JSON"
      subtitle="Chọn tệp .json hoặc dán nội dung do Gemini tạo từ giáo trình NotebookLM."
      onClose={onClose}
      footer={
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5">
          <Button variant="secondary" onClick={onClose}>
            Hủy
          </Button>
          <Button
            variant="primary"
            leftIcon={<Icon name="upload" size={18} />}
            onClick={handleSubmit}
          >
            Nạp bài học
          </Button>
        </div>
      }
    >
      <div className="rounded-[var(--tora-radius-card)] border border-[var(--tora-border-subtle)] bg-[var(--tora-bg-surface-muted)] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-0.5">
          <p className="text-[14px] font-semibold text-[var(--tora-text-primary)]">
            Chưa có file JSON chuẩn?
          </p>
          <p className="text-[12px] text-[var(--tora-text-secondary)]">
            Sao chép prompt mẫu để dán kèm tóm tắt NotebookLM & đề thi vào Gemini.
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
          {copiedPrompt ? 'Đã sao chép' : 'Copy Prompt mẫu'}
        </Button>
      </div>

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
          }}
          rows={8}
          placeholder='{ "schemaVersion": 1, "title": "...", "sections": [...], "questions": [...] }'
          className="w-full p-3 rounded-[var(--tora-radius-control)] border border-[var(--tora-border-strong)] bg-[var(--tora-bg-surface)] text-[13px] leading-[20px] tora-mono text-[var(--tora-text-primary)] placeholder:text-[var(--tora-text-muted)] tora-focus"
        />
      </div>

      {errors.length > 0 ? (
        <ErrorBanner
          title="Không thể nạp JSON"
          message={errors.slice(0, 4).join(' • ')}
        />
      ) : null}
    </Modal>
  )
}
