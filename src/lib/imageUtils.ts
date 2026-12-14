import type { QuestionImage } from '../types/index.ts'
import { createId } from './id.ts'

export const MAX_IMAGES_PER_QUESTION = 4
export const MAX_IMAGE_FILE_BYTES = 10 * 1024 * 1024 // 10MB đầu vào trước khi nén
export const MAX_IMAGE_DIMENSION_PX = 1280
export const MIN_IMAGE_WIDTH_PERCENT = 25
export const MAX_IMAGE_WIDTH_PERCENT = 100
export const IMAGE_WIDTH_PRESETS = [25, 50, 75, 100] as const

export function clampImageWidthPercent(raw: unknown): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) {
    return MAX_IMAGE_WIDTH_PERCENT
  }
  return Math.min(
    MAX_IMAGE_WIDTH_PERCENT,
    Math.max(MIN_IMAGE_WIDTH_PERCENT, Math.round(raw)),
  )
}

export function extractImageFilesFromClipboard(
  clipboardData: DataTransfer | null | undefined,
): File[] {
  if (!clipboardData?.items) return []
  const files: File[] = []
  for (let i = 0; i < clipboardData.items.length; i += 1) {
    const item = clipboardData.items[i]
    if (item && item.type.startsWith('image/')) {
      const file = item.getAsFile()
      if (file) files.push(file)
    }
  }
  return files
}

export type ImageCompressResult =
  | { ok: true; image: QuestionImage }
  | { ok: false; error: string }

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result)
      } else {
        reject(new Error('Không đọc được dữ liệu ảnh.'))
      }
    }
    reader.onerror = () => reject(new Error('Không thể đọc tệp ảnh đã chọn.'))
    reader.readAsDataURL(file)
  })
}

function loadHtmlImage(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Tệp ảnh bị lỗi hoặc trình duyệt không hỗ trợ định dạng này.'))
    img.src = dataUrl
  })
}

export function computeResizedDimensions(
  width: number,
  height: number,
  maxDimension = MAX_IMAGE_DIMENSION_PX,
): { width: number; height: number } {
  if (width <= 0 || height <= 0) {
    return { width: 1, height: 1 }
  }
  const longest = Math.max(width, height)
  if (longest <= maxDimension) {
    return { width: Math.round(width), height: Math.round(height) }
  }
  const scale = maxDimension / longest
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  }
}

export async function compressImageFileToQuestionImage(
  file: File,
  caption?: string,
): Promise<ImageCompressResult> {
  if (!file.type.startsWith('image/')) {
    return {
      ok: false,
      error: 'Vui lòng chọn tệp hình ảnh hợp lệ (PNG, JPG, WebP...).',
    }
  }

  if (file.size > MAX_IMAGE_FILE_BYTES) {
    return {
      ok: false,
      error: 'Ảnh vượt quá giới hạn 10MB. Hãy chọn ảnh dung lượng nhỏ hơn.',
    }
  }

  try {
    const rawDataUrl = await readFileAsDataUrl(file)
    if (typeof document === 'undefined') {
      return {
        ok: true,
        image: {
          id: createId('img'),
          dataUrl: rawDataUrl,
          ...(caption?.trim() ? { caption: caption.trim() } : {}),
        },
      }
    }

    const img = await loadHtmlImage(rawDataUrl)
    const target = computeResizedDimensions(img.naturalWidth || img.width, img.naturalHeight || img.height)

    const canvas = document.createElement('canvas')
    canvas.width = target.width
    canvas.height = target.height
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      return {
        ok: true,
        image: {
          id: createId('img'),
          dataUrl: rawDataUrl,
          ...(caption?.trim() ? { caption: caption.trim() } : {}),
        },
      }
    }

    ctx.drawImage(img, 0, 0, target.width, target.height)

    let compressed = canvas.toDataURL('image/webp', 0.82)
    if (!compressed.startsWith('data:image/webp')) {
      compressed = canvas.toDataURL('image/jpeg', 0.84)
    }

    const finalDataUrl = compressed.length < rawDataUrl.length ? compressed : rawDataUrl

    return {
      ok: true,
      image: {
        id: createId('img'),
        dataUrl: finalDataUrl,
        ...(caption?.trim() ? { caption: caption.trim() } : {}),
      },
    }
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Không thể xử lý hình ảnh đã chọn.'
    return { ok: false, error: message }
  }
}
