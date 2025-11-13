import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useWebSocket } from '@/hooks/useWebSocket';

describe('useWebSocket', () => {
  let mockWebSocket: any;
  let WebSocketConstructor: any;

  beforeEach(() => {
    vi.clearAllMocks();
    
    // Create a proper mock WebSocket constructor
    mockWebSocket = {
      close: vi.fn(),
      send: vi.fn(),
      onopen: null,
      onmessage: null,
      onerror: null,
      onclose: null,
      readyState: WebSocket.OPEN,
    };

    WebSocketConstructor = vi.fn(function(this: any) {
      return mockWebSocket;
    });

    (global.WebSocket as any) = WebSocketConstructor;
  });

  it('should not connect when sessionId is null', () => {
    renderHook(() => useWebSocket({ sessionId: null }));
    expect(WebSocketConstructor).not.toHaveBeenCalled();
  });

  it('should not auto-connect when autoConnect is false', () => {
    const sessionId = 'test-session-123';
    renderHook(() => useWebSocket({ sessionId, autoConnect: false }));

    expect(WebSocketConstructor).not.toHaveBeenCalled();
  });

  it('should return connection state', () => {
    const { result } = renderHook(() => useWebSocket({ sessionId: null }));

    expect(result.current).toHaveProperty('isConnected');
    expect(result.current).toHaveProperty('isConnecting');
    expect(result.current).toHaveProperty('connect');
    expect(result.current).toHaveProperty('disconnect');
    expect(result.current).toHaveProperty('sendMessage');
  });

  it('should have connect and disconnect functions', () => {
    const { result } = renderHook(() => useWebSocket({ sessionId: null }));

    expect(typeof result.current.connect).toBe('function');
    expect(typeof result.current.disconnect).toBe('function');
    expect(typeof result.current.sendMessage).toBe('function');
  });
});

