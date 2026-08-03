'use client'

import { CheckCircle2, Clock, Loader2, XCircle } from 'lucide-react'
import type { ComponentType, CSSProperties } from 'react'
import { cn } from '@/lib/utils'

interface StatusSegment {
  key: string
  label: string
  value: number
  color: string
  icon: ComponentType<{ className?: string; style?: CSSProperties }>
}

/**
 * Part-to-whole across ingestion states. A horizontal stacked bar rather than a
 * donut: the segments are frequently close in size, and donuts fail at that.
 * Status colours are reserved, and every segment carries an icon + label +
 * count in the legend, so state never rides on hue alone.
 */
export function StatusBreakdown({
  indexed,
  processing,
  pending,
  failed,
  className,
}: {
  indexed: number
  processing: number
  pending: number
  failed: number
  className?: string
}) {
  const segments: StatusSegment[] = [
    { key: 'indexed', label: 'Indexed', value: indexed, color: 'var(--good)', icon: CheckCircle2 },
    {
      key: 'processing',
      label: 'Processing',
      value: processing,
      color: 'var(--warning)',
      icon: Loader2,
    },
    { key: 'pending', label: 'Pending', value: pending, color: 'var(--serious)', icon: Clock },
    { key: 'failed', label: 'Failed', value: failed, color: 'var(--critical)', icon: XCircle },
  ]

  const total = segments.reduce((sum, segment) => sum + segment.value, 0)

  return (
    <div className={cn('flex h-full flex-col', className)}>
      {total === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center py-8 text-center">
          <div className="h-2 w-full max-w-[220px] rounded-full bg-elevated" />
          <p className="mt-4 text-[13px] text-ink-muted">No documents ingested yet</p>
          <p className="mt-1 text-xs text-ink-faint">
            Upload a file to start building the knowledge base.
          </p>
        </div>
      ) : (
        <>
          {/* 2px surface gaps between segments — a gap, never a border */}
          <div className="flex h-2.5 w-full gap-[2px] overflow-hidden rounded-full">
            {segments
              .filter((segment) => segment.value > 0)
              .map((segment) => (
                <div
                  key={segment.key}
                  style={{
                    width: `${(segment.value / total) * 100}%`,
                    background: segment.color,
                  }}
                  className="h-full first:rounded-l-full last:rounded-r-full"
                  title={`${segment.label}: ${segment.value}`}
                />
              ))}
          </div>

          <ul className="mt-5 space-y-2.5">
            {segments.map((segment) => {
              const Icon = segment.icon
              const share = total > 0 ? Math.round((segment.value / total) * 100) : 0

              return (
                <li key={segment.key} className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2 text-[13px] text-ink-secondary">
                    <Icon className="h-3.5 w-3.5" style={{ color: segment.color }} />
                    {segment.label}
                  </span>
                  <span className="flex items-baseline gap-2">
                    <span className="tnum text-[13px] font-medium text-ink">{segment.value}</span>
                    <span className="tnum w-9 text-right text-[11px] text-ink-faint">{share}%</span>
                  </span>
                </li>
              )
            })}
          </ul>
        </>
      )}
    </div>
  )
}
