import type { ButtonHTMLAttributes, ReactNode } from 'react'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger'
export type ButtonSize = 'md' | 'lg' | 'icon'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  fullWidth?: boolean
  leftIcon?: ReactNode
  rightIcon?: ReactNode
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[var(--tora-accent-primary)] text-[var(--tora-text-on-accent)] hover:bg-[var(--tora-accent-primary-hover)] active:bg-[var(--tora-accent-primary-active)] shadow-xs',
  secondary:
    'bg-[var(--tora-bg-surface-muted)] text-[var(--tora-text-primary)] border border-[var(--tora-border-subtle)] hover:bg-[var(--tora-bg-surface-hover)] hover:border-[var(--tora-border-strong)]',
  ghost:
    'bg-transparent text-[var(--tora-text-secondary)] hover:bg-[var(--tora-bg-surface-muted)] hover:text-[var(--tora-text-primary)]',
  danger:
    'bg-[var(--tora-status-wrong-bg)] text-[var(--tora-status-wrong-fg)] border border-[var(--tora-status-wrong-border)] hover:brightness-95',
}

const SIZE_CLASSES: Record<ButtonSize, string> = {
  md: 'min-h-[44px] min-w-[44px] px-4 py-2 text-[14px] leading-[20px] font-semibold',
  lg: 'min-h-[48px] min-w-[44px] px-5 py-2.5 text-[15px] leading-[20px] font-semibold',
  icon: 'min-h-[44px] min-w-[44px] p-2.5',
}

export function Button({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  leftIcon,
  rightIcon,
  className = '',
  type = 'button',
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`tora-tap tora-focus inline-flex items-center justify-center gap-2 rounded-[var(--tora-radius-control)] cursor-pointer select-none disabled:opacity-50 disabled:cursor-not-allowed ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...rest}
    >
      {leftIcon}
      {children}
      {rightIcon}
    </button>
  )
}
