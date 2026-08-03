'use client'

import { cn } from '@/lib/utils'

interface TypingIndicatorProps {
  className?: string
  dotClassName?: string
}

export default function TypingIndicator({ className = '', dotClassName = '' }: TypingIndicatorProps) {
  return (
    <span
      className={cn('inline-flex items-center gap-1', className)}
      role="status"
      aria-label="Assistant is responding"
    >
      {[0, 1, 2].map((index) => (
        <span
          key={index}
          className={cn('h-1.5 w-1.5 rounded-full bg-accent', dotClassName)}
          style={{
            animation: 'thinking-bounce 1.3s ease-in-out infinite',
            animationDelay: `${index * 0.16}s`,
          }}
        />
      ))}
    </span>
  )
}
