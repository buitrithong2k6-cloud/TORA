export interface ExportNoteEntry {
  lessonTitle: string
  subjectName: string
  questionPrompt: string
  correctAnswerText: string
  shortExplanation: string
  noteContent: string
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
      lines.push(`- **Giải thích ngắn:** ${entry.shortExplanation.trim()}`)
    }
    lines.push(`- **Ghi chú cá nhân:** ${entry.noteContent.trim()}`)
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
      return `
      <div class="note-card">
        <div class="lesson-meta">${index + 1}. ${escapeHtml(entry.lessonTitle)} · ${escapeHtml(entry.subjectName)}${updatedText ? ` · ${escapeHtml(updatedText)}` : ''}</div>
        <p class="field"><strong>Câu hỏi:</strong> ${escapeHtml(entry.questionPrompt)}</p>
        <p class="field correct"><strong>Đáp án đúng:</strong> ${escapeHtml(entry.correctAnswerText)}</p>
        ${
          entry.shortExplanation.trim()
            ? `<p class="field"><strong>Giải thích ngắn:</strong> ${escapeHtml(entry.shortExplanation.trim())}</p>`
            : ''
        }
        <div class="note-box">
          <strong>Ghi chú cá nhân:</strong><br/>
          ${escapeHtml(entry.noteContent.trim()).replaceAll('\n', '<br/>')}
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
