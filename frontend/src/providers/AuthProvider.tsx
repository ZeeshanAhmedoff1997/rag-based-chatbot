'use client'

import { createContext, useContext, ReactNode, useEffect } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { useAuthStore } from '@/store/authStore'
import { LoadingScreen } from '@/components/ui/LoadingScreen'
import type { AnonymousUser, AnonymousSession, AnonymousMessage } from '@/types/api'

// Enhanced Auth Context Interface
interface AuthContextValue {
  // User state (from React Query + Zustand)
  user: AnonymousUser | null
  isAuthenticated: boolean
  isLoading: boolean
  isInitialized: boolean
  error: Error | null
  
  // Session state (from React Query)
  sessions: AnonymousSession[]
  messages: AnonymousMessage[]
  currentSessionId: string | null
  
  // Actions
  setCurrentSession: (sessionId: string | null) => void
  logout: () => void
  reinitialize: () => void
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

interface AuthProviderProps {
  children: ReactNode
}

export function AuthProvider({ children }: AuthProviderProps) {
  // React Query for data fetching
  const {
    user,
    sessions,
    messages,
    isHydrated,
    isInitializing,
    isReady,
    error,
    clearUser,
    reinitialize,
  } = useAuth()

  // Zustand for client-side state
  const {
    currentSessionId,
    isInitialized: storeInitialized,
    setUser,
    setCurrentSession,
    setInitialized,
    logout: storeLogout,
  } = useAuthStore()

  // Sync React Query data with Zustand store
  useEffect(() => {
    if (user) {
      setUser(user)
    }
  }, [user, setUser])

  useEffect(() => {
    if (isReady && !storeInitialized) {
      setInitialized(true)
      
      // Set initial session if we have sessions but no current session
      if (sessions.length > 0 && !currentSessionId) {
        setCurrentSession(sessions[0].id)
      }
    }
  }, [isReady, storeInitialized, sessions, currentSessionId, setInitialized, setCurrentSession])

  // Enhanced logout that clears both React Query and Zustand
  const logout = () => {
    storeLogout()
    clearUser()
  }

  // Show loading screen while initializing
  if (!isHydrated || (isInitializing && !storeInitialized)) {
    return (
      <LoadingScreen 
        message="Initializing your chat experience..." 
        showLogo={true}
      />
    )
  }

  const contextValue: AuthContextValue = {
    // User state
    user,
    isAuthenticated: !!user && !user.is_anonymous,
    isLoading: isInitializing,
    isInitialized: storeInitialized,
    error,
    
    // Session state
    sessions,
    messages,
    currentSessionId,
    
    // Actions
    setCurrentSession,
    logout,
    reinitialize,
  }

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuthContext(): AuthContextValue {
  const context = useContext(AuthContext)
  
  if (context === undefined) {
    throw new Error('useAuthContext must be used within an AuthProvider')
  }
  
  return context
}

// Re-export for convenience
export { useAuth } from '@/hooks/useAuth'
