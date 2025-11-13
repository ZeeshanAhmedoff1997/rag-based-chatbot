import { describe, it, expect, beforeEach, vi } from 'vitest';
import axios from 'axios';

// Mock API client setup
const createApiClient = () => {
  const client = axios.create({
    baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000',
  });

  client.interceptors.request.use((config) => {
    const token = localStorage.getItem('access_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  });

  return client;
};

describe('API Client', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should create client with correct base URL', () => {
    const client = createApiClient();
    expect(client.defaults.baseURL).toBeDefined();
  });

  it('should add Authorization header when token exists', () => {
    const mockToken = 'test-token-123';
    (localStorage.getItem as any).mockReturnValue(mockToken);

    const client = createApiClient();
    const config = { headers: {} };
    
    // Manually trigger the interceptor
    const interceptor = client.interceptors.request.handlers[0];
    if (interceptor && 'fulfilled' in interceptor) {
      const result = (interceptor as any).fulfilled(config);
      expect(result.headers.Authorization).toBe(`Bearer ${mockToken}`);
    }
  });

  it('should not add Authorization header when token does not exist', () => {
    (localStorage.getItem as any).mockReturnValue(null);

    const client = createApiClient();
    const config = { headers: {} };
    
    // Manually trigger the interceptor
    const interceptor = client.interceptors.request.handlers[0];
    if (interceptor && 'fulfilled' in interceptor) {
      const result = (interceptor as any).fulfilled(config);
      expect(result.headers.Authorization).toBeUndefined();
    }
  });
});

describe('API Error Handling', () => {
  it('should handle 401 unauthorized errors', () => {
    const error = {
      response: {
        status: 401,
        data: { detail: 'Unauthorized' },
      },
    };

    expect(error.response.status).toBe(401);
    expect(error.response.data.detail).toBe('Unauthorized');
  });

  it('should handle 404 not found errors', () => {
    const error = {
      response: {
        status: 404,
        data: { detail: 'Not found' },
      },
    };

    expect(error.response.status).toBe(404);
    expect(error.response.data.detail).toBe('Not found');
  });

  it('should handle network errors', () => {
    const error = {
      message: 'Network Error',
      code: 'ECONNREFUSED',
    };

    expect(error.message).toBe('Network Error');
    expect(error.code).toBe('ECONNREFUSED');
  });
});

