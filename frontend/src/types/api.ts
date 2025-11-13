// Backend API Response Types
export interface ApiResponse<T = any> {
  data?: T
  message?: string
  error?: string
}

// Anonymous User Types
export interface AnonymousUser {
  id: string
  is_anonymous: boolean
  is_admin: boolean
  created_at: string
}

export interface AnonymousSession {
  id: string
  user_id: string
  title: string
  created_at: string
  updated_at: string
}

export interface AnonymousMessage {
  id: string
  session_id: string
  role: 'user' | 'bot' | 'system'
  content: string
  created_at: string
}

// Initialize Response from Backend
export interface InitializeResponse {
  user: AnonymousUser
  sessions: AnonymousSession[]
  messages: AnonymousMessage[]
}

// Initialize Request
export interface InitializeRequest {
  user_id?: string
}

// Chat Request/Response Types
export interface ChatMessageRequest {
  text: string
  top_k?: number
  filters?: Record<string, any>
}

export interface ChatMessageResponse {
  user_message: AnonymousMessage
  assistant_message: AnonymousMessage
  context_documents?: Record<string, unknown>[]
}

// Pagination Types
export interface PaginatedResponse<T> {
  data: T[]
  total: number
  page: number
  limit: number
  has_next: boolean
  has_prev: boolean
}

// Error Types
export interface ApiError {
  detail: string | { [key: string]: string[] }
  status_code?: number
}

// API Client Configuration Types
export interface ApiClientConfig {
  baseURL: string
  timeout?: number
  headers?: Record<string, string>
}

export interface RequestConfig {
  headers?: Record<string, string>
  timeout?: number
  retries?: number
}

// Upload Types
export interface PresignedUploadData {
  url: string
  fields: Record<string, string>
}

export interface UploadProgress {
  loaded: number
  total: number
  percentage: number
}

// Authentication Request/Response Types
export interface LoginRequest {
  email: string
  password: string
}

export interface RegisterRequest {
  email: string
  password: string
}

export interface TokenResponse {
  access_token: string
  refresh_token: string
  token_type: string
}

export interface ClaimRequest {
  anon_user_id: string
}

export interface ClaimResponse {
  ok: boolean
  reassign_count: number
}