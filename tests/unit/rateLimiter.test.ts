import { RateLimiter } from '../../src/rateLimiter';

describe('RateLimiter', () => {
  let rateLimiter: RateLimiter;

  beforeEach(() => {
    rateLimiter = new RateLimiter();
    jest.clearAllTimers();
  });

  afterEach(() => {
    jest.clearAllTimers();
  });

  describe('Basic Rate Limiting', () => {
    test('should allow requests within limits', () => {
      jest.useFakeTimers();

      // First 5 requests should be allowed (burst limit)
      for (let i = 0; i < 5; i++) {
        expect(rateLimiter.isAllowed()).toBe(true);
      }

      // 6th request should be blocked by burst limit
      expect(rateLimiter.isAllowed()).toBe(false);

      jest.useRealTimers();
    });

    test('should block requests after minute limit', () => {
      // Use up all 10 requests
      for (let i = 0; i < 10; i++) {
        rateLimiter.isAllowed();
      }

      // 11th request should be blocked
      expect(rateLimiter.isAllowed()).toBe(false);
    });

    test('should reset minute window after 60 seconds', () => {
      jest.useFakeTimers();

      // Use up all requests
      for (let i = 0; i < 10; i++) {
        rateLimiter.isAllowed();
      }

      // Advance time by 61 seconds
      jest.advanceTimersByTime(61000);

      // Should allow requests again
      expect(rateLimiter.isAllowed()).toBe(true);

      jest.useRealTimers();
    });
  });

  describe('Burst Rate Limiting', () => {
    test('should allow burst requests within 10-second window', () => {
      // First 5 requests should be allowed (burst limit)
      for (let i = 0; i < 5; i++) {
        expect(rateLimiter.isAllowed()).toBe(true);
      }
    });

    test('should block requests after burst limit', () => {
      // Use up burst limit
      for (let i = 0; i < 5; i++) {
        rateLimiter.isAllowed();
      }

      // 6th request should be blocked (burst limit exceeded)
      expect(rateLimiter.isAllowed()).toBe(false);
    });

    test('should reset burst window after 10 seconds', () => {
      jest.useFakeTimers();

      // Use up burst limit
      for (let i = 0; i < 5; i++) {
        rateLimiter.isAllowed();
      }

      // Advance time by 11 seconds
      jest.advanceTimersByTime(11000);

      // Should allow burst requests again
      expect(rateLimiter.isAllowed()).toBe(true);

      jest.useRealTimers();
    });
  });

  describe('Combined Limits', () => {
    test('should respect both minute and burst limits', () => {
      // Use up burst limit but stay under minute limit
      for (let i = 0; i < 5; i++) {
        rateLimiter.isAllowed();
      }

      // Should be blocked by burst limit
      expect(rateLimiter.isAllowed()).toBe(false);
    });

    test('should allow requests after burst reset even if minute limit not reached', () => {
      jest.useFakeTimers();

      // Use up burst limit
      for (let i = 0; i < 5; i++) {
        rateLimiter.isAllowed();
      }

      // Advance time by 11 seconds (burst resets, minute still active)
      jest.advanceTimersByTime(11000);

      // Should allow more requests (burst reset, minute limit not reached)
      expect(rateLimiter.isAllowed()).toBe(true);

      jest.useRealTimers();
    });
  });

  describe('Remaining Requests', () => {
    test('should return correct remaining requests', () => {
      const remaining = rateLimiter.getRemainingRequests();
      expect(remaining.minute).toBe(10);
      expect(remaining.burst).toBe(5);
    });

    test('should decrease remaining requests after usage', () => {
      rateLimiter.isAllowed();
      rateLimiter.isAllowed();

      const remaining = rateLimiter.getRemainingRequests();
      expect(remaining.minute).toBe(8);
      expect(remaining.burst).toBe(3);
    });

    test('should not return negative remaining requests', () => {
      // Use up all requests
      for (let i = 0; i < 15; i++) {
        rateLimiter.isAllowed();
      }

      const remaining = rateLimiter.getRemainingRequests();
      expect(remaining.minute).toBeGreaterThanOrEqual(0);
      expect(remaining.burst).toBeGreaterThanOrEqual(0);
    });

    test('should reset remaining requests after window expires', () => {
      jest.useFakeTimers();

      // Use some requests
      rateLimiter.isAllowed();
      rateLimiter.isAllowed();

      // Advance time to reset windows
      jest.advanceTimersByTime(61000);

      const remaining = rateLimiter.getRemainingRequests();
      expect(remaining.minute).toBe(10);
      expect(remaining.burst).toBe(5);

      jest.useRealTimers();
    });
  });

  describe('Reset Times', () => {
    test('should return correct reset times', () => {
      const resetTimes = rateLimiter.getResetTimes();

      expect(resetTimes.minute).toBeGreaterThan(Date.now());
      expect(resetTimes.burst).toBeGreaterThan(Date.now());
      expect(resetTimes.minute).toBeGreaterThan(resetTimes.burst);
    });

    test('should update reset times after window expires', () => {
      jest.useFakeTimers();

      const initialResetTimes = rateLimiter.getResetTimes();

      // Advance time to reset windows
      jest.advanceTimersByTime(61000);

      const newResetTimes = rateLimiter.getResetTimes();
      expect(newResetTimes.minute).toBeGreaterThanOrEqual(initialResetTimes.minute);
      expect(newResetTimes.burst).toBeGreaterThanOrEqual(initialResetTimes.burst);

      jest.useRealTimers();
    });
  });

  describe('Edge Cases', () => {
    test('should handle rapid successive calls', () => {
      const results = [];
      for (let i = 0; i < 15; i++) {
        results.push(rateLimiter.isAllowed());
      }

      // First 5 should be true (burst limit), rest should be false
      expect(results.slice(0, 5)).toEqual([true, true, true, true, true]);
      expect(results.slice(5)).toEqual([false, false, false, false, false, false, false, false, false, false]);
    });

    test('should handle calls after long periods of inactivity', () => {
      jest.useFakeTimers();

      // Advance time significantly
      jest.advanceTimersByTime(120000); // 2 minutes

      // Should allow requests
      expect(rateLimiter.isAllowed()).toBe(true);

      jest.useRealTimers();
    });

    test('should maintain separate counters for minute and burst', () => {
      // Use up burst limit but stay under minute limit
      for (let i = 0; i < 5; i++) {
        rateLimiter.isAllowed();
      }

      // Should be blocked by burst limit
      expect(rateLimiter.isAllowed()).toBe(false);

      // But minute limit should still have remaining
      const remaining = rateLimiter.getRemainingRequests();
      expect(remaining.minute).toBe(5);
      expect(remaining.burst).toBe(0);
    });
  });
});
