'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { ChevronDown, MessageSquare, PanelLeftClose, Plus, Search, Shield, User } from 'lucide-react'
import type { AnonymousSession, AnonymousUser } from '@/types/api'
import { LoadingSpinner } from '@/components/ui/LoadingSpinner'
import { Logo, Wordmark } from '@/components/ui/Logo'
import { cn } from '@/lib/utils'

interface ChatSidebarProps {
  sessions: AnonymousSession[]
  currentSessionId: string | null
  onSessionSelect: (sessionId: string) => void
  onNewSession: () => void
  onLoadMore: () => void
  hasMore: boolean
  isLoadingMore: boolean
  onClose: () => void
  user?: AnonymousUser | null
}

type SessionGroup = { label: string; sessions: AnonymousSession[] }

/** Buckets sessions into Today / Yesterday / Previous 7 days / Older. */
function groupSessions(sessions: AnonymousSession[]): SessionGroup[] {
  const startOfToday = new Date()
  startOfToday.setHours(0, 0, 0, 0)

  const buckets: Record<string, AnonymousSession[]> = {
    Today: [],
    Yesterday: [],
    'Previous 7 days': [],
    Older: [],
  }

  for (const session of sessions) {
    const updated = new Date(session.updated_at || session.created_at)
    const dayDelta = Math.floor((startOfToday.getTime() - updated.getTime()) / 86_400_000)

    if (updated >= startOfToday) buckets.Today.push(session)
    else if (dayDelta < 1) buckets.Yesterday.push(session)
    else if (dayDelta < 7) buckets['Previous 7 days'].push(session)
    else buckets.Older.push(session)
  }

  return Object.entries(buckets)
    .filter(([, items]) => items.length > 0)
    .map(([label, items]) => ({ label, sessions: items }))
}

