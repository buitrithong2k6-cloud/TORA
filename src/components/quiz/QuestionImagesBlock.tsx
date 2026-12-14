import { useEffect, useState, type ChangeEvent, type ClipboardEvent } from 'react'
import { createPortal } from 'react-dom'
import {
  compressImageFileToQuestionImage,
  MAX_IMAGES_PER_QUESTION,
} from '../../lib/imageUtils.ts'
import type { QuestionImage } from '../../types/index.ts'
import { Button, ErrorBanner, Icon } from '../ui/index.ts'

export interface QuestionImagesBlockProps {
  images?: readonly QuestionImage[]
  editable?: boolean
  compact?: boolean
  onChangeImages?: (nextImages: QuestionImage[]) => void
}

export function QuestionImagesBlock({
  images = [],
  editable = false,
  compact = false,
  onChangeImages,
}: QuestionImagesBlockProps) {
  const [lightboxImage, setLightboxImage] = useState<QuestionImage | null>(null)
  const [busy, setBusy] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!lightboxImage) return
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxImage(null)
    }
    window.addEventListener('keydown', handleEsc)
    return () => window.removeEventListener('keydown', handleEsc)
  }, [lightboxImage])

  const canAddMore = editable && Boolean(onChangeImages) && images.length < MAX_IMAGES_PER_QUESTION

  const appendFiles = async (files: readonly File[]) => {
    if (!onChangeImages || files.length === 0) return
    setError(null)
    const remainingSlots = MAX_IMAGES_PER_QUESTION - images.length
    if (remainingSlots <= 0) {
      setError(`Mỗi câu hỏi chỉ hỗ trợ tối đa ${MAX_IMAGES_PER_QUESTION} ảnh minh họa.`)
      return
    }

    setBusy(true)
    const added: QuestionImage[] = []
    let firstError: string | null = null

    for (const file of files.slice(0, remainingSlots)) {
      const res = await compressImageFileToQuestionImage(file)
      if (res.ok) {
        added.push(res.image)
      } else if (!firstError) {
        firstError = res.error
      }
    }

    setBusy(false)
    if (added.length > 0) {
      onChangeImages([...images, ...added])
    }
    if (firstError) {
      setError(firstError)
    }
  }

  const handleFileInput = (event: ChangeEvent<HTMLInputElement>) => {
    const fileList = event.target.files
    if (!fileList || fileList.length === 0) return
    const files = Array.from(fileList)
    event.target.value = ''
    void appendFiles(files)
  }

  const handlePaste = (event: ClipboardEvent<HTMLDivElement>) => {
    if (!canAddMore) return
    const items = event.clipboardData?.items
    if (!items) return
    const imageFiles: File[] = []
    for (let i = 0; i < items.length; i += 1) {
      const item = items[i]
      if (item && item.type.startsWith('image/')) {
        const file = item.getAsFile()
        if (file) imageFiles.push(file)
      }
    }
    if (imageFiles.length > 0) {
      event.preventDefault()
      void appendFiles(imageFiles)
    }
  }

  const handleRemove = (imageId: string) => {
    if (!onChangeImages) return
    onChangeImages(images.filter((img) => img.id !== imageId))
  }

  const handleUpdateCaption = (imageId: string, caption: string) => {
    if (!onChangeImages) return
    onChangeImages(
      images.map((img) =>
        img.id === imageId
          ? { ...img, ...(caption.trim() ? { caption } : { caption: undefined }) }
          : img,
      ),
    )
  }

  if (images.length === 0 && !editable) {
    return null
  }

  return (
    <div className="space-y-2.5" onPaste={handlePaste}>
      {images.length > 0 ? (
        <div
          className={`grid gap-2.5 ${
            images.length === 1 ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'
          }`}
        >
          {images.map((img, idx) => (
            <div
              key={img.id}
              className="rounded-[var(--tora-radius-card)] border border-[var(--tora-border-subtle)] bg-[var(--tora-bg-surface-muted)] overflow-hidden"
            >
              <div className="relative group">
                <button
                  type="button"
                  onClick={() => setLightboxImage(img)}
                  aria-label={`Phóng to ảnh minh họa ${idx + 1}`}
                  className="block w-full text-left cursor-zoom-in focus:outline-none tora-focus"
                >
                  <img
                    src={img.dataUrl}
                    alt={img.caption || `Ảnh minh họa câu hỏi ${idx + 1}`}
                    className={`w-full object-contain bg-[var(--tora-bg-surface)] ${
                      compact ? 'max-h-44' : 'max-h-72'
                    }`}
                  />
                </button>

                {editable && onChangeImages ? (
                  <button
                    type="button"
                    aria-label={`Xóa ảnh minh họa ${idx + 1}`}
                    onClick={() => handleRemove(img.id)}
                    className="tora-tap tora-focus absolute top-2 right-2 min-w-[44px] min-h-[44px] rounded-full bg-[var(--tora-bg-surface)]/90 border border-[var(--tora-border-strong)] text-[var(--tora-status-wrong-fg)] hover:bg-[var(--tora-status-wrong-bg)] flex items-center justify-center shadow-sm cursor-pointer"
                  >
                    <Icon name="trash" size={16} />
                  </button>
                ) : null}
              </div>

              {editable && onChangeImages ? (
                <div className="p-2 border-t border-[var(--tora-border-subtle)]">
                  <input
                    type="text"
                    value={img.caption ?? ''}
                    onChange={(e) => handleUpdateCaption(img.id, e.target.value)}
                    placeholder="Chú thích ảnh (VD: ECG lúc nhập viện)..."
                    aria-label={`Chú thích ảnh ${idx + 1}`}
                    className="w-full min-h-[36px] px-2.5 rounded-[var(--tora-radius-control)] border border-[var(--tora-border-subtle)] bg-[var(--tora-bg-surface)] text-[12px] text-[var(--tora-text-primary)] placeholder:text-[var(--tora-text-muted)] tora-focus"
                  />
                </div>
              ) : img.caption ? (
                <p className="px-3 py-1.5 text-[12px] text-[var(--tora-text-secondary)] border-t border-[var(--tora-border-subtle)]">
                  {img.caption}
                </p>
              ) : null}
            </div>
          ))}
        </div>
      ) : null}

      {editable && onChangeImages ? (
        <div className="flex flex-wrap items-center gap-2">
          <label
            className={`tora-tap tora-focus inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-[var(--tora-radius-control)] border border-[var(--tora-border-subtle)] bg-[var(--tora-bg-surface-muted)] hover:bg-[var(--tora-bg-surface-hover)] text-[13px] font-semibold text-[var(--tora-text-primary)] ${
              canAddMore && !busy ? 'cursor-pointer' : 'opacity-50 pointer-events-none'
            }`}
          >
            <Icon name="image" size={16} />
            <span>
              {busy
                ? 'Đang nén ảnh...'
                : images.length > 0
                  ? `Thêm ảnh (${images.length}/${MAX_IMAGES_PER_QUESTION})`
                  : 'Chèn ảnh câu hỏi'}
            </span>
            <input
              type="file"
              accept="image/*"
              multiple
              disabled={!canAddMore || busy}
              onChange={handleFileInput}
              className="sr-only"
            />
          </label>
          <span className="text-[12px] text-[var(--tora-text-muted)]">
            Hỗ trợ chọn ảnh từ máy/iPad hoặc dán ảnh (Ctrl+V) vào khung này.
          </span>
        </div>
      ) : null}

      {error ? (
        <ErrorBanner message={error} onDismiss={() => setError(null)} />
      ) : null}

      {lightboxImage && typeof document !== 'undefined'
        ? createPortal(
            <div
              className="fixed inset-0 z-[1000] bg-[var(--tora-scrim)] backdrop-blur-xs flex items-center justify-center p-4"
              onClick={(e) => {
                if (e.target === e.currentTarget) setLightboxImage(null)
              }}
            >
              <div className="relative max-w-4xl w-full max-h-[90dvh] flex flex-col items-center gap-2">
                <div className="w-full flex justify-end">
                  <Button
                    variant="secondary"
                    size="icon"
                    aria-label="Đóng ảnh phóng to"
                    onClick={() => setLightboxImage(null)}
                  >
                    <Icon name="close" size={20} />
                  </Button>
                </div>
                <img
                  src={lightboxImage.dataUrl}
                  alt={lightboxImage.caption || 'Ảnh minh họa phóng to'}
                  className="max-w-full max-h-[78dvh] object-contain rounded-[var(--tora-radius-card)] bg-[var(--tora-bg-surface)] shadow-2xl"
                />
                {lightboxImage.caption ? (
                  <p className="px-3 py-1.5 rounded-[var(--tora-radius-pill)] bg-[var(--tora-bg-surface)] text-[13px] text-[var(--tora-text-primary)] shadow">
                    {lightboxImage.caption}
                  </p>
                ) : null}
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  )
}
