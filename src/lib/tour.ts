import type { StorageLike } from './theme.ts'

export type TourId = 'library' | 'quiz' | 'notes'

export interface TourStep {
  id: string
  target: string // Giá trị data-tour="<target>"
  fallbackTarget?: string // Nếu target chưa có trên DOM (VD: chưa chọn đáp án)
  title: string
  description: string
  tip?: string
  requiresSettingsDrawer?: boolean // Tự mở SettingsDrawer khi tới bước này
  offerSampleSeed?: boolean // Gợi ý tạo bài mẫu Y khoa khi thư viện trống
}

export const TOUR_STORAGE_KEY = 'tora:tour_completed:v1'

export type TourCompletedState = Record<TourId, boolean>

export function createDefaultTourState(): TourCompletedState {
  return {
    library: false,
    quiz: false,
    notes: false,
  }
}

export function readCompletedTours(storage?: StorageLike): TourCompletedState {
  const base = createDefaultTourState()
  try {
    const target =
      storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined)
    if (!target) return base
    const raw = target.getItem(TOUR_STORAGE_KEY)
    if (!raw) return base
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null) return base
    const obj = parsed as Record<string, unknown>
    return {
      library: obj.library === true,
      quiz: obj.quiz === true,
      notes: obj.notes === true,
    }
  } catch {
    return base
  }
}

export function saveCompletedTour(
  tourId: TourId,
  storage?: StorageLike,
): TourCompletedState {
  const current = readCompletedTours(storage)
  const next: TourCompletedState = {
    ...current,
    [tourId]: true,
  }
  try {
    const target =
      storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined)
    target?.setItem(TOUR_STORAGE_KEY, JSON.stringify(next))
  } catch {
    // An toàn trên Safari Private Mode / đầy quota
  }
  return next
}

export function isTourCompleted(tourId: TourId, storage?: StorageLike): boolean {
  return readCompletedTours(storage)[tourId]
}

export const LIBRARY_TOUR_STEPS: readonly TourStep[] = [
  {
    id: 'lib-home',
    target: 'home-logo',
    title: 'Nút Trang chủ TORA',
    description: 'Bấm vào logo TORA bất cứ lúc nào để quay về Thư viện môn học.',
  },
  {
    id: 'lib-theme',
    target: 'theme-toggle',
    title: 'Đổi nhanh Sáng / Tối',
    description: 'Bật chế độ tối dịu mắt khi học ban đêm.',
  },
  {
    id: 'lib-add-subject',
    target: 'add-subject',
    title: 'Thêm môn học',
    description: 'Tạo môn học (thư mục cấp 1) để sắp xếp bài tập gọn gàng.',
    tip: 'Trong mỗi môn có thể tạo thêm thư mục con (cấp 2).',
  },
  {
    id: 'lib-import',
    target: 'import-json',
    title: 'Nạp file JSON',
    description: 'Dán hoặc tải tệp JSON đề trắc nghiệm tạo từ Gemini Skill.',
    tip: 'Hỗ trợ nạp nối tiếp nhiều đợt (50 câu/lần) vào bài đã có.',
  },
  {
    id: 'lib-folder-menu',
    target: 'folder-menu',
    title: 'Menu thao tác ⋯',
    description: 'Gom gọn toàn bộ nút: thêm thư mục con, nạp JSON vào đây, đổi tên, xóa.',
    tip: 'Xóa thư mục vẫn bảo toàn 100% bài học bên trong.',
    offerSampleSeed: true,
  },
  {
    id: 'lib-start-lesson',
    target: 'lesson-start',
    title: 'Bắt đầu Ôn tập',
    description: 'Chọn chế độ Luyện tập nhanh hoặc Thi thử có đồng hồ trước khi vào bài.',
    offerSampleSeed: true,
  },
  {
    id: 'lib-settings-btn',
    target: 'settings-btn',
    title: 'Nút Cài đặt ⚙',
    description: 'Tất cả công cụ phụ và Ghi chú đều nằm gọn ở đây.',
  },
  {
    id: 'lib-drawer-notes',
    target: 'drawer-notes',
    title: 'Kho Ghi chú',
    description: 'Xem lại toàn bộ ghi chú thuật ngữ, dán ảnh và xuất Word/Markdown.',
    requiresSettingsDrawer: true,
  },
  {
    id: 'lib-drawer-appearance',
    target: 'drawer-appearance',
    title: 'Giao diện & Bảng màu',
    description: 'Chọn Sáng/Tối và 2 bảng màu Magenta Berry / Sky Cerulean.',
    requiresSettingsDrawer: true,
  },
  {
    id: 'lib-drawer-sync',
    target: 'drawer-sync',
    title: 'Đồng bộ Google',
    description: 'Đăng nhập Gmail để tự động đồng bộ bài học, điểm và ảnh qua mọi máy.',
    requiresSettingsDrawer: true,
  },
  {
    id: 'lib-drawer-apikey',
    target: 'drawer-apikey',
    title: 'Gemini API Key',
    description: 'Gắn API Key cá nhân để dùng Hỏi AI, Tra thuật ngữ và Nhận xét cuối bài.',
    tip: 'Key chỉ lưu trên trình duyệt của bạn, không bao giờ gửi lên cloud.',
    requiresSettingsDrawer: true,
  },
  {
    id: 'lib-drawer-thresholds',
    target: 'drawer-thresholds',
    title: 'Ngưỡng chấm điểm',
    description: 'Tùy chỉnh mốc Đạt bài (%) và ngưỡng cảnh báo phần yếu (%).',
    requiresSettingsDrawer: true,
  },
  {
    id: 'lib-drawer-backup',
    target: 'drawer-backup',
    title: 'Sao lưu JSON',
    description: 'Xuất hoặc khôi phục toàn bộ dữ liệu thủ công bất cứ lúc nào.',
    requiresSettingsDrawer: true,
  },
  {
    id: 'lib-drawer-guide',
    target: 'drawer-guide',
    title: 'Xem lại Hướng dẫn',
    description: 'Bấm vào đây khi muốn chạy lại hướng dẫn của màn hình đang mở.',
    requiresSettingsDrawer: true,
  },
]

