# Frontend Test Suite

This directory contains Vitest test cases for the Eloquent AI Chatbot frontend application.

## Test Structure

```
tests/
├── setup.ts                          # Test setup and global mocks
├── components/
│   └── TypingIndicator.test.tsx     # TypingIndicator component tests
├── hooks/
│   └── useWebSocket.test.ts         # WebSocket hook tests
├── lib/
│   └── api.test.ts                  # API client tests
├── store/
│   └── authStore.test.ts            # Zustand auth store tests
└── utils/
    └── auth.test.ts                 # Auth utility function tests
```

## Running Tests

```bash
# Run all tests
pnpm test

# Run tests in watch mode
pnpm test

# Run tests with UI
pnpm test:ui

# Run tests with coverage
pnpm test:coverage
```

## Test Coverage

### Components (4 tests)
- **TypingIndicator**: Tests for the animated typing indicator component
  - Renders three animated dots
  - Has proper styling (inline-flex, items-center)
  - Dots have different animation delays (0ms, 150ms, 300ms)
  - Has accessibility attributes (aria-label)

### Hooks (4 tests)
- **useWebSocket**: Tests for WebSocket connection management
  - Does not connect when sessionId is null
  - Does not auto-connect when autoConnect is false
  - Returns proper connection state and methods
  - Provides connect, disconnect, and sendMessage functions

### Store (6 tests)
- **authStore**: Tests for Zustand authentication store
  - Initializes with null user and session
  - Sets user correctly and updates authentication status
  - Sets session ID and stores in localStorage
  - Clears user and session on logout
  - Marks as initialized after setting user
  - Handles anonymous users (not authenticated)

### Utils (7 tests)
- **Token Storage**: Tests for token management
  - Stores token in localStorage
  - Retrieves token from localStorage
  - Removes token from localStorage
  - Returns null when no token exists
- **Token Expiration**: Tests for JWT expiration
  - Detects expired tokens
  - Detects valid tokens
  - Treats malformed tokens as expired

### API Client (6 tests)
- **API Client Setup**: Tests for axios client configuration
  - Creates client with correct base URL
  - Adds Authorization header when token exists
  - Does not add Authorization header when token is missing
- **Error Handling**: Tests for API error handling
  - Handles 401 unauthorized errors
  - Handles 404 not found errors
  - Handles network errors

## Test Configuration

Tests are configured in `vitest.config.ts`:
- **Environment**: jsdom (for React component testing)
- **Globals**: Enabled (for describe, it, expect)
- **Setup**: `tests/setup.ts` (mocks localStorage and WebSocket)
- **Coverage**: v8 provider with text, json, and html reporters

## Mocks

Global mocks are set up in `tests/setup.ts`:
- **localStorage**: Mocked with getItem, setItem, removeItem, clear
- **WebSocket**: Mocked constructor for connection testing

## Best Practices

1. **Isolation**: Each test is isolated and does not depend on others
2. **Cleanup**: Tests clean up after themselves using `afterEach`
3. **Mocking**: External dependencies are mocked to avoid side effects
4. **Coverage**: Tests focus on core business logic and critical paths
5. **Readability**: Test names clearly describe what is being tested

## Notes

- The tests use Vitest, React Testing Library, and Jest DOM
- WebSocket tests are simplified to avoid complex async mocking
- All tests pass with exit code 0
- Some macOS-specific warnings about worker termination are harmless

