'use client'

import { ReactNode } from 'react'
import { AuthProvider } from './AuthProvider'

interface StoreProviderProps {
  children: ReactNode
}

export function StoreProvider({ children }: StoreProviderProps) {
  return (
    <AuthProvider>
      {children}
    </AuthProvider>
  )
}

// Export store hooks for easy access
export { useAuthStore } from '@/store/authStore'
export * from '@/store/authStore'
