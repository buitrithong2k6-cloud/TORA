import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { normalizeAiText } from '../../lib/aiFormat.ts'
import {
  callGeminiWithFallback,
  FAST_LOOKUP_TIMEOUT_MS,
} from '../../lib/geminiClient.ts'
import { buildTermLookupPrompt } from '../../lib/prompts.ts'
import type { QuestionSource } from '../../types/index.ts'
import { Button, ErrorBanner, Icon, RichAiText } from '../ui/index.ts'

export interface TermLookupPopoverProps {
  apiKey: string
  activeQuestionId: string | null
  contextPrompt?: string
  sectionSummary?: string
  source?: QuestionSource
  onAddToNote: (questionId: string, content: string) => void
}

interface SelectionAnchor {
  term: string
  x: number
  y: number
}

function isSelectableNode(node: Node | null): boolean {
  if (!node) return false
  const element =
    node.nodeType === Node.ELEMENT_NODE
      ? (node as HTMLElement)
      : node.parentElement
  if (!element) return false
  if (element.closest('input, textarea, select, [contenteditable="true"]')) {
    return false
  }
  return Boolean(element.closest('[data-tora-selectable="true"]'))
}

export function TermLookupPopover({
  apiKey,
  activeQuestionId,
  contextPrompt,
  sectionSummary,
  source,
  onAddToNote,
}: TermLookupPopoverProps) {
  const [anchor, setAnchor] = useState<SelectionAnchor | null>(null)
  const [expanded, setExpanded] = useState<boolean>(false)
  const [loading, setLoading] = useState<boolean>(false)
  const [explanation, setExplanation] = useState<string>('')
  const [meta, setMeta] = useState<string>('')
  const [error, setError] = useState<string | null>(null)
  const [added, setAdded] = useState<boolean>(false)

  useEffect(() => {
    if (typeof document === 'undefined') return

    let timer: number | undefined

    const readSelection = () => {
      const sel = window.getSelection()
      if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
        if (!expanded) {
          setAnchor(null)
        }
        return
      }

      const text = sel.toString().trim()
      if (text.length < 2 || text.length > 120) {
        if (!expanded) {
          setAnchor(null)
        }
        return
      }

      if (!isSelectableNode(sel.anchorNode) && !isSelectableNode(sel.focusNode)) {
        return
      }

      const range = sel.getRangeAt(0)
      const rect = range.getBoundingClientRect()
      if (rect.width === 0 && rect.height === 0) return

      const clampedX = Math.min(
        Math.max(16, rect.left + rect.width / 2),
        window.innerWidth - 16,
      )
      const clampedY = Math.min(
        Math.max(64, rect.bottom + 8),
        window.innerHeight - 16,
      )

      setAnchor({ term: text, x: clampedX, y: clampedY })
      setExpanded(false)
      setExplanation('')
      setError(null)
      setAdded(false)
    }

    const scheduleRead = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(readSelection, 120)
    }

    document.addEventListener('mouseup', scheduleRead)
    document.addEventListener('touchend', scheduleRead)
    document.addEventListener('selectionchange', scheduleRead)

    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('mouseup', scheduleRead)
      document.removeEventListener('touchend', scheduleRead)
      document.removeEventListener('selectionchange', scheduleRead)
    }
  }, [expanded])

  if (!anchor || typeof document === 'undefined') {
    return null
  }

  const runLookup = async () => {
    setExpanded(true)
    setLoading(true)
    setError(null)
    setAdded(false)

    const prompt = buildTermLookupPrompt({
      term: anchor.term,
      contextPrompt,
      sectionSummary,
      source,
    })

    const res = await callGeminiWithFallback({
      tier: 'fast',
      timeoutMs: FAST_LOOKUP_TIMEOUT_MS,
      apiKey,
      prompt,
    })

    setLoading(false)
    if (!res.ok) {
      setError(res.message)
      return
    }
    setExplanation(res.text)
    setMeta(`${res.model} · ${res.latencyMs}ms`)
  }

  const closeAll = () => {
    setAnchor(null)
    setExpanded(false)
    setExplanation('')
    setMeta('')
    setError(null)
  }

  if (!expanded) {
    return createPortal(
      <div className="fixed inset-x-3 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 bottom-20 sm:bottom-5 z-[900] flex justify-center pointer-events-none tora-safe-bottom">
        <div className="pointer-events-auto flex items-center gap-2 max-w-md w-full sm:w-auto rounded-[var(--tora-radius-pill)] border border-[var(--tora-border-strong)] bg-[var(--tora-bg-surface)] p-1.5 pl-3.5 shadow-xl">
          <span className="text-[13px] font-medium text-[var(--tora-text-secondary)] truncate flex-1 sm:max-w-[200px]">
            “{anchor.term}”
          </span>
          <Button
            variant="primary"
            size="md"
            leftIcon={<Icon name="sparkle" size={16} />}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              void runLookup()
            }}
            className="rounded-[var(--tora-radius-pill)] shrink-0"
          >
            Tra thuật ngữ
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Ẩn thanh tra thuật ngữ"
            onMouseDown={(e) => e.preventDefault()}
            onClick={closeAll}
            className="rounded-[var(--tora-radius-pill)] shrink-0"
          >
            <Icon name="close" size={16} />
          </Button>
        </div>
      </div>,
      document.body,
    )
  }

  return createPortal(
    <div
      className="fixed inset-x-4 sm:inset-x-auto sm:right-6 bottom-6 sm:w-[380px] z-[900] rounded-[var(--tora-radius-bento)] border border-[var(--tora-border-strong)] bg-[var(--tora-bg-surface)] p-4 shadow-2xl space-y-3"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="space-y-0.5 min-w-0">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--tora-accent-fg)]">
            Tra thuật ngữ
          </span>
          <h3 className="text-[15px] font-semibold text-[var(--tora-text-primary)] truncate">
            {anchor.term}
          </h3>
        </div>
        <Button variant="ghost" size="icon" aria-label="Đóng tra thuật ngữ" onClick={closeAll}>
          <Icon name="close" size={18} />
        </Button>
      </div>

      {loading ? (
        <div className="space-y-2 animate-pulse py-1">
          <div className="h-3.5 w-3/4 rounded bg-[var(--tora-bg-surface-muted)]" />
          <div className="h-3.5 w-full rounded bg-[var(--tora-bg-surface-muted)]" />
          <div className="h-3.5 w-5/6 rounded bg-[var(--tora-bg-surface-muted)]" />
        </div>
      ) : null}

      {error ? (
        <ErrorBanner
          message={error}
          onRetry={() => {
            void runLookup()
          }}
        />
      ) : null}

      {!loading && explanation ? (
        <div className="space-y-3">
          <RichAiText text={explanation} className="text-[14px] leading-[1.55]" />
          {meta ? (
            <p className="text-[11px] tora-mono text-[var(--tora-text-muted)]">
              {meta}
            </p>
          ) : null}

          {activeQuestionId ? (
            <Button
              variant="primary"
              size="md"
              fullWidth
              disabled={added}
              leftIcon={<Icon name={added ? 'check-circle' : 'notes'} size={16} />}
              onClick={() => {
                onAddToNote(
                  activeQuestionId,
                  `[${anchor.term}]: ${normalizeAiText(explanation, {
                    flattenSuperSubScripts: true,
                  })}`,
                )
                setAdded(true)
              }}
            >
              {added ? 'Đã thêm vào Ghi chú câu này' : 'Thêm vào Ghi chú câu này'}
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>,
    document.body,
  )
}
