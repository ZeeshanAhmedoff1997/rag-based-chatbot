import { describe, it, expect, beforeEach, vi } from 'vitest';

// Mock functions for auth utilities
const storeToken = (token: string) => {
  localStorage.setItem('access_token', token);
};

const getToken = (): string | null => {
  return localStorage.getItem('access_token');
};

const removeToken = () => {
  localStorage.removeItem('access_token');
};

const isTokenExpired = (token: string): boolean => {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    const exp = payload.exp * 1000; // Convert to milliseconds
    return Date.now() >= exp;
  } catch {
    return true;
  }
};

describe('Auth Utilities', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Token Storage', () => {
    it('should store token in localStorage', () => {
      const token = 'test-token-123';
      storeToken(token);
      expect(localStorage.setItem).toHaveBeenCalledWith('access_token', token);
    });

    it('should retrieve token from localStorage', () => {
      const token = 'test-token-123';
      (localStorage.getItem as any).mockReturnValue(token);
      
      const result = getToken();
      expect(result).toBe(token);
      expect(localStorage.getItem).toHaveBeenCalledWith('access_token');
    });

    it('should remove token from localStorage', () => {
      removeToken();
      expect(localStorage.removeItem).toHaveBeenCalledWith('access_token');
    });

    it('should return null when no token exists', () => {
      (localStorage.getItem as any).mockReturnValue(null);
      const result = getToken();
      expect(result).toBeNull();
    });
  });

  describe('Token Expiration', () => {
    it('should detect expired token', () => {
      // Create a token that expired 1 hour ago
      const expiredTime = Math.floor(Date.now() / 1000) - 3600;
      const payload = { exp: expiredTime };
      const token = `header.${btoa(JSON.stringify(payload))}.signature`;

      expect(isTokenExpired(token)).toBe(true);
    });

    it('should detect valid token', () => {
      // Create a token that expires in 1 hour
      const futureTime = Math.floor(Date.now() / 1000) + 3600;
      const payload = { exp: futureTime };
      const token = `header.${btoa(JSON.stringify(payload))}.signature`;

      expect(isTokenExpired(token)).toBe(false);
    });

    it('should treat malformed token as expired', () => {
      const malformedToken = 'not-a-valid-token';
      expect(isTokenExpired(malformedToken)).toBe(true);
    });
  });
});

