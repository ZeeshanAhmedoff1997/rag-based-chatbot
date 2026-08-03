'use client'

import { Suspense, useCallback, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useAuthContext } from '@/providers/AuthProvider'
import { useChat } from '@/hooks/useChat'
import { useStreamingChat } from '@/hooks/useStreamingChat'
import { ChatHeader } from './ChatHeader'
import { ChatSidebar } from './ChatSidebar'
import { ChatMessages } from './ChatMessages'
import { ChatInput } from './ChatInput'
import { Aurora } from '@/components/ui/Aurora'
import { LoadingSpinner } from '@/components/ui/LoadingSpinner'
import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import type { AnonymousMessage } from '@/types/api'
import { cn } from '@/lib/utils'

interface ChatLayoutProps {
  className?: string
}

export function ChatLayout({ className = '' }: ChatLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const {
    user,
    sessions: allSessions,
    isLoading: isInitializing,
    isInitialized: isReady,
    currentSessionId,
    setCurrentSession,
  } = useAuthContext()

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
    refetchHistory,
  } = useChat(currentSessionId || undefined)

  const [optimisticUserMessage, setOptimisticUserMessage] = useState<AnonymousMessage | null>(null)

  const {
    sendStreamingMessage,
    streamingMessage,
    isStreaming,
    isConnected: isWebSocketConnected,
  } = useStreamingChat({
    sessionId: currentSessionId,
    onUserMessageSent: useCallback((message: AnonymousMessage) => {
      setOptimisticUserMessage(message)
    }, []),
    onMessageComplete: useCallback(() => {
      setOptimisticUserMessage(null)
      refetchHistory()
    }, [refetchHistory]),
    onError: useCallback((error: string) => {
      console.error('Streaming error:', error)
      setOptimisticUserMessage(null)
    }, []),
  })

  const handleSessionSelect = (sessionId: string) => {
    setCurrentSession(sessionId)
    setSidebarOpen(false)
  }

  const handleNewSession = async () => {
    try {
      const newSessionId = await createSession('New Conversation')
      setCurrentSession(newSessionId)
      setSidebarOpen(false)
    } catch (error) {
      console.error('Failed to create session:', error)
    }
  }

  const handleSendMessage = async (text: string) => {
    if (!currentSessionId) return

    try {
      if (isWebSocketConnected) {
        sendStreamingMessage(text, 8)
      } else {
        await sendMessage(text)
      }
    } catch (error) {
      console.error('Failed to send message:', error)
    }
  }

  if (!isReady) {
    return (
      <div className="aurora-field grid h-screen place-items-center bg-canvas">
        <Aurora />
        <div className="flex flex-col items-center gap-3">
          <LoadingSpinner size="lg" />
          <p className="text-[13px] text-ink-muted">
            {isInitializing ? 'Setting up your assistant…' : 'Loading…'}
          </p>
        </div>
      </div>
    )
  }

  const currentSession = allSessions.find((session) => session.id === currentSessionId)

  const displayMessages = optimisticUserMessage
    ? [...messages, optimisticUserMessage]
    : messages

  return (
    <div className={cn('aurora-field flex h-screen overflow-hidden bg-canvas', className)}>
      <Aurora />

      {/* Sidebar — static from lg up, an overlay drawer below it */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 w-[272px] border-r border-hairline backdrop-blur-xl',
          'transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]',
          'lg:relative lg:z-auto lg:translate-x-0',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <ErrorBoundary fallback={<div className="p-4 text-sm text-ink-muted">Sidebar failed</div>}>
          <Suspense
            fallback={
              <div className="grid h-full place-items-center">
                <LoadingSpinner />
              </div>
            }
          >
            <ChatSidebar
              sessions={allSessions}
              currentSessionId={currentSessionId}
              onSessionSelect={handleSessionSelect}
              onNewSession={handleNewSession}
              onLoadMore={() => {}}
              hasMore={false}
              isLoadingMore={false}
              onClose={() => setSidebarOpen(false)}
              user={user}
            />
          </Suspense>
        </ErrorBoundary>
      </aside>

      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 z-40 bg-overlay backdrop-blur-sm lg:hidden"
          />
        )}
      </AnimatePresence>

      {/* Conversation column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <ErrorBoundary fallback={<div className="p-4 text-sm text-ink-muted">Header failed</div>}>
          <ChatHeader
            user={user}
            currentSession={currentSession}
            onMenuClick={() => setSidebarOpen(true)}
            onNewSession={handleNewSession}
            isConnected={isWebSocketConnected}
          />
        </ErrorBoundary>

        <div className="flex min-h-0 flex-1 flex-col">
          <ErrorBoundary
            fallback={<div className="p-4 text-sm text-ink-muted">Messages failed</div>}
          >
            <Suspense
              fallback={
                <div className="grid flex-1 place-items-center">
                  <LoadingSpinner size="lg" />
                </div>
              }
            >
              <ChatMessages
                messages={displayMessages}
                isLoading={isLoadingHistory}
                isLoadingMore={isLoadingMoreMessages}
                hasMore={hasMoreMessages}
                onLoadMore={loadMoreMessages}
                currentSession={currentSession}
                streamingMessage={streamingMessage}
                isStreaming={isStreaming}
                isPending={isSendingMessage}
                onSuggestionSelect={handleSendMessage}
              />
            </Suspense>
          </ErrorBoundary>

          <ErrorBoundary fallback={<div className="p-4 text-sm text-ink-muted">Composer failed</div>}>
            <ChatInput
              onSendMessage={handleSendMessage}
              disabled={!currentSessionId || isSendingMessage || isStreaming}
              isLoading={isSendingMessage}
              isStreaming={isStreaming}
              error={sendError?.message}
            />
          </ErrorBoundary>
        </div>
      </div>
    </div>
  )
}
