# Testing Documentation

## Overview

The User Data API includes comprehensive automated testing covering all components and functionality. The testing suite is built with Jest and includes both unit tests and integration tests.

## Test Structure

```
tests/
├── setup.ts                 # Global test configuration
├── simple.test.ts           # Basic functionality tests
├── utils/
│   └── testHelpers.ts      # Test utility functions
├── unit/
│   ├── cache.test.ts        # LRU cache tests
│   ├── rateLimiter.test.ts  # Rate limiting tests
│   ├── queue.test.ts        # Async queue tests
│   ├── userService.test.ts  # User service tests
│   └── middleware.test.ts   # Middleware tests
└── integration/
    └── api.test.ts          # API integration tests
```

## Running Tests

### Basic Commands

```bash
# Run all tests
pnpm test

# Run tests in watch mode
pnpm test:watch

# Run tests with coverage report
pnpm test:coverage

# Run only unit tests
pnpm test:unit

# Run only integration tests
pnpm test:integration

# Run specific test file
pnpm test tests/simple.test.ts
```

### Test Scripts

The following scripts are available in `package.json`:

- `test`: Run all tests with Jest
- `test:watch`: Run tests in watch mode for development
- `test:coverage`: Generate coverage report
- `test:unit`: Run only unit tests
- `test:integration`: Run only integration tests

## Test Categories

### 1. Unit Tests

#### LRUCache Tests (`tests/unit/cache.test.ts`)
- **Basic Operations**: Set, get, delete, clear
- **TTL Functionality**: 60-second expiration
- **LRU Behavior**: Last accessed time updates
- **Statistics**: Hits, misses, size, response time
- **Background Cleanup**: Automatic stale entry removal
- **Edge Cases**: Multiple sets, non-existent keys

#### RateLimiter Tests (`tests/unit/rateLimiter.test.ts`)
- **Basic Rate Limiting**: 10 requests per minute
- **Burst Rate Limiting**: 5 requests in 10 seconds
- **Combined Limits**: Both minute and burst limits
- **Remaining Requests**: Correct count tracking
- **Reset Times**: Window expiration handling
- **Edge Cases**: Rapid calls, long periods

#### AsyncQueue Tests (`tests/unit/queue.test.ts`)
- **Basic Operations**: Add items, FIFO processing
- **Queue Processing**: Concurrent handling
- **Queue State**: Length and processing status
- **Error Handling**: Graceful error management
- **Performance**: Large number of items
- **Edge Cases**: Empty queue, single items

#### UserService Tests (`tests/unit/userService.test.ts`)
- **User Retrieval**: Cache hits, database simulation
- **User Creation**: New user generation
- **Cache Management**: Statistics, clearing
- **Performance Tracking**: Response time measurement
- **Error Handling**: Invalid IDs, large numbers
- **Concurrent Operations**: Multiple simultaneous requests

#### Middleware Tests (`tests/unit/middleware.test.ts`)
- **Rate Limiting**: Allow/block requests
- **Response Time**: Logging and calculation
- **Error Handling**: Graceful failures
- **Edge Cases**: Missing properties, errors

### 2. Integration Tests

#### API Integration Tests (`tests/integration/api.test.ts`)
- **GET /users/:id**: User retrieval, caching, errors
- **POST /users**: User creation, validation
- **GET /cache-status**: Cache statistics
- **DELETE /cache**: Cache management
- **Rate Limiting**: Burst and minute limits
- **Error Handling**: 404, 400, 429 status codes
- **Concurrent Requests**: Same and different users
- **Performance**: Multiple rapid requests

### 3. Simple Tests

#### Basic Functionality (`tests/simple.test.ts`)
- **Component Creation**: All major components
- **Basic Operations**: Core functionality
- **No Complex Timing**: Avoids fake timer issues

## Test Utilities

### Test Helpers (`tests/utils/testHelpers.ts`)

