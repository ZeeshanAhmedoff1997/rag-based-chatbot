'use client'

import { FileText, Inbox } from 'lucide-react'
import type { AdminDocument } from '@/types/admin'
import { StatusBadge } from '@/components/ui/Badge'
import { Skeleton } from '@/components/ui/Skeleton'
import { cn } from '@/lib/utils'

function formatDate(value: string | null) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}

export function DocumentsTable({
  documents,
  loading,
  isRefreshing,
}: {
  documents: AdminDocument[]
  loading?: boolean
  isRefreshing?: boolean
}) {
  if (loading) {
    return (
      <div className="space-y-2.5 py-1">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="flex items-center gap-3">
            <Skeleton className="h-8 w-8" rounded="lg" />
            <Skeleton className="h-3 flex-1" />
            <Skeleton className="h-5 w-20" rounded="full" />
          </div>
        ))}
      </div>
    )
  }

  if (documents.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <span className="grid h-11 w-11 place-items-center rounded-2xl border border-hairline bg-elevated">
          <Inbox className="h-5 w-5 text-ink-faint" />
        </span>
        <p className="mt-3 text-[13px] font-medium text-ink">No documents yet</p>
        <p className="mt-1 max-w-xs text-xs text-ink-muted">
          Upload a PDF or text file in the knowledge base to see it indexed here.
        </p>
      </div>
    )
  }

  return (
    <div className={cn('overflow-x-auto transition-opacity', isRefreshing && 'opacity-60')}>
      <table className="w-full min-w-[560px] border-collapse text-left">
        <thead>
          <tr className="border-b border-hairline">
            <th className="pb-2.5 text-[11px] font-medium uppercase tracking-[0.07em] text-ink-faint">
              Document
            </th>
            <th className="pb-2.5 text-[11px] font-medium uppercase tracking-[0.07em] text-ink-faint">
              Status
            </th>
            <th className="pb-2.5 text-right text-[11px] font-medium uppercase tracking-[0.07em] text-ink-faint">
              Chunks
            </th>
            <th className="pb-2.5 text-right text-[11px] font-medium uppercase tracking-[0.07em] text-ink-faint">
              Added
            </th>
          </tr>
        </thead>
        <tbody>
          {documents.map((document) => (
            <tr
              key={document.id}
              className="border-b border-hairline transition-colors last:border-0 hover:bg-elevated/50"
            >
              <td className="py-3 pr-3">
                <div className="flex items-center gap-2.5">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-hairline bg-elevated">
                    <FileText className="h-3.5 w-3.5 text-ink-muted" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-medium text-ink">{document.title}</p>
                    <p className="truncate text-[11px] text-ink-faint">
                      {document.category || 'uncategorised'}
                      {document.error_message ? ` · ${document.error_message}` : ''}
                    </p>
                  </div>
                </div>
              </td>
              <td className="py-3 pr-3">
                <StatusBadge status={document.status} size="sm" />
              </td>
              <td className="tnum py-3 pr-3 text-right text-[13px] text-ink-secondary">
                {document.total_chunks || '—'}
              </td>
              <td className="tnum py-3 text-right text-[13px] text-ink-muted">
                {formatDate(document.created_at)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
