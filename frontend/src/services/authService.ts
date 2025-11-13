import { apiClient } from './apiClient'
import { LoginRequest, RegisterRequest, TokenResponse, User } from '@/types'

class AuthService {
  async login(credentials: LoginRequest): Promise<{ user: User; tokens: TokenResponse }> {
    const response = await apiClient.post<TokenResponse>('/auth/login', credentials)
    
    // Store tokens
    apiClient.setAccessToken(response.access_token)
    if (typeof window !== 'undefined') {
      localStorage.setItem('refresh_token', response.refresh_token)
    }

    // Get user info
    const user = await this.getCurrentUser()
    
    return { user, tokens: response }
  }

  async register(data: RegisterRequest): Promise<{ user: User; tokens: TokenResponse }> {
    const response = await apiClient.post<TokenResponse>('/auth/register', data)
    
    // Store tokens
    apiClient.setAccessToken(response.access_token)
    if (typeof window !== 'undefined') {
      localStorage.setItem('refresh_token', response.refresh_token)
    }

    // Get user info
    const user = await this.getCurrentUser()
    
    return { user, tokens: response }
  }

  async logout(): Promise<void> {
    try {
      await apiClient.post('/auth/logout')
    } catch (error) {
      // Continue with logout even if API call fails
      console.warn('Logout API call failed:', error)
    } finally {
      apiClient.clearAuth()
    }
  }

  async getCurrentUser(): Promise<User> {
    return apiClient.get<User>('/auth/me')
  }

  async refreshToken(): Promise<TokenResponse> {
    await apiClient.refreshToken()
    return { access_token: '', refresh_token: '', token_type: 'bearer' }
  }

  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    await apiClient.post('/auth/change-password', {
      current_password: currentPassword,
      new_password: newPassword,
    })
  }

  async requestPasswordReset(email: string): Promise<void> {
    await apiClient.post('/auth/request-password-reset', { email })
  }

  async resetPassword(token: string, newPassword: string): Promise<void> {
    await apiClient.post('/auth/reset-password', {
      token,
      new_password: newPassword,
    })
  }

  async updateProfile(data: Partial<User>): Promise<User> {
    return apiClient.patch<User>('/auth/profile', data)
  }

  isAuthenticated(): boolean {
    if (typeof window === 'undefined') return false
    return !!localStorage.getItem('access_token')
  }

  getStoredUser(): User | null {
    if (typeof window === 'undefined') return null
    
    const userStr = localStorage.getItem('user')
    if (!userStr) return null
    
    try {
      return JSON.parse(userStr)
    } catch {
      return null
    }
  }

  storeUser(user: User): void {
    if (typeof window !== 'undefined') {
      localStorage.setItem('user', JSON.stringify(user))
    }
  }

  clearStoredUser(): void {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('user')
    }
  }
}

export const authService = new AuthService()
export default authService
