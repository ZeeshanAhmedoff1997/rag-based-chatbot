import axios, { AxiosInstance, AxiosRequestConfig, AxiosResponse } from 'axios'
import Cookies from 'js-cookie'
import { API_CONFIG, AUTH_CONFIG, HTTP_STATUS } from '@/lib/constants'
import { ApiClientConfig, RequestConfig } from '@/types/api'
import { AuthError, NetworkError, TimeoutError } from '@/types/errors'

export class BaseApiClient {
  protected client: AxiosInstance

  constructor(config?: Partial<ApiClientConfig>) {
    this.client = axios.create({
      baseURL: config?.baseURL || API_CONFIG.BASE_URL,
      timeout: config?.timeout || API_CONFIG.TIMEOUT,
      headers: {
        'Content-Type': 'application/json',
      },
      withCredentials: true, // Important: This allows cookies to be sent with requests
    })

    this.setupInterceptors()
  }

  private setupInterceptors(): void {
    this.setupRequestInterceptor()
    this.setupResponseInterceptor()
  }

  private setupRequestInterceptor(): void {
    this.client.interceptors.request.use(
      (config) => {
        // No need to manually add Authorization header
        // Cookies are automatically sent with withCredentials: true
        return config
      },
      (error) => Promise.reject(this.handleRequestError(error)),
    )
  }

  private setupResponseInterceptor(): void {
    this.client.interceptors.response.use(
      (response) => response,
      async (error) => {
        const originalRequest = error.config

        if (this.isUnauthorizedError(error) && !originalRequest._retry) {
          return this.handleUnauthorizedError(originalRequest)
        }

        return Promise.reject(this.handleResponseError(error))
      },
    )
  }

  private isUnauthorizedError(error: unknown): boolean {
    return axios.isAxiosError(error) && error.response?.status === HTTP_STATUS.UNAUTHORIZED
  }

  private async handleUnauthorizedError(originalRequest: AxiosRequestConfig) {
    // Add retry flag to prevent infinite loops
    (originalRequest as any)._retry = true

    try {
      await this.refreshToken()
      return this.client(originalRequest)
    } catch (refreshError) {
      this.clearAuth()
      this.redirectToLogin()
      throw new AuthError('Session expired')
    }
  }

  private handleRequestError(error: unknown): Error {
    if (axios.isAxiosError(error)) {
      if (error.code === 'ECONNABORTED') {
        return new TimeoutError('Request timeout')
      }
      return new NetworkError('Request failed')
    }
    return error instanceof Error ? error : new Error('Unknown request error')
  }

  private handleResponseError(error: unknown): Error {
    if (!axios.isAxiosError(error)) {
      return error instanceof Error ? error : new Error('Unknown error')
    }

    if (!error.response) {
      return new NetworkError('Network error occurred')
    }

    const { status, data } = error.response
    const message = data?.message || data?.error || 'An error occurred'

    switch (status) {
      case HTTP_STATUS.UNAUTHORIZED:
        return new AuthError(message)
      case HTTP_STATUS.FORBIDDEN:
        return new AuthError('Access denied')
      case HTTP_STATUS.NOT_FOUND:
        return new Error('Resource not found')
      case HTTP_STATUS.CONFLICT:
        return new Error(message)
      case HTTP_STATUS.UNPROCESSABLE_ENTITY:
        return new Error(message)
      case HTTP_STATUS.INTERNAL_SERVER_ERROR:
        return new Error('Server error occurred')
      default:
        return new Error(message)
    }
  }

  private redirectToLogin(): void {
    if (typeof window !== 'undefined') {
      window.location.href = '/login'
    }
  }

  public clearAuth(): void {
    // Clear auth cookie
    Cookies.remove(AUTH_CONFIG.COOKIE_NAME, AUTH_CONFIG.COOKIE_OPTIONS)
    
    // Clear user data from localStorage (non-sensitive data)
    if (typeof window !== 'undefined') {
      localStorage.removeItem(AUTH_CONFIG.USER_KEY)
    }
  }

  public async refreshToken(): Promise<void> {
    // With cookie-based auth, refresh is handled automatically by the backend
    // The backend should set a new cookie when the current one is about to expire
    const response = await this.client.post('/auth/refresh')
    
    // The new token is automatically set as a cookie by the backend
    return response.data
  }

  public isAuthenticated(): boolean {
    // Check if auth cookie exists
    return !!Cookies.get(AUTH_CONFIG.COOKIE_NAME)
  }

  // Generic HTTP methods
  protected async get<T>(url: string, config?: RequestConfig): Promise<T> {
    const response: AxiosResponse<T> = await this.client.get(url, config)
    return response.data
  }

  protected async post<T>(url: string, data?: unknown, config?: RequestConfig): Promise<T> {
    const response: AxiosResponse<T> = await this.client.post(url, data, config)
    return response.data
  }

  protected async put<T>(url: string, data?: unknown, config?: RequestConfig): Promise<T> {
    const response: AxiosResponse<T> = await this.client.put(url, data, config)
    return response.data
  }

  protected async patch<T>(url: string, data?: unknown, config?: RequestConfig): Promise<T> {
    const response: AxiosResponse<T> = await this.client.patch(url, data, config)
    return response.data
  }

  protected async delete<T>(url: string, config?: RequestConfig): Promise<T> {
    const response: AxiosResponse<T> = await this.client.delete(url, config)
    return response.data
  }

  // Health check
  public async healthCheck(): Promise<{ status: string; timestamp: string }> {
    return this.get('/health')
  }
}
