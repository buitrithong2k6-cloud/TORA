import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { normalizeAiText } from '../../lib/aiFormat.ts'
import { callGeminiWithFallback } from '../../lib/geminiClient.ts'
import type { LessonSection, Question } from '../../types/index.ts'
import { Badge, Button, ErrorBanner, Icon, RichAiText } from '../ui/index.ts'

export interface AiDrawerProps {
  open: boolean
  question: Question | null
  section?: LessonSection
  apiKey: string
  onClose: () => void
  onSaveAnswerToNote: (questionId: string, content: string) => void
}

interface EphemeralExchange {
  id: string
  userPrompt: string
  answerText: string
  model: string
  latencyMs: number
}

const PRESET_QUESTIONS = [
  'Giải thích cơ chế và tại sao đáp án đúng chính xác?',
  'Phân biệt đáp án đúng với các phương án gây nhiễu còn lại.',
  'Gợi ý mẹo ghi nhớ nhanh phần kiến thức này.',
] as const

export function AiDrawer({
  open,
  question,
  section,
  apiKey,
  onClose,
  onSaveAnswerToNote,
}: AiDrawerProps) {
  const [exchanges, setExchanges] = useState<EphemeralExchange[]>([])
  const [inputPrompt, setInputPrompt] = useState<string>('')
  const [loading, setLoading] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null)
  const [copiedPrompt, setCopiedPrompt] = useState<boolean>(false)
  const [savedNotice, setSavedNotice] = useState<boolean>(false)

  useEffect(() => {
    if (!open) return
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleEsc)
    return () => window.removeEventListener('keydown', handleEsc)
  }, [open, onClose])

  if (!open || !question || typeof document === 'undefined') {
    return null
  }

  const buildFullPrompt = (userMessage: string): string => {
    const optionsText = question.options
      .map((o) => `${o.key}. ${o.text}`)
      .join('\n')
    return `Ngữ cảnh câu hỏi trắc nghiệm:
- Phần giáo trình: ${section?.title ?? 'Nội dung chung'}
- Tóm tắt giáo trình: ${section?.summary || 'Không có'}
- Câu hỏi: ${question.prompt}
- Các phương án:
${optionsText}
- Đáp án đúng: ${question.correctKey}
- Giải thích sẵn có: ${question.explanation || 'Chưa có'}

Câu hỏi của người học: ${userMessage}

Hãy giải đáp bằng tiếng Việt súc tích, chính xác theo chuẩn Y khoa/học thuật (dùng trực tiếp ký hiệu Unicode →, ≥, ≤, ≠, ±, ×, không bọc mã LaTeX $...$).`
  }

  const submitQuestion = async (userMessage: string) => {
    const trimmed = userMessage.trim()
    if (!trimmed || loading) return
    setLoading(true)
    setError(null)
    setLastFailedPrompt(trimmed)
    setInputPrompt('')

    const result = await callGeminiWithFallback({
      tier: 'advanced',
      apiKey,
      prompt: buildFullPrompt(trimmed),
    })

    setLoading(false)
    if (!result.ok) {
      setError(result.message)
      return
    }

    setLastFailedPrompt(null)
    setExchanges((prev) => [
      ...prev,
      {
        id: `${Date.now()}-${prev.length}`,
        userPrompt: trimmed,
        answerText: result.text,
        model: result.model,
        latencyMs: result.latencyMs,
      },
    ])
  }

  const handleCopyPrompt = async () => {
    const text = buildFullPrompt(
      lastFailedPrompt || inputPrompt || PRESET_QUESTIONS[0],
    )
    try {
      await navigator.clipboard.writeText(text)
      setCopiedPrompt(true)
      setTimeout(() => setCopiedPrompt(false), 2000)
    } catch {
      setError('Không thể sao chép vào clipboard.')
    }
  }

  // CHÚ Ý QUY TẮC SPEC 5.2: Không gắn role="dialog" lên AI Drawer để cho phép bôi đen tra thuật ngữ toàn cục bên trong
  return createPortal(
    <div
      className="fixed inset-0 z-[800] flex justify-end bg-[var(--tora-scrim)] backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <aside
        aria-label="Hỏi AI về câu hỏi"
        data-tora-selectable="true"
        className="w-full max-w-lg h-full flex flex-col bg-[var(--tora-bg-surface)] border-l border-[var(--tora-border-subtle)] shadow-2xl"
      >
        <header className="px-5 py-4 border-b border-[var(--tora-border-subtle)] flex items-start justify-between gap-3 shrink-0">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2">
              <Badge tone="amber" icon={<Icon name="sparkle" size={13} />}>
                Hỏi AI
              </Badge>
              <span className="text-[12px] text-[var(--tora-text-muted)]">
                Không lưu lịch sử hội thoại
              </span>
            </div>
            <h2 className="text-[17px] leading-[24px] font-semibold text-[var(--tora-text-primary)] line-clamp-2">
              {question.prompt}
            </h2>
          </div>

          <Button variant="ghost" size="icon" aria-label="Đóng AI Drawer" onClick={onClose}>
            <Icon name="close" size={20} />
          </Button>
        </header>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 select-text">
          <div className="space-y-2">
            <p className="text-[12px] font-semibold text-[var(--tora-text-secondary)]">
              Gợi ý câu hỏi nhanh
            </p>
            <div className="flex flex-wrap gap-2">
              {PRESET_QUESTIONS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    void submitQuestion(preset)
                  }}
                  className="tora-tap tora-focus min-h-[44px] px-3 py-2 rounded-[var(--tora-radius-control)] border border-[var(--tora-border-subtle)] bg-[var(--tora-bg-surface-muted)] hover:bg-[var(--tora-bg-surface-hover)] text-left text-[13px] text-[var(--tora-text-primary)] cursor-pointer disabled:opacity-50"
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          {exchanges.map((item) => (
            <div key={item.id} className="space-y-2.5">
              <div className="rounded-[var(--tora-radius-control)] bg-[var(--tora-accent-soft-bg)] px-3.5 py-2.5 text-[13px] font-medium text-[var(--tora-text-primary)]">
                {item.userPrompt}
              </div>
              <div className="rounded-[var(--tora-radius-card)] border border-[var(--tora-border-subtle)] bg-[var(--tora-bg-surface-muted)] p-4 space-y-3">
                <RichAiText text={item.answerText} />
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--tora-border-subtle)]">
                  <span className="text-[11px] tora-mono text-[var(--tora-text-muted)]">
                    {item.model} · {item.latencyMs}ms
                  </span>
                  <Button
                    variant="secondary"
                    size="md"
                    leftIcon={<Icon name="notes" size={15} />}
                    onClick={() => {
                      onSaveAnswerToNote(
                        question.id,
                        normalizeAiText(item.answerText, {
                          flattenSuperSubScripts: true,
                        }),
                      )
                      setSavedNotice(true)
                      setTimeout(() => setSavedNotice(false), 2000)
                    }}
                  >
                    {savedNotice ? 'Đã lưu vào Ghi chú' : 'Lưu vào Ghi chú'}
                  </Button>
                </div>
              </div>
            </div>
          ))}

          {loading ? (
            <div className="rounded-[var(--tora-radius-card)] border border-[var(--tora-border-subtle)] bg-[var(--tora-bg-surface-muted)] p-4 space-y-2.5 animate-pulse">
              <div className="h-4 w-2/3 rounded bg-[var(--tora-bg-surface-hover)]" />
              <div className="h-4 w-full rounded bg-[var(--tora-bg-surface-hover)]" />
              <div className="h-4 w-4/5 rounded bg-[var(--tora-bg-surface-hover)]" />
            </div>
          ) : null}

          {error ? (
            <div className="space-y-2">
              <ErrorBanner
                message={error}
                onRetry={
                  lastFailedPrompt
                    ? () => {
                        void submitQuestion(lastFailedPrompt)
                      }
                    : undefined
                }
              />
              <Button
                variant="secondary"
                size="md"
                fullWidth
                leftIcon={<Icon name={copiedPrompt ? 'check-circle' : 'copy'} size={16} />}
                onClick={() => {
                  void handleCopyPrompt()
                }}
              >
                {copiedPrompt ? 'Đã sao chép Prompt' : 'Copy Prompt hỏi Gemini'}
              </Button>
            </div>
          ) : null}
        </div>

        <footer className="px-5 pt-3 pb-4 tora-safe-bottom border-t border-[var(--tora-border-subtle)] bg-[var(--tora-bg-surface)] shrink-0">
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={inputPrompt}
              onChange={(e) => setInputPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  void submitQuestion(inputPrompt)
                }
              }}
              placeholder="Nhập câu hỏi thêm cho AI..."
              aria-label="Nhập câu hỏi thêm cho AI"
              className="flex-1 min-h-[44px] px-3.5 rounded-[var(--tora-radius-control)] border border-[var(--tora-border-strong)] bg-[var(--tora-bg-surface)] text-[14px] text-[var(--tora-text-primary)] placeholder:text-[var(--tora-text-muted)] tora-focus"
            />
            <Button
              variant="primary"
              size="md"
              disabled={loading || !inputPrompt.trim()}
              onClick={() => {
                void submitQuestion(inputPrompt)
              }}
            >
              Gửi
            </Button>
          </div>
        </footer>
      </aside>
    </div>,
    document.body,
  )
}
