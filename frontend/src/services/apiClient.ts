import axios, { AxiosInstance, AxiosRequestConfig, AxiosResponse, AxiosError } from 'axios'
import { API_CONFIG } from '@/lib/constants'

// Custom error classes
export class AuthError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'AuthError'
  }
}

export class ApiError<T = unknown> extends Error {
  status: number
  code?: string
  data?: T
  constructor(message: string, status: number, code?: string, data?: T) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.data = data
  }
}

export class NetworkError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'NetworkError'
  }
}

class ApiClient {
  private client: AxiosInstance
  private accessToken: string | null = null

  constructor() {
    this.client = axios.create({
      baseURL: API_CONFIG.BASE_URL,
      timeout: API_CONFIG.TIMEOUT,
      headers: {
        'Content-Type': 'application/json',
      },
    })

    this.setupInterceptors()
    this.loadTokenFromStorage()
  }

  private setupInterceptors() {
    // Request interceptor
    this.client.interceptors.request.use(
      (config) => {
        if (this.accessToken) {
          config.headers.Authorization = `Bearer ${this.accessToken}`
        }
        return config
      },
      (error) => Promise.reject(error),
    )

    // Response interceptor
    this.client.interceptors.response.use(
      (response) => response,
      async (error) => {
        const originalRequest = error.config

        if (error.response?.status === 401 && !originalRequest?._retry) {
          originalRequest._retry = true

          const hasRefreshToken =
            typeof window !== 'undefined' && !!localStorage.getItem('refresh_token')

          if (hasRefreshToken) {
            try {
              await this.refreshToken()
              return this.client(originalRequest)
            } catch {
              // fall through to the sign-out path below
            }
          }

          this.clearAuth()

          // Anonymous visitors hit 401s on admin-only routes as a matter of
          // course; bouncing them out of the page they're on (or looping on
          // /login itself) is worse than surfacing the error to the caller.
          const path = typeof window !== 'undefined' ? window.location.pathname : ''
          if (path.startsWith('/admin')) {
            window.location.href = '/login?next=/admin'
          }

          return Promise.reject(new AuthError('Session expired'))
        }

        if (!error.response) {
          return Promise.reject(new NetworkError('Network error occurred'))
        }

        // Normalize API errors
        const axiosError = error as AxiosError<unknown>
        const status = axiosError.response?.status ?? 500
        const rawPayload = (axiosError.response?.data ?? {}) as Record<string, unknown>
        const message =
          (typeof rawPayload.detail === 'string' && rawPayload.detail) ||
          (typeof rawPayload.message === 'string' && rawPayload.message) ||
          axiosError.message ||
          'Unexpected error occurred'
        const code =
          (typeof rawPayload.code === 'string' && rawPayload.code) ||
          (typeof rawPayload.error === 'string' && rawPayload.error) ||
          undefined
        const apiError = new ApiError(message, status, code, rawPayload)
        return Promise.reject(apiError)
      },
    )
  }

  private loadTokenFromStorage() {
    if (typeof window !== 'undefined') {
      this.accessToken = localStorage.getItem('access_token')
    }
  }

  setAccessToken(token: string) {
    this.accessToken = token
    if (typeof window !== 'undefined') {
      localStorage.setItem('access_token', token)
    }
  }

  clearAuth() {
    this.accessToken = null
    if (typeof window !== 'undefined') {
      localStorage.removeItem('access_token')
      localStorage.removeItem('refresh_token')
    }
  }

  async refreshToken(): Promise<void> {
    const refreshToken = typeof window !== 'undefined' 
      ? localStorage.getItem('refresh_token') 
      : null

    if (!refreshToken) {
      throw new AuthError('No refresh token available')
    }

    const response = await this.client.post('/auth/refresh', {
      refresh_token: refreshToken,
    })

    const { access_token, refresh_token: newRefreshToken } = response.data
    
    this.setAccessToken(access_token)
    if (typeof window !== 'undefined') {
      localStorage.setItem('refresh_token', newRefreshToken)
    }
  }

  // Generic request methods
  async get<T = unknown>(url: string, config?: AxiosRequestConfig): Promise<T> {
    const response: AxiosResponse<T> = await this.client.get(url, config)
    return response.data
  }

  async post<T = unknown>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T> {
    const response: AxiosResponse<T> = await this.client.post(url, data, config)
    return response.data
  }

  async put<T = unknown>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T> {
    const response: AxiosResponse<T> = await this.client.put(url, data, config)
    return response.data
  }

  async patch<T = unknown>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T> {
    const response: AxiosResponse<T> = await this.client.patch(url, data, config)
    return response.data
  }

  async delete<T = unknown>(url: string, config?: AxiosRequestConfig): Promise<T> {
    const response: AxiosResponse<T> = await this.client.delete(url, config)
    return response.data
  }

  // File upload with progress
  async uploadFile<T = unknown>(
    url: string,
    file: File,
    onProgress?: (progress: number) => void,
  ): Promise<T> {
    const formData = new FormData()
    formData.append('file', file)

    const response: AxiosResponse<T> = await this.client.post(url, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: (progressEvent) => {
        if (onProgress && progressEvent.total) {
          const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total)
          onProgress(progress)
        }
      },
    })

    return response.data
  }

  // S3 presigned upload
  async uploadToS3(
    presignedData: { url: string; fields: Record<string, string> },
    file: File,
    onProgress?: (progress: number) => void,
  ): Promise<void> {
    const formData = new FormData()
    
    // Add all the presigned fields first
    Object.entries(presignedData.fields).forEach(([key, value]) => {
      formData.append(key, value)
    })
    
    // Add the file last
    formData.append('file', file)

    await axios.post(presignedData.url, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: (progressEvent) => {
        if (onProgress && progressEvent.total) {
          const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total)
          onProgress(progress)
        }
      },
    })
  }

  // Stream response handler
  createEventSource(url: string, params?: Record<string, string>): EventSource {
    const fullUrl = new URL(url, API_CONFIG.BASE_URL)
    
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        fullUrl.searchParams.append(key, value)
      })
    }

    if (this.accessToken) {
      fullUrl.searchParams.append('token', this.accessToken)
    }

    return new EventSource(fullUrl.toString())
  }

  // Health check
  async healthCheck(): Promise<{ status: string; timestamp: string }> {
    return this.get('/health')
  }

  // Get current user
  async getCurrentUser() {
    return this.get('/auth/me')
  }
}

// Create singleton instance
export const apiClient = new ApiClient()
export default apiClient
