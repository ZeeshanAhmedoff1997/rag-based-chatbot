'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { LayoutDashboard, LogOut, MessageSquare, Upload } from 'lucide-react'
import { Aurora } from '@/components/ui/Aurora'
import { Logo, Wordmark } from '@/components/ui/Logo'
import { ThemeToggle } from '@/components/ui/ThemeToggle'
import { useAuthContext } from '@/providers/AuthProvider'
import { cn } from '@/lib/utils'

const NAV = [
  { href: '/admin', label: 'Overview', icon: LayoutDashboard },
  { href: '/admin/ingest', label: 'Knowledge base', icon: Upload },
]

export function AdminShell({
  title,
  description,
  actions,
  children,
}: {
  title: string
  description?: string
  actions?: React.ReactNode
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const router = useRouter()
  const { logout } = useAuthContext()

  const handleLogout = () => {
    logout()
    router.push('/')
  }

  return (
    <div className="aurora-field flex min-h-screen bg-canvas">
      <Aurora variant="subtle" />

      {/* Rail */}
      <aside className="sticky top-0 hidden h-screen w-[232px] shrink-0 flex-col border-r border-hairline bg-surface/50 backdrop-blur-xl lg:flex">
        <div className="px-4 py-4">
          <Link href="/" className="flex items-center gap-2.5">
            <Logo size={30} />
            <Wordmark />
          </Link>
        </div>

        <nav className="flex-1 px-3 py-2" aria-label="Admin sections">
          <p className="px-2.5 pb-2 text-[11px] font-medium uppercase tracking-[0.08em] text-ink-faint">
            Admin
          </p>
          <ul className="space-y-0.5">
            {NAV.map((item) => {
              const isActive = pathname === item.href

              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={isActive ? 'page' : undefined}
                    className={cn(
                      'flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] transition-colors',
                      isActive
                        ? 'bg-accent-soft font-medium text-ink'
                        : 'text-ink-secondary hover:bg-elevated hover:text-ink'
                    )}
                  >
                    <item.icon
                      className={cn('h-3.5 w-3.5', isActive ? 'text-accent' : 'text-ink-faint')}
                    />
                    {item.label}
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>

        <div className="border-t border-hairline p-3">
          <Link
            href="/"
            className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] text-ink-secondary transition-colors hover:bg-elevated hover:text-ink"
          >
            <MessageSquare className="h-3.5 w-3.5 text-ink-faint" />
            Back to chat
          </Link>
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] text-ink-secondary transition-colors hover:bg-[color-mix(in_oklab,var(--critical)_12%,transparent)] hover:text-[var(--critical)]"
          >
            <LogOut className="h-3.5 w-3.5 text-ink-faint" />
            Sign out
          </button>
        </div>
      </aside>

      {/* Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex min-h-14 items-center justify-between gap-4 border-b border-hairline bg-canvas/70 px-5 py-3 backdrop-blur-xl">
          <div className="flex min-w-0 items-center gap-3">
            <Link href="/" className="lg:hidden">
              <Logo size={28} />
            </Link>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-medium tracking-[-0.01em] text-ink">{title}</h1>
              {description && (
                <p className="truncate text-[12px] text-ink-muted">{description}</p>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {actions}
            <ThemeToggle />
          </div>
        </header>

        <main className="flex-1 px-5 py-6">{children}</main>
      </div>
    </div>
  )
}
