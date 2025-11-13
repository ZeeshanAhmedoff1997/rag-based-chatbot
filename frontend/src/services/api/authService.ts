import { apiClient } from '../apiClient'
import { API_ENDPOINTS } from '@/lib/api-endpoints'
import type { 
  InitializeRequest, 
  InitializeResponse, 
  LoginRequest,
  RegisterRequest,
  TokenResponse,
  ClaimRequest,
  ClaimResponse,
} from '@/types/api'

// Type for anonymous create response
interface AnonymousCreateResponse {
  session_id: string
  user_id: string
}

// Error handling utility
const handleApiError = (error: unknown, defaultMessage: string): never => {
  console.error(defaultMessage, error)
  
  if (error && typeof error === 'object' && 'response' in error) {
    const apiError = error as { response?: { data?: { detail?: string } } }
    const errorMessage = apiError.response?.data?.detail || defaultMessage
    throw new Error(errorMessage)
  }
  
  throw new Error(defaultMessage)
}

/**
 * Initialize anonymous user or get existing user data
 */
export const initializeAnonymousUser = async (request: InitializeRequest = {}): Promise<InitializeResponse> => {
  try {
    const response = await apiClient.post<InitializeResponse>(
      API_ENDPOINTS.AUTH.ANONYMOUS_INITIALIZE, 
      request
    )
    return response
  } catch (error) {
    return handleApiError(error, 'Failed to initialize user')
  }
}

/**
 * Create anonymous user (simple endpoint)
 */
export const createAnonymousUser = async (): Promise<AnonymousCreateResponse> => {
  try {
    const response = await apiClient.post<AnonymousCreateResponse>(
      API_ENDPOINTS.AUTH.ANONYMOUS_CREATE
    )
    return response
  } catch (error) {
    return handleApiError(error, 'Failed to create anonymous user')
  }
}

/**
 * Get current user info (for authenticated users)
 */
export const getCurrentUser = async (): Promise<InitializeResponse> => {
  try {
    const response = await apiClient.get<InitializeResponse>(API_ENDPOINTS.AUTH.ME)
    return response
  } catch (error) {
    return handleApiError(error, 'Failed to get user info')
  }
}

/**
 * Login with email and password
 */
export const loginUser = async (request: LoginRequest): Promise<TokenResponse> => {
  try {
    const response = await apiClient.post<TokenResponse>(
      API_ENDPOINTS.AUTH.LOGIN,
      request
    )
    return response
  } catch (error) {
    return handleApiError(error, 'Failed to login')
  }
}

/**
 * Register new user
 */
export const registerUser = async (request: RegisterRequest): Promise<TokenResponse> => {
  try {
    const response = await apiClient.post<TokenResponse>(
      API_ENDPOINTS.AUTH.REGISTER,
      request
    )
    return response
  } catch (error) {
    return handleApiError(error, 'Failed to register')
  }
}

/**
 * Claim anonymous user sessions for authenticated user
 */
export const claimAnonymousSessions = async (request: ClaimRequest): Promise<ClaimResponse> => {
  try {
    const response = await apiClient.post<ClaimResponse>(
      API_ENDPOINTS.AUTH.CLAIM,
      request
    )
    return response
  } catch (error) {
    return handleApiError(error, 'Failed to claim sessions')
  }
}
