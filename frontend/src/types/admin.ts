/** Shapes returned by the admin dashboard endpoints on the FastAPI backend. */

export interface AdminDocument {
  id: string
  title: string
  category: string | null
  doc_type: string
  status: string
  s3_path: string | null
  created_at: string
  indexed_at: string | null
  error_message: string | null
  total_chunks: number
  embedding_model: string | null
  chunking_strategy: string | null
  file_size: number
  content_type: string | null
  uploaded_by: string | null
  metadata: Record<string, unknown>
}

export interface AdminDocumentPage {
  documents: AdminDocument[]
  total: number
  page: number
  limit: number
  pages: number
}

export interface IngestActivityPoint {
  date: string
  uploaded: number
  processed: number
  failed: number
}

export interface MessageActivityPoint {
  date: string
  user: number
  bot: number
  sessions: number
}

export interface AdminStats {
  totalDocuments: number
  pendingDocuments: number
  processingDocuments: number
  indexedDocuments: number
  failedDocuments: number
  totalSize: number
  totalChunks: number
  categoryCounts: Record<string, number>
  recentActivity: IngestActivityPoint[]
  messageActivity: MessageActivityPoint[]
  conversations: {
    totalSessions: number
    totalMessages: number
    userMessages: number
    botMessages: number
    avgMessagesPerSession: number
  }
  users: {
    total: number
    anonymous: number
    registered: number
  }
  indexHealth: {
    indexedRatio: number
    avgChunksPerDocument: number
  }
  generatedAt: string
}
