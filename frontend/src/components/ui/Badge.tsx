'use client'

import { AlertTriangle, CheckCircle2, Clock, Loader2, XCircle } from 'lucide-react'
import type { ComponentType } from 'react'
import { cn } from '@/lib/utils'

export type DocumentStatus =
  | 'pending'
  | 'processing'
  | 'reindexing'
  | 'indexed'
  | 'failed'
  | string

interface StatusMeta {
  label: string
  icon: ComponentType<{ className?: string }>
  /** CSS variable holding the status colour. */
  color: string
  spin?: boolean
}

/**
 * Status colours are reserved and never reused as series colours. Each pill
 * ships an icon *and* a text label so state never rides on hue alone — the
 * status steps deliberately sit close enough in hue that colour cannot carry
 * the distinction unaided.
 */
const STATUS_META: Record<string, StatusMeta> = {
  indexed: { label: 'Indexed', icon: CheckCircle2, color: 'var(--good)' },
  processing: { label: 'Processing', icon: Loader2, color: 'var(--warning)', spin: true },
  reindexing: { label: 'Reindexing', icon: Loader2, color: 'var(--warning)', spin: true },
  pending: { label: 'Pending', icon: Clock, color: 'var(--serious)' },
  failed: { label: 'Failed', icon: XCircle, color: 'var(--critical)' },
  uploading: { label: 'Uploading', icon: Loader2, color: 'var(--warning)', spin: true },
  completed: { label: 'Indexed', icon: CheckCircle2, color: 'var(--good)' },
  error: { label: 'Failed', icon: XCircle, color: 'var(--critical)' },
}

const FALLBACK: StatusMeta = { label: 'Unknown', icon: AlertTriangle, color: 'var(--ink-muted)' }

export function StatusBadge({
  status,
  className,
  size = 'md',
}: {
  status: DocumentStatus
  className?: string
  size?: 'sm' | 'md'
}) {
  const meta = STATUS_META[status] ?? { ...FALLBACK, label: status || FALLBACK.label }
  const Icon = meta.icon

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border font-medium',
        size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs',
        className
      )}
      style={{
        color: meta.color,
        borderColor: `color-mix(in oklab, ${meta.color} 35%, transparent)`,
        backgroundColor: `color-mix(in oklab, ${meta.color} 12%, transparent)`,
      }}
    >
      <Icon className={cn('h-3.5 w-3.5 shrink-0', meta.spin && 'animate-spin')} />
      {meta.label}
    </span>
  )
}

export function Badge({
  children,
  className,
  tone = 'neutral',
}: {
  children: React.ReactNode
  className?: string
  tone?: 'neutral' | 'accent'
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium',
        tone === 'accent'
          ? 'border-[color-mix(in_oklab,var(--accent)_35%,transparent)] bg-accent-soft text-accent-ink'
          : 'border-hairline bg-elevated text-ink-secondary',
        className
      )}
    >
      {children}
    </span>
  )
}
