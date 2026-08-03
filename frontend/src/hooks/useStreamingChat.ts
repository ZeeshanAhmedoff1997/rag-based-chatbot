"use client"

import { useState, useCallback, useRef, useEffect } from 'react'
import { useWebSocket, WebSocketMessage } from './useWebSocket'
import type { AnonymousMessage } from '@/types/api'

interface UseStreamingChatOptions {
  sessionId: string | null
  onMessageComplete?: (message: AnonymousMessage) => void
  onError?: (error: string) => void
  onUserMessageSent?: (message: AnonymousMessage) => void
}

export function useStreamingChat({
  sessionId,
  onMessageComplete,
  onError,
  onUserMessageSent
}: UseStreamingChatOptions) {
  const [streamingMessage, setStreamingMessage] = useState<string>('')
  const [isStreaming, setIsStreaming] = useState(false)
  const [currentMessageId, setCurrentMessageId] = useState<string | null>(null)
  const [retrievedDocs, setRetrievedDocs] = useState<any[]>([])
  const [pendingUserMessage, setPendingUserMessage] = useState<string>('')
  
  const accumulatedContentRef = useRef('')

  const handleWebSocketMessage = useCallback((message: WebSocketMessage) => {
    console.log('WebSocket message received:', message.type)

    switch (message.type) {
      case 'connected':
        // Connection confirmation from server
        console.log('WebSocket connection confirmed by server')
        break

      case 'start':
        console.log('Stream started')
        setIsStreaming(true)
        setStreamingMessage('')
        setCurrentMessageId(message.message_id || null)
        setRetrievedDocs(message.retrieved || [])
        accumulatedContentRef.current = ''
        
        // Create user message object and notify parent
        if (message.user_message_id && pendingUserMessage) {
          const userMessage: AnonymousMessage = {
            id: message.user_message_id,
            session_id: sessionId!,
            role: 'user',
            content: pendingUserMessage,
            created_at: new Date().toISOString()
          }
          onUserMessageSent?.(userMessage)
          setPendingUserMessage('')
        }
        break

      case 'token':
        if (message.content) {
          accumulatedContentRef.current += message.content
          setStreamingMessage(accumulatedContentRef.current)
        }
        break

      case 'complete':
        console.log('Stream completed')
        setIsStreaming(false)
        
        if (message.message_id && message.content) {
          // Create complete message object
          const completeMessage: AnonymousMessage = {
            id: message.message_id,
            session_id: sessionId!,
            role: 'bot',
            content: message.content,
            created_at: new Date().toISOString()
          }
          
          onMessageComplete?.(completeMessage)
        }
        
        // Reset streaming state
        setStreamingMessage('')
        setCurrentMessageId(null)
        accumulatedContentRef.current = ''
        break

      case 'error':
        console.error('Stream error:', message.content)
        setIsStreaming(false)
        setStreamingMessage('')
        setCurrentMessageId(null)
        accumulatedContentRef.current = ''
        onError?.(message.content || 'An error occurred')
        break

      case 'pong':
        // Heartbeat response
        break

      default:
        console.warn('Unknown message type:', message.type)
    }
  }, [sessionId, onMessageComplete, onError])

  const { isConnected, isConnecting, sendMessage, connect, disconnect } = useWebSocket({
    sessionId,
    onMessage: handleWebSocketMessage,
    onError: (error) => {
      console.error('WebSocket error:', error)
      onError?.('Connection error occurred')
    },
    onOpen: () => {
      console.log('WebSocket connection established')
    },
    onClose: () => {
      console.log('WebSocket connection closed')
      setIsStreaming(false)
    },
    autoConnect: true
  })

  const sendStreamingMessage = useCallback((text: string, top_k: number = 8, filters?: Record<string, any>) => {
    if (!isConnected) {
      console.error('WebSocket is not connected')
      onError?.('Not connected to server')
      return false
    }

    if (!text.trim()) {
      onError?.('Message cannot be empty')
      return false
    }

    // Store the pending user message to display immediately
    setPendingUserMessage(text.trim())

    // Show the assistant as working from the moment we send. The server's
    // `start` event can be seconds away (retrieval + first LLM token), and
    // waiting for it leaves the user staring at nothing.
    setIsStreaming(true)
    setStreamingMessage('')
    accumulatedContentRef.current = ''

    // Create optimistic user message to show immediately
    const optimisticUserMessage: AnonymousMessage = {
      id: `temp-${Date.now()}`,
      session_id: sessionId!,
      role: 'user',
      content: text.trim(),
      created_at: new Date().toISOString()
    }
    onUserMessageSent?.(optimisticUserMessage)

    const success = sendMessage({
      type: 'message',
      text: text.trim(),
      top_k,
      filters
    })

    if (!success) {
      onError?.('Failed to send message')
      setPendingUserMessage('')
      setIsStreaming(false)
    }

    return success
  }, [isConnected, sendMessage, onError, sessionId, onUserMessageSent])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      disconnect()
    }
  }, [disconnect])

  return {
    sendStreamingMessage,
    streamingMessage,
    isStreaming,
    isConnected,
    isConnecting,
    currentMessageId,
    retrievedDocs,
    connect,
    disconnect
  }
}

