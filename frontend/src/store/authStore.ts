import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { immer } from 'zustand/middleware/immer'
import type { AnonymousUser } from '@/types/api'

// Minimal Auth State Interface - Only client-side state
interface AuthState {
  // Core auth state only
  user: AnonymousUser | null
  isAuthenticated: boolean
  currentSessionId: string | null
  
  // UI state
  isInitialized: boolean
}

// Minimal Auth Actions Interface - No data fetching
interface AuthActions {
  // State setters only
  setUser: (user: AnonymousUser | null) => void
  setAuthenticated: (isAuth: boolean) => void
  setCurrentSession: (sessionId: string | null) => void
  setInitialized: (initialized: boolean) => void
  
  // Utility actions
  logout: () => void
  reset: () => void
}

type AuthStore = AuthState & AuthActions

// Initial State
const initialState: AuthState = {
  user: null,
  isAuthenticated: false,
  currentSessionId: null,
  isInitialized: false,
}

// Storage Keys
const STORAGE_KEYS = {
  SESSION_ID: 'rag_current_session_id',
} as const

// Create Minimal Zustand Store with Persistence
export const useAuthStore = create<AuthStore>()(
  persist(
    immer((set) => ({
      ...initialState,

      // Set user data (called by React Query)
      setUser: (user: AnonymousUser | null) => {
        set((state) => {
          state.user = user
          state.isAuthenticated = !!user && !user.is_anonymous
        })
      },

      // Set authentication status
      setAuthenticated: (isAuth: boolean) => {
        set((state) => {
          state.isAuthenticated = isAuth
        })
      },

      // Set current session
      setCurrentSession: (sessionId: string | null) => {
        set((state) => {
          state.currentSessionId = sessionId
        })

        // Store in localStorage
        if (typeof window !== 'undefined') {
          if (sessionId) {
            localStorage.setItem(STORAGE_KEYS.SESSION_ID, sessionId)
          } else {
            localStorage.removeItem(STORAGE_KEYS.SESSION_ID)
          }
        }
      },

      // Set initialized status
      setInitialized: (initialized: boolean) => {
        set((state) => {
          state.isInitialized = initialized
        })
      },

      // Logout user
      logout: () => {
        set((state) => {
          state.user = null
          state.isAuthenticated = false
          state.currentSessionId = null
          state.isInitialized = false
        })

        // Clear localStorage
        if (typeof window !== 'undefined') {
          localStorage.removeItem(STORAGE_KEYS.SESSION_ID)
        }
      },

      // Reset store
      reset: () => {
        set(() => ({ ...initialState }))
        
        // Clear localStorage
        if (typeof window !== 'undefined') {
          localStorage.removeItem(STORAGE_KEYS.SESSION_ID)
        }
      },
    })),
    {
      name: 'auth-store',
      partialize: (state) => ({
        // Only persist essential client-side data
        user: state.user,
        isAuthenticated: state.isAuthenticated,
        currentSessionId: state.currentSessionId,
        isInitialized: state.isInitialized,
      }),
    }
  )
)

// Selectors for easy access
export const useUser = () => useAuthStore((state) => state.user)
export const useIsAuthenticated = () => useAuthStore((state) => state.isAuthenticated)
export const useCurrentSessionId = () => useAuthStore((state) => state.currentSessionId)
export const useIsInitialized = () => useAuthStore((state) => state.isInitialized)
