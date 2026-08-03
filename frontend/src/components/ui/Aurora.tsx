'use client'

import { ParticleField } from './ParticleField'

/**
 * The ambient field behind every screen: slow-drifting aurora blobs, a
 * depth-projected particle layer, and grain on top. The grain matters —
 * large soft gradients on a near-black canvas band badly without it.
 * Purely decorative, so it stays out of the accessibility tree.
 */
export function Aurora({
  variant = 'full',
  particles = true,
}: {
  variant?: 'full' | 'subtle'
  particles?: boolean
}) {
  return (
    <div className="aurora-field-layer" aria-hidden="true">
      <div className="aurora-blob aurora-blob--one" />
      <div className="aurora-blob aurora-blob--two" />
      {variant === 'full' && <div className="aurora-blob aurora-blob--three" />}
      {particles && <ParticleField density={variant === 'subtle' ? 0.00006 : 0.00009} />}
      <div className="grain" />
    </div>
  )
}
