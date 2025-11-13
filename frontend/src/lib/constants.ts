// API Configuration
export const API_CONFIG = {
  BASE_URL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000',
  WS_URL: process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:8000',
  TIMEOUT: 30000,
  RETRY_ATTEMPTS: 3,
  RETRY_DELAY: 1000,
} as const

// Application Configuration
export const APP_CONFIG = {
  NAME: 'Eloquent AI Chatbot',
  VERSION: '1.0.0',
  ENVIRONMENT: process.env.NODE_ENV || 'development',
  ENABLE_ANALYTICS: process.env.NEXT_PUBLIC_ENABLE_ANALYTICS === 'true',
  ENABLE_DEBUG: process.env.NODE_ENV === 'development',
} as const

// File Upload Configuration
export const FILE_CONFIG = {
  MAX_SIZE: 10 * 1024 * 1024, // 10MB
  CHUNK_SIZE: 1024 * 1024, // 1MB chunks
  ALLOWED_TYPES: [
    'application/pdf',
    'application/msword',
    'text/plain',
    'text/markdown',
    'application/json',
  ] as const,
  ALLOWED_EXTENSIONS: [
    'pdf',
    'doc',
    'docx',
    'txt',
    'md',
    'json',
  ] as const,
} as const

// Authentication Configuration
export const AUTH_CONFIG = {
  USER_KEY: 'user',
  SESSION_TIMEOUT: 24 * 60 * 60 * 1000, // 24 hours
  REFRESH_THRESHOLD: 5 * 60 * 1000, // 5 minutes before expiry
  COOKIE_NAME: 'auth_token',
  COOKIE_OPTIONS: {
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict' as const,
    path: '/',
  },
} as const

// Chat Configuration
export const CHAT_CONFIG = {
  MAX_MESSAGE_LENGTH: 4000,
  MAX_MESSAGES_PER_SESSION: 1000,
  TYPING_INDICATOR_DELAY: 500,
  MESSAGE_RETRY_ATTEMPTS: 3,
  STREAM_RECONNECT_DELAY: 2000,
  STREAM_MAX_RECONNECTS: 5,
} as const

// UI Configuration
export const UI_CONFIG = {
  ANIMATION_DURATION: 300,
  DEBOUNCE_DELAY: 300,
  THROTTLE_DELAY: 100,
  TOAST_DURATION: 5000,
  MODAL_ANIMATION_DURATION: 200,
} as const

// Pagination Configuration
export const PAGINATION_CONFIG = {
  DEFAULT_PAGE_SIZE: 20,
  MAX_PAGE_SIZE: 100,
  PAGE_SIZE_OPTIONS: [10, 20, 50, 100] as const,
} as const

// Validation Configuration
export const VALIDATION_CONFIG = {
  PASSWORD_MIN_LENGTH: 8,
  USERNAME_MIN_LENGTH: 3,
  USERNAME_MAX_LENGTH: 30,
  EMAIL_REGEX: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  PASSWORD_REGEX: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
  USERNAME_REGEX: /^[a-zA-Z0-9_-]+$/,
} as const

// HTTP Status Codes
export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  NO_CONTENT: 204,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE_ENTITY: 422,
  INTERNAL_SERVER_ERROR: 500,
  BAD_GATEWAY: 502,
  SERVICE_UNAVAILABLE: 503,
} as const

// Error Messages
export const ERROR_MESSAGES = {
  NETWORK_ERROR: 'Network error occurred. Please check your connection.',
  UNAUTHORIZED: 'You are not authorized to perform this action.',
  SESSION_EXPIRED: 'Your session has expired. Please log in again.',
  VALIDATION_ERROR: 'Please check your input and try again.',
  SERVER_ERROR: 'Server error occurred. Please try again later.',
  FILE_TOO_LARGE: `File size must be less than ${FILE_CONFIG.MAX_SIZE / (1024 * 1024)}MB`,
  INVALID_FILE_TYPE: 'File type not supported.',
  UPLOAD_FAILED: 'File upload failed. Please try again.',
  CHAT_ERROR: 'Failed to send message. Please try again.',
  STREAM_ERROR: 'Connection lost. Attempting to reconnect...',
} as const

// Success Messages
export const SUCCESS_MESSAGES = {
  LOGIN_SUCCESS: 'Successfully logged in',
  LOGOUT_SUCCESS: 'Successfully logged out',
  REGISTER_SUCCESS: 'Account created successfully',
  PROFILE_UPDATED: 'Profile updated successfully',
  PASSWORD_CHANGED: 'Password changed successfully',
  FILE_UPLOADED: 'File uploaded successfully',
  MESSAGE_SENT: 'Message sent successfully',
  DOCUMENT_DELETED: 'Document deleted successfully',
  DOCUMENT_REINDEXED: 'Document reindexing started',
} as const

