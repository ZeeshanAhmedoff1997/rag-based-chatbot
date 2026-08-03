'use client'

import { forwardRef } from 'react'
import { type VariantProps, cva } from 'class-variance-authority'
import { AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-react'
import { cn } from '@/lib/utils'

const alertVariants = cva('flex items-start gap-3 rounded-2xl border p-4', {
  variants: {
    variant: {
      info: '',
      success: '',
      warning: '',
      error: '',
    },
  },
  defaultVariants: { variant: 'info' },
})

const variantMeta = {
  info: { icon: Info, color: 'var(--accent)' },
  success: { icon: CheckCircle2, color: 'var(--good)' },
  warning: { icon: AlertTriangle, color: 'var(--warning)' },
  error: { icon: XCircle, color: 'var(--critical)' },
} as const

export interface AlertProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof alertVariants> {
  title?: string
  description?: string
  showIcon?: boolean
}

const Alert = forwardRef<HTMLDivElement, AlertProps>(
  (
    { className, variant = 'info', title, description, showIcon = true, children, ...props },
    ref
  ) => {
    const meta = variantMeta[(variant ?? 'info') as keyof typeof variantMeta]
    const Icon = meta.icon

    return (
      <div
        ref={ref}
        role="alert"
        className={cn(alertVariants({ variant }), className)}
        style={{
          borderColor: `color-mix(in oklab, ${meta.color} 28%, transparent)`,
          backgroundColor: `color-mix(in oklab, ${meta.color} 8%, transparent)`,
        }}
        {...props}
      >
        {showIcon && (
          <Icon className="mt-0.5 h-[18px] w-[18px] shrink-0" style={{ color: meta.color }} />
        )}
        <div className="min-w-0 flex-1">
          {title && <div className="text-sm font-semibold text-ink">{title}</div>}
          {description && <div className="mt-0.5 text-[13px] text-ink-secondary">{description}</div>}
          {children && <div className="mt-1 text-[13px] text-ink-secondary">{children}</div>}
        </div>
      </div>
    )
  }
)

Alert.displayName = 'Alert'

const AlertTitle = forwardRef<HTMLHeadingElement, React.HTMLAttributes<HTMLHeadingElement>>(
  ({ className, ...props }, ref) => (
    <h5 ref={ref} className={cn('mb-1 text-sm font-semibold text-ink', className)} {...props} />
  )
)
AlertTitle.displayName = 'AlertTitle'

const AlertDescription = forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn('text-[13px] text-ink-secondary', className)} {...props} />
  )
)
AlertDescription.displayName = 'AlertDescription'

export { Alert, AlertTitle, AlertDescription }
