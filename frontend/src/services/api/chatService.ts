import { apiClient } from '../apiClient'
import { API_ENDPOINTS, buildApiUrl } from '@/lib/api-endpoints'
import type { 
  ChatMessageRequest,
  ChatMessageResponse,
  AnonymousMessage,
  AnonymousSession,
  PaginatedResponse
} from '@/types/api'

// Error handling utility
const handleApiError = (error: unknown, defaultMessage: string): never => {
  console.error(defaultMessage, error)
  
  if (error && typeof error === 'object' && 'response' in error) {
    const apiError = error as { response?: { data?: { detail?: string } } }
    const errorMessage = apiError.response?.data?.detail || defaultMessage
    throw new Error(errorMessage)
  }
  
  throw new Error(defaultMessage)
}

/**
 * Send a message to a chat session
 */
export const sendChatMessage = async (
  sessionId: string, 
  request: ChatMessageRequest
): Promise<ChatMessageResponse> => {
  try {
    const response = await apiClient.post<ChatMessageResponse>(
      API_ENDPOINTS.CHAT.SEND_MESSAGE(sessionId), 
      request
    )
    return response
  } catch (error) {
    return handleApiError(error, 'Failed to send message')
  }
}

/**
 * Get chat history for a session
 */
export const getChatHistory = async (
  sessionId: string, 
  page: number = 1, 
  limit: number = 25
): Promise<PaginatedResponse<AnonymousMessage>> => {
  try {
    const url = buildApiUrl(API_ENDPOINTS.CHAT.GET_HISTORY(sessionId), { page, limit })
    const response = await apiClient.get<AnonymousMessage[]>(url)
    
    // Backend returns array directly, we'll wrap it in pagination format
    // In a real implementation, backend should return paginated response
    return {
      data: response,
      total: response.length,
      page,
      limit,
      has_next: response.length === limit,
      has_prev: page > 1
    }
  } catch (error) {
    return handleApiError(error, 'Failed to get chat history')
  }
}

/**
 * Create a new chat session
 * Best practice: require caller to provide userId (prevents accidental anonymous sessions).
 * Falls back to localStorage (rag_user_id) for resilience.
 */
export const createChatSession = async (
  title: string = 'New Conversation',
  userId?: string
): Promise<AnonymousSession> => {
  // Resolve user id
  const resolvedUserId =
    userId ||
    (typeof window !== 'undefined' ? localStorage.getItem('rag_user_id') || undefined : undefined)

  if (!resolvedUserId) {
    // Surface a clear error - upstream can handle with toast/UI
    throw new Error('Cannot create session: missing userId')
  }

  // Let apiClient normalize and throw ApiError; don't swallow here
  const response = await apiClient.post<AnonymousSession>(API_ENDPOINTS.SESSIONS.CREATE, {
    user_id: resolvedUserId,
    title,
  })
  return response
}

/**
 * Get user sessions with pagination
 */
export const getUserSessions = async (
  userId: string,
  page: number = 1,
  limit: number = 10
): Promise<PaginatedResponse<AnonymousSession>> => {
  try {
    const url = buildApiUrl(API_ENDPOINTS.SESSIONS.LIST, { user_id: userId, page, limit })
    const response = await apiClient.get<AnonymousSession[]>(url)
    
    // Backend returns array directly, we'll wrap it in pagination format
    return {
      data: response,
      total: response.length,
      page,
      limit,
      has_next: response.length === limit,
      has_prev: page > 1
    }
  } catch (error) {
    return handleApiError(error, 'Failed to get sessions')
  }
}

/**
 * Update session title
 */
export const updateChatSession = async (
  sessionId: string, 
  title: string
): Promise<AnonymousSession> => {
  try {
    const response = await apiClient.put<AnonymousSession>(
      API_ENDPOINTS.SESSIONS.UPDATE(sessionId), 
      { title }
    )
    return response
  } catch (error) {
    return handleApiError(error, 'Failed to update session')
  }
}

/**
 * Delete a session
 */
export const deleteChatSession = async (sessionId: string): Promise<void> => {
  try {
    await apiClient.delete(API_ENDPOINTS.SESSIONS.DELETE(sessionId))
  } catch (error) {
    return handleApiError(error, 'Failed to delete session')
  }
}
