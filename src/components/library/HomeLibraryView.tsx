import { useMemo, useState } from 'react'
import { buildGeminiLessonPrompt } from '../../lib/prompts.ts'
import type { Attempt, Folder, Lesson } from '../../types/index.ts'
import {
  Badge,
  Button,
  Card,
  ConfirmModal,
  EmptyState,
  ErrorBanner,
  Icon,
  Modal,
  SkeletonCard,
} from '../ui/index.ts'
import { EditLessonModal } from './EditLessonModal.tsx'
import { LessonCardItem } from './LessonCardItem.tsx'

export interface HomeLibraryViewProps {
  folders: readonly Folder[]
  lessons: readonly Lesson[]
  attempts: readonly Attempt[]
  loading: boolean
  loadError: string | null
  onRetryLoad: () => void
  onOpenImport: (defaultFolderId?: string | null) => void
  onSeedSample: () => void
  onCreateFolder: (name: string, parentId: string | null) => void
  onRenameFolder: (folderId: string, newName: string) => void
  onDeleteFolder: (folderId: string) => void
  onUpdateLesson: (lesson: Lesson) => void
  onDeleteLesson: (lessonId: string) => void
  onOpenPreStart: (lesson: Lesson) => void
}

interface FolderModalState {
  mode: 'create-subject' | 'create-child' | 'rename'
  parentId: string | null
  targetFolder?: Folder
}

