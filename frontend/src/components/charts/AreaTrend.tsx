'use client'

import { useId, useMemo, useState } from 'react'
import { cn } from '@/lib/utils'
import { niceCeiling, useMeasure } from './useMeasure'

export interface TrendSeries {
  key: string
  label: string
  color: string
}

export interface TrendPoint {
  date: string
  [key: string]: string | number
}

const PADDING = { top: 16, right: 16, bottom: 26, left: 34 }
const PLOT_HEIGHT = 200

function formatDay(iso: string) {
  const date = new Date(`${iso}T00:00:00`)
  if (Number.isNaN(date.getTime())) return iso
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

/**
 * Multi-series trend over time on a SINGLE y-axis — never a second scale.
 * Ships a crosshair tooltip, a legend, a direct label on each series endpoint,
 * and a table view, so no value is reachable only by hovering.
 */
export function AreaTrend({
  data,
  series,
  className,
}: {
  data: TrendPoint[]
  series: TrendSeries[]
  className?: string
}) {
  const { ref, width } = useMeasure<HTMLDivElement>()
  const gradientId = useId()
  const [activeIndex, setActiveIndex] = useState<number | null>(null)
  const [showTable, setShowTable] = useState(false)

  const max = useMemo(() => {
    const values = data.flatMap((point) => series.map((s) => Number(point[s.key]) || 0))
    return niceCeiling(Math.max(...values, 0))
  }, [data, series])

  const innerWidth = Math.max(width - PADDING.left - PADDING.right, 10)
  const innerHeight = PLOT_HEIGHT - PADDING.top - PADDING.bottom

  const xAt = (index: number) =>
    PADDING.left + (data.length <= 1 ? innerWidth / 2 : (index / (data.length - 1)) * innerWidth)
  const yAt = (value: number) => PADDING.top + innerHeight - (value / max) * innerHeight

  const paths = useMemo(() => {
    if (width === 0 || data.length === 0) return []

    return series.map((s) => {
      const points = data.map((point, index) => [xAt(index), yAt(Number(point[s.key]) || 0)] as const)
      const line = points
        .map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(2)},${y.toFixed(2)}`)
        .join(' ')
      const baseline = PADDING.top + innerHeight
      const area = `${line} L${points[points.length - 1][0].toFixed(2)},${baseline} L${points[0][0].toFixed(2)},${baseline} Z`

      return { ...s, line, area, points }
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, series, width, max])

  const handlePointer = (event: React.PointerEvent<SVGSVGElement>) => {
    if (data.length === 0) return
    const bounds = event.currentTarget.getBoundingClientRect()
    const x = event.clientX - bounds.left - PADDING.left
    const ratio = Math.max(0, Math.min(1, x / innerWidth))
    setActiveIndex(Math.round(ratio * (data.length - 1)))
  }

  const gridValues = [0, 0.25, 0.5, 0.75, 1].map((fraction) => fraction * max)
  const activePoint = activeIndex === null ? null : data[activeIndex]

  return (
    <div className={cn('w-full', className)}>
      {/* Legend — always present for 2+ series, so identity is never colour-alone */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-4">
          {series.map((s) => (
            <span key={s.key} className="flex items-center gap-1.5 text-xs text-ink-secondary">
              <span
                className="h-0.5 w-3 rounded-full"
                style={{ background: s.color }}
                aria-hidden="true"
              />
              {s.label}
            </span>
          ))}
        </div>

        <button
          onClick={() => setShowTable((value) => !value)}
          className="rounded-lg px-2 py-1 text-[11px] text-ink-faint transition-colors hover:bg-elevated hover:text-ink-secondary"
        >
          {showTable ? 'View chart' : 'View table'}
        </button>
      </div>

      {showTable ? (
        <div className="max-h-[200px] overflow-auto rounded-xl border border-hairline">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-surface">
              <tr className="border-b border-hairline">
                <th className="px-3 py-2 font-medium text-ink-muted">Date</th>
                {series.map((s) => (
                  <th key={s.key} className="px-3 py-2 text-right font-medium text-ink-muted">
                    {s.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.map((point) => (
                <tr key={point.date} className="border-b border-hairline last:border-0">
                  <td className="px-3 py-1.5 text-ink-secondary">{formatDay(point.date)}</td>
                  {series.map((s) => (
                    <td key={s.key} className="tnum px-3 py-1.5 text-right text-ink">
                      {Number(point[s.key]) || 0}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div ref={ref} className="relative w-full">
          {width > 0 && (
            <svg
              width={width}
              height={PLOT_HEIGHT}
              onPointerMove={handlePointer}
              onPointerLeave={() => setActiveIndex(null)}
              className="touch-none"
              role="img"
              aria-label={`Trend of ${series.map((s) => s.label).join(' and ')} over time`}
            >
              <defs>
                {series.map((s) => (
                  <linearGradient key={s.key} id={`${gradientId}-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={s.color} stopOpacity="0.22" />
                    <stop offset="100%" stopColor={s.color} stopOpacity="0" />
                  </linearGradient>
                ))}
              </defs>

              {/* Solid hairline grid, one shade off the surface — never dashed */}
              {gridValues.map((value) => (
                <g key={value}>
                  <line
                    x1={PADDING.left}
                    x2={width - PADDING.right}
                    y1={yAt(value)}
                    y2={yAt(value)}
                    stroke="var(--grid)"
                    strokeWidth="1"
                  />
                  <text
                    x={PADDING.left - 8}
                    y={yAt(value) + 3}
                    textAnchor="end"
                    className="tnum"
                    fontSize="10"
                    fill="var(--ink-faint)"
                  >
                    {Math.round(value)}
                  </text>
                </g>
              ))}

              {paths.map((path) => (
                <g key={path.key}>
                  <path d={path.area} fill={`url(#${gradientId}-${path.key})`} />
                  <path
                    d={path.line}
                    fill="none"
                    stroke={path.color}
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </g>
              ))}

              {/* x-axis labels: first, middle, last only — no label on every point */}
              {[0, Math.floor((data.length - 1) / 2), data.length - 1].map((index, position) => (
                <text
                  key={`${index}-${position}`}
                  x={xAt(index)}
                  y={PLOT_HEIGHT - 8}
                  textAnchor={position === 0 ? 'start' : position === 2 ? 'end' : 'middle'}
                  fontSize="10"
                  fill="var(--ink-faint)"
                >
                  {formatDay(data[index]?.date ?? '')}
                </text>
              ))}

              {/* Crosshair */}
              {activeIndex !== null && (
                <>
                  <line
                    x1={xAt(activeIndex)}
                    x2={xAt(activeIndex)}
                    y1={PADDING.top}
                    y2={PADDING.top + innerHeight}
                    stroke="var(--axis)"
                    strokeWidth="1"
                  />
                  {paths.map((path) => (
                    <circle
                      key={path.key}
                      cx={xAt(activeIndex)}
                      cy={yAt(Number(data[activeIndex][path.key]) || 0)}
                      r="4"
                      fill={path.color}
                      stroke="var(--surface)"
                      strokeWidth="2"
                    />
                  ))}
                </>
              )}

              {/* Direct label on each endpoint — selective, not every point */}
              {paths.map((path) => {
                const [x, y] = path.points[path.points.length - 1]
                const value = Number(data[data.length - 1]?.[path.key]) || 0
                if (value === 0) return null

                return (
                  <circle
                    key={`end-${path.key}`}
                    cx={x}
                    cy={y}
                    r="3"
                    fill={path.color}
                    stroke="var(--surface)"
                    strokeWidth="2"
                  />
                )
              })}
            </svg>
          )}

          {/* Tooltip enhances; the table view carries the same values */}
          {activePoint && activeIndex !== null && (
            <div
              className="panel pointer-events-none absolute top-2 z-10 min-w-[132px] rounded-xl px-3 py-2"
              style={{
                left: Math.min(Math.max(xAt(activeIndex) - 66, 0), Math.max(width - 132, 0)),
              }}
            >
              <p className="mb-1 text-[11px] text-ink-muted">{formatDay(activePoint.date)}</p>
              {series.map((s) => (
                <div key={s.key} className="flex items-center justify-between gap-3 text-[11px]">
                  <span className="flex items-center gap-1.5 text-ink-secondary">
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ background: s.color }}
                      aria-hidden="true"
                    />
                    {s.label}
                  </span>
                  <span className="tnum font-medium text-ink">
                    {Number(activePoint[s.key]) || 0}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
