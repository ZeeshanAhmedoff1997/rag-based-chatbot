'use client'

import { ReactNode } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { ArrowLeft } from 'lucide-react'
import { Aurora } from '@/components/ui/Aurora'
import { Logo, Wordmark } from '@/components/ui/Logo'
import { ThemeToggle } from '@/components/ui/ThemeToggle'
import { cn } from '@/lib/utils'

interface AuthLayoutProps {
  children: ReactNode
  title: string
  subtitle: string
  footerText: string
  footerLink: {
    text: string
    href: string
  }
  className?: string
}

export function AuthLayout({
  children,
  title,
  subtitle,
  footerText,
  footerLink,
  className,
}: AuthLayoutProps) {
  return (
    <div className={cn('aurora-field min-h-screen bg-canvas', className)}>
      <Aurora />

      <header className="flex items-center justify-between px-5 py-4">
        <Link href="/" className="flex items-center gap-2.5">
          <Logo size={30} />
          <Wordmark />
        </Link>
        <ThemeToggle />
      </header>

      <main className="grid min-h-[calc(100vh-72px)] place-items-center px-5 pb-16">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-[400px]"
        >
          <div className="mb-7 text-center">
            <h1 className="display text-[30px] text-ink">{title}</h1>
            <p className="mt-2 text-[14px] leading-relaxed text-ink-muted">{subtitle}</p>
          </div>

          <div className="panel edge-light rounded-[var(--radius-panel)] p-7">{children}</div>

          <p className="mt-5 text-center text-[13px] text-ink-muted">
            {footerText}{' '}
            <Link
              href={footerLink.href}
              className="font-medium text-accent-ink transition-colors hover:text-accent"
            >
              {footerLink.text}
            </Link>
          </p>

          <Link
            href="/"
            className="mt-6 flex items-center justify-center gap-1.5 text-[12px] text-ink-faint transition-colors hover:text-ink-secondary"
          >
            <ArrowLeft className="h-3 w-3" />
            Continue without an account
          </Link>
        </motion.div>
      </main>
    </div>
  )
}
