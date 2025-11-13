import { BaseApiClient } from './base'
import { UploadApiClient } from './upload'
import { StreamApiClient } from './stream'

class ApiClient extends BaseApiClient {
  public readonly upload: UploadApiClient
  public readonly stream: StreamApiClient

  constructor() {
    super()
    this.upload = new UploadApiClient()
    this.stream = new StreamApiClient()
  }

  // Expose base methods publicly
  public async get<T>(url: string, config?: Parameters<BaseApiClient['get']>[1]): Promise<T> {
    return super.get<T>(url, config)
  }

  public async post<T>(url: string, data?: unknown, config?: Parameters<BaseApiClient['post']>[2]): Promise<T> {
    return super.post<T>(url, data, config)
  }

  public async put<T>(url: string, data?: unknown, config?: Parameters<BaseApiClient['put']>[2]): Promise<T> {
    return super.put<T>(url, data, config)
  }

  public async patch<T>(url: string, data?: unknown, config?: Parameters<BaseApiClient['patch']>[2]): Promise<T> {
    return super.patch<T>(url, data, config)
  }

  public async delete<T>(url: string, config?: Parameters<BaseApiClient['delete']>[1]): Promise<T> {
    return super.delete<T>(url, config)
  }
}

// Create singleton instance
export const apiClient = new ApiClient()
export default apiClient
