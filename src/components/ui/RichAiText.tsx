import type { ReactNode } from 'react'
import {
  parseMarkdownBlocks,
  tokenizeInlineMarkdown,
  type InlineToken,
} from '../../lib/aiFormat.ts'

export interface RichAiTextProps {
  text: string
  className?: string
}

function renderInlineTokens(
  tokens: readonly InlineToken[],
  keyPrefix: string,
): ReactNode[] {
  return tokens.map((token, idx) => {
    const key = `${keyPrefix}-${idx}`
    switch (token.type) {
      case 'text':
        return token.value
      case 'break':
        return <br key={key} />
      case 'code':
        return (
          <code
            key={key}
            className="px-1.5 py-0.5 rounded-[6px] bg-[var(--tora-bg-surface)] border border-[var(--tora-border-subtle)] text-[13px] tora-mono text-[var(--tora-text-primary)]"
          >
            {token.value}
          </code>
        )
      case 'bold':
        return (
          <strong key={key} className="font-semibold text-[var(--tora-text-primary)]">
            {renderInlineTokens(token.children, key)}
          </strong>
        )
      case 'italic':
        return (
          <em key={key} className="italic">
            {renderInlineTokens(token.children, key)}
          </em>
        )
      case 'sup':
        return (
          <sup key={key} className="text-[0.75em] align-super">
            {token.value}
          </sup>
        )
      case 'sub':
        return (
          <sub key={key} className="text-[0.75em] align-sub">
            {token.value}
          </sub>
        )
    }
  })
}

export function RichAiText({ text, className = '' }: RichAiTextProps) {
  const blocks = parseMarkdownBlocks(text)

  return (
    <div
      data-tora-selectable="true"
      className={`space-y-3 text-[14px] sm:text-[15px] leading-[1.6] text-[var(--tora-text-primary)] select-text ${className}`}
    >
      {blocks.map((block, index) => {
        const key = `block-${index}`
        switch (block.type) {
          case 'heading': {
            const headingClasses: Record<1 | 2 | 3 | 4, string> = {
              1: 'text-[18px] leading-[26px] font-bold pt-1',
              2: 'text-[16px] leading-[24px] font-bold pt-1',
              3: 'text-[15px] leading-[22px] font-semibold pt-0.5',
              4: 'text-[14px] leading-[20px] font-semibold',
            }
            return (
              <p key={key} className={headingClasses[block.level]}>
                {renderInlineTokens(tokenizeInlineMarkdown(block.text), key)}
              </p>
            )
          }

          case 'divider':
            return (
              <hr
                key={key}
                className="border-t border-[var(--tora-border-subtle)] my-2"
              />
            )

          case 'code':
            return (
              <pre
                key={key}
                className="p-3 rounded-[var(--tora-radius-control)] border border-[var(--tora-border-subtle)] bg-[var(--tora-bg-surface)] text-[13px] leading-[1.5] tora-mono overflow-x-auto"
              >
                <code>{block.content}</code>
              </pre>
            )

          case 'blockquote':
            return (
              <blockquote
                key={key}
                className="rounded-r-[var(--tora-radius-control)] border-l-4 border-[var(--tora-accent-primary)] bg-[var(--tora-bg-surface)] px-3.5 py-2.5 space-y-1 text-[var(--tora-text-primary)]"
              >
                {block.lines.map((line, lineIdx) => (
                  <p key={`${key}-q-${lineIdx}`}>
                    {renderInlineTokens(
                      tokenizeInlineMarkdown(line),
                      `${key}-q-${lineIdx}`,
                    )}
                  </p>
                ))}
              </blockquote>
            )

          case 'list':
            return block.ordered ? (
              <ol
                key={key}
                className="list-decimal pl-5 space-y-1.5 text-[var(--tora-text-primary)]"
              >
                {block.items.map((item, itemIdx) => (
                  <li key={`${key}-ol-${itemIdx}`}>
                    {renderInlineTokens(
                      tokenizeInlineMarkdown(item),
                      `${key}-ol-${itemIdx}`,
                    )}
                  </li>
                ))}
              </ol>
            ) : (
              <ul
                key={key}
                className="list-disc pl-5 space-y-1.5 text-[var(--tora-text-primary)]"
              >
                {block.items.map((item, itemIdx) => (
                  <li key={`${key}-ul-${itemIdx}`}>
                    {renderInlineTokens(
                      tokenizeInlineMarkdown(item),
                      `${key}-ul-${itemIdx}`,
                    )}
                  </li>
                ))}
              </ul>
            )

          case 'table':
            return (
              <div
                key={key}
                className="w-full overflow-x-auto rounded-[var(--tora-radius-control)] border border-[var(--tora-border-subtle)] bg-[var(--tora-bg-surface)]"
              >
                <table className="w-full border-collapse text-left text-[13px] sm:text-[14px] leading-[1.45]">
                  <thead>
                    <tr className="border-b border-[var(--tora-border-strong)] bg-[var(--tora-bg-surface-muted)]">
                      {block.headers.map((header, hIdx) => {
                        const align = block.alignments[hIdx] ?? 'left'
                        const alignClass =
                          align === 'center'
                            ? 'text-center'
                            : align === 'right'
                              ? 'text-right'
                              : 'text-left'
                        return (
                          <th
                            key={`${key}-th-${hIdx}`}
                            className={`px-3 py-2 font-semibold text-[var(--tora-text-primary)] align-top ${alignClass}`}
                          >
                            {renderInlineTokens(
                              tokenizeInlineMarkdown(header),
                              `${key}-th-${hIdx}`,
                            )}
                          </th>
                        )
                      })}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--tora-border-subtle)]">
                    {block.rows.map((row, rIdx) => (
                      <tr key={`${key}-tr-${rIdx}`}>
                        {row.map((cell, cIdx) => {
                          const align = block.alignments[cIdx] ?? 'left'
                          const alignClass =
                            align === 'center'
                              ? 'text-center'
                              : align === 'right'
                                ? 'text-right'
                                : 'text-left'
                          return (
                            <td
                              key={`${key}-td-${rIdx}-${cIdx}`}
                              className={`px-3 py-2 text-[var(--tora-text-primary)] align-top ${alignClass}`}
                            >
                              {renderInlineTokens(
                                tokenizeInlineMarkdown(cell),
                                `${key}-td-${rIdx}-${cIdx}`,
                              )}
                            </td>
                          )
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )

          case 'paragraph':
            return (
              <p key={key} className="whitespace-pre-wrap">
                {block.lines.map((line, lIdx) => (
                  <span key={`${key}-p-${lIdx}`}>
                    {lIdx > 0 ? '\n' : null}
                    {renderInlineTokens(
                      tokenizeInlineMarkdown(line),
                      `${key}-p-${lIdx}`,
                    )}
                  </span>
                ))}
              </p>
            )
        }
      })}
    </div>
  )
}
