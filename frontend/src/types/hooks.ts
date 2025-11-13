import { User, AuthState } from './auth'
import { Message, ChatSession, StreamingEvent } from './chat'
import { FileUploadState } from './document'

// Auth Hook Types - UseAuthReturn is defined in auth.ts

// Chat Hook Types
export interface UseChatReturn {
  session: ChatSession | null
  messages: Message[]
  isLoading: boolean
  isStreaming: boolean
  error: string | null
  sendMessage: (message: string) => Promise<void>
  cancelMessage: (messageId: string) => Promise<void>
  clearMessages: () => void
  clearError: () => void
}

export interface UseChatStreamReturn {
  isConnected: boolean
  isStreaming: boolean
  error: string | null
  connect: (sessionId: string) => void
  disconnect: () => void
  sendMessage: (message: string) => Promise<void>
  onMessage: (callback: (event: StreamingEvent) => void) => void
  offMessage: (callback: (event: StreamingEvent) => void) => void
}

// Upload Hook Types
export interface UseUploadReturn {
  uploadState: FileUploadState
  uploadFile: (file: File, category: string) => Promise<string>
  uploadMultipleFiles: (files: File[], category: string) => Promise<string[]>
  resetUpload: () => void
  cancelUpload: () => void
}

// API Hook Types
export interface UseApiReturn<T> {
  data: T | null
  isLoading: boolean
  error: string | null
  refetch: () => Promise<void>
  mutate: (newData: T) => void
}

export interface UseApiOptions {
  immediate?: boolean
  onSuccess?: (data: unknown) => void
  onError?: (error: string) => void
}

// Pagination Hook Types
export interface UsePaginationReturn {
  currentPage: number
  pageSize: number
  totalPages: number
  totalItems: number
  hasNextPage: boolean
  hasPreviousPage: boolean
  goToPage: (page: number) => void
  goToNextPage: () => void
  goToPreviousPage: () => void
  setPageSize: (size: number) => void
}

export interface UsePaginationOptions {
  initialPage?: number
  initialPageSize?: number
  totalItems: number
}

// Local Storage Hook Types
export interface UseLocalStorageReturn<T> {
  value: T
  setValue: (value: T | ((prev: T) => T)) => void
  removeValue: () => void
}

// Debounce Hook Types
export interface UseDebounceReturn<T> {
  debouncedValue: T
  cancel: () => void
  flush: () => void
}

// Event Source Hook Types
export interface UseEventSourceReturn {
  eventSource: EventSource | null
  isConnected: boolean
  error: string | null
  connect: (url: string) => void
  disconnect: () => void
  addEventListener: (type: string, listener: (event: MessageEvent) => void) => void
  removeEventListener: (type: string, listener: (event: MessageEvent) => void) => void
}

// Form Hook Types
export interface UseFormReturn<T> {
  values: T
  errors: Partial<Record<keyof T, string>>
  touched: Partial<Record<keyof T, boolean>>
  isValid: boolean
  isSubmitting: boolean
  setValue: <K extends keyof T>(field: K, value: T[K]) => void
  setError: <K extends keyof T>(field: K, error: string) => void
  setTouched: <K extends keyof T>(field: K, touched: boolean) => void
  handleSubmit: (onSubmit: (values: T) => Promise<void> | void) => (e?: React.FormEvent) => void
  reset: (newValues?: Partial<T>) => void
  validate: () => boolean
}

export interface UseFormOptions<T> {
  initialValues: T
  validationSchema?: (values: T) => Partial<Record<keyof T, string>>
  onSubmit?: (values: T) => Promise<void> | void
}

// Theme Hook Types
export interface UseThemeReturn {
  theme: 'light' | 'dark' | 'system'
  isDark: boolean
  setTheme: (theme: 'light' | 'dark' | 'system') => void
  toggleTheme: () => void
}

// Media Query Hook Types
export interface UseMediaQueryReturn {
  matches: boolean
}

// Intersection Observer Hook Types
export interface UseIntersectionObserverReturn {
  ref: React.RefObject<Element>
  isIntersecting: boolean
  entry: IntersectionObserverEntry | null
}

export interface UseIntersectionObserverOptions {
  threshold?: number | number[]
  rootMargin?: string
  root?: Element | null
}

// Async Hook Types
export interface UseAsyncReturn<T, E = Error> {
  data: T | null
  error: E | null
  isLoading: boolean
  isSuccess: boolean
  isError: boolean
  execute: (...args: unknown[]) => Promise<T>
  reset: () => void
}

// SSE Hook Types (WebSocket removed - using SSE only)
export interface UseSSEReturn {
  eventSource: EventSource | null
  isConnected: boolean
  error: string | null
  connect: (url: string, params?: Record<string, string>) => void
  disconnect: () => void
  addEventListener: (type: string, listener: (event: MessageEvent) => void) => void
  removeEventListener: (type: string, listener: (event: MessageEvent) => void) => void
}

// Clipboard Hook Types
export interface UseClipboardReturn {
  copy: (text: string) => Promise<boolean>
  copied: boolean
  error: string | null
}

// Previous Value Hook Types
export interface UsePreviousReturn<T> {
  previous: T | undefined
}
