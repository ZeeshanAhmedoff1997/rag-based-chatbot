'use client'

import { forwardRef } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'
import type { ComponentType } from 'react'

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        primary: 'btn btn-primary',
        secondary: 'btn btn-secondary',
        accent: 'btn btn-accent',
        ghost: 'btn btn-ghost',
        outline: 'btn btn-outline',
        error: 'btn btn-error',
        warning: 'btn btn-warning',
        success: 'btn btn-success',
      },
      size: {
        xs: 'btn-xs',
        sm: 'btn-sm',
        md: 'btn-md',
        lg: 'btn-lg',
        xl: 'btn-xl',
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
  ({ 
    className, 
    variant, 
    size, 
    loading, 
    disabled, 
    onClick, 
    type = 'button',
    fullWidth,
    startIcon: StartIcon,
    endIcon: EndIcon,
    children, 
    ...props 
  }, ref) => {
    const isDisabled = disabled || loading

    return (
      <button
        className={cn(
          buttonVariants({ variant, size }),
          fullWidth && 'w-full',
          loading && 'loading',
          className
        )}
        ref={ref}
        type={type}
        disabled={isDisabled}
        onClick={onClick}
        {...props}
      >
        {loading ? (
          <>
            <span className="loading loading-spinner loading-sm"></span>
            Loading...
          </>
        ) : (
          <>
            {StartIcon && <StartIcon className="h-4 w-4" />}
            {children}
            {EndIcon && <EndIcon className="h-4 w-4" />}
          </>
        )}
      </button>
    )
  }
)

Button.displayName = 'Button'

export { Button, buttonVariants }
