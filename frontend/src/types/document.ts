// Document Types
export interface Document {
  id: string
  company_id?: string
  title: string
  category?: string
  s3_path?: string
  status: DocumentStatus
  content?: string
  doc_type?: string
  source?: string
  error_message?: string
  total_chunks?: number
  vector_ids?: string[]
  embedding_model?: string
  chunking_strategy?: string
  doc_metadata: Record<string, unknown>
  created_at: string
  indexed_at?: string
}

export enum DocumentStatus {
  PENDING = 'pending',
  PROCESSING = 'processing',
  INDEXED = 'indexed',
  FAILED = 'failed',
}

// Document Upload Types
export interface PresignRequest {
  file_name: string
  content_type: string
  category: string
}

export interface PresignResponse {
  upload: {
    url: string
    fields: Record<string, string>
  }
  document_id: string
}

export interface CompleteUploadRequest {
  document_id: string
}

export interface IngestTextRequest {
  content: string
  title: string
  category?: string
  content_type?: string
}

/**
 * Mirrors the flat payload from `GET /admin/ingest/status/{id}` — the backend
 * returns the fields at the top level, not nested under `document`.
 */
export interface DocumentStatusResponse {
  document_id: string
  title: string
  category?: string | null
  status: string
  created_at: string
  indexed_at?: string | null
  error_message?: string | null
  total_chunks?: number | null
  embedding_model?: string | null
  chunking_strategy?: string | null
  metadata?: Record<string, unknown>
}

// Document Management Types
export interface DocumentListRequest {
  page?: number
  limit?: number
  status?: DocumentStatus
  category?: string
  search?: string
  sort_by?: 'created_at' | 'title' | 'status'
  sort_order?: 'asc' | 'desc'
}

export interface DocumentListResponse {
  documents: Document[]
  total: number
  page: number
  pages: number
  limit: number
}

export interface BulkActionRequest {
  document_ids: string[]
  action: 'delete' | 'reindex'
}

export interface BulkActionResponse {
  success_count: number
  failed_count: number
  failed_ids: string[]
  message: string
}

// Document Search Types
export interface DocumentSearchRequest {
  query: string
  filters?: {
    category?: string
    status?: DocumentStatus
    date_from?: string
    date_to?: string
  }
  limit?: number
  offset?: number
}

export interface DocumentSearchResponse {
  documents: Document[]
  total: number
  query: string
}

// Document Statistics Types
export interface DocumentStats {
  total_documents: number
  pending_documents: number
  processing_documents: number
  indexed_documents: number
  failed_documents: number
  total_size: number
  category_counts: Record<string, number>
  recent_activity: Array<{
    date: string
    uploaded: number
    processed: number
    failed: number
  }>
}

// Category Management Types
export interface Category {
  name: string
  document_count: number
  created_at: string
}

export interface CreateCategoryRequest {
  name: string
}

// Document Export Types
export interface DocumentExportRequest {
  format: 'csv' | 'json' | 'xlsx'
  filters?: {
    category?: string
    status?: DocumentStatus
    date_from?: string
    date_to?: string
  }
}

// File Upload State Types
export interface FileUploadState {
  file?: File
  progress: number
  status: 'idle' | 'uploading' | 'processing' | 'success' | 'error'
  error?: string
  document_id?: string
}

export interface FileValidationResult {
  isValid: boolean
  error?: string
  warnings?: string[]
}

// Document Processing Types
export interface ProcessingJob {
  id: string
  document_id: string
  status: 'queued' | 'processing' | 'completed' | 'failed'
  progress: number
  error_message?: string
  started_at?: string
  completed_at?: string
}
