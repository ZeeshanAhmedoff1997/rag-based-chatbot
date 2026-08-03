'use client'

import { motion } from 'framer-motion'
import { Aurora } from '@/components/ui/Aurora'
import { Logo } from '@/components/ui/Logo'

interface LoadingScreenProps {
  message?: string
  showLogo?: boolean
}

export function LoadingScreen({ message = 'Loading…', showLogo = true }: LoadingScreenProps) {
  return (
    <div className="aurora-field fixed inset-0 z-50 grid place-items-center bg-canvas">
      <Aurora />

      <div className="flex flex-col items-center gap-6">
        {showLogo && (
          <motion.div
            initial={{ scale: 0.85, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="relative"
          >
            {/* Breathing halo behind the mark */}
            <motion.span
              animate={{ scale: [1, 1.25, 1], opacity: [0.35, 0.05, 0.35] }}
              transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute inset-0 rounded-[14px] bg-accent blur-xl"
            />
            <Logo size={52} className="relative" />
          </motion.div>
        )}

        <motion.p
          initial={{ y: 8, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.4, delay: 0.15 }}
          className="text-[13px] text-ink-muted"
        >
          {message}
        </motion.p>

        <div className="h-px w-40 overflow-hidden rounded-full bg-hairline">
          <motion.div
            animate={{ x: ['-100%', '220%'] }}
            transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
            className="h-full w-1/3 bg-accent"
          />
        </div>
      </div>
    </div>
  )
}

export function LoadingOverlay({
  isLoading,
  children,
  message = 'Loading…',
}: {
  isLoading: boolean
  children: React.ReactNode
  message?: string
}) {
  return (
    <div className="relative">
      {children}
      {isLoading && (
        <div className="absolute inset-0 z-10 grid place-items-center rounded-[inherit] bg-canvas/70 backdrop-blur-sm">
          <div className="flex flex-col items-center gap-3">
            <span className="h-7 w-7 animate-spin rounded-full border-2 border-accent/25 border-t-accent" />
            <p className="text-[13px] text-ink-muted">{message}</p>
          </div>
        </div>
      )}
    </div>
  )
}