```typescript
// Mock user creation
createMockUser(id: number, name?: string, email?: string): User

// Mock users array
createMockUsers(count: number): User[]

// Async sleep utility
sleep(ms: number): Promise<void>

// Random ID generation
generateRandomId(): number

// Test request/response creation
createTestRequest(method: string, path: string, body?: any)
createTestResponse()

// Console mocking
mockConsole()

// Async condition waiting
waitForCondition(condition: () => boolean, timeout?: number)

// Execution time measurement
measureExecutionTime<T>(fn: () => Promise<T>)

// Rate limit test scenarios
createRateLimitTestScenario()

// Response validation
validateUserResponse(user: any): void
validateErrorResponse(response: any, status: number, error: string): void
validateCacheStats(stats: any): void
```

## Test Configuration

### Jest Configuration (`jest.config.js`)

```javascript
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/tests'],
  testMatch: ['**/__tests__/**/*.ts', '**/?(*.)+(spec|test).ts'],
  transform: {
    '^.+\\.ts$': 'ts-jest',
  },
  collectCoverageFrom: [
    'src/**/*.ts',
    '!src/**/*.d.ts',
    '!src/index.ts',
  ],
  coverageDirectory: 'coverage',
  coverageReporters: ['text', 'lcov', 'html'],
  setupFilesAfterEnv: ['<rootDir>/tests/setup.ts'],
  testTimeout: 10000,
  verbose: true,
};
```

### Test Setup (`tests/setup.ts`)

```typescript
// Global test setup
beforeAll(() => {
  process.env.NODE_ENV = 'test';
});

afterAll(() => {
  jest.clearAllMocks();
});

// Mock console.log to reduce noise
global.console = {
  ...console,
  log: jest.fn(),
  debug: jest.fn(),
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
};
```

## Testing Best Practices

### 1. Test Organization
- **Unit Tests**: Test individual components in isolation
- **Integration Tests**: Test component interactions
- **Simple Tests**: Basic functionality without complex timing

### 2. Mocking Strategy
- **Dependencies**: Mock external dependencies
- **Timers**: Use fake timers for time-based tests
- **Console**: Mock console output to reduce noise

### 3. Test Data Management
- **Reset State**: Clear state between tests
- **Mock Data**: Use consistent test data
- **Isolation**: Each test should be independent

### 4. Error Handling
- **Graceful Failures**: Test error scenarios
- **Edge Cases**: Test boundary conditions
- **Validation**: Test input validation

### 5. Performance Testing
- **Response Times**: Measure execution time
- **Concurrency**: Test simultaneous requests
- **Load Testing**: Test with multiple requests

## Coverage Goals

The test suite aims for comprehensive coverage:

- **Unit Tests**: 90%+ coverage for individual components
- **Integration Tests**: Full API endpoint coverage
- **Error Scenarios**: All error paths tested
- **Edge Cases**: Boundary conditions covered

## Running Tests in CI/CD

### GitHub Actions Example

```yaml
name: Tests
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - uses: actions/setup-node@v2
        with:
          node-version: '18'
      - run: npm install -g pnpm
      - run: pnpm install
      - run: pnpm test:coverage
      - run: pnpm test:integration
```

## Troubleshooting

### Common Issues

1. **Timer Issues**: Use `jest.useFakeTimers()` and `jest.useRealTimers()`
2. **Rate Limiting**: Mock rate limiter for unit tests
3. **Async Operations**: Use proper async/await patterns
4. **State Pollution**: Reset state between tests

### Debug Commands

```bash
# Run with verbose output
pnpm test --verbose

# Run specific test with debugging
pnpm test --testNamePattern="should set and get a value"

# Run with coverage
pnpm test:coverage

# Run with open handles detection
pnpm test --detectOpenHandles
```

## Future Enhancements

1. **E2E Tests**: End-to-end testing with real HTTP requests
2. **Load Testing**: Performance testing with tools like Artillery
3. **Visual Testing**: UI component testing if applicable
4. **Mutation Testing**: Test quality validation
5. **Contract Testing**: API contract validation

## Conclusion

The testing suite provides comprehensive coverage of all API functionality, ensuring reliability and maintainability. The combination of unit tests, integration tests, and simple tests ensures that both individual components and their interactions are thoroughly tested.
