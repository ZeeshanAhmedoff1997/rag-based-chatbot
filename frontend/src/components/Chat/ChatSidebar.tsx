"use client"

import { useState } from 'react'
import { 
  MessageSquare, 
  Plus, 
  Search, 
  MoreHorizontal, 
  X,
  ChevronDown
} from 'lucide-react'
import type { AnonymousSession } from '@/types/api'
import { LoadingSpinner } from '@/components/ui/LoadingSpinner'

interface ChatSidebarProps {
  sessions: AnonymousSession[]
  currentSessionId: string | null
  onSessionSelect: (sessionId: string) => void
  onNewSession: () => void
  onLoadMore: () => void
  hasMore: boolean
  isLoadingMore: boolean
  onClose: () => void
}

export function ChatSidebar({
  sessions = [],
  currentSessionId,
  onSessionSelect,
  onNewSession,
  onLoadMore,
  hasMore,
  isLoadingMore,
  onClose,
}: ChatSidebarProps) {
  const [searchQuery, setSearchQuery] = useState('')
  
  const filteredSessions = sessions.filter(session =>
    session?.title?.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const formatDate = (dateString: string) => {
    try {
      if (!dateString) return 'Unknown'
      const date = new Date(dateString)
      if (isNaN(date.getTime())) return 'Invalid date'
      
      const now = new Date()
      const diffTime = Math.abs(now.getTime() - date.getTime())
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))

      if (diffDays === 1) return 'Today'
      if (diffDays === 2) return 'Yesterday'
      if (diffDays <= 7) return `${diffDays - 1} days ago`
      return date.toLocaleDateString()
    } catch (error) {
      console.error('Error formatting date:', error)
      return 'Unknown'
    }
  }

  return (
    <div className="flex flex-col h-full bg-gray-50">
      <div className="flex items-center justify-between p-4 border-b border-gray-200">
        <h2 className="text-lg font-semibold text-gray-900">Conversations</h2>
        <button
          onClick={onClose}
          className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full lg:hidden"
          aria-label="Close sidebar"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="p-4">
        <button
          onClick={onNewSession}
                 className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-linear-to-r from-blue-500 to-purple-600 text-white rounded-xl font-semibold hover:shadow-lg transition-all duration-200 hover:scale-105"
        >
          <Plus className="h-4 w-4" />
          New Conversation
        </button>
      </div>

      <div className="px-4 pb-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search conversations..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-2">
        {filteredSessions.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            {searchQuery ? 'No conversations found' : 'No conversations yet'}
          </div>
        ) : (
          <div className="space-y-1">
            {filteredSessions.map((session) => {
              
              return (
                <div
                  key={session.id}
                  className={`
                    group relative rounded-lg p-3 cursor-pointer transition-colors
                    ${currentSessionId === session.id 
                      ? 'bg-blue-50 border border-blue-200' 
                      : 'hover:bg-gray-100'
                    }
                  `}
                  onClick={() => onSessionSelect(session.id)}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <MessageSquare className="h-4 w-4 text-gray-400 shrink-0" />
                        <h3 className="font-medium text-sm text-gray-900 truncate">
                          {session.title || 'Untitled Conversation'}
                        </h3>
                      </div>
                      <p className="text-xs text-gray-500">
                        {formatDate(session.updated_at)}
                      </p>
                    </div>

                    <div className="relative opacity-0 group-hover:opacity-100 transition-opacity">
                      <button 
                        className="p-1 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <MoreHorizontal className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {hasMore && (
          <div className="p-4 text-center">
            <button
              onClick={onLoadMore}
              disabled={isLoadingMore}
              className="flex items-center gap-2 px-4 py-2 text-sm text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors disabled:opacity-50"
            >
              {isLoadingMore ? (
                <LoadingSpinner size="sm" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
              {isLoadingMore ? 'Loading...' : 'Load More'}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
