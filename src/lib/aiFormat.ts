export interface MarkdownTableBlock {
  type: 'table'
  headers: string[]
  alignments: Array<'left' | 'center' | 'right'>
  rows: string[][]
}

export interface MarkdownHeadingBlock {
  type: 'heading'
  level: 1 | 2 | 3 | 4
  text: string
}

export interface MarkdownListBlock {
  type: 'list'
  ordered: boolean
  items: string[]
}

export interface MarkdownQuoteBlock {
  type: 'blockquote'
  lines: string[]
}

export interface MarkdownCodeBlock {
  type: 'code'
  language: string
  content: string
}

export interface MarkdownParagraphBlock {
  type: 'paragraph'
  lines: string[]
}

export interface MarkdownDividerBlock {
  type: 'divider'
}

export type MarkdownBlock =
  | MarkdownTableBlock
  | MarkdownHeadingBlock
  | MarkdownListBlock
  | MarkdownQuoteBlock
  | MarkdownCodeBlock
  | MarkdownParagraphBlock
  | MarkdownDividerBlock

export type InlineToken =
  | { type: 'text'; value: string }
  | { type: 'bold'; children: InlineToken[] }
  | { type: 'italic'; children: InlineToken[] }
  | { type: 'code'; value: string }
  | { type: 'sup'; value: string }
  | { type: 'sub'; value: string }
  | { type: 'break' }

const HTML_ENTITY_MAP: Record<string, string> = {
  gt: '>',
  lt: '<',
  ge: '≥',
  geq: '≥',
  le: '≤',
  leq: '≤',
  ne: '≠',
  neq: '≠',
  rarr: '→',
  larr: '←',
  harr: '↔',
  uarr: '↑',
  darr: '↓',
  plusmn: '±',
  times: '×',
  divide: '÷',
  middot: '·',
  approx: '≈',
  deg: '°',
  alpha: 'α',
  beta: 'β',
  gamma: 'γ',
  delta: 'Δ',
  mu: 'μ',
  nbsp: ' ',
  amp: '&',
}

