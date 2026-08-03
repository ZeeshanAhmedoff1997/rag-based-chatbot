'use client'

import { useEffect, useRef, useState } from 'react'

/**
 * Measures a container so charts can render at real pixel widths.
 * Scaling an SVG with preserveAspectRatio would distort stroke widths, which
 * breaks the 2px mark spec — so we measure and lay out in true pixels.
 */
export function useMeasure<T extends HTMLElement = HTMLDivElement>() {
  const ref = useRef<T>(null)
  const [width, setWidth] = useState(0)

  useEffect(() => {
    const element = ref.current
    if (!element) return

    const observer = new ResizeObserver((entries) => {
      const next = entries[0]?.contentRect.width ?? 0
      setWidth((current) => (Math.abs(current - next) > 0.5 ? next : current))
    })

    observer.observe(element)
    setWidth(element.getBoundingClientRect().width)

    return () => observer.disconnect()
  }, [])

  return { ref, width }
}

/** Rounds a maximum up to a readable axis ceiling (1, 2, 5, 10, 20, 50…). */
export function niceCeiling(value: number): number {
  if (value <= 0) return 1
  const magnitude = 10 ** Math.floor(Math.log10(value))
  const normalized = value / magnitude

  const step = normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10
  return step * magnitude
}
