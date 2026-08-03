'use client'

import Link from 'next/link'
import {
  AlertCircle,
  Boxes,
  FileStack,
  Layers,
  MessagesSquare,
  Upload,
  Users,
} from 'lucide-react'
import { AdminGuard } from '@/components/Admin/AdminGuard'
import { AdminShell } from '@/components/Admin/AdminShell'
import { StatTile } from '@/components/Admin/StatTile'
import { DocumentsTable } from '@/components/Admin/DocumentsTable'
import { AreaTrend } from '@/components/charts/AreaTrend'
import { StatusBreakdown } from '@/components/charts/StatusBreakdown'
import { CategoryBars } from '@/components/charts/CategoryBars'
import { Card } from '@/components/ui/Card'
import { Alert } from '@/components/ui/Alert'
import { useAdminDocuments, useAdminStats } from '@/hooks/useAdminDashboard'

function DashboardContent() {
  const { data: stats, isLoading, isFetching, error } = useAdminStats(14)
  const { data: documentPage, isLoading: documentsLoading, isFetching: documentsFetching } =
    useAdminDocuments(1, 6)

  const conversations = stats?.conversations
  const messageActivity = stats?.messageActivity ?? []
  const ingestActivity = stats?.recentActivity ?? []

  const categories = Object.entries(stats?.categoryCounts ?? {}).map(([label, value]) => ({
    label,
    value,
  }))

  const messagesTrend = messageActivity.map((point) => point.user + point.bot)
  const sessionsTrend = messageActivity.map((point) => point.sessions)
  const uploadsTrend = ingestActivity.map((point) => point.uploaded)

  return (
    <AdminShell
      title="Overview"
      description="Knowledge base health and conversation activity"
      actions={
        <Link
          href="/admin/ingest"
          className="inline-flex h-9 items-center gap-2 rounded-xl bg-accent px-3.5 text-[13px] font-medium text-accent-contrast transition-[filter] hover:brightness-110"
        >
          <Upload className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Upload</span>
        </Link>
      }
    >
      <div className="mx-auto w-full max-w-[1240px] space-y-5">
        {error && (
          <Alert
            variant="error"
            title="Could not load dashboard data"
            description={
              error instanceof Error
                ? error.message
                : 'The admin statistics endpoint did not respond.'
            }
          />
        )}

        {/* KPI row — headline numbers are stat tiles, not one-bar charts */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatTile
            label="Documents"
            value={stats?.totalDocuments ?? 0}
            icon={FileStack}
            hint={`${stats?.indexedDocuments ?? 0} indexed`}
            trend={uploadsTrend}
            trendColor="var(--series-1)"
            loading={isLoading}
          />
          <StatTile
            label="Chunks indexed"
            value={stats?.totalChunks ?? 0}
            icon={Layers}
            hint={
              stats?.indexHealth.avgChunksPerDocument
                ? `${stats.indexHealth.avgChunksPerDocument} avg per document`
                : 'Awaiting first ingest'
            }
            loading={isLoading}
          />
          <StatTile
            label="Conversations"
            value={conversations?.totalSessions ?? 0}
            icon={MessagesSquare}
            hint={`${conversations?.avgMessagesPerSession ?? 0} messages each on average`}
            trend={sessionsTrend}
            trendColor="var(--series-2)"
            loading={isLoading}
          />
          <StatTile
            label="Messages"
            value={conversations?.totalMessages ?? 0}
            icon={Boxes}
            hint={`${conversations?.userMessages ?? 0} from people`}
            trend={messagesTrend}
            trendColor="var(--series-1)"
            loading={isLoading}
          />
        </div>

        {/* Trend + ingestion state */}
        <div className="grid gap-4 lg:grid-cols-3">
          <Card
            title="Conversation volume"
            subtitle="Messages exchanged over the last 14 days"
            className="lg:col-span-2"
          >
            {messageActivity.length > 0 ? (
              <AreaTrend
                data={messageActivity as never}
                series={[
                  { key: 'user', label: 'From people', color: 'var(--series-1)' },
                  { key: 'bot', label: 'From assistant', color: 'var(--series-2)' },
                ]}
              />
            ) : (
              <div className="grid h-[220px] place-items-center text-[13px] text-ink-muted">
                No conversation activity yet
              </div>
            )}
          </Card>

          <Card title="Ingestion state" subtitle="Where documents sit in the pipeline">
            <StatusBreakdown
              indexed={stats?.indexedDocuments ?? 0}
              processing={stats?.processingDocuments ?? 0}
              pending={stats?.pendingDocuments ?? 0}
              failed={stats?.failedDocuments ?? 0}
            />
          </Card>
        </div>

        {/* Documents + categories */}
        <div className="grid gap-4 lg:grid-cols-3">
          <Card
            title="Recent documents"
            subtitle={`${documentPage?.total ?? 0} in the knowledge base`}
            className="lg:col-span-2"
            actions={
              <Link
                href="/admin/ingest"
                className="text-[12px] text-ink-muted transition-colors hover:text-ink"
              >
                Manage
              </Link>
            }
          >
            <DocumentsTable
              documents={documentPage?.documents ?? []}
              loading={documentsLoading}
              isRefreshing={documentsFetching && !documentsLoading}
            />
          </Card>

          <div className="space-y-4">
            <Card title="Categories" subtitle="Documents per category">
              <CategoryBars data={categories} emptyMessage="No documents categorised yet" />
            </Card>

            <Card title="Audience" subtitle="Who is using the assistant">
              <ul className="space-y-2.5">
                <li className="flex items-center justify-between text-[13px]">
                  <span className="flex items-center gap-2 text-ink-secondary">
                    <Users className="h-3.5 w-3.5 text-ink-faint" />
                    Registered
                  </span>
                  <span className="tnum font-medium text-ink">{stats?.users.registered ?? 0}</span>
                </li>
                <li className="flex items-center justify-between text-[13px]">
                  <span className="flex items-center gap-2 text-ink-secondary">
                    <Users className="h-3.5 w-3.5 text-ink-faint" />
                    Guests
                  </span>
                  <span className="tnum font-medium text-ink">{stats?.users.anonymous ?? 0}</span>
                </li>
                {(stats?.failedDocuments ?? 0) > 0 && (
                  <li className="flex items-center justify-between border-t border-hairline pt-2.5 text-[13px]">
                    <span className="flex items-center gap-2" style={{ color: 'var(--critical)' }}>
                      <AlertCircle className="h-3.5 w-3.5" />
                      Failed ingests
                    </span>
                    <span className="tnum font-medium" style={{ color: 'var(--critical)' }}>
                      {stats?.failedDocuments}
                    </span>
                  </li>
                )}
              </ul>
            </Card>
          </div>
        </div>

        <p className="pb-2 text-center text-[11px] text-ink-faint">
          {isFetching ? 'Refreshing…' : 'Updates every 30 seconds'}
        </p>
      </div>
    </AdminShell>
  )
}

export default function AdminDashboardPage() {
  return (
    <AdminGuard>
      <DashboardContent />
    </AdminGuard>
  )
}
