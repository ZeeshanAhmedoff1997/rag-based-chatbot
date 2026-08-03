'use client'

import { forwardRef } from 'react'
import { cn } from '@/lib/utils'
import type { ComponentType } from 'react'

export interface InputComponentProps extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: string
  startIcon?: ComponentType<{ className?: string }>
  endIcon?: ComponentType<{ className?: string }>
  onValueChange?: (value: string) => void
}

const Input = forwardRef<HTMLInputElement, InputComponentProps>(
  (
    {
      className,
      type = 'text',
      error,
      startIcon: StartIcon,
      endIcon: EndIcon,
      onChange,
      onValueChange,
      ...props
    },
    ref
  ) => {
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      onChange?.(e)
      onValueChange?.(e.target.value)
    }

    return (
      <div className="w-full">
        <div className="relative">
          {StartIcon && (
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted">
              <StartIcon className="h-4 w-4" />
            </span>
          )}

          <input
            ref={ref}
            type={type}
            onChange={handleChange}
            aria-invalid={error ? true : undefined}
            className={cn(
              'h-11 w-full rounded-xl border bg-elevated/60 px-3.5 text-sm text-ink',
              'placeholder:text-ink-faint',
              'transition-[border-color,box-shadow,background-color] duration-200',
              'hover:border-hairline-strong',
              'focus:bg-elevated focus:outline-none',
              error
                ? 'border-[color-mix(in_oklab,var(--critical)_55%,transparent)] focus:shadow-[0_0_0_3px_color-mix(in_oklab,var(--critical)_18%,transparent)]'
                : 'border-hairline focus:border-accent focus:shadow-[0_0_0_3px_var(--accent-soft)]',
              StartIcon && 'pl-10',
              EndIcon && 'pr-10',
              className
            )}
            {...props}
          />

          {EndIcon && (
            <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-muted">
              <EndIcon className="h-4 w-4" />
            </span>
          )}
        </div>

        {error && (
          <p className="mt-1.5 text-xs text-[var(--critical)]" role="alert">
            {error}
          </p>
        )}
      </div>
    )
  }
)

Input.displayName = 'Input'

export { Input }
