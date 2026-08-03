'use client'

import { useState } from 'react'
import { AdminGuard } from '@/components/Admin/AdminGuard'
import { AdminShell } from '@/components/Admin/AdminShell'
import { AdminDocumentUpload } from '@/components/Admin/AdminDocumentUpload'
import { DocumentsTable } from '@/components/Admin/DocumentsTable'
import { Card } from '@/components/ui/Card'
import { useAdminDocuments } from '@/hooks/useAdminDashboard'
import { cn } from '@/lib/utils'

const FILTERS = [
  { value: undefined, label: 'All' },
  { value: 'indexed', label: 'Indexed' },
  { value: 'processing', label: 'Processing' },
  { value: 'pending', label: 'Pending' },
  { value: 'failed', label: 'Failed' },
] as const

function IngestContent() {
  const [status, setStatus] = useState<string | undefined>(undefined)
  const [page, setPage] = useState(1)

  const { data, isLoading, isFetching } = useAdminDocuments(page, 10, status)

  return (
    <AdminShell
      title="Knowledge base"
      description="Upload documents and track them through the RAG pipeline"
    >
      <div className="mx-auto w-full max-w-[1240px] space-y-5">
        <AdminDocumentUpload />

        <Card
          title="Documents"
          subtitle={`${data?.total ?? 0} total`}
          actions={
            /* One filter row above everything it scopes — not per-card controls */
            <div className="flex flex-wrap items-center gap-1">
              {FILTERS.map((filter) => {
                const isActive = status === filter.value

                return (
                  <button
                    key={filter.label}
                    onClick={() => {
                      setStatus(filter.value)
                      setPage(1)
                    }}
                    className={cn(
                      'rounded-lg px-2.5 py-1 text-[12px] transition-colors',
                      isActive
                        ? 'bg-accent-soft font-medium text-accent-ink'
                        : 'text-ink-muted hover:bg-elevated hover:text-ink'
                    )}
                  >
                    {filter.label}
                  </button>
                )
              })}
            </div>
          }
        >
          <DocumentsTable
            documents={data?.documents ?? []}
            loading={isLoading}
            isRefreshing={isFetching && !isLoading}
          />

          {(data?.pages ?? 1) > 1 && (
            <div className="mt-4 flex items-center justify-between border-t border-hairline pt-4">
              <p className="text-[12px] text-ink-muted">
                Page {data?.page} of {data?.pages}
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => setPage((value) => Math.max(1, value - 1))}
                  disabled={page <= 1}
                  className="rounded-lg border border-hairline px-3 py-1.5 text-[12px] text-ink-secondary transition-colors hover:border-hairline-strong hover:text-ink disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  onClick={() => setPage((value) => Math.min(data?.pages ?? 1, value + 1))}
                  disabled={page >= (data?.pages ?? 1)}
                  className="rounded-lg border border-hairline px-3 py-1.5 text-[12px] text-ink-secondary transition-colors hover:border-hairline-strong hover:text-ink disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </Card>
      </div>
    </AdminShell>
  )
}

export default function AdminIngestPage() {
  return (
    <AdminGuard>
      <IngestContent />
    </AdminGuard>
  )
}
