'use client'

import type { ReactNode } from 'react'

export function FormField({
  label,
  htmlFor,
  hint,
  children,
}: {
  label: string
  htmlFor?: string
  hint?: ReactNode
  children: ReactNode
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-2">
        <label htmlFor={htmlFor} className="text-[13px] font-medium text-ink-secondary">
          {label}
        </label>
        {hint}
      </div>
      {children}
    </div>
  )
}
