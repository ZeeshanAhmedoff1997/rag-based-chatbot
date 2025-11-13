"use client"

import React from 'react'

interface TypingIndicatorProps {
  className?: string
  dotClassName?: string
}

export default function TypingIndicator({ className = '', dotClassName = '' }: TypingIndicatorProps) {
  return (
    <span className={`inline-flex items-center gap-2 py-1 ${className}`} aria-label="Assistant is typing">
      <span className={`w-2 h-2 rounded-full bg-primary/80 animate-bounce ${dotClassName}`} style={{ animationDelay: '0ms' }} />
      <span className={`w-2 h-2 rounded-full bg-primary/80 animate-bounce ${dotClassName}`} style={{ animationDelay: '150ms' }} />
      <span className={`w-2 h-2 rounded-full bg-primary/80 animate-bounce ${dotClassName}`} style={{ animationDelay: '300ms' }} />
    </span>
  )
}
