import { apiClient } from '../api'
import { StorageService } from './storageService'
import { TokenService } from './tokenService'
import { API_ENDPOINTS } from '@/lib/constants'
import type { LoginRequest, RegisterRequest, TokenResponse } from '@/types/api'
import type {
  User,
  ChangePasswordRequest,
  UpdateProfileRequest,
  ProfileUpdateResponse,
} from '@/types/auth'

/** Envelope this service expects from the auth endpoints. */
interface LoginResponse {
  user: User
  tokens: TokenResponse
}

export class AuthService {
  private storageService: StorageService
  private tokenService: TokenService

  constructor() {
    this.storageService = new StorageService()
    this.tokenService = new TokenService()
  }

  public async login(credentials: LoginRequest): Promise<LoginResponse> {
    // With cookie-based auth, the backend sets the auth cookie automatically
    const response = await apiClient.post<{ user: User; tokens: TokenResponse }>(
      API_ENDPOINTS.AUTH.LOGIN,
      credentials,
    )

    // Store user data (non-sensitive) in localStorage
    this.storageService.setUser(response.user)

    return response
  }

  public async register(data: RegisterRequest): Promise<LoginResponse> {
    // With cookie-based auth, the backend sets the auth cookie automatically
    const response = await apiClient.post<{ user: User; tokens: TokenResponse }>(
      API_ENDPOINTS.AUTH.REGISTER,
      data,
    )

    // Store user data (non-sensitive) in localStorage
    this.storageService.setUser(response.user)

    return response
  }

  public async logout(): Promise<void> {
    try {
      await apiClient.post(API_ENDPOINTS.AUTH.LOGOUT)
    } catch (error) {
      console.warn('Logout API call failed:', error)
    } finally {
      this.clearAuthData()
    }
  }

  public async getCurrentUser(): Promise<User> {
    return apiClient.get<User>(API_ENDPOINTS.AUTH.ME)
  }

  public async refreshToken(): Promise<void> {
    // With cookie-based auth, refresh is handled automatically by the backend
    await apiClient.refreshToken()
  }

  public async changePassword(data: ChangePasswordRequest): Promise<void> {
    await apiClient.post(API_ENDPOINTS.AUTH.CHANGE_PASSWORD, data)
  }

  public async requestPasswordReset(email: string): Promise<void> {
    await apiClient.post(API_ENDPOINTS.AUTH.REQUEST_RESET, { email })
  }

  public async resetPassword(token: string, newPassword: string): Promise<void> {
    await apiClient.post(API_ENDPOINTS.AUTH.RESET_PASSWORD, {
      token,
      new_password: newPassword,
    })
  }

  public async updateProfile(data: UpdateProfileRequest): Promise<ProfileUpdateResponse> {
    const response = await apiClient.patch<User>('/auth/profile', data)
    
    // Update stored user data
    this.storageService.setUser(response)
    
    return {
      user: response,
      message: 'Profile updated successfully',
    }
  }

  public isAuthenticated(): boolean {
    return apiClient.isAuthenticated()
  }

  public getStoredUser(): User | null {
    return this.storageService.getUser()
  }

  private clearAuthData(): void {
    this.storageService.clearAll()
    apiClient.clearAuth()
  }
}

export const authService = new AuthService()
export default authService
