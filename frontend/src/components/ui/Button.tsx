'use client'

import { forwardRef } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'
import type { ComponentType } from 'react'

const buttonVariants = cva(
  [
    'relative inline-flex items-center justify-center gap-2 whitespace-nowrap',
    'rounded-xl font-medium tracking-[-0.01em] select-none',
    'transition-[background-color,border-color,color,box-shadow,transform] duration-200',
    'active:translate-y-px',
    'disabled:pointer-events-none disabled:opacity-45',
  ],
  {
    variants: {
      variant: {
        // Accent fill — one per view, reserved for the primary action
        primary: [
          'bg-accent text-accent-contrast border border-transparent',
          'shadow-[0_1px_0_0_rgba(255,255,255,0.18)_inset,0_8px_24px_-10px_var(--accent)]',
          'hover:brightness-110',
        ],
        secondary: [
          'bg-elevated text-ink border border-hairline',
          'hover:border-hairline-strong hover:bg-elevated/80',
        ],
        accent: [
          'bg-accent-soft text-accent-ink border border-transparent',
          'hover:bg-accent-soft hover:brightness-125',
        ],
        ghost: [
          'bg-transparent text-ink-secondary border border-transparent',
          'hover:bg-elevated hover:text-ink',
        ],
        outline: [
          'bg-transparent text-ink border border-hairline-strong',
          'hover:bg-elevated hover:border-ink-faint',
        ],
        error: [
          'bg-transparent text-[var(--critical)] border border-[color-mix(in_oklab,var(--critical)_40%,transparent)]',
          'hover:bg-[color-mix(in_oklab,var(--critical)_12%,transparent)]',
        ],
        warning: [
          'bg-transparent text-[var(--warning)] border border-[color-mix(in_oklab,var(--warning)_40%,transparent)]',
          'hover:bg-[color-mix(in_oklab,var(--warning)_12%,transparent)]',
        ],
        success: [
          'bg-transparent text-[var(--good)] border border-[color-mix(in_oklab,var(--good)_40%,transparent)]',
          'hover:bg-[color-mix(in_oklab,var(--good)_12%,transparent)]',
        ],
      },
      size: {
        xs: 'h-7 px-2.5 text-xs rounded-lg',
        sm: 'h-9 px-3.5 text-[13px]',
        md: 'h-10 px-4 text-sm',
        lg: 'h-11 px-5 text-[15px]',
        xl: 'h-12 px-6 text-base',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  }
)

export interface ButtonComponentProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  loading?: boolean
  fullWidth?: boolean
  startIcon?: ComponentType<{ className?: string }>
  endIcon?: ComponentType<{ className?: string }>
}

const Button = forwardRef<HTMLButtonElement, ButtonComponentProps>(
  (
    {
      className,
      variant,
      size,
      loading,
      disabled,
      type = 'button',
      fullWidth,
      startIcon: StartIcon,
      endIcon: EndIcon,
      children,
      ...props
    },
    ref
  ) => (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      className={cn(buttonVariants({ variant, size }), fullWidth && 'w-full', className)}
      {...props}
    >
      {loading ? (
        <>
          <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
          <span className="opacity-80">Working…</span>
        </>
      ) : (
        <>
          {StartIcon && <StartIcon className="h-4 w-4 shrink-0" />}
          {children}
          {EndIcon && <EndIcon className="h-4 w-4 shrink-0" />}
        </>
      )}
    </button>
  )
)

Button.displayName = 'Button'

export { Button, buttonVariants }