// Sắp xếp theo thứ tự ưu tiên từ khóa dài trước từ khóa ngắn để tránh match nhầm tiền tố
const LATEX_SYMBOL_RULES: ReadonlyArray<readonly [RegExp, string]> = [
  [/\\+Longleftrightarrow\b/g, '⟺'],
  [/\\+Longleftarrow\b/g, '⟸'],
  [/\\+Longrightarrow\b/g, '⟹'],
  [/\\+longleftrightarrow\b/g, '↔'],
  [/\\+longleftarrow\b/g, '←'],
  [/\\+longrightarrow\b/g, '→'],
  [/\\+leftrightarrow\b/g, '↔'],
  [/\\+Leftrightarrow\b/g, '⇔'],
  [/\\+rightarrow\b/g, '→'],
  [/\\+Rightarrow\b/g, '⇒'],
  [/\\+leftarrow\b/g, '←'],
  [/\\+Leftarrow\b/g, '⇐'],
  [/\\+uparrow\b/g, '↑'],
  [/\\+downarrow\b/g, '↓'],
  [/\\+updownarrow\b/g, '↕'],
  [/\\+nearrow\b/g, '↗'],
  [/\\+searrow\b/g, '↘'],
  [/\\+mapsto\b/g, '↦'],
  [/\\+to\b/g, '→'],
  [/\\+geqslant\b/g, '≥'],
  [/\\+leqslant\b/g, '≤'],
  [/\\+geq\b/g, '≥'],
  [/\\+ge\b/g, '≥'],
  [/\\+leq\b/g, '≤'],
  [/\\+le\b/g, '≤'],
  [/\\+neq\b/g, '≠'],
  [/\\+ne\b/g, '≠'],
  [/\\+gt\b/g, '>'],
  [/\\+lt\b/g, '<'],
  [/\\+gg\b/g, '≫'],
  [/\\+ll\b/g, '≪'],
  [/\\+approx\b/g, '≈'],
  [/\\+simeq\b/g, '≃'],
  [/\\+equiv\b/g, '≡'],
  [/\\+propto\b/g, '∝'],
  [/\\+sim\b/g, '~'],
  [/\\+pm\b/g, '±'],
  [/\\+mp\b/g, '∓'],
  [/\\+times\b/g, '×'],
  [/\\+cdot\b/g, '·'],
  [/\\+div\b/g, '÷'],
  [/\\+infty\b/g, '∞'],
  [/\\+degree\b/g, '°'],
  [/\\+circ\b/g, '°'],
  [/\\+Delta\b/g, 'Δ'],
  [/\\+Sigma\b/g, 'Σ'],
  [/\\+Omega\b/g, 'Ω'],
  [/\\+varepsilon\b/g, 'ε'],
  [/\\+epsilon\b/g, 'ε'],
  [/\\+lambda\b/g, 'λ'],
  [/\\+alpha\b/g, 'α'],
  [/\\+gamma\b/g, 'γ'],
  [/\\+delta\b/g, 'δ'],
  [/\\+theta\b/g, 'θ'],
  [/\\+kappa\b/g, 'κ'],
  [/\\+sigma\b/g, 'σ'],
  [/\\+omega\b/g, 'ω'],
  [/\\+beta\b/g, 'β'],
  [/\\+zeta\b/g, 'ζ'],
  [/\\+eta\b/g, 'η'],
  [/\\+mu\b/g, 'μ'],
  [/\\+nu\b/g, 'ν'],
  [/\\+pi\b/g, 'π'],
  [/\\+rho\b/g, 'ρ'],
  [/\\+tau\b/g, 'τ'],
  [/\\+phi\b/g, 'φ'],
  [/\\+chi\b/g, 'χ'],
  [/\\+psi\b/g, 'ψ'],
  [/\\+in\b/g, '∈'],
  [/\\+notin\b/g, '∉'],
  [/\\+subset\b/g, '⊂'],
  [/\\+subseteq\b/g, '⊆'],
  [/\\+cup\b/g, '∪'],
  [/\\+cap\b/g, '∩'],
  [/\\+forall\b/g, '∀'],
  [/\\+exists\b/g, '∃'],
  [/\\+therefore\b/g, '∴'],
  [/\\+because\b/g, '∵'],
  [/\\+left\(/g, '('],
  [/\\+right\)/g, ')'],
  [/\\+left\[/g, '['],
  [/\\+right\]/g, ']'],
  [/\\+left\./g, ''],
  [/\\+right\./g, ''],
  [/\\+quad\b/g, ' '],
  [/\\+qquad\b/g, '  '],
  [/\\+[,;:! ]/g, ' '],
  [/\\%/g, '%'],
  [/\\&/g, '&'],
  [/\\_/g, '_'],
  [/\\#/g, '#'],
]

const SUPERSCRIPT_MAP: Record<string, string> = {
  '0': '⁰',
  '1': '¹',
  '2': '²',
  '3': '³',
  '4': '⁴',
  '5': '⁵',
  '6': '⁶',
  '7': '⁷',
  '8': '⁸',
  '9': '⁹',
  '+': '⁺',
  '-': '⁻',
  '=': '⁼',
  '(': '⁽',
  ')': '⁾',
  n: 'ⁿ',
  i: 'ⁱ',
}

const SUBSCRIPT_MAP: Record<string, string> = {
  '0': '₀',
  '1': '₁',
  '2': '₂',
  '3': '₃',
  '4': '₄',
  '5': '₅',
  '6': '₆',
  '7': '₇',
  '8': '₈',
  '9': '₉',
  '+': '₊',
  '-': '₋',
  '=': '₌',
  '(': '₍',
  ')': '₎',
}

function toMappedScript(value: string, map: Record<string, string>): string | null {
  let out = ''
  for (const ch of value) {
    const mapped = map[ch]
    if (!mapped) return null
    out += mapped
  }
  return out
}

export function decodeHtmlEntities(text: string): string {
  return text.replace(
    /&(gt|lt|ge|geq|le|leq|ne|neq|rarr|larr|harr|uarr|darr|plusmn|times|divide|middot|approx|deg|alpha|beta|gamma|delta|mu|nbsp|amp);/gi,
    (full, name: string) => HTML_ENTITY_MAP[name.toLowerCase()] ?? full,
  )
}

function replaceLatexConstructs(text: string): string {
  let out = text

  // \xrightarrow[below]{above} hoặc \xrightarrow{above}
  out = out.replace(/\\+xrightarrow(?:\[[^\]]*\])?\{([^{}]*)\}/g, '→ ($1)')
  out = out.replace(/\\+xleftarrow(?:\[[^\]]*\])?\{([^{}]*)\}/g, '← ($1)')

  // \frac{a}{b}, \dfrac{a}{b}, \tfrac{a}{b}
  for (let pass = 0; pass < 2; pass += 1) {
    out = out.replace(
      /\\+(?:d|t)?frac\{([^{}]+)\}\{([^{}]+)\}/g,
      '($1)/($2)',
    )
  }

  // \sqrt{x}
  out = out.replace(/\\+sqrt\{([^{}]+)\}/g, '√($1)')

  // \textbf{...}, \mathbf{...}, \boldsymbol{...}
  out = out.replace(/\\+(?:textbf|mathbf|boldsymbol)\{([^{}]+)\}/g, '**$1**')
  // \textit{...}, \emph{...}
  out = out.replace(/\\+(?:textit|emph)\{([^{}]+)\}/g, '*$1*')
  // \text{...}, \mathrm{...}, \operatorname{...}, \mathsf{...}
  for (let pass = 0; pass < 2; pass += 1) {
    out = out.replace(
      /\\+(?:text|mathrm|operatorname|mathsf|mathit)\{([^{}]*)\}/g,
      '$1',
    )
  }

  // ^{\circ} hoặc ^\circ -> °
  out = out.replace(/\^\{\\?circ\}|\^\\circ\b/g, '°')

  for (const [pattern, replacement] of LATEX_SYMBOL_RULES) {
    out = out.replace(pattern, replacement)
  }

  return out.replace(/([^ \t\n]) {2,}/g, '$1 ')
}

