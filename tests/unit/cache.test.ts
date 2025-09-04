import { LRUCache } from '../../src/cache';
import { User } from '../../src/types';

describe('LRUCache', () => {
  let cache: LRUCache;
  const mockUser: User = { id: 1, name: 'John Doe', email: 'john@example.com' };

  beforeEach(() => {
    cache = new LRUCache();
  });

  afterEach(() => {
    jest.clearAllTimers();
  });

  describe('Basic Operations', () => {
    test('should set and get a value', () => {
      cache.set(1, mockUser);
      const result = cache.get(1);
      expect(result).toEqual(mockUser);
    });

    test('should return null for non-existent key', () => {
      const result = cache.get(999);
      expect(result).toBeNull();
    });

    test('should delete a key', () => {
      cache.set(1, mockUser);
      const deleted = cache.delete(1);
      expect(deleted).toBe(true);
      expect(cache.get(1)).toBeNull();
    });

    test('should clear all entries', () => {
      cache.set(1, mockUser);
      cache.set(2, { id: 2, name: 'Jane', email: 'jane@example.com' });
      cache.clear();
      expect(cache.get(1)).toBeNull();
      expect(cache.get(2)).toBeNull();
    });
  });

  describe('TTL Functionality', () => {
    test('should expire entries after 60 seconds', () => {
      jest.useFakeTimers();
      
      cache.set(1, mockUser);
      expect(cache.get(1)).toEqual(mockUser);
      
      // Advance time by 61 seconds
      jest.advanceTimersByTime(61000);
      expect(cache.get(1)).toBeNull();
      
      jest.useRealTimers();
    });

    test('should not expire entries before 60 seconds', () => {
      jest.useFakeTimers();
      
      cache.set(1, mockUser);
      expect(cache.get(1)).toEqual(mockUser);
      
      // Advance time by 59 seconds
      jest.advanceTimersByTime(59000);
      expect(cache.get(1)).toEqual(mockUser);
      
      jest.useRealTimers();
    });
  });

  describe('LRU Behavior', () => {
    test('should update last accessed time on get', () => {
      jest.useFakeTimers();
      
      cache.set(1, mockUser);
      const firstAccess = Date.now();
      
      jest.advanceTimersByTime(1000);
      cache.get(1);
      const secondAccess = Date.now();
      
      expect(secondAccess).toBeGreaterThan(firstAccess);
      
      jest.useRealTimers();
    });
  });

  describe('Statistics', () => {
    test('should track cache hits', () => {
      cache.set(1, mockUser);
      cache.get(1); // Hit
      cache.get(1); // Hit
      
      const stats = cache.getStats();
      expect(stats.hits).toBe(2);
    });

    test('should track cache misses', () => {
      cache.get(999); // Miss
      cache.get(888); // Miss
      
      const stats = cache.getStats();
      expect(stats.misses).toBe(2);
    });

    test('should track cache size', () => {
      cache.set(1, mockUser);
      cache.set(2, { id: 2, name: 'Jane', email: 'jane@example.com' });
      
      const stats = cache.getStats();
      expect(stats.size).toBe(2);
    });

    test('should calculate average response time', () => {
      cache.set(1, mockUser);
      
      // Simulate response times
      cache.recordResponseTime(100);
      cache.recordResponseTime(200);
      cache.recordResponseTime(300);
      
      const stats = cache.getStats();
      expect(stats.averageResponseTime).toBe(200);
    });

    test('should return 0 for average response time when no requests', () => {
      const stats = cache.getStats();
      expect(stats.averageResponseTime).toBe(0);
    });
  });

  describe('Background Cleanup', () => {
    test('should clear stale entries in background', () => {
      jest.useFakeTimers();
      
      cache.set(1, mockUser);
      expect(cache.get(1)).toEqual(mockUser);
      
      // Advance time to trigger background cleanup
      jest.advanceTimersByTime(70000); // 70 seconds
      
      expect(cache.get(1)).toBeNull();
      
      jest.useRealTimers();
    });
  });

  describe('Edge Cases', () => {
    test('should handle multiple sets for same key', () => {
      const updatedUser: User = { id: 1, name: 'Updated John', email: 'updated@example.com' };
      
      cache.set(1, mockUser);
      cache.set(1, updatedUser);
      
      expect(cache.get(1)).toEqual(updatedUser);
    });

    test('should handle delete of non-existent key', () => {
      const deleted = cache.delete(999);
      expect(deleted).toBe(false);
    });

    test('should handle get after delete', () => {
      cache.set(1, mockUser);
      cache.delete(1);
      expect(cache.get(1)).toBeNull();
    });
  });
});
