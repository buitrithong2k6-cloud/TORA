import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Button } from './Button.tsx'
import { Icon, type IconName } from './Icon.tsx'

export interface ActionMenuItem {
  id: string
  label: string
  icon?: IconName
  destructive?: boolean
  onSelect: () => void
}

export interface ActionMenuProps {
  ariaLabel: string
  items: readonly ActionMenuItem[]
  trigger?: ReactNode
  align?: 'left' | 'right'
}

export function ActionMenu({
  ariaLabel,
  items,
  trigger,
  align = 'right',
}: ActionMenuProps) {
  const [open, setOpen] = useState<boolean>(false)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return

    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node | null
      if (containerRef.current && target && !containerRef.current.contains(target)) {
        setOpen(false)
      }
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
      }
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('touchstart', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('touchstart', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  return (
    <div ref={containerRef} className="relative inline-flex">
      {trigger ? (
        <div
          onClick={() => setOpen((prev) => !prev)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              setOpen((prev) => !prev)
            }
          }}
        >
          {trigger}
        </div>
      ) : (
        <Button
          variant="ghost"
          size="icon"
          aria-label={ariaLabel}
          aria-expanded={open}
          aria-haspopup="menu"
          onClick={() => setOpen((prev) => !prev)}
        >
          <Icon name="more-horizontal" size={18} />
        </Button>
      )}

      {open ? (
        <div
          role="menu"
          aria-label={ariaLabel}
          className={`absolute top-full mt-1.5 z-50 min-w-[188px] rounded-[var(--tora-radius-card)] border border-[var(--tora-border-strong)] bg-[var(--tora-bg-surface)] shadow-lg p-1.5 space-y-0.5 ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false)
                item.onSelect()
              }}
              className={`tora-tap tora-focus w-full min-h-[44px] px-3 rounded-[var(--tora-radius-control)] flex items-center gap-2.5 text-left text-[14px] font-medium cursor-pointer ${
                item.destructive
                  ? 'text-[var(--tora-status-wrong-fg)] hover:bg-[var(--tora-status-wrong-bg)]'
                  : 'text-[var(--tora-text-primary)] hover:bg-[var(--tora-bg-surface-muted)]'
              }`}
            >
              {item.icon ? <Icon name={item.icon} size={16} /> : null}
              <span className="whitespace-nowrap">{item.label}</span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}
