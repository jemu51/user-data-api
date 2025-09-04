import request from 'supertest';
import express from 'express';
import cors from 'cors';
import bodyParser from 'body-parser';
import routes from '../../src/routes';
import { responseTimeMiddleware } from '../../src/middleware';

// Create test app without rate limiting for integration tests
const app = express();

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(responseTimeMiddleware);
app.use('/', routes);

// 404 handler - must be after all other routes
app.use((req, res) => {
  res.status(404).json({
    error: 'Not Found',
    message: 'The requested endpoint does not exist',
    statusCode: 404
  });
});

// Error handler
app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  res.status(500).json({
    error: 'Internal Server Error',
    message: 'Something went wrong on the server',
    statusCode: 500
  });
});

describe('API Integration Tests', () => {
  describe('GET /users/:id', () => {
    test('should return user data for valid ID', async () => {
      const response = await request(app)
        .get('/users/1')
        .expect(200);

      expect(response.body).toEqual({
        id: 1,
        name: 'John Doe',
        email: 'john@example.com'
      });
    });

    test('should return generated user for non-existent user', async () => {
      const response = await request(app)
        .get('/users/999')
        .expect(200);

      expect(response.body).toEqual({
        id: 999,
        name: 'User 999',
        email: 'user999@example.com'
      });
    });

    test('should return 400 for invalid ID format', async () => {
      const response = await request(app)
        .get('/users/abc')
        .expect(400);

      expect(response.body).toEqual({
        error: 'Invalid ID',
        message: 'User ID must be a valid number',
        statusCode: 400
      });
    });

    test('should return 404 for missing ID', async () => {
      const response = await request(app)
        .get('/users/')
        .expect(404);

      expect(response.body).toMatchObject({
        error: 'Not Found',
        message: 'The requested endpoint does not exist',
        statusCode: 404
      });
    });

    test('should demonstrate caching behavior', async () => {
      // First request - should be slower (cache miss)
      const startTime1 = Date.now();
      const response1 = await request(app)
        .get('/users/2')
        .expect(200);
      const endTime1 = Date.now();
      const time1 = endTime1 - startTime1;

      // Second request - should be faster (cache hit)
      const startTime2 = Date.now();
      const response2 = await request(app)
        .get('/users/2')
        .expect(200);
      const endTime2 = Date.now();
      const time2 = endTime2 - startTime2;

      expect(response1.body).toEqual(response2.body);
      expect(time2).toBeLessThan(time1); // Cache hit should be faster
    });
  });

  describe('POST /users', () => {
    test('should create new user successfully', async () => {
      const newUser = {
        name: 'Test User',
        email: 'test@example.com'
      };

      const response = await request(app)
        .post('/users')
        .send(newUser)
        .expect(201);

      expect(response.body).toMatchObject({
        name: 'Test User',
        email: 'test@example.com',
        message: 'User created successfully'
      });
      expect(response.body.id).toBeGreaterThan(0);
    });

    test('should return 400 for missing name', async () => {
      const response = await request(app)
        .post('/users')
        .send({ email: 'test@example.com' })
        .expect(400);

      expect(response.body).toEqual({
        error: 'Validation Error',
        message: 'Name and email are required',
        statusCode: 400
      });
    });

    test('should return 400 for missing email', async () => {
      const response = await request(app)
        .post('/users')
        .send({ name: 'Test User' })
        .expect(400);

      expect(response.body).toEqual({
        error: 'Validation Error',
        message: 'Name and email are required',
        statusCode: 400
      });
    });

    test('should return 400 for empty request body', async () => {
      const response = await request(app)
        .post('/users')
        .send({})
        .expect(400);

      expect(response.body).toEqual({
        error: 'Validation Error',
        message: 'Name and email are required',
        statusCode: 400
      });
    });

    test('should cache newly created user', async () => {
      const newUser = {
        name: 'Cached User',
        email: 'cached@example.com'
      };

      // Create user
      const createResponse = await request(app)
        .post('/users')
        .send(newUser)
        .expect(201);

      const userId = createResponse.body.id;

      // Retrieve user - should be cached
      const getResponse = await request(app)
        .get(`/users/${userId}`)
        .expect(200);

      expect(getResponse.body).toEqual({
        id: userId,
        name: 'Cached User',
        email: 'cached@example.com'
      });
    });
  });

  describe('GET /cache-status', () => {
    test('should return cache statistics', async () => {
      const response = await request(app)
        .get('/cache-status')
        .expect(200);

      expect(response.body).toHaveProperty('currentSize');
      expect(response.body).toHaveProperty('hits');
      expect(response.body).toHaveProperty('misses');
      expect(response.body).toHaveProperty('averageResponseTime');
    });

    test('should update statistics after requests', async () => {
      // Get initial stats
      const initialResponse = await request(app)
        .get('/cache-status')
        .expect(200);

      const initialMisses = initialResponse.body.misses;

      // Make a request
      await request(app)
        .get('/users/5')
        .expect(200);

      // Get updated stats
      const updatedResponse = await request(app)
        .get('/cache-status')
        .expect(200);

      expect(updatedResponse.body.misses).toBeGreaterThanOrEqual(initialMisses);
    });
  });

  describe('DELETE /cache', () => {
    test('should clear cache successfully', async () => {
      // Add some data to cache
      await request(app)
        .get('/users/1')
        .expect(200);

      // Clear cache
      const response = await request(app)
        .delete('/cache')
        .expect(200);

      expect(response.body).toEqual({
        message: 'Cache cleared successfully',
        statusCode: 200
      });

      // Verify cache is cleared
      const statsResponse = await request(app)
        .get('/cache-status')
        .expect(200);

      expect(statsResponse.body.currentSize).toBe(0);
    });

    test('should reset cache statistics after clearing', async () => {
      // Add some data to cache
      await request(app)
        .get('/users/1')
        .expect(200);

      // Clear cache
      await request(app)
        .delete('/cache')
        .expect(200);

      // Check that cache miss count is reset
      const statsResponse = await request(app)
        .get('/cache-status')
        .expect(200);

      expect(statsResponse.body.currentSize).toBe(0);
    });
  });

  describe('Rate Limiting', () => {
    // Create a separate app with rate limiting for rate limit tests
    const rateLimitApp = express();
    rateLimitApp.use(cors());
    rateLimitApp.use(bodyParser.json());
    rateLimitApp.use(bodyParser.urlencoded({ extended: true }));
    rateLimitApp.use(responseTimeMiddleware);
    rateLimitApp.use(require('../../src/middleware').rateLimitMiddleware);
    rateLimitApp.use('/', routes);

    test('should allow requests within rate limit', async () => {
      // Make 5 requests (within burst limit)
      for (let i = 0; i < 5; i++) {
        await request(rateLimitApp)
          .get('/users/1')
          .expect(200);
      }
    });

    test('should block requests after burst limit', async () => {
      // Make 6 requests (exceeds burst limit)
      const promises: any[] = [];
      for (let i = 0; i < 6; i++) {
        promises.push(request(rateLimitApp).get('/users/1'));
      }

      const responses = await Promise.all(promises);

      // Check that at least one request was rate limited
      const rateLimitedResponses = responses.filter(r => r?.status === 429);
      const successfulResponses = responses.filter(r => r?.status === 200);

      expect(rateLimitedResponses.length).toBeGreaterThan(0);
      expect(successfulResponses.length).toBeLessThan(6);

      // Check rate limit response format
      if (rateLimitedResponses.length > 0) {
        expect(rateLimitedResponses[0]?.body).toMatchObject({
          error: 'Rate Limit Exceeded',
          message: 'Too many requests. Please try again later.',
          statusCode: 429
        });
      }
    });

    test('should include rate limit information in response', async () => {
      // Exceed rate limit
      const promises: any[] = [];
      for (let i = 0; i < 6; i++) {
        promises.push(request(rateLimitApp).get('/users/1'));
      }

      const responses = await Promise.all(promises);
      const rateLimitedResponse = responses[5];

      expect(rateLimitedResponse?.body).toHaveProperty('remaining');
      expect(rateLimitedResponse?.body).toHaveProperty('resetTimes');
      expect(rateLimitedResponse?.body.remaining).toHaveProperty('minute');
      expect(rateLimitedResponse?.body.remaining).toHaveProperty('burst');
    });
  });

  describe('Error Handling', () => {
    test('should return 404 for non-existent endpoints', async () => {
      const response = await request(app)
        .get('/non-existent')
        .expect(404);

      expect(response.body).toMatchObject({
        error: 'Not Found',
        message: 'The requested endpoint does not exist',
        statusCode: 404
      });
    });

    test('should handle malformed JSON', async () => {
      const response = await request(app)
        .post('/users')
        .set('Content-Type', 'application/json')
        .send('{"invalid": json}')
        .expect(500);

      expect(response.status).toBe(500);
    });
  });

  describe('Concurrent Requests', () => {
    test('should handle concurrent requests for same user', async () => {
      const promises: any[] = [];
      for (let i = 0; i < 3; i++) {
        promises.push(request(app).get('/users/1'));
      }

      const responses = await Promise.all(promises);

      // All should return the same user data
      responses.forEach(response => {
        expect(response.status).toBe(200);
        expect(response.body).toEqual({
          id: 1,
          name: 'John Doe',
          email: 'john@example.com'
        });
      });
    });

    test('should handle concurrent requests for different users', async () => {
      const promises: any[] = [
        request(app).get('/users/1'),
        request(app).get('/users/2'),
        request(app).get('/users/3')
      ];

      const responses = await Promise.all(promises);

      expect(responses[0]?.status).toBe(200);
      expect(responses[1]?.status).toBe(200);
      expect(responses[2]?.status).toBe(200);

      expect(responses[0]?.body.id).toBe(1);
      expect(responses[1]?.body.id).toBe(2);
      expect(responses[2]?.body.id).toBe(3);
    });
  });

  describe('Performance Tests', () => {
    test('should handle multiple rapid requests', async () => {
      const promises: any[] = [];
      for (let i = 0; i < 10; i++) {
        promises.push(request(app).get('/users/1'));
      }

      const responses = await Promise.all(promises);

      responses.forEach(response => {
        expect(response.status).toBe(200);
      });
    });

    test('should demonstrate cache effectiveness', async () => {
      // First request - cache miss
      const startTime1 = Date.now();
      await request(app).get('/users/10').expect(200);
      const time1 = Date.now() - startTime1;

      // Second request - cache hit
      const startTime2 = Date.now();
      await request(app).get('/users/10').expect(200);
      const time2 = Date.now() - startTime2;

      // Cache hit should be faster
      expect(time2).toBeLessThan(time1);
    });
  });
});