export function ChatSidebar({
  sessions = [],
  currentSessionId,
  onSessionSelect,
  onNewSession,
  onLoadMore,
  hasMore,
  isLoadingMore,
  onClose,
  user,
}: ChatSidebarProps) {
  const [query, setQuery] = useState('')

  const groups = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const filtered = needle
      ? sessions.filter((session) => (session?.title || '').toLowerCase().includes(needle))
      : sessions

    const sorted = [...filtered].sort(
      (a, b) =>
        new Date(b.updated_at || b.created_at).getTime() -
        new Date(a.updated_at || a.created_at).getTime()
    )

    return groupSessions(sorted)
  }, [sessions, query])

  const isEmpty = groups.length === 0

  return (
    <div className="flex h-full flex-col bg-surface/60">
      {/* Brand */}
      <div className="flex items-center justify-between gap-2 px-4 pt-4 pb-3">
        <Link href="/" className="flex items-center gap-2.5">
          <Logo size={30} />
          <Wordmark />
        </Link>
        <button
          onClick={onClose}
          className="grid h-8 w-8 place-items-center rounded-lg text-ink-muted transition-colors hover:bg-elevated hover:text-ink lg:hidden"
          aria-label="Close sidebar"
        >
          <PanelLeftClose className="h-4 w-4" />
        </button>
      </div>

      {/* New conversation */}
      <div className="px-3">
        <button
          onClick={onNewSession}
          className={cn(
            'group flex w-full items-center gap-2.5 rounded-xl border border-hairline bg-elevated/70 px-3 py-2.5',
            'text-[13px] font-medium text-ink transition-all duration-200',
            'hover:border-[color-mix(in_oklab,var(--accent)_40%,transparent)] hover:bg-accent-soft'
          )}
        >
          <span className="grid h-5 w-5 place-items-center rounded-md bg-accent text-accent-contrast transition-transform group-hover:rotate-90">
            <Plus className="h-3.5 w-3.5" />
          </span>
          New conversation
        </button>
      </div>

      {/* Search */}
      <div className="px-3 pt-3 pb-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-faint" />
          <input
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search conversations"
            className={cn(
              'h-9 w-full rounded-lg border border-transparent bg-elevated/50 pl-9 pr-3 text-[13px] text-ink',
              'placeholder:text-ink-faint transition-colors',
              'hover:bg-elevated focus:border-hairline-strong focus:bg-elevated focus:outline-none'
            )}
          />
        </div>
      </div>

      {/* Sessions */}
      <nav className="min-h-0 flex-1 overflow-y-auto px-3 pb-2" aria-label="Conversations">
        {isEmpty ? (
          <div className="px-2 py-10 text-center">
            <MessageSquare className="mx-auto h-5 w-5 text-ink-faint" />
            <p className="mt-3 text-[13px] text-ink-muted">
              {query ? 'No conversations match' : 'No conversations yet'}
            </p>
            {!query && (
              <p className="mt-1 text-xs text-ink-faint">Start one to see it appear here.</p>
            )}
          </div>
        ) : (
          groups.map((group) => (
            <section key={group.label} className="mb-4">
              <h3 className="px-2 pb-1.5 text-[11px] font-medium uppercase tracking-[0.08em] text-ink-faint">
                {group.label}
              </h3>
              <ul className="space-y-0.5">
                {group.sessions.map((session) => {
                  const isActive = currentSessionId === session.id

                  return (
                    <li key={session.id}>
                      <button
                        onClick={() => onSessionSelect(session.id)}
                        aria-current={isActive ? 'page' : undefined}
                        className={cn(
                          'group relative flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left',
                          'transition-colors duration-150',
                          isActive
                            ? 'bg-accent-soft text-ink'
                            : 'text-ink-secondary hover:bg-elevated hover:text-ink'
                        )}
                      >
                        {isActive && (
                          <motion.span
                            layoutId="session-marker"
                            className="absolute left-0 top-1/2 h-4 w-[3px] -translate-y-1/2 rounded-r-full bg-accent"
                            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                          />
                        )}
                        <MessageSquare
                          className={cn(
                            'h-3.5 w-3.5 shrink-0',
                            isActive ? 'text-accent' : 'text-ink-faint'
                          )}
                        />
                        <span className="truncate text-[13px]">
                          {session.title || 'Untitled conversation'}
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </section>
          ))
        )}

        {hasMore && (
          <button
            onClick={onLoadMore}
            disabled={isLoadingMore}
            className="mx-auto mt-1 flex items-center gap-2 rounded-lg px-3 py-2 text-xs text-ink-muted transition-colors hover:bg-elevated hover:text-ink disabled:opacity-50"
          >
            {isLoadingMore ? <LoadingSpinner size="sm" /> : <ChevronDown className="h-3.5 w-3.5" />}
            {isLoadingMore ? 'Loading…' : 'Load more'}
          </button>
        )}
      </nav>

      {/* Account */}
      <div className="border-t border-hairline p-3">
        {user?.is_admin && (
          <Link
            href="/admin"
            className="mb-1 flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] text-ink-secondary transition-colors hover:bg-elevated hover:text-ink"
          >
            <Shield className="h-3.5 w-3.5 text-ink-faint" />
            Admin dashboard
          </Link>
        )}

        <div className="flex items-center gap-2.5 rounded-lg px-2.5 py-2">
          <span
            className={cn(
              'grid h-7 w-7 shrink-0 place-items-center rounded-full text-[11px] font-semibold',
              user?.is_anonymous
                ? 'border border-hairline bg-elevated text-ink-muted'
                : 'bg-accent text-accent-contrast'
            )}
          >
            {user?.is_anonymous ? <User className="h-3.5 w-3.5" /> : 'ME'}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-medium text-ink">
              {user?.is_anonymous ? 'Guest' : 'Signed in'}
            </p>
            <p className="truncate text-[11px] text-ink-faint">
              {user?.is_anonymous ? 'History stays on this device' : 'Synced across devices'}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
