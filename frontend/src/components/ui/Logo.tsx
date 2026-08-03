'use client'

import { cn } from '@/lib/utils'

/**
 * The brand mark: an aurora-gradient rounded square holding a stylised
 * retrieval glyph — three converging nodes feeding a point of synthesis.
 */
export function Logo({ className, size = 36 }: { className?: string; size?: number }) {
  return (
    <span
      className={cn(
        'relative grid shrink-0 place-items-center rounded-[10px] overflow-hidden',
        className
      )}
      style={{
        width: size,
        height: size,
        background: 'linear-gradient(145deg, #a78bfa 0%, #7c5cff 45%, #2dd4bf 130%)',
        boxShadow: '0 1px 0 0 rgba(255,255,255,0.28) inset, 0 6px 18px -6px rgba(124,92,255,0.8)',
      }}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        style={{ width: size * 0.6, height: size * 0.6 }}
        aria-hidden="true"
      >
        <path
          d="M5 6.5 12 12M5 17.5 12 12M19.5 12H12"
          stroke="rgba(255,255,255,0.92)"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
        <circle cx="5" cy="6.5" r="2" fill="rgba(255,255,255,0.95)" />
        <circle cx="5" cy="17.5" r="2" fill="rgba(255,255,255,0.7)" />
        <circle cx="19.5" cy="12" r="2.6" fill="#ffffff" />
      </svg>
    </span>
  )
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn('text-[15px] font-semibold tracking-[-0.02em] text-ink', className)}>
      Eloquent
      <span className="text-ink-faint"> AI</span>
    </span>
  )
}
