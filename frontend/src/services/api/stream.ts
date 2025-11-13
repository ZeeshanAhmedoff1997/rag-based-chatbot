import { BaseApiClient } from './base'
import { API_CONFIG } from '@/lib/constants'
import { StreamError } from '@/types/errors'
import Cookies from 'js-cookie'

export class StreamApiClient extends BaseApiClient {
  public createEventSource(
    endpoint: string,
    params?: Record<string, string>,
  ): EventSource {
    const url = this.buildStreamUrl(endpoint, params)
    
    try {
      return new EventSource(url)
    } catch (error) {
      throw new StreamError('Failed to create EventSource connection')
    }
  }

  public createEventSourceWithRetry(
    endpoint: string,
    params?: Record<string, string>,
    maxRetries = 3,
    retryDelay = 2000,
  ): Promise<EventSource> {
    return new Promise((resolve, reject) => {
      let retryCount = 0

      const attemptConnection = () => {
        try {
          const eventSource = this.createEventSource(endpoint, params)
          
          eventSource.onopen = () => {
            resolve(eventSource)
          }

          eventSource.onerror = () => {
            if (retryCount < maxRetries) {
              retryCount++
              eventSource.close()
              setTimeout(attemptConnection, retryDelay * retryCount)
            } else {
              eventSource.close()
              reject(new StreamError(`Failed to connect after ${maxRetries} attempts`))
            }
          }
        } catch (error) {
          if (retryCount < maxRetries) {
            retryCount++
            setTimeout(attemptConnection, retryDelay * retryCount)
          } else {
            reject(new StreamError(`Failed to create EventSource after ${maxRetries} attempts`))
          }
        }
      }

      attemptConnection()
    })
  }

  private buildStreamUrl(endpoint: string, params?: Record<string, string>): string {
    const baseUrl = API_CONFIG.BASE_URL
    const url = new URL(endpoint, baseUrl)

    // Authentication is handled by cookies, no need to add token to URL
    // This is more secure than passing tokens in query parameters

    // Add additional parameters
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        url.searchParams.append(key, value)
      })
    }

    return url.toString()
  }

  public closeEventSource(eventSource: EventSource): void {
    if (eventSource && eventSource.readyState !== EventSource.CLOSED) {
      eventSource.close()
    }
  }

  public getEventSourceState(eventSource: EventSource): string {
    switch (eventSource.readyState) {
      case EventSource.CONNECTING:
        return 'connecting'
      case EventSource.OPEN:
        return 'open'
      case EventSource.CLOSED:
        return 'closed'
      default:
        return 'unknown'
    }
  }
}
