# User Data API

Expert-Level Express.js API with Advanced Caching, Rate Limiting, and Asynchronous Processing

## Features

- **Advanced In-Memory Cache**: LRU cache with 60-second TTL
- **Rate Limiting**: 10 requests/minute with 5 burst requests in 10 seconds
- **Asynchronous Processing**: Queue-based database simulation
- **Concurrent Request Handling**: Efficient handling of simultaneous requests
- **TypeScript**: Full type safety and better maintainability

## Prerequisites

- Node.js (v16 or higher)
- pnpm package manager

## Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   pnpm install
   ```

## Running the Application

### Development Mode
```bash
pnpm dev
```

### Production Mode
```bash
pnpm build
pnpm start
```

The server will start on `http://localhost:3000`

## API Endpoints

### GET `/users/:id`
Retrieve user data by ID with caching and rate limiting.

**Example:**
```bash
curl http://localhost:3000/users/1
```

**Response:**
```json
{
  "id": 1,
  "name": "John Doe",
  "email": "john@example.com"
}
```

### POST `/users`
Create a new user and add to cache.

**Example:**
```bash
curl -X POST http://localhost:3000/users \
  -H "Content-Type: application/json" \
  -d '{"name": "New User", "email": "newuser@example.com"}'
```

**Response:**
```json
{
  "id": 4,
  "name": "New User",
  "email": "newuser@example.com",
  "message": "User created successfully"
}
```

### GET `/cache-status`
Get current cache statistics.

**Example:**
```bash
curl http://localhost:3000/cache-status
```

**Response:**
```json
{
  "currentSize": 2,
  "hits": 5,
  "misses": 3,
  "averageResponseTime": 45
}
```

### DELETE `/cache`
Clear the entire cache.

**Example:**
```bash
curl -X DELETE http://localhost:3000/cache
```

**Response:**
```json
{
  "message": "Cache cleared successfully",
  "statusCode": 200
}
```

### GET `/health`
Health check endpoint.

**Example:**
```bash
curl http://localhost:3000/health
```

## Rate Limiting

The API implements sophisticated rate limiting:
- **Maximum**: 10 requests per minute
- **Burst**: 5 requests in 10-second window
- **Response**: 429 status code when limit exceeded

**Rate Limit Response:**
```json
{
  "error": "Rate Limit Exceeded",
  "message": "Too many requests. Please try again later.",
  "statusCode": 429,
  "remaining": {
    "minute": 0,
    "burst": 0
  },
  "resetTimes": {
    "minute": 1640995200000,
    "burst": 1640995190000
  }
}
```

## Caching Strategy

### LRU Cache Implementation
- **TTL**: 60 seconds
- **Strategy**: Least Recently Used
- **Background Cleanup**: Automatic stale entry removal
- **Statistics**: Hits, misses, size, and response time tracking

### Cache Behavior
1. **First Request**: Fetches from "database" with 200ms delay
2. **Subsequent Requests**: Returns cached data immediately
3. **Concurrent Requests**: Waits for first request to complete
4. **Cache Miss**: Simulates database call and caches result

## Asynchronous Processing

### Queue Implementation
- **Type**: Array-based queue (can be replaced with Bull)
- **Purpose**: Manage database simulation requests
- **Processing**: Asynchronous with 200ms delay simulation
- **Concurrency**: Handles multiple simultaneous requests

## Testing

The project includes comprehensive automated testing with Jest. For detailed testing documentation, see [TESTING.md](./TESTING.md).

### Quick Start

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
```

### Test Coverage

The test suite provides comprehensive coverage:

- **Unit Tests**: Individual component testing (90%+ coverage)
- **Integration Tests**: Full API endpoint testing
- **Simple Tests**: Basic functionality verification
- **Error Scenarios**: All error paths tested
- **Edge Cases**: Boundary conditions covered

### Test Structure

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

### Key Features Tested

- **LRU Cache**: TTL, statistics, background cleanup
- **Rate Limiting**: Burst and minute limits, reset times
- **Async Queue**: FIFO processing, concurrency handling
- **User Service**: Caching, user creation, performance tracking
- **API Endpoints**: All CRUD operations, error handling
- **Middleware**: Rate limiting, response time logging

### Manual Testing

#### Using Postman or curl

1. **Test Caching Effect:**
   ```bash
   # First request (cache miss)
   curl http://localhost:3000/users/1
   
   # Second request (cache hit)
   curl http://localhost:3000/users/1
   ```

2. **Test Rate Limiting:**
   ```bash
   # Make multiple rapid requests
   for i in {1..15}; do curl http://localhost:3000/users/1; done
   ```

3. **Test Cache Status:**
   ```bash
   curl http://localhost:3000/cache-status
   ```

4. **Test User Creation:**
   ```bash
   curl -X POST http://localhost:3000/users \
     -H "Content-Type: application/json" \
     -d '{"name": "Test User", "email": "test@example.com"}'
   ```

#### Performance Testing

1. **Concurrent Requests:**
   ```bash
   # Test with multiple concurrent requests
   curl -X POST http://localhost:3000/users \
     -H "Content-Type: application/json" \
     -d '{"name": "Concurrent Test", "email": "concurrent@example.com"}'
   ```

2. **Cache Invalidation:**
   - Wait 60 seconds after caching data
   - Request the same user ID
   - Observe cache miss behavior

## Error Handling

### HTTP Status Codes
- **200**: Success
- **201**: User created successfully
- **400**: Invalid request (bad ID, missing fields)
- **404**: User not found
- **429**: Rate limit exceeded
- **500**: Internal server error

### Error Response Format
```json
{
  "error": "Error Type",
  "message": "Detailed error message",
  "statusCode": 400
}
```

## Architecture

### File Structure
```
src/
├── index.ts          # Main application entry point
├── types.ts          # TypeScript type definitions
├── mockData.ts       # Mock user data
├── cache.ts          # LRU cache implementation
├── rateLimiter.ts    # Rate limiting logic
├── queue.ts          # Asynchronous queue
├── userService.ts    # Business logic
├── middleware.ts     # Express middleware
└── routes.ts         # API routes
```

### Key Components
1. **LRUCache**: In-memory cache with TTL and statistics
2. **RateLimiter**: Sophisticated rate limiting with burst handling
3. **AsyncQueue**: Queue-based asynchronous processing
4. **UserService**: Business logic with cache integration
5. **Express Middleware**: Rate limiting and response time tracking

## Performance Optimizations

1. **Concurrent Request Handling**: Prevents duplicate database calls
2. **Cache-First Strategy**: Immediate response for cached data
3. **Background Cleanup**: Automatic cache maintenance
4. **Response Time Tracking**: Performance monitoring
5. **TypeScript**: Compile-time error prevention

## Monitoring

The API includes built-in monitoring:
- **Response Time Logging**: Console output for each request
- **Cache Statistics**: Hits, misses, size, and average response time
- **Rate Limit Tracking**: Remaining requests and reset times

## Future Enhancements

1. **Redis Integration**: Replace in-memory cache with Redis
2. **Database Integration**: Replace mock data with real database
3. **Prometheus Metrics**: Advanced monitoring and alerting
4. **Authentication**: User authentication and authorization
5. **API Documentation**: OpenAPI/Swagger documentation
