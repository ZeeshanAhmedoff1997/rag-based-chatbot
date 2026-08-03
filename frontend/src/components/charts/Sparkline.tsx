'use client'

import { useId } from 'react'

/**
 * A bare trend mark for stat tiles — no axes, no legend. The tile's value and
 * label carry the meaning; this only shows shape. Values stay reachable in the
 * dashboard's table view, so nothing here is tooltip-gated.
 */
export function Sparkline({
  data,
  color = 'var(--series-1)',
  width = 120,
  height = 34,
}: {
  data: number[]
  color?: string
  width?: number
  height?: number
}) {
  const gradientId = useId()

  if (data.length < 2) {
    return <div style={{ width, height }} aria-hidden="true" />
  }

  const max = Math.max(...data, 1)
  const min = Math.min(...data, 0)
  const span = max - min || 1

  const stepX = width / (data.length - 1)
  const points = data.map((value, index) => {
    const x = index * stepX
    // Inset by the stroke half-width so the line never clips at the edges
    const y = 1 + (1 - (value - min) / span) * (height - 2)
    return [x, y] as const
  })

  const line = points.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(2)},${y.toFixed(2)}`).join(' ')
  const area = `${line} L${width},${height} L0,${height} Z`
  const [lastX, lastY] = points[points.length - 1]

  return (
    <svg width={width} height={height} aria-hidden="true" className="overflow-visible">
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.28" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>

      <path d={area} fill={`url(#${gradientId})`} />
      <path
        d={line}
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Endpoint marker with a 2px surface ring so it reads over the fill */}
      <circle cx={lastX} cy={lastY} r="3" fill={color} stroke="var(--surface)" strokeWidth="2" />
    </svg>
  )
}
