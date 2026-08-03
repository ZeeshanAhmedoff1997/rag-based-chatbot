import { useEffect, useRef, useState, useCallback } from 'react'

export interface WebSocketMessage {
  type: 'connected' | 'start' | 'token' | 'complete' | 'error' | 'pong'
  content?: string
  message_id?: string
  user_message_id?: string
  retrieved?: any[]
  session_id?: string
}

interface UseWebSocketOptions {
  sessionId: string | null
  onMessage?: (message: WebSocketMessage) => void
  onError?: (error: Event) => void
  onOpen?: () => void
  onClose?: () => void
  autoConnect?: boolean
}

export function useWebSocket({
  sessionId,
  onMessage,
  onError,
  onOpen,
  onClose,
  autoConnect = true
}: UseWebSocketOptions) {
  const [isConnected, setIsConnected] = useState(false)
  const [isConnecting, setIsConnecting] = useState(false)
  const wsRef = useRef<WebSocket | null>(null)
  // React 19 types require an explicit initial value for useRef
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | undefined>(undefined)
  const reconnectAttemptsRef = useRef(0)
  const maxReconnectAttempts = 5
  const currentSessionIdRef = useRef<string | null>(null)

  const connect = useCallback(() => {
    if (!sessionId) {
      return
    }

    // Prevent duplicate connections
    if (wsRef.current) {
      const state = wsRef.current.readyState
      if (state === WebSocket.OPEN || state === WebSocket.CONNECTING) {
        console.log('WebSocket already connected or connecting, skipping...')
        return
      }
    }

    setIsConnecting(true)

    try {
      // Construct WebSocket URL
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
      const host = process.env.NEXT_PUBLIC_API_URL?.replace(/^https?:\/\//, '') || 'localhost:8000'
      const wsUrl = `${protocol}//${host}/ws/chat/${sessionId}`

      console.log('Connecting to WebSocket:', wsUrl)

      const ws = new WebSocket(wsUrl)
      wsRef.current = ws

      ws.onopen = () => {
        console.log('WebSocket connected')
        setIsConnected(true)
        setIsConnecting(false)
        reconnectAttemptsRef.current = 0
        onOpen?.()
      }

      ws.onmessage = (event) => {
        try {
          const message: WebSocketMessage = JSON.parse(event.data)
          onMessage?.(message)
        } catch (error) {
          console.error('Error parsing WebSocket message:', error)
        }
      }

      ws.onerror = (error) => {
        console.error('WebSocket error:', error)
        onError?.(error)
      }

      ws.onclose = () => {
        console.log('WebSocket closed')
        setIsConnected(false)
        setIsConnecting(false)
        wsRef.current = null
        onClose?.()

        // Don't auto-reconnect - let the component decide when to reconnect
        // This prevents infinite reconnection loops
      }
    } catch (error) {
      console.error('Error creating WebSocket:', error)
      setIsConnecting(false)
    }
  }, [sessionId, onMessage, onError, onOpen, onClose])

  const disconnect = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current)
    }
    
    if (wsRef.current) {
      wsRef.current.close()
      wsRef.current = null
    }
    
    setIsConnected(false)
    setIsConnecting(false)
    reconnectAttemptsRef.current = 0
  }, [])

  const sendMessage = useCallback((data: {
    type: string
    text?: string
    top_k?: number
    filters?: Record<string, any>
  }) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(data))
      return true
    }
    console.warn('WebSocket is not connected')
    return false
  }, [])

  // Auto-connect on mount if enabled
  useEffect(() => {
    // Don't connect if sessionId is null or undefined
    if (!sessionId || !autoConnect) {
      console.log('useWebSocket: No sessionId or autoConnect disabled, skipping connection')
      return
    }

    // Only reconnect if the sessionId actually changed
    if (currentSessionIdRef.current === sessionId && wsRef.current?.readyState === WebSocket.OPEN) {
      console.log('useWebSocket: Session unchanged and already connected, skipping')
      return
    }
    
    console.log('useWebSocket: Session changed from', currentSessionIdRef.current, 'to', sessionId)
    currentSessionIdRef.current = sessionId
    
    // Disconnect old connection if exists
    if (wsRef.current) {
      console.log('useWebSocket: Disconnecting old connection before reconnecting')
      disconnect()
    }
    
    // Small delay to ensure cleanup completes
    const timer = setTimeout(() => {
      console.log('useWebSocket: Connecting to session:', sessionId)
      connect()
    }, 100)
    
    return () => {
      clearTimeout(timer)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId, autoConnect])

  // Ping interval to keep connection alive
  useEffect(() => {
    if (!isConnected) return

    const pingInterval = setInterval(() => {
      sendMessage({ type: 'ping' })
    }, 30000) // Ping every 30 seconds

    return () => clearInterval(pingInterval)
  }, [isConnected, sendMessage])

  return {
    isConnected,
    isConnecting,
    connect,
    disconnect,
    sendMessage
  }
}

