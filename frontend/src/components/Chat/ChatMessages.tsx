"use client"

import { useEffect, useRef, useState } from 'react'
import { User, Bot, ChevronUp } from 'lucide-react'
import type { AnonymousMessage, AnonymousSession } from '@/types/api'
import { LoadingSpinner } from '@/components/ui/LoadingSpinner'
import TypingIndicator from './TypingIndicator'

interface ChatMessagesProps {
  messages: AnonymousMessage[]
  isLoading: boolean
  isLoadingMore: boolean
  hasMore: boolean
  onLoadMore: () => void
  currentSession?: AnonymousSession
  streamingMessage?: string
  isStreaming?: boolean
}

export function ChatMessages({
  messages,
  isLoading,
  isLoadingMore,
  hasMore,
  onLoadMore,
  currentSession,
  streamingMessage = '',
  isStreaming = false
}: ChatMessagesProps) {
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const messagesContainerRef = useRef<HTMLDivElement>(null)
  const [shouldAutoScroll, setShouldAutoScroll] = useState(true)

  // Auto-scroll to bottom when new messages arrive or streaming updates
  useEffect(() => {
    if (shouldAutoScroll && messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages, streamingMessage, shouldAutoScroll])

  // Handle scroll to detect if user is at bottom
  const handleScroll = () => {
    if (!messagesContainerRef.current) return

    const { scrollTop, scrollHeight, clientHeight } = messagesContainerRef.current
    const isAtBottom = scrollHeight - scrollTop - clientHeight < 100

    setShouldAutoScroll(isAtBottom)

    // Load more messages when scrolling to top
    if (scrollTop < 100 && hasMore && !isLoadingMore) {
      onLoadMore()
    }
  }

  const scrollToBottom = () => {
    setShouldAutoScroll(true)
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit' 
    })
  }

  // Show loading state for initial load
  if (isLoading && messages.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center">
          <LoadingSpinner size="lg" />
          <p className="mt-4 text-base-content/70">Loading conversation...</p>
        </div>
      </div>
    )
  }

  // Show empty state
  if (!isLoading && messages.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center spacing-section">
        <div className="text-center max-w-2xl mx-auto">
          <div className="mb-8">
            <div className="w-20 h-20 mx-auto mb-6 bg-gradient-to-r from-blue-500 to-purple-600 rounded-2xl flex items-center justify-center">
              <Bot className="h-10 w-10 text-white" />
            </div>
            <h2 className="text-3xl font-bold text-gradient mb-4">
              {currentSession ? 'Start the conversation' : 'Welcome to Eloquent AI'}
            </h2>
            <p className="text-xl text-gray-600 leading-relaxed mb-8">
              {currentSession 
                ? 'Send a message to begin chatting with our AI assistant. Ask questions, get insights, or just have a conversation!'
                : 'Select a conversation or start a new one to begin chatting with our intelligent AI assistant.'
              }
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-8">
              <div className="card-clean spacing-tight">
                <div className="text-2xl mb-2">🤖</div>
                <h4 className="font-semibold text-gray-900 mb-1">AI Assistant</h4>
                <p className="text-sm text-gray-600">Get intelligent responses to your questions</p>
              </div>
              <div className="card-clean spacing-tight">
                <div className="text-2xl mb-2">💡</div>
                <h4 className="font-semibold text-gray-900 mb-1">Smart Insights</h4>
                <p className="text-sm text-gray-600">Receive helpful insights and suggestions</p>
              </div>
              <div className="card-clean spacing-tight">
                <div className="text-2xl mb-2">⚡</div>
                <h4 className="font-semibold text-gray-900 mb-1">Fast Responses</h4>
                <p className="text-sm text-gray-600">Get quick and accurate answers</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex-1 flex flex-col relative min-h-0">
      {/* Messages Container */}
      <div
        ref={messagesContainerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto px-4 py-4 space-y-4"
      >
        {/* Load More Indicator */}
        {isLoadingMore && (
          <div className="text-center py-4">
            <LoadingSpinner size="sm" />
            <p className="text-sm text-base-content/70 mt-2">Loading more messages...</p>
          </div>
        )}

        {/* Messages */}
        {messages.map((message, index) => {
          const isUser = message.role.toLowerCase() === 'user'
          const showAvatar = index === 0 || messages[index - 1].role !== message.role

          return (
            <div
              key={message.id}
              className={`flex gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
            >
              {/* Avatar */}
              <div className={`shrink-0 ${showAvatar ? 'opacity-100' : 'opacity-0'}`}>
                <div className={`
                  w-8 h-8 rounded-full flex items-center justify-center
                  ${isUser 
                    ? 'bg-primary text-primary-content' 
                    : 'bg-secondary text-secondary-content'
                  }
                `}>
                  {isUser ? (
                    <User className="h-4 w-4" />
                  ) : (
                    <Bot className="h-4 w-4" />
                  )}
                </div>
              </div>

              {/* Message Content */}
              <div className={`flex-1 max-w-[80%] ${isUser ? 'text-right' : 'text-left'}`}>
                <div className={`
                  inline-block px-4 py-3 rounded-2xl
                  ${isUser 
                    ? 'bg-primary text-primary-content rounded-br-md' 
                    : 'bg-base-200 text-base-content rounded-bl-md'
                  }
                `}>
                  <p className="text-sm leading-relaxed whitespace-pre-wrap">
                    {message.content}
                  </p>
                </div>

                {/* Timestamp */}
                <div className={`
                  text-xs text-base-content/50 mt-1 px-2
                  ${isUser ? 'text-right' : 'text-left'}
                `}>
                  {formatTime(message.created_at)}
                </div>
              </div>
            </div>
          )
        })}

        {/* Streaming Message */}
        {isStreaming && (
          <div className="flex gap-3 flex-row">
            {/* Bot Avatar */}
            <div className="shrink-0">
              <div className="w-8 h-8 rounded-full flex items-center justify-center bg-secondary text-secondary-content">
                <Bot className="h-4 w-4" />
              </div>
            </div>

            {/* Streaming Content */}
            <div className="flex-1 max-w-[80%] text-left">
              <div className="inline-block px-4 py-3 rounded-2xl bg-base-200 text-base-content rounded-bl-md">
                {streamingMessage ? (
                  <>
                    <p className="text-sm leading-relaxed whitespace-pre-wrap">
                      {streamingMessage}
                    </p>
                    <TypingIndicator className="mt-1" />
                  </>
                ) : (
                  <TypingIndicator />
                )}
              </div>
              <div className="text-xs text-base-content/50 mt-1 px-2 text-left">
                Streaming...
              </div>
            </div>
          </div>
        )}

        {/* Scroll anchor */}
        <div ref={messagesEndRef} />
      </div>

      {/* Scroll to Bottom Button */}
      {!shouldAutoScroll && (
        <button
          onClick={scrollToBottom}
          className="absolute bottom-4 right-4 btn btn-circle btn-sm bg-base-100 border border-base-300 shadow-lg hover:shadow-xl"
          title="Scroll to bottom"
        >
          <ChevronUp className="h-4 w-4 rotate-180" />
        </button>
      )}
    </div>
  )
}
