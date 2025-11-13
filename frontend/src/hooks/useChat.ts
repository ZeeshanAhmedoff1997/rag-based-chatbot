"use client"

import { useMutation, useQueryClient, useInfiniteQuery } from '@tanstack/react-query'
import { 
  getChatHistory, 
  getUserSessions,
  createChatSession,
  sendChatMessage,
  updateChatSession,
  deleteChatSession
} from '@/services/api/chatService'
import type { 
  ChatMessageRequest, 
  AnonymousMessage, 
  AnonymousSession,
  PaginatedResponse 
} from '@/types/api'
import { useCallback } from 'react'

// Query Keys
export const chatKeys = {
  all: ['chat'] as const,
  sessions: (userId?: string) => [...chatKeys.all, 'sessions', userId] as const,
  session: (sessionId: string) => [...chatKeys.all, 'session', sessionId] as const,
  messages: (sessionId: string) => [...chatKeys.all, 'messages', sessionId] as const,
  history: (sessionId: string) => [...chatKeys.all, 'history', sessionId] as const,
}

/**
 * Hook for getting chat history with pagination
 */
export function useChatHistory(sessionId: string, limit: number = 25) {
  return useInfiniteQuery({
    queryKey: chatKeys.history(sessionId),
    queryFn: ({ pageParam = 1 }) => 
      getChatHistory(sessionId, pageParam as number, limit),
    initialPageParam: 1,
    getNextPageParam: (lastPage: PaginatedResponse<AnonymousMessage>) => 
      lastPage.has_next ? lastPage.page + 1 : undefined,
    getPreviousPageParam: (firstPage: PaginatedResponse<AnonymousMessage>) => 
      firstPage.has_prev ? firstPage.page - 1 : undefined,
    staleTime: 1000 * 60 * 5, // 5 minutes
    enabled: !!sessionId,
  })
}

/**
 * Hook for getting user sessions
 */
export function useUserSessions(userId: string, limit: number = 10) {
  return useInfiniteQuery({
    queryKey: chatKeys.sessions(userId),
    queryFn: ({ pageParam = 1 }) => 
      getUserSessions(userId, pageParam as number, limit),
    initialPageParam: 1,
    getNextPageParam: (lastPage: PaginatedResponse<AnonymousSession>) => 
      lastPage.has_next ? lastPage.page + 1 : undefined,
    staleTime: 1000 * 60 * 2, // 2 minutes
    enabled: !!userId,
  })
}

/**
 * Hook for sending messages - uses React Query properly
 */
export function useSendMessage() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ sessionId, request }: { sessionId: string; request: ChatMessageRequest }) =>
      sendChatMessage(sessionId, request),
    retry: false, // Don't retry failed message sends
    onMutate: async ({ sessionId, request }) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: chatKeys.history(sessionId) })

      // Snapshot previous value
      const previousHistory = queryClient.getQueryData(chatKeys.history(sessionId))

      // Optimistically update with user message
      const optimisticUserMessage: AnonymousMessage = {
        id: `temp-${Date.now()}`,
        session_id: sessionId,
        role: 'user',
        content: request.text,
        created_at: new Date().toISOString(),
      }

      queryClient.setQueryData(chatKeys.history(sessionId), (old: unknown) => {
        if (!old || typeof old !== 'object' || !('pages' in old)) return old
        
        const oldData = old as { pages: PaginatedResponse<AnonymousMessage>[] }
        const newPages = [...oldData.pages]
        const lastPage = newPages[newPages.length - 1] as PaginatedResponse<AnonymousMessage>
        
        if (lastPage) {
          lastPage.data = [...lastPage.data, optimisticUserMessage]
        }
        
        return { ...oldData, pages: newPages }
      })

      return { previousHistory, optimisticUserMessage }
    },
    onError: (err, variables, context) => {
      // Rollback on error
      if (context?.previousHistory) {
        queryClient.setQueryData(chatKeys.history(variables.sessionId), context.previousHistory)
      }
    },
    onSuccess: (data, variables) => {
      // Auth store handles the message updates, just sync React Query cache
      queryClient.invalidateQueries({ queryKey: chatKeys.history(variables.sessionId) })
      queryClient.invalidateQueries({ queryKey: chatKeys.sessions() })
    },
    onSettled: (data, error, variables) => {
      // Always refetch after mutation to sync with auth store
      queryClient.invalidateQueries({ queryKey: chatKeys.history(variables.sessionId) })
    },
  })
}

/**
 * Hook for creating new session - uses React Query properly
 */
