import { StorageService } from './storageService'
import { AUTH_CONFIG } from '@/lib/constants'

export class TokenService {
  private storageService: StorageService

  constructor() {
    this.storageService = new StorageService()
  }

  public hasValidToken(): boolean {
    // Since tokens are now handled via HTTP-only cookies,
    // we can't check token validity on the client side
    // This should be handled by the API client's interceptors
    return false
  }

  public isTokenExpired(token: string): boolean {
    try {
      const payload = this.decodeTokenPayload(token)
      const currentTime = Math.floor(Date.now() / 1000)
      
      // Check if token expires within the refresh threshold
      const exp = payload.exp as number
      return exp <= currentTime + (AUTH_CONFIG.REFRESH_THRESHOLD / 1000)
    } catch (error) {
      console.error('Failed to decode token:', error)
      return true
    }
  }

  public getTokenExpirationTime(token: string): number | null {
    try {
      const payload = this.decodeTokenPayload(token)
      const exp = payload.exp as number
      return exp * 1000 // Convert to milliseconds
    } catch (error) {
      console.error('Failed to get token expiration:', error)
      return null
    }
  }

  public getTokenPayload(token: string): Record<string, unknown> | null {
    try {
      return this.decodeTokenPayload(token)
    } catch (error) {
      console.error('Failed to decode token payload:', error)
      return null
    }
  }

  public getUserIdFromToken(token: string): string | null {
    const payload = this.getTokenPayload(token)
    return payload?.sub as string || null
  }

  public getUserRoleFromToken(token: string): string | null {
    const payload = this.getTokenPayload(token)
    return payload?.role as string || null
  }

  public shouldRefreshToken(): boolean {
    // Since tokens are now handled via HTTP-only cookies,
    // refresh logic should be handled by the API client's interceptors
    return false
  }

  public getTimeUntilExpiry(): number | null {
    // Since tokens are now handled via HTTP-only cookies,
    // we can't access token details on the client side
    return null
  }

  private decodeTokenPayload(token: string): Record<string, unknown> {
    const parts = token.split('.')
    if (parts.length !== 3) {
      throw new Error('Invalid token format')
    }

    const payload = parts[1]
    const decoded = this.base64UrlDecode(payload)
    
    return JSON.parse(decoded) as Record<string, unknown>
  }

  private base64UrlDecode(str: string): string {
    // Add padding if needed
    const padded = str + '='.repeat((4 - (str.length % 4)) % 4)
    
    // Replace URL-safe characters
    const base64 = padded.replace(/-/g, '+').replace(/_/g, '/')
    
    // Decode base64
    const decoded = atob(base64)
    
    // Convert to UTF-8
    return decodeURIComponent(
      decoded
        .split('')
        .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    )
  }
}
