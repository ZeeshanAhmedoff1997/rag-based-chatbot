'use client'

import { cn } from '@/lib/utils'

/**
 * Magnitude across nominal categories. One series, so one colour for every bar —
 * shading bars by their own value would double-encode length as hue.
 * Horizontal because category names are long and variable.
 */
export function CategoryBars({
  data,
  className,
  emptyMessage = 'No categories yet',
}: {
  data: Array<{ label: string; value: number }>
  className?: string
  emptyMessage?: string
}) {
  if (data.length === 0) {
    return (
      <div className={cn('flex flex-col items-center justify-center py-8 text-center', className)}>
        <p className="text-[13px] text-ink-muted">{emptyMessage}</p>
      </div>
    )
  }

  const max = Math.max(...data.map((item) => item.value), 1)
  const sorted = [...data].sort((a, b) => b.value - a.value).slice(0, 6)

  return (
    <ul className={cn('space-y-3', className)}>
      {sorted.map((item) => (
        <li key={item.label}>
          <div className="mb-1.5 flex items-baseline justify-between gap-3">
            <span className="truncate text-[13px] capitalize text-ink-secondary">{item.label}</span>
            <span className="tnum shrink-0 text-[13px] font-medium text-ink">{item.value}</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-elevated">
            <div
              className="h-full rounded-full transition-[width] duration-500"
              style={{
                width: `${Math.max((item.value / max) * 100, 2)}%`,
                background: 'var(--series-1)',
              }}
            />
          </div>
        </li>
      ))}
    </ul>
  )
}
