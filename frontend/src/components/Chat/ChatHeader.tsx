'use client'

import Link from 'next/link'
import { PanelLeft, Plus, UserPlus } from 'lucide-react'
import type { AnonymousSession, AnonymousUser } from '@/types/api'
import { ThemeToggle } from '@/components/ui/ThemeToggle'
import { cn } from '@/lib/utils'

interface ChatHeaderProps {
  user: AnonymousUser | null
  currentSession?: AnonymousSession
  onMenuClick: () => void
  onNewSession: () => void
  isConnected?: boolean
}

export function ChatHeader({
  user,
  currentSession,
  onMenuClick,
  onNewSession,
  isConnected = false,
}: ChatHeaderProps) {
  return (
    <header className="relative z-20 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-hairline bg-canvas/70 px-4 backdrop-blur-xl">
      <div className="flex min-w-0 items-center gap-3">
        <button
          onClick={onMenuClick}
          className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-ink-muted transition-colors hover:bg-elevated hover:text-ink lg:hidden"
          aria-label="Open sidebar"
        >
          <PanelLeft className="h-4 w-4" />
        </button>

        <div className="min-w-0">
          <h1 className="truncate text-sm font-medium tracking-[-0.01em] text-ink">
            {currentSession?.title || 'New conversation'}
          </h1>
        </div>

        {/* Live connection state — dot plus text, never colour alone */}
        <span
          className={cn(
            'hidden items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] sm:inline-flex',
            isConnected
              ? 'border-[color-mix(in_oklab,var(--good)_30%,transparent)] text-[var(--good)]'
              : 'border-hairline text-ink-faint'
          )}
        >
          <span
            className={cn('h-1.5 w-1.5 rounded-full', isConnected && 'animate-pulse')}
            style={{ background: isConnected ? 'var(--good)' : 'var(--ink-faint)' }}
          />
          {isConnected ? 'Live' : 'Offline'}
        </span>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {user?.is_anonymous && (
          <Link
            href="/login"
            className="hidden items-center gap-1.5 rounded-xl border border-hairline px-3 py-1.5 text-[13px] font-medium text-ink-secondary transition-colors hover:border-hairline-strong hover:text-ink sm:inline-flex"
          >
            <UserPlus className="h-3.5 w-3.5" />
            Sign in
          </Link>
        )}

        <ThemeToggle />

        <button
          onClick={onNewSession}
          className="grid h-9 w-9 place-items-center rounded-xl bg-accent text-accent-contrast transition-[filter,transform] hover:brightness-110 active:translate-y-px"
          aria-label="Start a new conversation"
          title="New conversation"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>
    </header>
  )
}
