'use client'

import { forwardRef } from 'react'
import { cn } from '@/lib/utils'
import type { ComponentType } from 'react'

export interface InputComponentProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: string
  startIcon?: ComponentType<{ className?: string }>
  endIcon?: ComponentType<{ className?: string }>
  onValueChange?: (value: string) => void
}

const Input = forwardRef<HTMLInputElement, InputComponentProps>(
  ({ 
    className, 
    type = 'text', 
    error, 
    startIcon: StartIcon, 
    endIcon: EndIcon,
    onChange,
    onValueChange,
    ...props 
  }, ref) => {
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      // Call native onChange if provided (e.g., react-hook-form)
      onChange?.(e)
      // Also provide value-only callback for convenience
      onValueChange?.(e.target.value)
    }

    return (
      <div className="relative">
        {StartIcon && (
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-base-content/60">
            <StartIcon className="h-4 w-4" />
          </div>
        )}
        
        <input
          type={type}
          className={cn(
            'input input-bordered w-full',
            StartIcon && 'pl-10',
            EndIcon && 'pr-10',
            error && 'input-error',
            className
          )}
          ref={ref}
          onChange={handleChange}
          {...props}
        />
        
        {EndIcon && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2 text-base-content/60">
            <EndIcon className="h-4 w-4" />
          </div>
        )}
      </div>
    )
  }
)

Input.displayName = 'Input'

export { Input }