// Route Paths
export const ROUTES = {
  HOME: '/',
  LOGIN: '/login',
  REGISTER: '/sign-up',
  DASHBOARD: '/dashboard',
  ADMIN: '/admin',
  ADMIN_INGEST: '/admin/ingest',
  ADMIN_CHAT: '/admin/chat',
  CHAT: '/chat',
  PROFILE: '/profile',
  SETTINGS: '/settings',
} as const

// API Endpoints
export const API_ENDPOINTS = {
  // Auth
  AUTH: {
    LOGIN: '/auth/login',
    REGISTER: '/auth/register',
    LOGOUT: '/auth/logout',
    REFRESH: '/auth/refresh',
    ME: '/auth/me',
    CHANGE_PASSWORD: '/auth/change-password',
    RESET_PASSWORD: '/auth/reset-password',
    REQUEST_RESET: '/auth/request-password-reset',
  },
  // Sessions
  SESSIONS: {
    LIST: '/sessions',
    CREATE: '/sessions',
    GET: (id: string) => `/sessions/${id}`,
    UPDATE: (id: string) => `/sessions/${id}`,
    DELETE: (id: string) => `/sessions/${id}`,
  },
  // Chat
  CHAT: {
    HISTORY: (sessionId: string) => `/chat/${sessionId}/history`,
    MESSAGE: (sessionId: string) => `/chat/${sessionId}/message`,
    STREAM: (sessionId: string) => `/chat/${sessionId}/message/stream`,
    CANCEL: (sessionId: string, messageId: string) => 
      `/chat/${sessionId}/message/${messageId}/cancel`,
    SEARCH: '/chat/search',
    EXPORT: (sessionId: string) => `/chat/${sessionId}/export`,
    STATS: (sessionId: string) => `/chat/${sessionId}/stats`,
  },
  // Admin Ingest
  ADMIN_INGEST: {
    PRESIGN: '/admin/ingest/presign',
    COMPLETE: (documentId: string) => `/admin/ingest/complete/${documentId}`,
    TEXT: '/admin/ingest/text',
    DOCUMENTS: '/admin/ingest/documents',
    DOCUMENT: (id: string) => `/admin/ingest/documents/${id}`,
    REINDEX: (id: string) => `/admin/ingest/reindex/${id}`,
    BULK_DELETE: '/admin/ingest/bulk-delete',
    BULK_REINDEX: '/admin/ingest/bulk-reindex',
    SEARCH: '/admin/ingest/search',
    STATS: '/admin/ingest/stats',
    CATEGORIES: '/admin/ingest/categories',
    CATEGORY: (name: string) => `/admin/ingest/categories/${encodeURIComponent(name)}`,
    EXPORT: '/admin/ingest/export',
  },
  // Health
  HEALTH: '/health',
} as const

// Local Storage Keys (non-sensitive data only)
export const STORAGE_KEYS = {
  USER: AUTH_CONFIG.USER_KEY,
  THEME: 'theme',
  LANGUAGE: 'language',
  SIDEBAR_COLLAPSED: 'sidebar_collapsed',
  CHAT_SETTINGS: 'chat_settings',
} as const

// Theme Configuration
export const THEME_CONFIG = {
  DEFAULT: 'light',
  OPTIONS: ['light', 'dark', 'system'] as const,
} as const

// File Type Icons
export const FILE_TYPE_ICONS = {
  pdf: '📄',
  doc: '📝',
  docx: '📝',
  txt: '📄',
  md: '📋',
  json: '🔧',
  default: '📄',
} as const

// Status Colors (DaisyUI classes)
export const STATUS_COLORS = {
  pending: 'warning',
  processing: 'info',
  indexed: 'success',
  failed: 'error',
  created: 'info',
  streaming: 'info',
  done: 'success',
  cancelled: 'warning',
} as const

// Status Icons
export const STATUS_ICONS = {
  pending: '⏳',
  processing: '⚙️',
  indexed: '✅',
  failed: '❌',
  created: '📝',
  streaming: '💬',
  done: '✅',
  cancelled: '⏹️',
} as const

// Animation Classes
export const ANIMATION_CLASSES = {
  FADE_IN: 'animate-fade-in',
  SLIDE_UP: 'animate-slide-up',
  PULSE_SLOW: 'animate-pulse-slow',
  SPIN: 'animate-spin',
} as const

// Breakpoints (matching Tailwind)
export const BREAKPOINTS = {
  SM: 640,
  MD: 768,
  LG: 1024,
  XL: 1280,
  '2XL': 1536,
} as const
