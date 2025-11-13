// User Types
export interface User {
  id: string
  email: string
  username: string
  role: UserRole
  company_id?: string
  last_login?: string
  created_at: string
  updated_at: string
}

export enum UserRole {
  ADMIN = 'ADMIN',
  USER = 'USER',
}

export interface ChangePasswordRequest {
  current_password: string
  new_password: string
}

export interface ResetPasswordRequest {
  token: string
  new_password: string
}

export interface RequestPasswordResetRequest {
  email: string
}

// Profile Types
export interface UpdateProfileRequest {
  username?: string
  email?: string
}

export interface ProfileUpdateResponse {
  user: User
  message: string
}

// Authentication State Types
export interface AuthState {
  user: User | null
  isAuthenticated: boolean
  isLoading: boolean
  error: string | null
}

export interface AuthTokens {
  accessToken: string
  refreshToken: string
  expiresAt?: number
}

// Hook Return Types
import type { LoginRequest as ApiLoginRequest, RegisterRequest as ApiRegisterRequest } from './api'
export interface UseAuthReturn {
  user: User | null
  isAuthenticated: boolean
  isLoading: boolean
  error: string | null
  login: (credentials: ApiLoginRequest) => Promise<void>
  register: (data: ApiRegisterRequest) => Promise<void>
  logout: () => void
  clearError: () => void
}
