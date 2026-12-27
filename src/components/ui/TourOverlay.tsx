import { useCallback, useEffect, useId, useLayoutEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  computeTooltipPosition,
  type TourStep,
} from '../../lib/tour.ts'
import { Button, Icon } from './index.ts'

export interface TourOverlayProps {
  open: boolean
  steps: readonly TourStep[]
  stepIndex: number
  hasLessons?: boolean
  onStepChange: (nextIndex: number) => void
  onRequestSettingsDrawer?: (shouldOpen: boolean) => void
  onSeedSample?: () => void
  onClose: (completed: boolean) => void
}

interface TargetRect {
  top: number
  left: number
  width: number
  height: number
}

const CUTOUT_PADDING = 6
const TOOLTIP_WIDTH = 320
const TOOLTIP_EST_HEIGHT = 188

function queryTargetElement(step: TourStep | undefined): HTMLElement | null {
  if (!step || typeof document === 'undefined') return null
  const primary = document.querySelector<HTMLElement>(
    `[data-tour="${step.target}"]`,
  )
  if (primary) {
    const r = primary.getBoundingClientRect()
    if (r.width > 0 && r.height > 0) return primary
  }
  if (step.fallbackTarget) {
    const fallback = document.querySelector<HTMLElement>(
      `[data-tour="${step.fallbackTarget}"]`,
    )
    if (fallback) {
      const r = fallback.getBoundingClientRect()
      if (r.width > 0 && r.height > 0) return fallback
    }
  }
  return null
}

