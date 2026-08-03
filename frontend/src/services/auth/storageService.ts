import { STORAGE_KEYS } from '@/lib/constants'
import type { TokenResponse } from '@/types/api'
import type { User } from '@/types/auth'

export class StorageService {
  private isClient(): boolean {
    return typeof window !== 'undefined'
  }

  // Note: Tokens are now handled via secure HTTP-only cookies
  // No token storage methods needed in localStorage

  public setUser(user: User): void {
    if (!this.isClient()) return
    localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user))
  }

  public getUser(): User | null {
    if (!this.isClient()) return null

    const userStr = localStorage.getItem(STORAGE_KEYS.USER)
    if (!userStr) return null

    try {
      return JSON.parse(userStr) as User
    } catch (error) {
      console.error('Failed to parse stored user data:', error)
      this.removeUser()
      return null
    }
  }

  public removeUser(): void {
    if (!this.isClient()) return
    localStorage.removeItem(STORAGE_KEYS.USER)
  }

  public clearAll(): void {
    if (!this.isClient()) return
    
    this.removeUser()
    // Note: Auth cookies are cleared by the API client
  }

  public setItem(key: string, value: string): void {
    if (!this.isClient()) return
    localStorage.setItem(key, value)
  }

  public getItem(key: string): string | null {
    if (!this.isClient()) return null
    return localStorage.getItem(key)
  }

  public removeItem(key: string): void {
    if (!this.isClient()) return
    localStorage.removeItem(key)
  }

  public setTheme(theme: 'light' | 'dark' | 'system'): void {
    this.setItem(STORAGE_KEYS.THEME, theme)
  }

  public getTheme(): 'light' | 'dark' | 'system' | null {
    const theme = this.getItem(STORAGE_KEYS.THEME)
    if (theme && ['light', 'dark', 'system'].includes(theme)) {
      return theme as 'light' | 'dark' | 'system'
    }
    return null
  }

  public setSidebarCollapsed(collapsed: boolean): void {
    this.setItem(STORAGE_KEYS.SIDEBAR_COLLAPSED, collapsed.toString())
  }

  public getSidebarCollapsed(): boolean {
    const collapsed = this.getItem(STORAGE_KEYS.SIDEBAR_COLLAPSED)
    return collapsed === 'true'
  }

  public setChatSettings(settings: Record<string, unknown>): void {
    this.setItem(STORAGE_KEYS.CHAT_SETTINGS, JSON.stringify(settings))
  }

  public getChatSettings(): Record<string, unknown> | null {
    const settings = this.getItem(STORAGE_KEYS.CHAT_SETTINGS)
    if (!settings) return null

    try {
      return JSON.parse(settings) as Record<string, unknown>
    } catch (error) {
      console.error('Failed to parse chat settings:', error)
      return null
    }
  }
}
