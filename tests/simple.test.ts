import { LRUCache } from '../src/cache';
import { RateLimiter } from '../src/rateLimiter';
import { AsyncQueue } from '../src/queue';
import { UserService } from '../src/userService';

describe('Simple Tests', () => {
  describe('LRUCache', () => {
    test('should set and get a value', () => {
      const cache = new LRUCache();
      const user = { id: 1, name: 'John Doe', email: 'john@example.com' };

      cache.set(1, user);
      const result = cache.get(1);

      expect(result).toEqual(user);
    });

    test('should return null for non-existent key', () => {
      const cache = new LRUCache();
      const result = cache.get(999);

      expect(result).toBeNull();
    });
  });

  describe('RateLimiter', () => {
    test('should allow first request', () => {
      const rateLimiter = new RateLimiter();
      const result = rateLimiter.isAllowed();

      expect(result).toBe(true);
    });

    test('should return remaining requests', () => {
      const rateLimiter = new RateLimiter();
      const remaining = rateLimiter.getRemainingRequests();

      expect(remaining.minute).toBe(10);
      expect(remaining.burst).toBe(5);
    });
  });

  describe('AsyncQueue', () => {
    test('should add item to queue', () => {
      const queue = new AsyncQueue();
      const promise = queue.add(1);

      expect(promise).toBeInstanceOf(Promise);
    });

    test('should return correct queue length', () => {
      const queue = new AsyncQueue();
      
      // Disable auto-processing for testing
      queue.setAutoProcess(false);
      
      queue.add(1);
      queue.add(2);

      // Check length immediately after adding (before processing)
      expect(queue.getQueueLength()).toBe(2);
      
      // Re-enable auto-processing
      queue.setAutoProcess(true);
    });
  });

  describe('UserService', () => {
    test('should create user service', () => {
      const userService = new UserService();

      expect(userService).toBeInstanceOf(UserService);
    });

    test('should return cache stats', () => {
      const userService = new UserService();
      const stats = userService.getCacheStats();

      expect(stats).toHaveProperty('hits');
      expect(stats).toHaveProperty('misses');
      expect(stats).toHaveProperty('size');
      expect(stats).toHaveProperty('averageResponseTime');
    });
  });
});