function looksLikeMathSegment(content: string): boolean {
  const trimmed = content.trim()
  if (!trimmed) return false
  if (content.startsWith(' ') || content.endsWith(' ')) return false
  // Tránh nhận nhầm số tiền ($100 ... $200) là LaTeX
  if (/^\d+(?:[.,]\d+)?(?:\s|$)/.test(trimmed) && !/[=<>≤≥→←↔±×÷≈≠^_°]/.test(trimmed)) {
    return false
  }
  return true
}

/**
 * Chuẩn hóa chuỗi phản hồi AI: chuyển LaTeX/HTML entities sang Unicode sạch,
 * bỏ dấu bọc $...$, $$...$$, \(...\), \[...\], giữ nguyên cấu trúc Markdown.
 */
export function normalizeAiText(
  rawText: string,
  options?: { flattenSuperSubScripts?: boolean },
): string {
  if (!rawText) return ''

  let out = rawText.replaceAll('\r\n', '\n')
  out = decodeHtmlEntities(out)

  // Chuyển \[...\] và \(...\) trước
  out = out.replace(/\\+\[([\s\S]*?)\\+\]/g, (_full, inner: string) =>
    replaceLatexConstructs(inner).trim(),
  )
  out = out.replace(/\\+\(([^\n]*?)\\+\)/g, (_full, inner: string) =>
    replaceLatexConstructs(inner).trim(),
  )

  // Chuyển khối $$...$$
  out = out.replace(/\$\$([\s\S]*?)\$\$/g, (_full, inner: string) =>
    replaceLatexConstructs(inner).trim(),
  )

  // Chuyển inline $...$ trên cùng một dòng
  out = out.replace(/\$([^\n$]{1,120})\$/g, (full, inner: string) => {
    const converted = replaceLatexConstructs(inner)
    if (!looksLikeMathSegment(converted)) {
      return full
    }
    return converted.trim()
  })

  // Thay thế nốt các lệnh LaTeX bị viết trần ngoài cặp $...$
  out = replaceLatexConstructs(out)

  // Chuẩn hóa chỉ số trên/dưới nếu cần dạng plain text (VD: lưu vào Ghi chú)
  if (options?.flattenSuperSubScripts) {
    out = out.replace(/\^\{([^{}]+)\}/g, (_full, val: string) => {
      return toMappedScript(val, SUPERSCRIPT_MAP) ?? val
    })
    out = out.replace(/\^([0-9+\-ni])/g, (_full, ch: string) => {
      return SUPERSCRIPT_MAP[ch] ?? ch
    })
    out = out.replace(/_\{([^{}]+)\}/g, (_full, val: string) => {
      return toMappedScript(val, SUBSCRIPT_MAP) ?? val
    })
    out = out.replace(/(?<=[A-Za-z0-9)])_([0-9])/g, (_full, ch: string) => {
      return SUBSCRIPT_MAP[ch] ?? ch
    })
  }

  return out
}

function splitTableRow(line: string): string[] {
  const trimmed = line.trim()
  const withoutEdges = trimmed.replace(/^\|/, '').replace(/\|$/, '')
  const cells: string[] = []
  let current = ''
  for (let i = 0; i < withoutEdges.length; i += 1) {
    const ch = withoutEdges[i]!
    if (ch === '\\' && withoutEdges[i + 1] === '|') {
      current += '|'
      i += 1
    } else if (ch === '|') {
      cells.push(current.trim())
      current = ''
    } else {
      current += ch
    }
  }
  cells.push(current.trim())
  return cells
}

