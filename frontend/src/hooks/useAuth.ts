"use client"

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { initializeAnonymousUser, createAnonymousUser, getCurrentUser, loginUser, registerUser } from '@/services/api/authService'
import { apiClient } from '@/services/apiClient'
import type { LoginRequest, RegisterRequest, TokenResponse } from '@/types/api'
import { useCallback, useEffect, useState } from 'react'

// Query Keys
export const authKeys = {
  all: ['auth'] as const,
  initialize: (userId?: string) => [...authKeys.all, 'initialize', userId] as const,
  user: () => [...authKeys.all, 'user'] as const,
}

/**
 * Hook for anonymous user initialization
 */
export function useInitializeAnonymous(userId?: string, enabled: boolean = true) {
  return useQuery({
    queryKey: authKeys.initialize(userId),
    queryFn: () => initializeAnonymousUser({ user_id: userId }),
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 30,
    retry: 2,
    refetchOnWindowFocus: false,
    enabled: enabled,
  })
}

/**
 * Hook for creating anonymous user
 */
export function useCreateAnonymous() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: createAnonymousUser,
    onSuccess: () => {
      // Invalidate and refetch any auth-related queries
      queryClient.invalidateQueries({ queryKey: authKeys.all })
    },
  })
}

/**
 * Hook for getting current user
 */
export function useCurrentUser() {
  return useQuery({
    queryKey: authKeys.user(),
    queryFn: getCurrentUser,
    staleTime: 1000 * 60 * 10, // 10 minutes
    retry: false,
  })
}

/**
 * Hook for user login
 */
export function useLogin() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (credentials: LoginRequest) => loginUser(credentials),
    onSuccess: async (tokenResponse: TokenResponse) => {
      // setAccessToken persists AND updates the client's in-memory token.
      // Writing localStorage alone leaves the singleton holding null until a
      // full page reload, so every following request goes out unauthenticated.
      apiClient.setAccessToken(tokenResponse.access_token)
      localStorage.setItem('refresh_token', tokenResponse.refresh_token)

      // Get the current anonymous user_id before clearing it
      const anonymousUserId = localStorage.getItem('rag_user_id')
      
      try {
        // Call anonymous initialize with authentication to trigger session merge
        if (anonymousUserId) {
          console.log('Merging anonymous sessions for user:', anonymousUserId)
          const mergedData = await initializeAnonymousUser({ user_id: anonymousUserId })
          
          // Update localStorage with the authenticated user's ID
          localStorage.setItem('rag_user_id', mergedData.user.id)
          
          // Update query cache with merged data
          queryClient.setQueryData(authKeys.initialize(mergedData.user.id), mergedData)
          queryClient.setQueryData(authKeys.user(), mergedData)
        } else {
          // No anonymous user to merge, just fetch authenticated user data
          queryClient.invalidateQueries({ queryKey: authKeys.user() })
        }
        
        // Clear old anonymous queries
        if (anonymousUserId) {
          queryClient.removeQueries({ queryKey: authKeys.initialize(anonymousUserId) })
        }
        
      } catch (error) {
        console.error('Failed to merge anonymous sessions:', error)
        // Fallback: clear anonymous data and fetch authenticated user data
        localStorage.removeItem('rag_user_id')
        queryClient.removeQueries({ queryKey: authKeys.initialize() })
        queryClient.invalidateQueries({ queryKey: authKeys.user() })
      }
    },
    onError: (error) => {
      console.error('Login failed:', error)
    },
  })
}

/**
 * Hook for user registration.
 *
 * `POST /auth/register` creates the account and returns tokens in one step, so
 * a successful sign-up leaves the user signed in — the same anonymous-session
 * merge that `useLogin` performs applies here too.
 */