export const QUIZ_TOUR_STEPS: readonly TourStep[] = [
  {
    id: 'quiz-exit',
    target: 'quiz-exit',
    title: 'Quay về Thư viện',
    description: 'Thoát phiên làm bài hiện tại (tiến độ nháp vẫn được tự lưu).',
  },
  {
    id: 'quiz-progress',
    target: 'quiz-progress',
    title: 'Tiến độ & Chỉ số riêng bài này',
    description: 'Theo dõi tổng số câu, đúng, sai, đã lưu và phần trăm hoàn thành.',
  },
  {
    id: 'quiz-save',
    target: 'quiz-save',
    title: 'Lưu câu hỏi',
    description: 'Đánh dấu câu khó để ôn lại riêng sau này.',
    tip: 'Phím tắt nhanh trên máy tính: S.',
  },
  {
    id: 'quiz-image',
    target: 'quiz-image',
    title: 'Chèn ảnh câu hỏi',
    description: 'Thêm ECG, X-quang hoặc bảng ngay dưới đề bài và kéo chỉnh kích thước.',
    tip: 'Hỗ trợ dán trực tiếp bằng Ctrl+V.',
  },
  {
    id: 'quiz-options',
    target: 'quiz-options',
    title: 'Chọn đáp án',
    description: 'Chọn 1 đáp án đúng. Luyện tập sẽ hiện giải thích và nguồn trích ngay.',
    tip: 'Phím tắt: A–D hoặc 1–4, chuyển câu bằng ← / →.',
  },
  {
    id: 'quiz-lookup-ai',
    target: 'quiz-ai',
    fallbackTarget: 'quiz-prompt',
    title: 'Bôi đen tra thuật ngữ & Hỏi AI',
    description:
      'Bôi đen từ bất kỳ trong câu hỏi/giải thích để tra nhanh thuật ngữ Y khoa. Sau khi chọn đáp án sẽ có nút Hỏi AI câu này.',
    tip: 'Bạn có thể lưu thẳng câu trả lời AI vào Ghi chú.',
  },
  {
    id: 'quiz-redo',
    target: 'quiz-redo',
    title: 'Làm lại câu sai & tất cả',
    description: 'Bấm để làm lại ngay các câu sai hoặc tạo lượt làm mới.',
    tip: 'Ghi chú và Câu đã lưu luôn được giữ nguyên 100%.',
  },
]

export const NOTES_TOUR_STEPS: readonly TourStep[] = [
  {
    id: 'notes-search',
    target: 'notes-search',
    fallbackTarget: 'notes-header',
    title: 'Tìm kiếm & Lọc ghi chú',
    description: 'Tìm theo nội dung ghi chú, câu hỏi hoặc lọc nhanh theo từng môn/bài.',
  },
  {
    id: 'notes-export',
    target: 'notes-export',
    fallbackTarget: 'notes-header',
    title: 'Nút Xuất ▾',
    description: 'Xuất ghi chú kèm hình ảnh ra file Word (.doc) hoặc Markdown (.md).',
  },
]

export function getTourSteps(tourId: TourId): readonly TourStep[] {
  switch (tourId) {
    case 'library':
      return LIBRARY_TOUR_STEPS
    case 'quiz':
      return QUIZ_TOUR_STEPS
    case 'notes':
      return NOTES_TOUR_STEPS
  }
}

export interface TooltipPosition {
  top: number
  left: number
  width: number
}

/**
 * Tính vị trí tooltip tự né mép màn hình (uu tiên bên dưới target, nếu thiếu chỗ thì đẩy lên trên).
 */
export function computeTooltipPosition(
  rect: { top: number; left: number; width: number; height: number } | null,
  viewport: { width: number; height: number },
  tooltipSize: { width: number; height: number },
  margin = 12,
): TooltipPosition {
  const safeWidth = Math.min(tooltipSize.width, Math.max(240, viewport.width - margin * 2))

  if (!rect) {
    return {
      top: Math.max(margin, Math.round((viewport.height - tooltipSize.height) / 2)),
      left: Math.max(margin, Math.round((viewport.width - safeWidth) / 2)),
      width: safeWidth,
    }
  }

  const preferredLeft = rect.left + rect.width / 2 - safeWidth / 2
  const left = Math.min(
    Math.max(margin, preferredLeft),
    Math.max(margin, viewport.width - safeWidth - margin),
  )

  const spaceBelow = viewport.height - (rect.top + rect.height) - margin
  const spaceAbove = rect.top - margin

  let top: number
  if (spaceBelow >= tooltipSize.height + 12) {
    top = rect.top + rect.height + 12
  } else if (spaceAbove >= tooltipSize.height + 12) {
    top = rect.top - tooltipSize.height - 12
  } else {
    top = Math.min(
      Math.max(margin, rect.top + rect.height + 12),
      Math.max(margin, viewport.height - tooltipSize.height - margin),
    )
  }

  return {
    top: Math.round(top),
    left: Math.round(left),
    width: safeWidth,
  }
}
