// Chat Session Types
export interface ChatSession {
  id: string
  user_id: string
  company_id?: string
  title: string
  session_metadata: Record<string, unknown>
  created_at: string
  updated_at: string
}

export interface CreateSessionRequest {
  title: string
}

export interface UpdateSessionRequest {
  title?: string
  session_metadata?: Record<string, unknown>
}

// Message Types
export interface Message {
  id: string
  session_id: string
  role: MessageRole
  content?: string
  content_partial?: string
  status: MessageStatus
  vector_refs?: string[]
  model?: string
  tokens?: number
  stream_version: number
  created_at: string
  updated_at: string
  display_content: string
}

export enum MessageRole {
  USER = 'USER',
  BOT = 'BOT',
  SYSTEM = 'SYSTEM',
}

export enum MessageStatus {
  CREATED = 'CREATED',
  STREAMING = 'STREAMING',
  DONE = 'DONE',
  FAILED = 'FAILED',
  CANCELLED = 'CANCELLED',
}

// Chat Request Types
export interface ChatRequest {
  message: string
  session_id?: string
}

export interface StreamingChatRequest {
  message: string
}

export interface CancelMessageRequest {
  message_id: string
}

// Streaming Event Types
export interface StreamingEvent {
  event: string
  data: StreamingEventData
}

export interface StreamingEventData {
  type: string
}

export interface UserMessageEventData extends StreamingEventData {
  type: 'user_message'
  message_id: string
  content: string
}

export interface MessageStartEventData extends StreamingEventData {
  type: 'message_start'
  message_id: string
}

export interface RetrievalCompleteEventData extends StreamingEventData {
  type: 'retrieval_complete'
  message_id: string
  context_count: number
}

export interface TokenEventData extends StreamingEventData {
  type: 'token'
  message_id: string
  token: string
  partial_content: string
}

export interface DoneEventData extends StreamingEventData {
  type: 'done'
  message_id: string
  final_content: string
  model: string
  tokens: number
}

export interface ErrorEventData extends StreamingEventData {
  type: 'error'
  message_id?: string
  error: string
}

export interface CancelledEventData extends StreamingEventData {
  type: 'cancelled'
  message_id: string
}

// Chat Statistics Types
export interface ConversationStats {
  messageCount: number
  tokenCount: number
  averageResponseTime: number
  createdAt: string
  lastActivity: string
}

// Chat Search Types
export interface ChatSearchRequest {
  query: string
  session_id?: string
  limit?: number
  offset?: number
}

export interface ChatSearchResponse {
  messages: Message[]
  total: number
  query: string
}

// Chat Export Types
export interface ChatExportRequest {
  session_id: string
  format: 'json' | 'txt' | 'pdf'
  include_metadata?: boolean
}

// Chat State Types
export interface ChatState {
  currentSession: ChatSession | null
  messages: Message[]
  isLoading: boolean
  isStreaming: boolean
  error: string | null
  streamingMessageId: string | null
}

export interface ChatSettings {
  autoScroll: boolean
  showTimestamps: boolean
  enableNotifications: boolean
  theme: 'light' | 'dark' | 'auto'
}