export function useRegister() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (credentials: RegisterRequest) => registerUser(credentials),
    onSuccess: async (tokenResponse: TokenResponse) => {
      apiClient.setAccessToken(tokenResponse.access_token)
      localStorage.setItem('refresh_token', tokenResponse.refresh_token)

      const anonymousUserId = localStorage.getItem('rag_user_id')

      try {
        if (anonymousUserId) {
          const mergedData = await initializeAnonymousUser({ user_id: anonymousUserId })
          localStorage.setItem('rag_user_id', mergedData.user.id)
          queryClient.setQueryData(authKeys.initialize(mergedData.user.id), mergedData)
          queryClient.setQueryData(authKeys.user(), mergedData)
          queryClient.removeQueries({ queryKey: authKeys.initialize(anonymousUserId) })
        } else {
          queryClient.invalidateQueries({ queryKey: authKeys.user() })
        }
      } catch (error) {
        console.error('Failed to merge anonymous sessions:', error)
        localStorage.removeItem('rag_user_id')
        queryClient.removeQueries({ queryKey: authKeys.initialize() })
        queryClient.invalidateQueries({ queryKey: authKeys.user() })
      }
    },
    onError: (error) => {
      console.error('Registration failed:', error)
    },
  })
}

/**
 * Main auth hook that handles localStorage and server sync
 */
export function useAuth() {
  const [userId, setUserId] = useState<string | null>(null)
  const [isHydrated, setIsHydrated] = useState(false)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const queryClient = useQueryClient()

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const storedUserId = localStorage.getItem('rag_user_id')
      const accessToken = localStorage.getItem('access_token')
      
      setTimeout(() => {
        setUserId(storedUserId)
        setIsAuthenticated(!!accessToken)
        setIsHydrated(true)
      }, 0)
    }
  }, [])

  // Only use anonymous initialization if user is NOT authenticated
  const shouldInitializeAnonymous = isHydrated && !isAuthenticated
  
  const {
    data: initData,
    isLoading: isInitializing,
    error: initError,
    refetch: reinitialize
  } = useInitializeAnonymous(userId || undefined, shouldInitializeAnonymous)

  // Use current user query if authenticated
  const {
    data: currentUserData,
    isLoading: isLoadingCurrentUser,
    error: currentUserError
  } = useQuery({
    queryKey: authKeys.user(),
    queryFn: getCurrentUser,
    staleTime: 1000 * 60 * 10, // 10 minutes
    retry: false,
    enabled: isAuthenticated && isHydrated,
  })

  useEffect(() => {
    if (initData?.user?.id && initData.user.id !== userId && !isAuthenticated) {
      setTimeout(() => {
        setUserId(initData.user.id)
        if (typeof window !== 'undefined') {
          localStorage.setItem('rag_user_id', initData.user.id)
        }
      }, 0)
    }
  }, [initData?.user?.id, userId, isAuthenticated])

  // Clear user data
  const clearUser = useCallback(() => {
    setUserId(null)
    setIsAuthenticated(false)
    // clearAuth drops the client's in-memory token too — removing only the
    // localStorage keys would leave the singleton still sending the old one.
    apiClient.clearAuth()
    if (typeof window !== 'undefined') {
      localStorage.removeItem('rag_user_id')
    }
    queryClient.clear()
  }, [queryClient])

  // Reset and create new anonymous user
  const resetUser = useCallback(async () => {
    clearUser()
    // The next render will trigger a new initialization
    await reinitialize()
  }, [clearUser, reinitialize])

  // Determine which data to use based on authentication state
  const isLoading = isAuthenticated ? isLoadingCurrentUser : isInitializing
  const error = isAuthenticated ? currentUserError : initError
  
  // Get the appropriate data
  const user = isAuthenticated ? currentUserData?.user : initData?.user
  const sessions = isAuthenticated ? currentUserData?.sessions : initData?.sessions
  const messages = isAuthenticated ? currentUserData?.messages : initData?.messages
  const currentUserId = isAuthenticated ? currentUserData?.user?.id : userId

  return {
    // State
    userId: currentUserId,
    user: user || null,
    sessions: sessions || [],
    messages: messages || [],
    isHydrated,
    isInitializing: isLoading,
    isReady: isHydrated && !isLoading && !!user,
    isAuthenticated,
    
    // Error handling
    error,
    
    // Actions
    clearUser,
    resetUser,
    reinitialize,
  }
}