import type { QuestionImage } from '../types/index.ts'
import {
  normalizeAiText,
  parseMarkdownBlocks,
  tokenizeInlineMarkdown,
  type InlineToken,
} from './aiFormat.ts'
import { clampImageWidthPercent } from './imageUtils.ts'

export interface ExportNoteEntry {
  lessonTitle: string
  subjectName: string
  questionPrompt: string
  correctAnswerText: string
  shortExplanation: string
  noteContent: string
  noteImages?: readonly QuestionImage[]
  updatedAt: number
}

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

function inlineTokensToHtml(tokens: readonly InlineToken[]): string {
  return tokens
    .map((token) => {
      switch (token.type) {
        case 'text':
          return escapeHtml(token.value)
        case 'break':
          return '<br/>'
        case 'code':
          return `<code>${escapeHtml(token.value)}</code>`
        case 'bold':
          return `<strong>${inlineTokensToHtml(token.children)}</strong>`
        case 'italic':
          return `<em>${inlineTokensToHtml(token.children)}</em>`
        case 'sup':
          return `<sup>${escapeHtml(token.value)}</sup>`
        case 'sub':
          return `<sub>${escapeHtml(token.value)}</sub>`
      }
    })
    .join('')
}

function markdownToWordHtml(rawText: string): string {
  const blocks = parseMarkdownBlocks(rawText)
  if (blocks.length === 0) return ''

  return blocks
    .map((block) => {
      switch (block.type) {
        case 'heading': {
          const tag = block.level <= 2 ? 'h3' : 'h4'
          return `<${tag} class="md-heading">${inlineTokensToHtml(tokenizeInlineMarkdown(block.text))}</${tag}>`
        }
        case 'divider':
          return '<hr/>'
        case 'code':
          return `<pre class="md-code">${escapeHtml(block.content)}</pre>`
        case 'blockquote':
          return `<blockquote class="md-quote">${block.lines
            .map((l) => `<p>${inlineTokensToHtml(tokenizeInlineMarkdown(l))}</p>`)
            .join('')}</blockquote>`
        case 'list': {
          const tag = block.ordered ? 'ol' : 'ul'
          const items = block.items
            .map((item) => `<li>${inlineTokensToHtml(tokenizeInlineMarkdown(item))}</li>`)
            .join('')
          return `<${tag} class="md-list">${items}</${tag}>`
        }
        case 'table': {
          const head = block.headers
            .map((h) => `<th>${inlineTokensToHtml(tokenizeInlineMarkdown(h))}</th>`)
            .join('')
          const body = block.rows
            .map(
              (row) =>
                `<tr>${row
                  .map((c) => `<td>${inlineTokensToHtml(tokenizeInlineMarkdown(c))}</td>`)
                  .join('')}</tr>`,
            )
            .join('')
          return `<table class="md-table"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`
        }
        case 'paragraph':
          return `<p class="md-p">${block.lines
            .map((l) => inlineTokensToHtml(tokenizeInlineMarkdown(l)))
            .join('<br/>')}</p>`
      }
    })
    .join('\n')
}

function formatDateVi(timestamp: number): string {
  try {
    return new Intl.DateTimeFormat('vi-VN', {
      dateStyle: 'short',
      timeStyle: 'short',
    }).format(new Date(timestamp))
  } catch {
    return ''
  }
}

export function buildNotesMarkdown(
  entries: readonly ExportNoteEntry[],
  documentTitle = 'Ghi chú ôn tập TORA',
): string {
  const lines: string[] = [`# ${documentTitle}`, '']

  if (entries.length === 0) {
    lines.push('_Chưa có ghi chú nào._')
    return lines.join('\n')
  }

  entries.forEach((entry, index) => {
    lines.push(`## ${index + 1}. ${entry.lessonTitle}`)
    lines.push(`- **Môn học:** ${entry.subjectName}`)
    lines.push(`- **Câu hỏi:** ${entry.questionPrompt}`)
    lines.push(`- **Đáp án đúng:** ${entry.correctAnswerText}`)
    if (entry.shortExplanation.trim()) {
      lines.push(
        `- **Giải thích ngắn:** ${normalizeAiText(entry.shortExplanation.trim(), { flattenSuperSubScripts: true })}`,
      )
    }
    if (entry.noteContent.trim()) {
      lines.push(
        `- **Ghi chú cá nhân:**\n${normalizeAiText(entry.noteContent.trim(), { flattenSuperSubScripts: true })}`,
      )
    }
    if (entry.noteImages && entry.noteImages.length > 0) {
      lines.push('- **Hình ảnh đính kèm:**')
      entry.noteImages.forEach((img, imgIdx) => {
        const alt = img.caption?.trim() || `Ảnh ghi chú ${imgIdx + 1}`
        lines.push(`  ![${alt}](${img.dataUrl})`)
      })
    }
    lines.push('')
  })

  return lines.join('\n')
}