function isTableSeparatorLine(line: string): boolean {
  const trimmed = line.trim()
  if (!trimmed.includes('|') || !trimmed.includes('-')) return false
  const cells = splitTableRow(trimmed)
  return (
    cells.length > 0 &&
    cells.every((cell) => /^:?-{2,}:?$/.test(cell.replace(/\s+/g, '')))
  )
}

function parseTableAlignments(line: string): Array<'left' | 'center' | 'right'> {
  return splitTableRow(line).map((cell) => {
    const clean = cell.replace(/\s+/g, '')
    if (clean.startsWith(':') && clean.endsWith(':')) return 'center'
    if (clean.endsWith(':')) return 'right'
    return 'left'
  })
}

export function parseMarkdownBlocks(rawText: string): MarkdownBlock[] {
  const normalized = normalizeAiText(rawText)
  const lines = normalized.split('\n')
  const blocks: MarkdownBlock[] = []

  let i = 0
  while (i < lines.length) {
    const line = lines[i] ?? ''
    const trimmed = line.trim()

    if (!trimmed) {
      i += 1
      continue
    }

    // Fenced code block
    const fenceMatch = /^```([^\s`]*)\s*$/.exec(trimmed)
    if (fenceMatch) {
      const lang = fenceMatch[1] ?? ''
      const codeLines: string[] = []
      i += 1
      while (i < lines.length && !(lines[i] ?? '').trim().startsWith('```')) {
        codeLines.push(lines[i] ?? '')
        i += 1
      }
      if (i < lines.length) i += 1
      blocks.push({
        type: 'code',
        language: lang,
        content: codeLines.join('\n'),
      })
      continue
    }

    // Horizontal divider
    if (/^(?:-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push({ type: 'divider' })
      i += 1
      continue
    }

    // Markdown table: header + separator + rows
    if (
      trimmed.includes('|') &&
      i + 1 < lines.length &&
      isTableSeparatorLine(lines[i + 1] ?? '')
    ) {
      const headers = splitTableRow(trimmed)
      const alignments = parseTableAlignments(lines[i + 1] ?? '')
      const rows: string[][] = []
      i += 2
      while (i < lines.length) {
        const rowLine = (lines[i] ?? '').trim()
        if (!rowLine || !rowLine.includes('|')) break
        const rowCells = splitTableRow(rowLine)
        // Bảo đảm đủ số cột theo header
        while (rowCells.length < headers.length) rowCells.push('')
        rows.push(rowCells.slice(0, headers.length))
        i += 1
      }
      blocks.push({
        type: 'table',
        headers,
        alignments,
        rows,
      })
      continue
    }

    // Heading (# .. ####)
    const headingMatch = /^(#{1,4})\s+(.+)$/.exec(trimmed)
    if (headingMatch && headingMatch[1] && headingMatch[2]) {
      blocks.push({
        type: 'heading',
        level: headingMatch[1].length as 1 | 2 | 3 | 4,
        text: headingMatch[2].trim(),
      })
      i += 1
      continue
    }

    // Blockquote (> ...)
    if (/^>\s?/.test(trimmed)) {
      const quoteLines: string[] = []
      while (i < lines.length) {
        const qTrimmed = (lines[i] ?? '').trim()
        if (!/^>\s?/.test(qTrimmed)) break
        quoteLines.push(qTrimmed.replace(/^>\s?/, ''))
        i += 1
      }
      blocks.push({
        type: 'blockquote',
        lines: quoteLines,
      })
      continue
    }

    // Unordered list (- , * , • )
    if (/^(?:[-*•])\s+/.test(trimmed)) {
      const items: string[] = []
      while (i < lines.length) {
        const lTrimmed = (lines[i] ?? '').trim()
        const itemMatch = /^(?:[-*•])\s+(.+)$/.exec(lTrimmed)
        if (!itemMatch || !itemMatch[1]) break
        items.push(itemMatch[1])
        i += 1
      }
      blocks.push({
        type: 'list',
        ordered: false,
        items,
      })
      continue
    }

    // Ordered list (1. ...)
    if (/^\d+[.)]\s+/.test(trimmed)) {
      const items: string[] = []
      while (i < lines.length) {
        const lTrimmed = (lines[i] ?? '').trim()
        const itemMatch = /^\d+[.)]\s+(.+)$/.exec(lTrimmed)
        if (!itemMatch || !itemMatch[1]) break
        items.push(itemMatch[1])
        i += 1
      }
      blocks.push({
        type: 'list',
        ordered: true,
        items,
      })
      continue
    }

    // Paragraph (gom đến khi gặp dòng trống hoặc block khác)
    const paraLines: string[] = [line]
    i += 1
    while (i < lines.length) {
      const next = lines[i] ?? ''
      const nextTrimmed = next.trim()
      if (!nextTrimmed) break
      if (
        nextTrimmed.startsWith('```') ||
        /^(?:-{3,}|\*{3,}|_{3,})$/.test(nextTrimmed) ||
        /^(#{1,4})\s+/.test(nextTrimmed) ||
        /^>\s?/.test(nextTrimmed) ||
        /^(?:[-*•])\s+/.test(nextTrimmed) ||
        /^\d+[.)]\s+/.test(nextTrimmed) ||
        (nextTrimmed.includes('|') &&
          i + 1 < lines.length &&
          isTableSeparatorLine(lines[i + 1] ?? ''))
      ) {
        break
      }
      paraLines.push(next)
      i += 1
    }
    blocks.push({
      type: 'paragraph',
      lines: paraLines,
    })
  }

  return blocks
}

