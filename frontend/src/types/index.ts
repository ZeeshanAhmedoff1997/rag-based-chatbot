// Re-export all types from individual modules
export * from './api'
export * from './auth'
export * from './chat'
export * from './document'
export * from './ui'
export * from './hooks'
export * from './errors'

// Utility Types
export type Optional<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>
export type RequiredFields<T, K extends keyof T> = T & Required<Pick<T, K>>
export type Nullable<T> = T | null
export type Maybe<T> = T | undefined
export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P]
}

// Environment Configuration
export interface AppEnvironment {
  NODE_ENV: 'development' | 'staging' | 'production'
  API_URL: string
  WS_URL: string
  ENABLE_ANALYTICS: boolean
  ENABLE_DEBUG: boolean
  VERSION: string
}

// Global State Types
export interface GlobalState {
  auth: {
    user: import('./auth').User | null
    isAuthenticated: boolean
    isLoading: boolean
  }
  ui: {
    theme: 'light' | 'dark' | 'system'
    sidebarCollapsed: boolean
    notifications: import('./ui').Toast[]
  }
  chat: {
    currentSession: import('./chat').ChatSession | null
    sessions: import('./chat').ChatSession[]
  }
}

// Route Parameters
export interface RouteParams {
  sessionId?: string
  documentId?: string
  userId?: string
}

// Search and Filter Types
export interface SearchFilters {
  query?: string
  category?: string
  status?: string
  dateFrom?: string
  dateTo?: string
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
}

export interface PaginationParams {
  page: number
  limit: number
  offset?: number
}

// Feature Flags
export interface FeatureFlags {
  enableStreaming: boolean
  enableFileUpload: boolean
  enableAnalytics: boolean
  enableNotifications: boolean
  enableDarkMode: boolean
}

// Metadata Types
export interface Metadata {
  title?: string
  description?: string
  keywords?: string[]
  author?: string
  robots?: string
  canonical?: string
  ogImage?: string
}

// Configuration Types
export interface AppConfig {
  api: {
    baseUrl: string
    timeout: number
    retryAttempts: number
  }
  upload: {
    maxFileSize: number
    allowedTypes: string[]
    chunkSize: number
  }
  chat: {
    maxMessageLength: number
    streamTimeout: number
    reconnectAttempts: number
  }
  ui: {
    animationDuration: number
    toastDuration: number
    debounceDelay: number
  }
}