import { describe, expect, it } from 'vitest'
import {
  decodeHtmlEntities,
  normalizeAiText,
  parseMarkdownBlocks,
  tokenizeInlineMarkdown,
} from '../lib/aiFormat.ts'

describe('aiFormat — chuẩn hóa LaTeX/HTML entities & parser Markdown', () => {
  it('converts common LaTeX arrows, comparisons and medical symbols to clean Unicode', () => {
    const sample =
      'Nút SA $\\rightarrow$ Nút AV ($\\ge 60$ và $\\le 100$ lần/phút, $\\neq 0$, $\\approx 70 \\pm 5 \\times 2$, $\\alpha$/$\\beta$-blocker, $\\Delta P$)'
    const clean = normalizeAiText(sample)
    expect(clean).toBe(
      'Nút SA → Nút AV (≥ 60 và ≤ 100 lần/phút, ≠ 0, ≈ 70 ± 5 × 2, α/β-blocker, Δ P)',
    )
  })

  it('decodes HTML entities like &gt;, &lt;, &ge;, &le;, &rarr;, &amp; safely without double-unescaping', () => {
    expect(decodeHtmlEntities('pH &lt; 7.35 &amp; PaCO2 &gt; 45 &rarr; Toan hô hấp (&ge; 24, &le; 30)')).toBe(
      'pH < 7.35 & PaCO2 > 45 → Toan hô hấp (≥ 24, ≤ 30)',
    )
    expect(decodeHtmlEntities('&amp;gt;')).toBe('&gt;')
  })

  it('handles fractions, text wrappers, degrees and ion super/subscripts cleanly', () => {
    const raw =
      '\\text{Nồng độ } Ca^{2+} \\text{ và } H_2O \\text{ với } \\frac{1}{2} \\text{ ở } 37^{\\circ}C'
    const normalized = normalizeAiText(raw, { flattenSuperSubScripts: true })
    expect(normalized).toBe('Nồng độ Ca²⁺ và H₂O với (1)/(2) ở 37°C')
  })

  it('preserves regular currency dollar amounts outside LaTeX math', () => {
    const currency = 'Chi phí xét nghiệm từ $100 đến $200 cho mỗi lần.'
    expect(normalizeAiText(currency)).toBe(currency)
  })

  it('parses the screenshot markdown table and blockquote cleanly without leaving $\\rightarrow$', () => {
    const screenshotSample = `| Vị trí | Tần số nội tại | Vai trò |
| :--- | :--- | :--- |
| **Nút SA** | **60 – 100** lần/phút | **Nhanh nhất $\\rightarrow$ Chủ nhịp sinh lý** |
| **Nút AV** | **40 – 60** lần/phút | Dự phòng tầng 1 |

> **Tóm tắt khi đi thi:** Thấy hỏi *chủ nhịp bình thường* $\\rightarrow$ Chọn ngay **Nút xoang (SA)** vì tần số cao nhất (60–100).`

    const blocks = parseMarkdownBlocks(screenshotSample)
    expect(blocks).toHaveLength(2)

    const table = blocks[0]
    expect(table?.type).toBe('table')
    if (table?.type === 'table') {
      expect(table.headers).toEqual(['Vị trí', 'Tần số nội tại', 'Vai trò'])
      expect(table.rows[0]?.[2]).toBe('**Nhanh nhất → Chủ nhịp sinh lý**')
      expect(table.rows[0]?.[2]).not.toContain('\\rightarrow')
      expect(table.rows[0]?.[2]).not.toContain('$')
    }

    const quote = blocks[1]
    expect(quote?.type).toBe('blockquote')
    if (quote?.type === 'blockquote') {
      expect(quote.lines[0]).toContain('→ Chọn ngay')
      expect(quote.lines[0]).not.toContain('$')
    }
  })

  it('tokenizes inline bold, italic, code, <br/>, sup and sub cleanly', () => {
    const tokens = tokenizeInlineMarkdown(
      '**Nút SA** *chủ nhịp* `ECG` Ca^{2+}<br/>H_2O',
    )
    expect(tokens.some((t) => t.type === 'bold')).toBe(true)
    expect(tokens.some((t) => t.type === 'italic')).toBe(true)
    expect(tokens.some((t) => t.type === 'code' && t.value === 'ECG')).toBe(true)
    expect(tokens.some((t) => t.type === 'sup' && t.value === '2+')).toBe(true)
    expect(tokens.some((t) => t.type === 'sub' && t.value === '2')).toBe(true)
    expect(tokens.some((t) => t.type === 'break')).toBe(true)
  })
})