export function TourOverlay({
  open,
  steps,
  stepIndex,
  hasLessons = true,
  onStepChange,
  onRequestSettingsDrawer,
  onSeedSample,
  onClose,
}: TourOverlayProps) {
  const maskId = useId().replaceAll(':', '')
  const [rect, setRect] = useState<TargetRect | null>(null)
  const [viewport, setViewport] = useState<{ width: number; height: number }>(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 1024,
    height: typeof window !== 'undefined' ? window.innerHeight : 768,
  }))

  const safeIndex = Math.min(Math.max(0, stepIndex), Math.max(0, steps.length - 1))
  const currentStep = steps[safeIndex]
  const isFirst = safeIndex === 0
  const isLast = safeIndex >= steps.length - 1

  const measure = useCallback(() => {
    if (!open || !currentStep) return
    setViewport({
      width: window.innerWidth,
      height: window.innerHeight,
    })
    const el = queryTargetElement(currentStep)
    if (!el) {
      setRect(null)
      return
    }
    const r = el.getBoundingClientRect()
    setRect({
      top: r.top,
      left: r.left,
      width: r.width,
      height: r.height,
    })
  }, [open, currentStep])

  // Tự mở / đóng SettingsDrawer tương ứng với bước hiện tại
  useEffect(() => {
    if (!open || !currentStep || !onRequestSettingsDrawer) return
    onRequestSettingsDrawer(Boolean(currentStep.requiresSettingsDrawer))
  }, [open, currentStep, onRequestSettingsDrawer])

  // Cuộn tới phần tử đang khoét sáng và đo lại tọa độ
  useLayoutEffect(() => {
    if (!open || !currentStep) return
    const el = queryTargetElement(currentStep)
    if (el) {
      try {
        el.scrollIntoView({ block: 'nearest', inline: 'nearest' })
      } catch {
        // Ignore scroll errors on legacy browsers
      }
    }
    const raf = window.requestAnimationFrame(measure)
    const timer = window.setTimeout(measure, 180)
    return () => {
      window.cancelAnimationFrame(raf)
      window.clearTimeout(timer)
    }
  }, [open, currentStep, measure, hasLessons])

  // Cập nhật tọa độ khi resize hoặc cuộn
  useEffect(() => {
    if (!open) return
    const handleUpdate = () => measure()
    window.addEventListener('resize', handleUpdate)
    window.addEventListener('scroll', handleUpdate, true)
    return () => {
      window.removeEventListener('resize', handleUpdate)
      window.removeEventListener('scroll', handleUpdate, true)
    }
  }, [open, measure])

  // Điều khiển bằng bàn phím: ← / → / Esc
  useEffect(() => {
    if (!open) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose(false)
      } else if (event.key === 'ArrowRight') {
        event.preventDefault()
        if (isLast) {
          onClose(true)
        } else {
          onStepChange(safeIndex + 1)
        }
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault()
        if (!isFirst) {
          onStepChange(safeIndex - 1)
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, isFirst, isLast, safeIndex, onStepChange, onClose])

  if (!open || !currentStep || typeof document === 'undefined') {
    return null
  }

  const cutout = rect
    ? {
        x: Math.max(0, rect.left - CUTOUT_PADDING),
        y: Math.max(0, rect.top - CUTOUT_PADDING),
        width: rect.width + CUTOUT_PADDING * 2,
        height: rect.height + CUTOUT_PADDING * 2,
      }
    : null

  const tooltipPos = computeTooltipPosition(
    rect,
    viewport,
    { width: TOOLTIP_WIDTH, height: TOOLTIP_EST_HEIGHT },
    14,
  )

  const needsSamplePrompt = Boolean(currentStep.offerSampleSeed && !hasLessons && !rect)

  return createPortal(
    <div
      className="fixed inset-0 z-[1100]"
      role="dialog"
      aria-modal="true"
      aria-label={`Hướng dẫn: ${currentStep.title}`}
    >
      {/* Lớp phủ SVG khoét sáng đúng vị trí nút thật */}
      <svg
        className="fixed inset-0 w-full h-full pointer-events-auto"
        width={viewport.width}
        height={viewport.height}
        aria-hidden="true"
        onClick={(e) => e.stopPropagation()}
      >
        <defs>
          <mask id={`tora-tour-mask-${maskId}`}>
            <rect
              x="0"
              y="0"
              width={viewport.width}
              height={viewport.height}
              fill="white"
            />
            {cutout ? (
              <rect
                x={cutout.x}
                y={cutout.y}
                width={cutout.width}
                height={cutout.height}
                rx="14"
                ry="14"
                fill="black"
              />
            ) : null}
          </mask>
        </defs>
        <rect
          x="0"
          y="0"
          width={viewport.width}
          height={viewport.height}
          fill="rgba(15, 13, 18, 0.62)"
          mask={`url(#tora-tour-mask-${maskId})`}
        />
      </svg>

      {/* Vòng sáng pulse bao quanh nút đang hướng dẫn */}
      {cutout ? (
        <div
          className="fixed pointer-events-none rounded-[14px] border-2 border-[var(--tora-accent-primary)] shadow-[0_0_0_4px_var(--tora-focus-ring)] transition-all duration-200 ease-out"
          style={{
            top: cutout.y,
            left: cutout.x,
            width: cutout.width,
            height: cutout.height,
          }}
          aria-hidden="true"
        />
      ) : null}

      {/* Bong bóng hướng dẫn gọn */}
      <div
        className="fixed z-10 rounded-[var(--tora-radius-card)] border border-[var(--tora-border-strong)] bg-[var(--tora-bg-surface)] text-[var(--tora-text-primary)] shadow-2xl p-4 space-y-3 transition-all duration-200 ease-out"
        style={{
          top: tooltipPos.top,
          left: tooltipPos.left,
          width: tooltipPos.width,
        }}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-0.5 min-w-0">
            <span className="inline-block text-[11px] font-semibold tora-mono text-[var(--tora-accent-fg)]">
              Bước {safeIndex + 1} / {steps.length}
            </span>
            <h3 className="text-[16px] leading-[22px] font-bold text-[var(--tora-text-primary)]">
              {currentStep.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={() => onClose(false)}
            aria-label="Đóng hướng dẫn"
            className="tora-tap tora-focus min-w-[36px] min-h-[36px] -mr-1.5 -mt-1.5 rounded-[var(--tora-radius-control)] flex items-center justify-center text-[var(--tora-text-muted)] hover:bg-[var(--tora-bg-surface-muted)] cursor-pointer"
          >
            <Icon name="close" size={18} />
          </button>
        </div>

        <p className="text-[13.5px] leading-[20px] text-[var(--tora-text-secondary)]">
          {currentStep.description}
        </p>

        {currentStep.tip ? (
          <div className="px-3 py-2 rounded-[var(--tora-radius-control)] bg-[var(--tora-accent-soft-bg)] text-[12px] leading-[18px] text-[var(--tora-accent-fg)] font-medium">
            Mẹo: {currentStep.tip}
          </div>
        ) : null}

        {needsSamplePrompt && onSeedSample ? (
          <Button
            variant="secondary"
            size="md"
            fullWidth
            leftIcon={<Icon name="medical" size={16} />}
            onClick={() => {
              onSeedSample()
            }}
          >
            Tạo bài mẫu Y khoa để xem nút thật
          </Button>
        ) : null}

        <div className="flex items-center justify-between gap-2 pt-1 border-t border-[var(--tora-border-subtle)]">
          <button
            type="button"
            onClick={() => onClose(false)}
            className="tora-tap tora-focus min-h-[38px] px-2 text-[13px] font-semibold text-[var(--tora-text-muted)] hover:text-[var(--tora-text-primary)] cursor-pointer"
          >
            Bỏ qua
          </button>

          <div className="flex items-center gap-1.5">
            {!isFirst ? (
              <Button
                variant="secondary"
                size="md"
                onClick={() => onStepChange(safeIndex - 1)}
              >
                Quay lại
              </Button>
            ) : null}
            <Button
              variant="primary"
              size="md"
              onClick={() => {
                if (isLast) {
                  onClose(true)
                } else {
                  onStepChange(safeIndex + 1)
                }
              }}
            >
              {isLast ? 'Xong' : 'Tiếp'}
            </Button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  )
}
