'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { ShieldAlert } from 'lucide-react'
import Link from 'next/link'
import { useAuthContext } from '@/providers/AuthProvider'
import { Aurora } from '@/components/ui/Aurora'
import { LoadingSpinner } from '@/components/ui/LoadingSpinner'

/**
 * The admin endpoints return 403 for non-admins, so the UI must not pretend
 * otherwise — anonymous visitors are sent to sign in, and signed-in
 * non-admins get an explicit refusal rather than an empty dashboard.
 */
export function AdminGuard({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuthContext()
  const router = useRouter()

  // `isInitialized` is persisted in localStorage, so it flips true before the
  // user query resolves — gating on it bounces a signed-in admin to /login.
  // Only decide once we actually have a resolved user.
  const resolved = !isLoading && user !== null
  const isAnonymous = user?.is_anonymous ?? true
  const isAdmin = user?.is_admin ?? false

  useEffect(() => {
    if (resolved && isAnonymous) {
      router.replace('/login?next=/admin')
    }
  }, [resolved, isAnonymous, router])

  if (!resolved || isAnonymous) {
    return (
      <div className="aurora-field grid min-h-screen place-items-center bg-canvas">
        <Aurora variant="subtle" />
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  if (!isAdmin) {
    return (
      <div className="aurora-field grid min-h-screen place-items-center bg-canvas px-6">
        <Aurora variant="subtle" />
        <div className="panel edge-light max-w-sm rounded-[var(--radius-panel)] p-8 text-center">
          <span
            className="mx-auto grid h-11 w-11 place-items-center rounded-2xl border"
            style={{
              color: 'var(--critical)',
              borderColor: 'color-mix(in oklab, var(--critical) 30%, transparent)',
              backgroundColor: 'color-mix(in oklab, var(--critical) 10%, transparent)',
            }}
          >
            <ShieldAlert className="h-5 w-5" />
          </span>
          <h1 className="mt-4 text-base font-semibold text-ink">Administrator access required</h1>
          <p className="mt-2 text-[13px] leading-relaxed text-ink-muted">
            This account does not have admin privileges, so the knowledge base dashboard is
            unavailable.
          </p>
          <Link
            href="/"
            className="mt-5 inline-flex h-10 items-center rounded-xl bg-accent px-4 text-[13px] font-medium text-accent-contrast transition-[filter] hover:brightness-110"
          >
            Back to chat
          </Link>
        </div>
      </div>
    )
  }

  return <>{children}</>
}
