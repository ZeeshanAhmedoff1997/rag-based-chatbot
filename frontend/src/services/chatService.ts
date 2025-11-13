import { apiClient } from './apiClient'
import {
  ChatSession,
  Message,
  ChatRequest,
  StreamingChatRequest,
  StreamingEvent,
  StreamingEventData,
} from '@/types'

class ChatService {
  async createSession(title: string): Promise<ChatSession> {
    return apiClient.post<ChatSession>('/sessions', { title })
  }

  async getSessions(): Promise<ChatSession[]> {
    return apiClient.get<ChatSession[]>('/sessions')
  }

  async getSession(sessionId: string): Promise<ChatSession> {
    return apiClient.get<ChatSession>(`/sessions/${sessionId}`)
  }

  async deleteSession(sessionId: string): Promise<void> {
    await apiClient.delete(`/sessions/${sessionId}`)
  }

  async updateSession(sessionId: string, data: Partial<ChatSession>): Promise<ChatSession> {
    return apiClient.patch<ChatSession>(`/sessions/${sessionId}`, data)
  }

  async getMessages(sessionId: string, includeStreaming = true): Promise<Message[]> {
    return apiClient.get<Message[]>(`/chat/${sessionId}/history`, {
      params: { include_streaming: includeStreaming },
    })
  }

  async sendMessage(sessionId: string, message: string): Promise<Message> {
    const request: ChatRequest = { message, session_id: sessionId }
    return apiClient.post<Message>(`/chat/${sessionId}/message`, request)
  }

  async cancelMessage(sessionId: string, messageId: string): Promise<void> {
    await apiClient.post(`/chat/${sessionId}/message/${messageId}/cancel`)
  }

  // Streaming chat with SSE
  createStreamingConnection(
    sessionId: string,
    onMessage: (event: StreamingEvent) => void,
    onError: (error: Event) => void,
    onClose: () => void,
  ): EventSource {
    const eventSource = apiClient.createEventSource(`/chat/${sessionId}/message/stream`)

    eventSource.onmessage = (event) => {
      try {
        const data: StreamingEventData = JSON.parse(event.data)
        onMessage({ event: event.type, data })
      } catch (error) {
        console.error('Failed to parse SSE data:', error)
        onError(new Event('parse-error'))
      }
    }

    eventSource.addEventListener('user_message', (event) => {
      try {
        const data = JSON.parse((event as MessageEvent).data)
        onMessage({ event: 'user_message', data })
      } catch (error) {
        console.error('Failed to parse user_message:', error)
      }
    })

    eventSource.addEventListener('message_start', (event) => {
      try {
        const data = JSON.parse((event as MessageEvent).data)
        onMessage({ event: 'message_start', data })
      } catch (error) {
        console.error('Failed to parse message_start:', error)
      }
    })

    eventSource.addEventListener('retrieval_complete', (event) => {
      try {
        const data = JSON.parse((event as MessageEvent).data)
        onMessage({ event: 'retrieval_complete', data })
      } catch (error) {
        console.error('Failed to parse retrieval_complete:', error)
      }
    })

    eventSource.addEventListener('token', (event) => {
      try {
        const data = JSON.parse((event as MessageEvent).data)
        onMessage({ event: 'token', data })
      } catch (error) {
        console.error('Failed to parse token:', error)
      }
    })

    eventSource.addEventListener('done', (event) => {
      try {
        const data = JSON.parse((event as MessageEvent).data)
        onMessage({ event: 'done', data })
      } catch (error) {
        console.error('Failed to parse done:', error)
      }
    })

    eventSource.addEventListener('error', (event) => {
      try {
        const data = JSON.parse((event as MessageEvent).data)
        onMessage({ event: 'error', data })
      } catch (error) {
        console.error('Failed to parse error:', error)
      }
    })

    eventSource.addEventListener('cancelled', (event) => {
      try {
        const data = JSON.parse((event as MessageEvent).data)
        onMessage({ event: 'cancelled', data })
      } catch (error) {
        console.error('Failed to parse cancelled:', error)
      }
    })

    eventSource.onerror = onError
    eventSource.addEventListener('close', onClose)

    return eventSource
  }

  async sendStreamingMessage(
    sessionId: string,
    message: string,
    eventSource: EventSource,
  ): Promise<void> {
    const request: StreamingChatRequest = { message }
    
    // Send the message via POST to initiate streaming
    await apiClient.post(`/chat/${sessionId}/message/stream`, request)
  }

  // Utility methods
  formatMessageContent(message: Message): string {
    if (message.status === 'STREAMING' && message.content_partial) {
      return message.content_partial
    }
    return message.content || ''
  }

  isMessageComplete(message: Message): boolean {
    return message.status === 'DONE' || message.status === 'FAILED' || message.status === 'CANCELLED'
  }

  isMessageStreaming(message: Message): boolean {
    return message.status === 'STREAMING'
  }

  getMessageDisplayTime(message: Message): string {
    const date = new Date(message.created_at)
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }

  // Search messages
  async searchMessages(query: string, sessionId?: string): Promise<Message[]> {
    const params: Record<string, string> = { q: query }
    if (sessionId) {
      params.session_id = sessionId
    }

    return apiClient.get<Message[]>('/chat/search', { params })
  }

  // Export conversation
  async exportConversation(sessionId: string, format: 'json' | 'txt' = 'json'): Promise<Blob> {
    const response = await apiClient.get(`/chat/${sessionId}/export`, {
      params: { format },
      responseType: 'blob',
    })
    return response as Blob
  }

  // Get conversation statistics
  async getConversationStats(sessionId: string): Promise<{
    messageCount: number
    tokenCount: number
    averageResponseTime: number
    createdAt: string
    lastActivity: string
  }> {
    return apiClient.get(`/chat/${sessionId}/stats`)
  }
}

export const chatService = new ChatService()
export default chatService