export function tokenizeInlineMarkdown(text: string): InlineToken[] {
  const tokens: InlineToken[] = []
  let i = 0

  const pushText = (chunk: string) => {
    if (!chunk) return
    const last = tokens[tokens.length - 1]
    if (last && last.type === 'text') {
      last.value += chunk
    } else {
      tokens.push({ type: 'text', value: chunk })
    }
  }

  while (i < text.length) {
    const rest = text.slice(i)

    // <br> / <br/> thường gặp trong bảng Markdown từ AI
    const brMatch = /^<br\s*\/?>/i.exec(rest)
    if (brMatch) {
      tokens.push({ type: 'break' })
      i += brMatch[0].length
      continue
    }

    // Inline code: `...`
    if (text[i] === '`') {
      const endIdx = text.indexOf('`', i + 1)
      if (endIdx > i + 1) {
        tokens.push({ type: 'code', value: text.slice(i + 1, endIdx) })
        i = endIdx + 1
        continue
      }
    }

    // Bold: **...** hoặc __...__
    if (rest.startsWith('**') || rest.startsWith('__')) {
      const marker = rest.slice(0, 2)
      const endIdx = text.indexOf(marker, i + 2)
      if (endIdx > i + 2) {
        const inner = text.slice(i + 2, endIdx)
        tokens.push({
          type: 'bold',
          children: tokenizeInlineMarkdown(inner),
        })
        i = endIdx + 2
        continue
      }
    }

    // Italic: *...* (không có khoảng trắng ngay sau dấu * mở)
    if (text[i] === '*' && text[i + 1] !== '*' && text[i + 1] !== ' ') {
      const endIdx = text.indexOf('*', i + 1)
      if (endIdx > i + 1 && text[endIdx - 1] !== ' ') {
        const inner = text.slice(i + 1, endIdx)
        tokens.push({
          type: 'italic',
          children: tokenizeInlineMarkdown(inner),
        })
        i = endIdx + 1
        continue
      }
    }

    // Superscript: ^{...} hoặc ^d / ^+ / ^-
    const supBraced = /^\^\{([^{}]+)\}/.exec(rest)
    if (supBraced && supBraced[1]) {
      tokens.push({ type: 'sup', value: supBraced[1] })
      i += supBraced[0].length
      continue
    }
    const supSingle = /^\^([0-9+-])/.exec(rest)
    if (supSingle && supSingle[1]) {
      tokens.push({ type: 'sup', value: supSingle[1] })
      i += supSingle[0].length
      continue
    }

    // Subscript: _{...} hoặc chữ/số đứng sau chữ cái: H_2 -> H₂
    const subBraced = /^_\{([^{}]+)\}/.exec(rest)
    if (subBraced && subBraced[1]) {
      tokens.push({ type: 'sub', value: subBraced[1] })
      i += subBraced[0].length
      continue
    }
    if (
      text[i] === '_' &&
      i > 0 &&
      /[A-Za-z0-9)]/.test(text[i - 1]!) &&
      text[i + 1] &&
      /[0-9]/.test(text[i + 1]!)
    ) {
      tokens.push({ type: 'sub', value: text[i + 1]! })
      i += 2
      continue
    }

    pushText(text[i]!)
    i += 1
  }

  return tokens
}
