import { describe, it, expect, beforeEach, vi } from 'vitest';
import { useAuthStore } from '@/store/authStore';

describe('authStore', () => {
  beforeEach(() => {
    // Reset store state before each test
    useAuthStore.getState().reset();
    vi.clearAllMocks();
  });

  it('should initialize with null user and session', () => {
    const state = useAuthStore.getState();
    expect(state.user).toBeNull();
    expect(state.currentSessionId).toBeNull();
    expect(state.isInitialized).toBe(false);
  });

  it('should set user correctly', () => {
    const mockUser = {
      id: '123',
      email: 'test@example.com',
      is_admin: false,
      is_anonymous: false,
    };

    useAuthStore.getState().setUser(mockUser);
    const state = useAuthStore.getState();

    expect(state.user).toEqual(mockUser);
    expect(state.isAuthenticated).toBe(true);
  });

  it('should set session ID correctly', () => {
    const sessionId = 'session-123';
    useAuthStore.getState().setCurrentSession(sessionId);

    const state = useAuthStore.getState();
    expect(state.currentSessionId).toBe(sessionId);
    expect(localStorage.setItem).toHaveBeenCalledWith('rag_current_session_id', sessionId);
  });

  it('should clear user and session on logout', () => {
    // Set initial state
    useAuthStore.getState().setUser({
      id: '123',
      email: 'test@example.com',
      is_admin: false,
      is_anonymous: false,
    });
    useAuthStore.getState().setCurrentSession('session-123');
    useAuthStore.getState().setInitialized(true);

    // Logout
    useAuthStore.getState().logout();

    const state = useAuthStore.getState();
    expect(state.user).toBeNull();
    expect(state.currentSessionId).toBeNull();
    expect(localStorage.removeItem).toHaveBeenCalledWith('rag_current_session_id');
  });

  it('should mark as initialized after setting user', () => {
    expect(useAuthStore.getState().isInitialized).toBe(false);

    useAuthStore.getState().setInitialized(true);

    expect(useAuthStore.getState().isInitialized).toBe(true);
  });

  it('should handle anonymous user', () => {
    const anonymousUser = {
      id: 'anon-123',
      email: null,
      is_admin: false,
      is_anonymous: true,
    };

    useAuthStore.getState().setUser(anonymousUser);
    const state = useAuthStore.getState();

    expect(state.user).toEqual(anonymousUser);
    expect(state.user?.email).toBeNull();
    expect(state.isAuthenticated).toBe(false); // Anonymous users are not authenticated
  });
});