export function buildNotesWordHtml(
  entries: readonly ExportNoteEntry[],
  documentTitle = 'Ghi chú ôn tập TORA',
): string {
  const blocks = entries
    .map((entry, index) => {
      const updatedText = formatDateVi(entry.updatedAt)
      const explanationClean = normalizeAiText(entry.shortExplanation.trim(), {
        flattenSuperSubScripts: true,
      })
      const imagesHtml =
        entry.noteImages && entry.noteImages.length > 0
          ? `<div class="note-images">${entry.noteImages
              .map((img, imgIdx) => {
                const widthPercent = clampImageWidthPercent(img.widthPercent)
                const alt = escapeHtml(
                  img.caption?.trim() || `Ảnh ghi chú ${imgIdx + 1}`,
                )
                return `<div class="note-image-item"><img src="${escapeHtml(img.dataUrl)}" alt="${alt}" style="width:${widthPercent}%;max-width:100%;height:auto;" />${
                  img.caption?.trim()
                    ? `<div class="note-image-caption">${escapeHtml(img.caption.trim())}</div>`
                    : ''
                }</div>`
              })
              .join('')}</div>`
          : ''
      return `
      <div class="note-card">
        <div class="lesson-meta">${index + 1}. ${escapeHtml(entry.lessonTitle)} · ${escapeHtml(entry.subjectName)}${updatedText ? ` · ${escapeHtml(updatedText)}` : ''}</div>
        <p class="field"><strong>Câu hỏi:</strong> ${escapeHtml(entry.questionPrompt)}</p>
        <p class="field correct"><strong>Đáp án đúng:</strong> ${escapeHtml(entry.correctAnswerText)}</p>
        ${
          explanationClean
            ? `<p class="field"><strong>Giải thích ngắn:</strong> ${escapeHtml(explanationClean)}</p>`
            : ''
        }
        <div class="note-box">
          <strong>Ghi chú cá nhân:</strong>
          ${entry.noteContent.trim() ? markdownToWordHtml(entry.noteContent.trim()) : ''}
          ${imagesHtml}
        </div>
      </div>`
    })
    .join('\n')

  return `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:w="urn:schemas-microsoft-com:office:word"
      xmlns="http://www.w3.org/TR/REC-html40"
      lang="vi">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(documentTitle)}</title>
  <style>
    body { font-family: "Times New Roman", Arial, sans-serif; color: #1F1A14; line-height: 1.5; margin: 24px; }
    h1 { color: #B45309; font-size: 20pt; margin-bottom: 12pt; }
    .note-card { border: 1px solid #D9CFC2; padding: 12pt; margin-bottom: 14pt; background: #FAF8F5; }
    .lesson-meta { font-size: 10pt; font-weight: bold; color: #6B635B; margin-bottom: 6pt; }
    .field { margin: 4pt 0; font-size: 11pt; }
    .correct { color: #16794B; }
    .note-box { margin-top: 8pt; padding: 8pt; background: #FFFFFF; border-left: 3pt solid #D97706; font-size: 11pt; }
    .md-heading { margin: 8pt 0 4pt; font-size: 11.5pt; color: #1F1A14; }
    .md-p { margin: 4pt 0; }
    .md-list { margin: 4pt 0 4pt 16pt; padding-left: 8pt; }
    .md-quote { margin: 6pt 0; padding: 4pt 8pt; border-left: 2pt solid #D97706; background: #FAF8F5; }
    .md-table { width: 100%; border-collapse: collapse; margin: 6pt 0; font-size: 10.5pt; }
    .md-table th, .md-table td { border: 1px solid #C8BEB0; padding: 4pt 6pt; text-align: left; vertical-align: top; }
    .md-table th { background: #F3EFEA; font-weight: bold; }
    .md-code { background: #F3EFEA; padding: 6pt; font-family: Consolas, monospace; font-size: 10pt; }
    .note-images { margin-top: 8pt; }
    .note-image-item { margin-top: 6pt; }
    .note-image-caption { font-size: 9.5pt; color: #6B635B; font-style: italic; margin-top: 2pt; }
  </style>
</head>
<body>
  <h1>${escapeHtml(documentTitle)}</h1>
  ${blocks || '<p>Chưa có ghi chú nào.</p>'}
</body>
</html>`
}

export function triggerTextFileDownload(
  content: string,
  filename: string,
  mimeType: string,
): void {
  if (typeof document === 'undefined') return
  const blob = new Blob(['\uFEFF', content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  document.body.removeChild(anchor)
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
