"use client"

import { useState, Suspense, useCallback } from 'react'
import { useAuthContext } from '@/providers/AuthProvider'
import { useChat } from '@/hooks/useChat'
import { useStreamingChat } from '@/hooks/useStreamingChat'
import { ChatHeader } from './ChatHeader'
import { ChatSidebar } from './ChatSidebar'
import { ChatMessages } from './ChatMessages'
import { ChatInput } from './ChatInput'
import { LoadingSpinner } from '@/components/ui/LoadingSpinner'
import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import type { AnonymousMessage } from '@/types/api'

interface ChatLayoutProps {
  className?: string
}

export function ChatLayout({ className = '' }: ChatLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false)

  // Auth context for user and session management
  const {
    user,
    sessions: allSessions,
    isLoading: isInitializing,
    isInitialized: isReady,
    error: authError,
    currentSessionId,
    setCurrentSession,
  } = useAuthContext()

  // Chat hook for current session (React Query handles all data fetching)
  const {
    messages,
    hasMoreMessages,
    isLoadingHistory,
    isLoadingMoreMessages,
    isSendingMessage,
    sendMessage,
    createSession,
    loadMoreMessages,
    sendError,
    refetchHistory
  } = useChat(currentSessionId || undefined)

  // State for optimistic user message
  const [optimisticUserMessage, setOptimisticUserMessage] = useState<AnonymousMessage | null>(null)

  // Streaming chat hook for WebSocket-based streaming
  const {
    sendStreamingMessage,
    streamingMessage,
    isStreaming,
    isConnected: isWebSocketConnected,
  } = useStreamingChat({
    sessionId: currentSessionId,
    onUserMessageSent: useCallback((message: AnonymousMessage) => {
      console.log('User message sent:', message.id)
      // Show user message immediately
      setOptimisticUserMessage(message)
    }, []),
    onMessageComplete: useCallback((message: AnonymousMessage) => {
      console.log('Message streaming complete:', message.id)
      // Clear optimistic message and refetch history
      setOptimisticUserMessage(null)
      refetchHistory()
    }, [refetchHistory]),
    onError: useCallback((error: string) => {
      console.error('Streaming error:', error)
      setOptimisticUserMessage(null)
    }, [])
  })

  // Placeholder pagination functions for sessions (to be implemented)
  const fetchNextSessions = () => {}
  const hasMoreSessions = false
  const isLoadingMoreSessions = false

  // Handle session selection
  const handleSessionSelect = (sessionId: string) => {
    setCurrentSession(sessionId)
    setSidebarOpen(false) // Close sidebar on mobile after selection
  }

  // Handle new session creation
  const handleNewSession = async () => {
    try {
      const newSessionId = await createSession('New Conversation')
      setCurrentSession(newSessionId)
      setSidebarOpen(false)
    } catch (error) {
      console.error('Failed to create session:', error)
    }
  }

  // Handle message sending with streaming
  const handleSendMessage = async (text: string) => {
    if (!currentSessionId) return
    
    try {
      // Use WebSocket streaming if connected, otherwise fall back to regular API
      if (isWebSocketConnected) {
        sendStreamingMessage(text, 8)
      } else {
        console.warn('WebSocket not connected, falling back to regular API')
        await sendMessage(text)
      }
    } catch (error) {
      console.error('Failed to send message:', error)
    }
  }

  // Show loading state during initialization
  if (!isReady) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-50">
        <div className="text-center card-clean spacing-content">
          <LoadingSpinner size="lg" />
          <h2 className="mt-6 text-xl font-semibold text-gray-900">
            {isInitializing ? 'Initializing your AI assistant...' : 'Loading...'}
          </h2>
          <p className="mt-2 text-gray-600">Please wait while we set up your conversation</p>
        </div>
      </div>
    )
  }

  const currentSession = allSessions.find(s => s.id === currentSessionId)

  // Combine regular messages with optimistic user message
  const displayMessages = optimisticUserMessage 
    ? [...messages, optimisticUserMessage]
    : messages

  return (
    <div className={`flex h-screen bg-gray-50 ${className}`}>
      {/* Sidebar */}
      <div className={`
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
        fixed inset-y-0 left-0 z-50 w-80 bg-white border-r border-gray-200 transition-transform duration-300 ease-in-out
        lg:relative lg:translate-x-0 lg:z-auto shadow-lg
      `}>
        <ErrorBoundary fallback={<div className="p-4 text-error">Sidebar error</div>}>
          <Suspense fallback={<div className="p-4"><LoadingSpinner /></div>}>
            <ChatSidebar
              sessions={allSessions}
              currentSessionId={currentSessionId}
              onSessionSelect={handleSessionSelect}
              onNewSession={handleNewSession}
              onLoadMore={fetchNextSessions}
              hasMore={hasMoreSessions}
              isLoadingMore={isLoadingMoreSessions}
              onClose={() => setSidebarOpen(false)}
            />
          </Suspense>
        </ErrorBoundary>
      </div>

      {/* Overlay for mobile */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main Chat Area */}
      <div className="flex flex-1 flex-col min-w-0 bg-white">
        {/* Header */}
        <ErrorBoundary fallback={<div className="p-4 text-error">Header error</div>}>
          <ChatHeader
            user={user}
            currentSession={currentSession}
            onMenuClick={() => setSidebarOpen(true)}
            onNewSession={handleNewSession}
          />
        </ErrorBoundary>

        {/* Messages Area */}
        <div className="flex-1 flex flex-col min-h-0">
          <ErrorBoundary fallback={<div className="p-4 text-error">Messages error</div>}>
            <Suspense fallback={
              <div className="flex-1 flex items-center justify-center">
                <LoadingSpinner size="lg" />
              </div>
            }>
              <ChatMessages
                messages={displayMessages}
                isLoading={isLoadingHistory}
                isLoadingMore={isLoadingMoreMessages}
                hasMore={hasMoreMessages}
                onLoadMore={loadMoreMessages}
                currentSession={currentSession}
                streamingMessage={streamingMessage}
                isStreaming={isStreaming}
              />
            </Suspense>
          </ErrorBoundary>

          {/* Input Area */}
          <ErrorBoundary fallback={<div className="p-4 text-error">Input error</div>}>
            <ChatInput
              onSendMessage={handleSendMessage}
              disabled={!currentSessionId || isSendingMessage}
              isLoading={isSendingMessage}
              error={sendError?.message}
            />
          </ErrorBoundary>
        </div>
      </div>
    </div>
  )
}
