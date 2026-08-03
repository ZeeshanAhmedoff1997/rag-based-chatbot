'use client'

import { useQuery } from '@tanstack/react-query'
import { apiClient } from '@/services/apiClient'
import type { AdminDocumentPage, AdminStats } from '@/types/admin'

export function useAdminStats(days = 14) {
  return useQuery<AdminStats>({
    queryKey: ['admin', 'stats', days],
    queryFn: () => apiClient.get<AdminStats>('/admin/ingest/stats', { params: { days } }),
    // Keep the previous render while refetching so the dashboard never
    // flashes skeletons or jumps layout on an interval refresh.
    placeholderData: (previous) => previous,
    refetchInterval: 30_000,
    staleTime: 15_000,
    retry: false,
  })
}

export function useAdminDocuments(page = 1, limit = 8, status?: string) {
  return useQuery<AdminDocumentPage>({
    queryKey: ['admin', 'documents', page, limit, status ?? 'all'],
    queryFn: () =>
      apiClient.get<AdminDocumentPage>('/admin/ingest/documents', {
        params: { page, limit, ...(status ? { status } : {}) },
      }),
    placeholderData: (previous) => previous,
    refetchInterval: 30_000,
    staleTime: 15_000,
    retry: false,
  })
}
