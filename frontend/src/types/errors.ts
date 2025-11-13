// Base Error Classes
export class AppError extends Error {
  public readonly code: string
  public readonly statusCode: number
  public readonly isOperational: boolean

  constructor(
    message: string,
    code = 'UNKNOWN_ERROR',
    statusCode = 500,
    isOperational = true,
  ) {
    super(message)
    this.name = this.constructor.name
    this.code = code
    this.statusCode = statusCode
    this.isOperational = isOperational

    Error.captureStackTrace(this, this.constructor)
  }
}

// Specific Error Types
export class ValidationError extends AppError {
  public readonly field?: string

  constructor(message: string, field?: string) {
    super(message, 'VALIDATION_ERROR', 400)
    this.field = field
  }
}

export class NetworkError extends AppError {
  constructor(message = 'Network error occurred') {
    super(message, 'NETWORK_ERROR', 0)
  }
}

export class AuthError extends AppError {
  constructor(message = 'Authentication failed') {
    super(message, 'AUTH_ERROR', 401)
  }
}

export class AuthorizationError extends AppError {
  constructor(message = 'Access denied') {
    super(message, 'AUTHORIZATION_ERROR', 403)
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'Resource not found') {
    super(message, 'NOT_FOUND_ERROR', 404)
  }
}

export class ConflictError extends AppError {
  constructor(message = 'Resource conflict') {
    super(message, 'CONFLICT_ERROR', 409)
  }
}

export class RateLimitError extends AppError {
  constructor(message = 'Rate limit exceeded') {
    super(message, 'RATE_LIMIT_ERROR', 429)
  }
}

export class ServerError extends AppError {
  constructor(message = 'Internal server error') {
    super(message, 'SERVER_ERROR', 500)
  }
}

export class FileUploadError extends AppError {
  public readonly fileName?: string

  constructor(message: string, fileName?: string) {
    super(message, 'FILE_UPLOAD_ERROR', 400)
    this.fileName = fileName
  }
}

export class StreamError extends AppError {
  constructor(message = 'Stream connection error') {
    super(message, 'STREAM_ERROR', 0)
  }
}

export class TimeoutError extends AppError {
  constructor(message = 'Request timeout') {
    super(message, 'TIMEOUT_ERROR', 408)
  }
}

// Error Handler Types
export interface ErrorInfo {
  message: string
  code: string
  statusCode: number
  timestamp: string
  requestId?: string
  userId?: string
  stack?: string
}

export interface ErrorBoundaryState {
  hasError: boolean
  error: Error | null
  errorInfo: ErrorInfo | null
}

export interface ErrorHandlerOptions {
  showToast?: boolean
  logError?: boolean
  fallbackMessage?: string
  onError?: (error: AppError) => void
}

// Validation Error Types
export interface ValidationErrorDetails {
  field: string
  message: string
  code: string
  value?: unknown
}

export interface FormValidationError extends AppError {
  details: ValidationErrorDetails[]
}

// API Error Response Types
export interface ApiErrorResponse {
  error: {
    message: string
    code: string
    details?: Record<string, unknown>
  }
  timestamp: string
  path: string
  requestId?: string
}

// Error Recovery Types
export interface ErrorRecoveryAction {
  label: string
  action: () => void
  primary?: boolean
}

export interface RecoverableError extends AppError {
  recoveryActions?: ErrorRecoveryAction[]
}

// Error Reporting Types
export interface ErrorReport {
  error: ErrorInfo
  userAgent: string
  url: string
  userId?: string
  sessionId?: string
  additionalContext?: Record<string, unknown>
}

// Error Boundary Props
export interface ErrorBoundaryProps {
  fallback?: React.ComponentType<{ error: Error; retry: () => void }>
  onError?: (error: Error, errorInfo: React.ErrorInfo) => void
  children: React.ReactNode
}

// Global Error Handler Types
export type ErrorHandler = (error: AppError) => void

export interface GlobalErrorHandlerConfig {
  defaultHandler: ErrorHandler
  handlers: Map<string, ErrorHandler>
  enableLogging: boolean
  enableReporting: boolean
}
