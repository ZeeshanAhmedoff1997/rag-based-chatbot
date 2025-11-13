/**
 * Centralized API endpoint constants
 * All API URLs should be defined here for consistency and maintainability
 */

// Base endpoints
export const API_ENDPOINTS = {
  // Authentication endpoints
  AUTH: {
    ANONYMOUS_INITIALIZE: '/auth/anonymous/initialize',
    ANONYMOUS_CREATE: '/auth/anonymous',
    ME: '/auth/me',
    LOGIN: '/auth/login',
    REGISTER: '/auth/register',
    REFRESH: '/auth/refresh',
    CLAIM: '/auth/claim',
  },

  // Chat endpoints
  CHAT: {
    SEND_MESSAGE: (sessionId: string) => `/chat/${sessionId}/message`,
    GET_HISTORY: (sessionId: string) => `/chat/${sessionId}/history`,
    STREAM_MESSAGE: (sessionId: string) => `/chat/${sessionId}/message/stream`,
    CANCEL_MESSAGE: (sessionId: string, messageId: string) => 
      `/chat/${sessionId}/message/${messageId}/cancel`,
  },

  // Session endpoints
  SESSIONS: {
    LIST: '/sessions',
    CREATE: '/sessions',
    GET: (sessionId: string) => `/sessions/${sessionId}`,
    UPDATE: (sessionId: string) => `/sessions/${sessionId}`,
    DELETE: (sessionId: string) => `/sessions/${sessionId}`,
  },

  // Health check
  HEALTH: '/health',
} as const

// Query parameter builders
export const buildQueryParams = (params: Record<string, string | number | boolean | undefined>): string => {
  const searchParams = new URLSearchParams()
  
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      searchParams.append(key, String(value))
    }
  })
  
  const queryString = searchParams.toString()
  return queryString ? `?${queryString}` : ''
}

// API URL builders with query params
export const buildApiUrl = (endpoint: string, params?: Record<string, string | number | boolean | undefined>): string => {
  const queryString = params ? buildQueryParams(params) : ''
  return `${endpoint}${queryString}`
}
