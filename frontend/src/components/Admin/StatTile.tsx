'use client'

import type { ComponentType } from 'react'
import { Sparkline } from '@/components/charts/Sparkline'
import { Skeleton } from '@/components/ui/Skeleton'
import { useMeasure } from '@/components/charts/useMeasure'
import { cn } from '@/lib/utils'

interface StatTileProps {
  label: string
  value: number | string
  icon: ComponentType<{ className?: string }>
  hint?: string
  trend?: number[]
  trendColor?: string
  loading?: boolean
  className?: string
}

/**
 * A headline number is a stat tile, not a one-bar chart. The value uses
 * proportional figures — tabular-nums makes large standalone numbers look
 * loose, and nothing here needs to align vertically.
 *
 * The trend sits full-width beneath the value rather than beside it, so the
 * label always has the whole tile to breathe in.
 */
export function StatTile({
  label,
  value,
  icon: Icon,
  hint,
  trend,
  trendColor = 'var(--series-1)',
  loading = false,
  className,
}: StatTileProps) {
  const { ref, width } = useMeasure<HTMLDivElement>()

  // A flat line across all zeros carries no information — drop it rather than
  // draw a rule that looks like data.
  const hasTrend = !!trend && trend.length > 1 && trend.some((point) => point > 0)

  return (
    <div
      className={cn(
        'panel edge-light group relative overflow-hidden rounded-[var(--radius-card)] p-5',
        'transition-transform duration-300 hover:-translate-y-0.5',
        className
      )}
    >
      <div className="flex items-center gap-2">
        <Icon className="h-3.5 w-3.5 shrink-0 text-ink-faint" />
        <p className="text-[11px] font-medium uppercase tracking-[0.07em] text-ink-faint">
          {label}
        </p>
      </div>

      {loading ? (
        <Skeleton className="mt-3 h-8 w-20" />
      ) : (
        <p className="mt-2.5 text-[30px] font-semibold leading-none tracking-[-0.02em] text-ink">
          {typeof value === 'number' ? value.toLocaleString() : value}
        </p>
      )}

      {hint && <p className="mt-2 text-[12px] leading-snug text-ink-muted">{hint}</p>}

      <div ref={ref} className="mt-3 h-[34px]">
        {hasTrend && !loading && width > 0 && (
          <Sparkline data={trend!} color={trendColor} width={width} height={34} />
        )}
      </div>
    </div>
  )
}
