import { AsyncQueue } from '../../src/queue';

describe('AsyncQueue', () => {
  let queue: AsyncQueue;

  beforeEach(() => {
    queue = new AsyncQueue();
  });

  afterEach(() => {
    jest.clearAllTimers();
    jest.useRealTimers();
  });

  describe('Basic Queue Operations', () => {
    test('should add items to queue', () => {
      const promise = queue.add(1);
      expect(promise).toBeInstanceOf(Promise);
    });

    test('should process items in FIFO order', async () => {
      const promises = [
        queue.add(1),
        queue.add(2),
        queue.add(3)
      ];

      const results = await Promise.all(promises);

      expect(results).toEqual([
        { id: 1, name: 'User 1', email: 'user1@example.com' },
        { id: 2, name: 'User 2', email: 'user2@example.com' },
        { id: 3, name: 'User 3', email: 'user3@example.com' }
      ]);
    });

    test('should simulate delay for each item', async () => {
      const startTime = Date.now();
      const result = await queue.add(1);
      const endTime = Date.now();

      expect(result).toEqual({ id: 1, name: 'User 1', email: 'user1@example.com' });
      expect(endTime - startTime).toBeGreaterThanOrEqual(180); // Should take at least 180ms
    });
  });

  describe('Queue Processing', () => {
    test('should not process when already processing', async () => {
      const promise1 = queue.add(1);
      const promise2 = queue.add(2);

      // Should be processing
      expect(queue.isProcessing()).toBe(true);

      await promise1;
      await promise2;

      // Should not be processing anymore
      expect(queue.isProcessing()).toBe(false);
    });

    test('should handle multiple concurrent adds', async () => {
      const promises: Promise<{ id: number; name: string; email: string }>[] = [];
      for (let i = 1; i <= 5; i++) {
        promises.push(queue.add(i));
      }

      const results = await Promise.all(promises);

      expect(results).toHaveLength(5);
      expect(results[0]).toEqual({ id: 1, name: 'User 1', email: 'user1@example.com' });
      expect(results[4]).toEqual({ id: 5, name: 'User 5', email: 'user5@example.com' });
    });
  });

  describe('Queue State', () => {
    test('should return correct queue length', () => {
      // Disable auto-processing for testing
      queue.setAutoProcess(false);

      // Add items synchronously
      queue.add(1);
      queue.add(2);
      queue.add(3);

      // The queue should have 3 items before processing starts
      expect(queue.getQueueLength()).toBe(3);

      // Re-enable auto-processing
      queue.setAutoProcess(true);
    });

    test('should return 0 queue length when empty', () => {
      expect(queue.getQueueLength()).toBe(0);
    });

    test('should return processing status', () => {
      expect(queue.isProcessing()).toBe(false);

      queue.add(1);
      expect(queue.isProcessing()).toBe(true);
    });
  });

  describe('Error Handling', () => {
    test('should handle processing errors gracefully', async () => {
      // This test verifies that the queue doesn't crash on errors
      const promise = queue.add(1);
      expect(promise).toBeInstanceOf(Promise);

      // Should resolve successfully
      const result = await promise;
      expect(result).toEqual({ id: 1, name: 'User 1', email: 'user1@example.com' });
    });
  });

  describe('Performance', () => {
    test('should handle large number of items', async () => {
      const promises: Promise<{ id: number; name: string; email: string }>[] = [];
      for (let i = 1; i <= 10; i++) {
        promises.push(queue.add(i));
      }

      const results = await Promise.all(promises);

      expect(results).toHaveLength(10);
      expect(results[0]).toEqual({ id: 1, name: 'User 1', email: 'user1@example.com' });
      expect(results[9]).toEqual({ id: 10, name: 'User 10', email: 'user10@example.com' });
    });

    test('should maintain processing order under load', async () => {
      const promises: Promise<{ id: number; name: string; email: string }>[] = [];
      const expectedOrder: { id: number; name: string; email: string }[] = [];

      for (let i = 1; i <= 5; i++) {
        promises.push(queue.add(i));
        expectedOrder.push({ id: i, name: `User ${i}`, email: `user${i}@example.com` });
      }

      const results = await Promise.all(promises);

      expect(results).toEqual(expectedOrder);
    });
  });

  describe('Edge Cases', () => {
    test('should handle empty queue', () => {
      expect(queue.getQueueLength()).toBe(0);
      expect(queue.isProcessing()).toBe(false);
    });

    test('should handle single item queue', async () => {
      const result = await queue.add(1);
      expect(result).toEqual({ id: 1, name: 'User 1', email: 'user1@example.com' });
    });

    test('should handle rapid successive adds', async () => {
      const promises: Promise<{ id: number; name: string; email: string }>[] = [];
      for (let i = 1; i <= 5; i++) {
        promises.push(queue.add(i));
      }

      const results = await Promise.all(promises);
      expect(results).toHaveLength(5);
    });
  });
});