export function HomeLibraryView({
  folders,
  lessons,
  attempts,
  loading,
  loadError,
  onRetryLoad,
  onOpenImport,
  onSeedSample,
  onCreateFolder,
  onRenameFolder,
  onDeleteFolder,
  onUpdateLesson,
  onDeleteLesson,
  onOpenPreStart,
}: HomeLibraryViewProps) {
  const [searchQuery, setSearchQuery] = useState<string>('')
  const [expandedSubjects, setExpandedSubjects] = useState<Record<string, boolean>>({})
  const [copiedPrompt, setCopiedPrompt] = useState<boolean>(false)
  const [folderModal, setFolderModal] = useState<FolderModalState | null>(null)
  const [folderNameInput, setFolderNameInput] = useState<string>('')
  const [folderModalError, setFolderModalError] = useState<string | null>(null)
  const [deletingFolder, setDeletingFolder] = useState<Folder | null>(null)
  const [deletingLesson, setDeletingLesson] = useState<Lesson | null>(null)
  const [editingLesson, setEditingLesson] = useState<Lesson | null>(null)

  const normalizedQuery = searchQuery.trim().toLowerCase()

  const latestDraftByLessonId = useMemo(() => {
    const map = new Map<string, Attempt>()
    for (const attempt of attempts) {
      if (attempt.status !== 'in_progress') continue
      const existing = map.get(attempt.lessonId)
      if (!existing || attempt.updatedAt > existing.updatedAt) {
        map.set(attempt.lessonId, attempt)
      }
    }
    return map
  }, [attempts])

  const filteredLessons = useMemo(() => {
    if (!normalizedQuery) return lessons
    return lessons.filter(
      (lesson) =>
        lesson.title.toLowerCase().includes(normalizedQuery) ||
        (lesson.description?.toLowerCase().includes(normalizedQuery) ?? false),
    )
  }, [lessons, normalizedQuery])

  const subjects = useMemo(
    () =>
      folders
        .filter((f) => f.parentId === null)
        .sort((a, b) => a.createdAt - b.createdAt),
    [folders],
  )

  const uncategorizedLessons = useMemo(
    () => filteredLessons.filter((l) => l.folderId === null),
    [filteredLessons],
  )

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(buildGeminiLessonPrompt())
      setCopiedPrompt(true)
      setTimeout(() => setCopiedPrompt(false), 2000)
    } catch {
      onOpenImport(null)
    }
  }

  const toggleSubject = (subjectId: string) => {
    setExpandedSubjects((prev) => ({
      ...prev,
      [subjectId]: !(prev[subjectId] ?? true),
    }))
  }

  const openFolderDialog = (state: FolderModalState) => {
    setFolderModal(state)
    setFolderNameInput(state.targetFolder?.name ?? '')
    setFolderModalError(null)
  }

  const submitFolderDialog = () => {
    const trimmed = folderNameInput.trim()
    if (!trimmed) {
      setFolderModalError('Tên thư mục không được để trống.')
      return
    }
    if (!folderModal) return
    if (folderModal.mode === 'rename' && folderModal.targetFolder) {
      onRenameFolder(folderModal.targetFolder.id, trimmed)
    } else {
      onCreateFolder(trimmed, folderModal.parentId)
      if (folderModal.parentId) {
        setExpandedSubjects((prev) => ({ ...prev, [folderModal.parentId!]: true }))
      }
    }
    setFolderModal(null)
  }

  if (loading) {
    return (
      <section className="space-y-4" aria-label="Đang tải thư viện">
        <div className="h-9 w-56 rounded-[var(--tora-radius-control)] bg-[var(--tora-bg-surface-muted)] animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <SkeletonCard lines={3} />
          <SkeletonCard lines={3} />
        </div>
      </section>
    )
  }

  if (loadError) {
    return <ErrorBanner title="Không tải được dữ liệu" message={loadError} onRetry={onRetryLoad} />
  }

  const hasAnyContent = folders.length > 0 || lessons.length > 0

  return (
    <section className="space-y-5" aria-label="Thư viện môn học">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="text-[26px] sm:text-[32px] leading-[34px] sm:leading-[40px] font-bold tracking-[-0.02em] text-[var(--tora-text-primary)]">
          Thư viện môn học
        </h1>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="md"
            leftIcon={<Icon name="folder-plus" size={18} />}
            onClick={() => openFolderDialog({ mode: 'create-subject', parentId: null })}
          >
            Thêm môn học
          </Button>
          <Button
            variant="primary"
            size="md"
            leftIcon={<Icon name="upload" size={18} />}
            onClick={() => onOpenImport(null)}
          >
            Nạp JSON
          </Button>
        </div>
      </div>

      {!hasAnyContent ? (
        <EmptyState
          icon="upload"
          title="Chưa có bộ câu hỏi nào"
          description="Nạp file JSON được tạo từ NotebookLM + Gemini để bắt đầu luyện tập, ghi chú thuật ngữ Y khoa và xem phân tích điểm yếu theo chuyên mục."
          actions={
            <>
              <Button
                variant="primary"
                size="lg"
                fullWidth
                leftIcon={<Icon name="upload" size={18} />}
                onClick={() => onOpenImport(null)}
              >
                Nạp file JSON
              </Button>
              <Button
                variant="secondary"
                size="lg"
                fullWidth
                leftIcon={<Icon name={copiedPrompt ? 'check-circle' : 'copy'} size={18} />}
                onClick={() => {
                  void handleCopyPrompt()
                }}
              >
                {copiedPrompt ? 'Đã sao chép Prompt' : 'Copy Prompt mẫu cho Gemini'}
              </Button>
              <Button
                variant="secondary"
                size="lg"
                fullWidth
                leftIcon={<Icon name="medical" size={18} />}
                onClick={onSeedSample}
              >
                Dùng thử bài mẫu Y khoa
              </Button>
            </>
          }
        />
      ) : (
        <div className="space-y-4">
          {lessons.length > 0 ? (
            <div className="relative">
              <Icon
                name="search"
                size={18}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--tora-text-muted)] pointer-events-none"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm nhanh bài học theo tên..."
                aria-label="Tìm nhanh bài học"
                className="w-full min-h-[44px] pl-10 pr-4 rounded-[var(--tora-radius-control)] border border-[var(--tora-border-subtle)] bg-[var(--tora-bg-surface)] text-[14px] text-[var(--tora-text-primary)] placeholder:text-[var(--tora-text-muted)] tora-focus"
              />
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-4">
            {subjects.map((subject) => {
              const childFolders = folders
                .filter((f) => f.parentId === subject.id)
                .sort((a, b) => a.createdAt - b.createdAt)
              const directLessons = filteredLessons.filter((l) => l.folderId === subject.id)
              const childFolderIds = new Set(childFolders.map((c) => c.id))
              const totalLessonsInSubject = filteredLessons.filter(
                (l) => l.folderId === subject.id || (l.folderId !== null && childFolderIds.has(l.folderId)),
              ).length
              const isExpanded = expandedSubjects[subject.id] ?? true

              return (
                <Card key={subject.id} radius="bento" tone="surface" className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => toggleSubject(subject.id)}
                      aria-expanded={isExpanded}
                      className="tora-tap tora-focus flex items-center gap-2.5 min-h-[44px] pr-2 text-left rounded-[var(--tora-radius-control)] cursor-pointer"
                    >
                      <span className="w-9 h-9 rounded-[var(--tora-radius-control)] bg-[var(--tora-accent-soft-bg)] text-[var(--tora-accent-fg)] flex items-center justify-center shrink-0">
                        <Icon name={isExpanded ? 'folder-open' : 'folder'} size={18} />
                      </span>
                      <span className="text-[18px] leading-[24px] font-semibold text-[var(--tora-text-primary)]">
                        {subject.name}
                      </span>
                      <Badge tone="neutral" mono>
                        {totalLessonsInSubject} bài
                      </Badge>
                      <Icon
                        name={isExpanded ? 'chevron-down' : 'chevron-right'}
                        size={18}
                        className="text-[var(--tora-text-secondary)]"
                      />
                    </button>

                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Thêm thư mục con"
                        aria-label={`Thêm thư mục con trong ${subject.name}`}
                        onClick={() =>
                          openFolderDialog({ mode: 'create-child', parentId: subject.id })
                        }
                      >
                        <Icon name="folder-plus" size={18} />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Nạp bài vào môn này"
                        aria-label={`Nạp JSON vào ${subject.name}`}
                        onClick={() => onOpenImport(subject.id)}
                      >
                        <Icon name="upload" size={18} />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Đổi tên môn học"
                        aria-label={`Đổi tên môn ${subject.name}`}
                        onClick={() =>
                          openFolderDialog({
                            mode: 'rename',
                            parentId: null,
                            targetFolder: subject,
                          })
                        }
                      >
                        <Icon name="edit" size={18} />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Xóa môn học"
                        aria-label={`Xóa môn ${subject.name}`}
                        onClick={() => setDeletingFolder(subject)}
                        className="text-[var(--tora-status-wrong-fg)]"
                      >
                        <Icon name="trash" size={18} />
                      </Button>
                    </div>
                  </div>

                  {isExpanded ? (
                    <div className="space-y-3 pt-1">
                      {childFolders.map((child) => {
                        const childLessons = filteredLessons.filter(
                          (l) => l.folderId === child.id,
                        )
                        return (
                          <div
                            key={child.id}
                            className="rounded-[var(--tora-radius-card)] border border-[var(--tora-border-subtle)] bg-[var(--tora-bg-surface-muted)] p-3.5 space-y-2.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <Icon
                                  name="folder"
                                  size={16}
                                  className="text-[var(--tora-accent-fg)]"
                                />
                                <h3 className="text-[15px] font-semibold text-[var(--tora-text-primary)] truncate">
                                  {child.name}
                                </h3>
                                <Badge tone="neutral" mono>
                                  {childLessons.length} bài
                                </Badge>
                              </div>

                              <div className="flex items-center gap-1 shrink-0">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  aria-label={`Nạp bài vào ${child.name}`}
                                  onClick={() => onOpenImport(child.id)}
                                >
                                  <Icon name="upload" size={16} />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  aria-label={`Đổi tên ${child.name}`}
                                  onClick={() =>
                                    openFolderDialog({
                                      mode: 'rename',
                                      parentId: subject.id,
                                      targetFolder: child,
                                    })
                                  }
                                >
                                  <Icon name="edit" size={16} />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  aria-label={`Xóa ${child.name}`}
                                  onClick={() => setDeletingFolder(child)}
                                  className="text-[var(--tora-status-wrong-fg)]"
                                >
                                  <Icon name="trash" size={16} />
                                </Button>
                              </div>
                            </div>

                            {childLessons.length === 0 ? (
                              <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-[var(--tora-text-secondary)] py-1">
                                <span>Thư mục con này chưa có bài nào.</span>
                                <Button
                                  variant="secondary"
                                  size="md"
                                  leftIcon={<Icon name="upload" size={15} />}
                                  onClick={() => onOpenImport(child.id)}
                                >
                                  Nạp file JSON
                                </Button>
                              </div>
                            ) : (
                              <div className="space-y-2.5">
                                {childLessons.map((lesson) => (
                                  <LessonCardItem
                                    key={lesson.id}
                                    lesson={lesson}
                                    draftAttempt={latestDraftByLessonId.get(lesson.id)}
                                    onStart={onOpenPreStart}
                                    onEdit={setEditingLesson}
                                    onDelete={setDeletingLesson}
                                  />
                                ))}
                              </div>
                            )}
                          </div>
                        )
                      })}

                      {directLessons.map((lesson) => (
                        <LessonCardItem
                          key={lesson.id}
                          lesson={lesson}
                          draftAttempt={latestDraftByLessonId.get(lesson.id)}
                          onStart={onOpenPreStart}
                          onEdit={setEditingLesson}
                          onDelete={setDeletingLesson}
                        />
                      ))}

                      {childFolders.length === 0 && directLessons.length === 0 ? (
                        <EmptyState
                          icon="upload"
                          title={`Môn "${subject.name}" chưa có bài học nào`}
                          description="Bạn có thể nạp file JSON cho môn học này hoặc tạo thử bài mẫu Y khoa."
                          actions={
                            <>
                              <Button
                                variant="primary"
                                size="md"
                                leftIcon={<Icon name="upload" size={16} />}
                                onClick={() => onOpenImport(subject.id)}
                              >
                                Nạp file JSON
                              </Button>
                              <Button
                                variant="secondary"
                                size="md"
                                leftIcon={<Icon name="copy" size={16} />}
                                onClick={() => {
                                  void handleCopyPrompt()
                                }}
                              >
                                Copy Prompt mẫu cho Gemini
                              </Button>
                              <Button
                                variant="secondary"
                                size="md"
                                leftIcon={<Icon name="medical" size={16} />}
                                onClick={onSeedSample}
                              >
                                Dùng thử bài mẫu Y khoa
                              </Button>
                            </>
                          }
                        />
                      ) : null}
                    </div>
                  ) : null}
                </Card>
              )
            })}

            {uncategorizedLessons.length > 0 ? (
              <Card radius="bento" tone="muted" className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Icon
                      name="library"
                      size={18}
                      className="text-[var(--tora-text-secondary)]"
                    />
                    <h2 className="text-[18px] leading-[24px] font-semibold text-[var(--tora-text-primary)]">
                      Chưa phân loại
                    </h2>
                    <Badge tone="neutral" mono>
                      {uncategorizedLessons.length} bài
                    </Badge>
                  </div>
                </div>
                <div className="space-y-2.5">
                  {uncategorizedLessons.map((lesson) => (
                    <LessonCardItem
                      key={lesson.id}
                      lesson={lesson}
                      draftAttempt={latestDraftByLessonId.get(lesson.id)}
                      onStart={onOpenPreStart}
                      onEdit={setEditingLesson}
                      onDelete={setDeletingLesson}
                    />
                  ))}
                </div>
              </Card>
            ) : null}
          </div>
        </div>
      )}

      <Modal
        open={Boolean(folderModal)}
        title={
          folderModal?.mode === 'rename'
            ? 'Đổi tên thư mục'
            : folderModal?.mode === 'create-child'
              ? 'Thêm thư mục con'
              : 'Thêm môn học mới'
        }
        maxWidthClass="max-w-md"
        onClose={() => setFolderModal(null)}
        footer={
          <div className="flex items-center justify-end gap-2">
            <Button variant="secondary" onClick={() => setFolderModal(null)}>
              Hủy
            </Button>
            <Button variant="primary" onClick={submitFolderDialog}>
              Lưu
            </Button>
          </div>
        }
      >
        <label className="block space-y-1.5">
          <span className="text-[13px] font-semibold text-[var(--tora-text-primary)]">
            Tên thư mục
          </span>
          <input
            type="text"
            value={folderNameInput}
            onChange={(e) => {
              setFolderNameInput(e.target.value)
              setFolderModalError(null)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') submitFolderDialog()
            }}
            placeholder="VD: Nội khoa, Chương 1 Tim mạch..."
            autoFocus
            className="w-full min-h-[44px] px-3 rounded-[var(--tora-radius-control)] border border-[var(--tora-border-strong)] bg-[var(--tora-bg-surface)] text-[14px] text-[var(--tora-text-primary)] tora-focus"
          />
        </label>
        {folderModalError ? <ErrorBanner message={folderModalError} /> : null}
      </Modal>

      <ConfirmModal
        open={Boolean(deletingFolder)}
        title={`Xóa thư mục "${deletingFolder?.name ?? ''}"?`}
        description="Thư mục này sẽ bị gỡ khỏi danh sách."
        safetyNote={
          deletingFolder?.parentId === null
            ? 'Toàn bộ bài học bên trong môn này (gồm cả các thư mục con) được bảo toàn an toàn và chuyển sang mục "Chưa phân loại".'
            : 'Toàn bộ bài học bên trong thư mục con này được bảo toàn an toàn và chuyển lên Môn học cha.'
        }
        confirmLabel="Xác nhận xóa thư mục"
        onConfirm={() => {
          if (deletingFolder) onDeleteFolder(deletingFolder.id)
          setDeletingFolder(null)
        }}
        onCancel={() => setDeletingFolder(null)}
      />

      <ConfirmModal
        open={Boolean(deletingLesson)}
        title={`Xóa bài học "${deletingLesson?.title ?? ''}"?`}
        description="Thao tác này không thể hoàn tác."
        safetyNote="Lưu ý: Mọi lượt làm bài, câu đã lưu và ghi chú gắn với bài học này cũng sẽ bị xóa theo."
        confirmLabel="Xóa bài học"
        onConfirm={() => {
          if (deletingLesson) onDeleteLesson(deletingLesson.id)
          setDeletingLesson(null)
        }}
        onCancel={() => setDeletingLesson(null)}
      />

      <EditLessonModal
        key={editingLesson?.id ?? 'none'}
        lesson={editingLesson}
        folders={folders}
        onClose={() => setEditingLesson(null)}
        onSave={onUpdateLesson}
      />
    </section>
  )
}