export function useCreateSession() {
  const queryClient = useQueryClient()

  return useMutation({
    retry: false, // Don't retry failed session creation
    mutationFn: async (title?: string) => {
      // Get user ID from localStorage - this is where it's stored after initialization
      const userId = typeof window !== 'undefined' ? localStorage.getItem('rag_user_id') : null
      
      if (!userId) {
        throw new Error('Cannot create session: No user ID found. Please refresh the page.')
      }

      const session = await createChatSession(title, userId)
      return { sessionId: session.id, session } // Return both ID and full session object
    },
    onSuccess: ({ session }) => {

        // Update the auth initialization cache to include the new session
        queryClient.setQueryData(['auth', 'initialize'], (oldData: unknown) => {
          if (!oldData || typeof oldData !== 'object') return oldData
          
          const data = oldData as { sessions?: AnonymousSession[] }
          return {
            ...data,
            sessions: [session, ...(data.sessions || [])] // Add new session at the beginning
          }
        })
      
      
      // Also invalidate sessions list to sync with React Query cache
      queryClient.invalidateQueries({ queryKey: chatKeys.sessions() })
    },
  })
}

/**
 * Hook for updating session - uses React Query properly
 */
export function useUpdateSession() {
  const queryClient = useQueryClient()

  return useMutation({
    retry: false, // Don't retry failed session updates
    mutationFn: ({ sessionId, title }: { sessionId: string; title: string }) =>
      updateChatSession(sessionId, title),
    onSuccess: (data, variables) => {
      // Invalidate caches
      queryClient.invalidateQueries({ queryKey: chatKeys.session(variables.sessionId) })
      queryClient.invalidateQueries({ queryKey: chatKeys.sessions() })
    },
  })
}

/**
 * Hook for deleting session - uses React Query properly
 */
export function useDeleteSession() {
  const queryClient = useQueryClient()

  return useMutation({
    retry: false, // Don't retry failed session deletion
    mutationFn: (sessionId: string) => deleteChatSession(sessionId),
    onSuccess: (_data, sessionId) => {
      // Remove from React Query cache
      queryClient.removeQueries({ queryKey: chatKeys.session(sessionId) })
      queryClient.removeQueries({ queryKey: chatKeys.history(sessionId) })
      queryClient.invalidateQueries({ queryKey: chatKeys.sessions() })
    },
  })
}

/**
 * Main chat hook that combines multiple chat operations
 */
export function useChat(sessionId?: string) {
  // Get chat history for current session
  const {
    data: historyData,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading: isLoadingHistory,
    error: historyError,
    refetch: refetchHistory,
  } = useChatHistory(sessionId || '', 25)

  // Flatten messages from all pages
  const messages = historyData?.pages.flatMap(page => page.data) || []

  // Mutations
  const sendMessageMutation = useSendMessage()
  const createSessionMutation = useCreateSession()
  const updateSessionMutation = useUpdateSession()
  const deleteSessionMutation = useDeleteSession()

  // Helper functions
  const sendMessage = useCallback(async (text: string) => {
    if (!sessionId) throw new Error('No session selected')
    
    return sendMessageMutation.mutateAsync({
      sessionId,
      request: { text }
    })
  }, [sessionId, sendMessageMutation])

  const createSession = useCallback(async (title?: string) => {
    const result = await createSessionMutation.mutateAsync(title)
    return result.sessionId // Extract just the session ID for backward compatibility
  }, [createSessionMutation])

  const updateSession = useCallback(async (title: string) => {
    if (!sessionId) throw new Error('No session selected')
    
    return updateSessionMutation.mutateAsync({ sessionId, title })
  }, [sessionId, updateSessionMutation])

  const deleteSession = useCallback(async () => {
    if (!sessionId) throw new Error('No session selected')
    
    return deleteSessionMutation.mutateAsync(sessionId)
  }, [sessionId, deleteSessionMutation])

  const loadMoreMessages = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) {
      fetchNextPage()
    }
  }, [hasNextPage, isFetchingNextPage, fetchNextPage])

  return {
    // Data
    messages,
    hasMoreMessages: hasNextPage,
    
    // Loading states
    isLoadingHistory,
    isLoadingMoreMessages: isFetchingNextPage,
    isSendingMessage: sendMessageMutation.isPending,
    isCreatingSession: createSessionMutation.isPending,
    isUpdatingSession: updateSessionMutation.isPending,
    isDeletingSession: deleteSessionMutation.isPending,
    
    // Error states
    historyError,
    sendError: sendMessageMutation.error,
    createError: createSessionMutation.error,
    updateError: updateSessionMutation.error,
    deleteError: deleteSessionMutation.error,
    
    // Actions
    sendMessage,
    createSession,
    updateSession,
    deleteSession,
    loadMoreMessages,
    refetchHistory,
    
    // Reset functions
    resetSendError: sendMessageMutation.reset,
    resetCreateError: createSessionMutation.reset,
    resetUpdateError: updateSessionMutation.reset,
    resetDeleteError: deleteSessionMutation.reset,
  }
}
