import { apiClient } from './apiClient'
import {
  Document,
  PresignRequest,
  PresignResponse,
  CompleteUploadRequest,
  IngestTextRequest,
  DocumentStatusResponse,
} from '@/types'

class IngestService {
  // S3 Presigned Upload Flow
  async createPresignedUpload(
    fileName: string,
    contentType: string,
    category: string,
  ): Promise<PresignResponse> {
    const request: PresignRequest = {
      file_name: fileName,
      content_type: contentType,
      category,
    }
    
    return apiClient.post<PresignResponse>('/admin/ingest/presign', request)
  }

  async uploadToS3(
    presignedData: PresignResponse['upload'],
    file: File,
    onProgress?: (progress: number) => void,
  ): Promise<void> {
    await apiClient.uploadToS3(presignedData, file, onProgress)
  }

  async completeUpload(documentId: string): Promise<DocumentStatusResponse> {
    const request: CompleteUploadRequest = { document_id: documentId }
    return apiClient.post<DocumentStatusResponse>(`/admin/ingest/complete/${documentId}`, request)
  }

  // Complete file upload flow
  async uploadFile(
    file: File,
    category: string,
    onProgress?: (progress: number) => void,
  ): Promise<string> {
    // Step 1: Get presigned URL
    const presignResponse = await this.createPresignedUpload(
      file.name,
      file.type,
      category,
    )

    // Step 2: Upload to S3
    await this.uploadToS3(presignResponse.upload, file, onProgress)

    // Step 3: Complete the upload
    await this.completeUpload(presignResponse.document_id)

    return presignResponse.document_id
  }

  // Text ingestion
  async ingestText(data: IngestTextRequest): Promise<DocumentStatusResponse> {
    return apiClient.post<DocumentStatusResponse>('/admin/ingest/text', data)
  }

  // Document management
  async getDocuments(
    page = 1,
    limit = 20,
    status?: string,
    category?: string,
  ): Promise<{
    documents: Document[]
    total: number
    page: number
    pages: number
  }> {
    const params: Record<string, any> = { page, limit }
    if (status) params.status = status
    if (category) params.category = category

    return apiClient.get('/admin/ingest/documents', { params })
  }

  async getDocument(documentId: string): Promise<DocumentStatusResponse> {
    return apiClient.get<DocumentStatusResponse>(`/admin/ingest/documents/${documentId}`)
  }

  async deleteDocument(documentId: string): Promise<void> {
    await apiClient.delete(`/admin/ingest/documents/${documentId}`)
  }

  async reindexDocument(documentId: string): Promise<DocumentStatusResponse> {
    return apiClient.post<DocumentStatusResponse>(`/admin/ingest/reindex/${documentId}`)
  }

  // Bulk operations
  async bulkDelete(documentIds: string[]): Promise<{ deleted: number; failed: string[] }> {
    return apiClient.post('/admin/ingest/bulk-delete', { document_ids: documentIds })
  }

  async bulkReindex(documentIds: string[]): Promise<{ queued: number; failed: string[] }> {
    return apiClient.post('/admin/ingest/bulk-reindex', { document_ids: documentIds })
  }

  // Search documents
  async searchDocuments(
    query: string,
    filters?: {
      category?: string
      status?: string
      dateFrom?: string
      dateTo?: string
    },
  ): Promise<Document[]> {
    const params: Record<string, any> = { q: query }
    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        if (value) params[key] = value
      })
    }

    return apiClient.get<Document[]>('/admin/ingest/search', { params })
  }

  // Statistics
  async getIngestStats(): Promise<{
    totalDocuments: number
    pendingDocuments: number
    processingDocuments: number
    indexedDocuments: number
    failedDocuments: number
    totalSize: number
    categoryCounts: Record<string, number>
    recentActivity: Array<{
      date: string
      uploaded: number
      processed: number
      failed: number
    }>
  }> {
    return apiClient.get('/admin/ingest/stats')
  }

  // Categories
  async getCategories(): Promise<string[]> {
    return apiClient.get<string[]>('/admin/ingest/categories')
  }

  async createCategory(name: string): Promise<void> {
    await apiClient.post('/admin/ingest/categories', { name })
  }

  async deleteCategory(name: string): Promise<void> {
    await apiClient.delete(`/admin/ingest/categories/${encodeURIComponent(name)}`)
  }

  // Export
  async exportDocuments(
    format: 'csv' | 'json' = 'csv',
    filters?: {
      category?: string
      status?: string
      dateFrom?: string
      dateTo?: string
    },
  ): Promise<Blob> {
    const params: Record<string, any> = { format }
    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        if (value) params[key] = value
      })
    }

    return apiClient.get('/admin/ingest/export', {
      params,
      responseType: 'blob',
    })
  }

  // Utility methods
  getStatusColor(status: string): string {
    switch (status) {
      case 'pending':
        return 'warning'
      case 'processing':
        return 'info'
      case 'indexed':
        return 'success'
      case 'failed':
        return 'error'
      default:
        return 'neutral'
    }
  }

  getStatusIcon(status: string): string {
    switch (status) {
      case 'pending':
        return '⏳'
      case 'processing':
        return '⚙️'
      case 'indexed':
        return '✅'
      case 'failed':
        return '❌'
      default:
        return '❓'
    }
  }

  formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  isValidFileType(file: File): boolean {
    const allowedTypes = [
      'application/pdf',
      'application/msword',
      'text/plain',
      'text/markdown',
      'application/json',
    ]
    return allowedTypes.includes(file.type)
  }

  getFileTypeIcon(fileName: string): string {
    const ext = fileName.split('.').pop()?.toLowerCase()
    switch (ext) {
      case 'pdf':
        return '📄'
      case 'doc':
      case 'docx':
        return '📝'
      case 'txt':
        return '📄'
      case 'md':
        return '📋'
      case 'json':
        return '🔧'
      default:
        return '📄'
    }
  }
}

export const ingestService = new IngestService()
export default ingestService
