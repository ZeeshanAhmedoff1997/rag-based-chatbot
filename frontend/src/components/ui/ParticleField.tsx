'use client'

import { useEffect, useRef } from 'react'

interface Particle {
  x: number
  y: number
  z: number
  radius: number
  twinkle: number
}

const DEPTH = 1000
const FOCAL_LENGTH = 620

/**
 * A depth-projected particle field rendered on canvas.
 *
 * Particles live in a 3D box and are projected through a pinhole camera, so
 * near ones are larger, brighter and parallax further as the pointer moves —
 * the depth cue is real perspective, not layered 2D dots. Canvas 2D keeps it
 * dependency-free and cheap next to the blurred aurora behind it.
 */
export function ParticleField({
  density = 0.00009,
  className,
}: {
  density?: number
  className?: string
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const context = canvas.getContext('2d', { alpha: true })
    if (!context) return

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    let width = 0
    let height = 0
    let particles: Particle[] = []
    let frame = 0

    // Pointer parallax, eased toward the target so it never snaps
    const pointer = { x: 0, y: 0 }
    const target = { x: 0, y: 0 }

    const seed = () => {
      const count = Math.round(Math.min(Math.max(width * height * density, 40), 190))

      particles = Array.from({ length: count }, () => ({
        x: (Math.random() - 0.5) * width * 1.7,
        y: (Math.random() - 0.5) * height * 1.7,
        z: Math.random() * DEPTH,
        radius: 0.5 + Math.random() * 1.4,
        twinkle: Math.random() * Math.PI * 2,
      }))
    }

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      const rect = canvas.getBoundingClientRect()

      width = rect.width
      height = rect.height

      canvas.width = Math.floor(width * ratio)
      canvas.height = Math.floor(height * ratio)
      context.setTransform(ratio, 0, 0, ratio, 0, 0)

      seed()
    }

    const onPointerMove = (event: PointerEvent) => {
      target.x = (event.clientX / window.innerWidth - 0.5) * 2
      target.y = (event.clientY / window.innerHeight - 0.5) * 2
    }

    // Read the accent hue from the live theme so particles restyle with it
    const accent = getComputedStyle(document.documentElement)
      .getPropertyValue('--accent')
      .trim()

    const render = () => {
      context.clearRect(0, 0, width, height)

      pointer.x += (target.x - pointer.x) * 0.035
      pointer.y += (target.y - pointer.y) * 0.035

      const centerX = width / 2
      const centerY = height / 2

      for (const particle of particles) {
        if (!reduceMotion) {
          // Drift toward the camera, recycling to the back plane
          particle.z -= 0.42
          if (particle.z <= 1) {
            particle.z = DEPTH
            particle.x = (Math.random() - 0.5) * width * 1.7
            particle.y = (Math.random() - 0.5) * height * 1.7
          }
          particle.twinkle += 0.012
        }

        const scale = FOCAL_LENGTH / (FOCAL_LENGTH + particle.z)
        // Nearer particles swing further with the pointer — that's the parallax
        const parallax = (1 - particle.z / DEPTH) * 26

        const screenX = centerX + (particle.x - pointer.x * parallax) * scale
        const screenY = centerY + (particle.y - pointer.y * parallax) * scale

        if (screenX < -20 || screenX > width + 20 || screenY < -20 || screenY > height + 20) {
          continue
        }

        const radius = particle.radius * scale * 1.7
        if (radius < 0.08) continue

        const depthFade = 1 - particle.z / DEPTH
        const shimmer = reduceMotion ? 1 : 0.65 + Math.sin(particle.twinkle) * 0.35
        const alpha = Math.min(depthFade * 0.75 * shimmer, 0.75)

        context.beginPath()
        context.arc(screenX, screenY, radius, 0, Math.PI * 2)
        context.fillStyle = accent || '#a78bfa'
        context.globalAlpha = alpha
        context.fill()

        // A soft halo on the closest particles gives the field its glow
        if (depthFade > 0.72) {
          context.globalAlpha = alpha * 0.16
          context.beginPath()
          context.arc(screenX, screenY, radius * 4.5, 0, Math.PI * 2)
          context.fill()
        }
      }

      context.globalAlpha = 1
      frame = requestAnimationFrame(render)
    }

    const observer = new ResizeObserver(resize)
    observer.observe(canvas)

    resize()
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    frame = requestAnimationFrame(render)

    // Don't burn frames on a hidden tab
    const onVisibility = () => {
      cancelAnimationFrame(frame)
      if (!document.hidden) frame = requestAnimationFrame(render)
    }
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      window.removeEventListener('pointermove', onPointerMove)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [density])

  return (
    <canvas
      ref={canvasRef}
      className={className}
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
      aria-hidden="true"
    />
  )
}
