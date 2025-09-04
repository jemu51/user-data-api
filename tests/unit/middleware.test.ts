import { Request, Response, NextFunction } from 'express';
import { rateLimitMiddleware, responseTimeMiddleware } from '../../src/middleware';

// Mock RateLimiter
const mockRateLimiter = {
  isAllowed: jest.fn(),
  getRemainingRequests: jest.fn(),
  getResetTimes: jest.fn()
};

jest.mock('../../src/rateLimiter', () => ({
  RateLimiter: jest.fn().mockImplementation(() => mockRateLimiter)
}));

describe('Middleware', () => {
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let mockNext: NextFunction;

  beforeEach(() => {
    mockRequest = {
      method: 'GET',
      path: '/users/1'
    };
    mockResponse = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
      on: jest.fn(),
      statusCode: 200
    };
    mockNext = jest.fn();
    
    // Reset mock rate limiter
    mockRateLimiter.isAllowed.mockReset();
    mockRateLimiter.getRemainingRequests.mockReset();
    mockRateLimiter.getResetTimes.mockReset();
  });

  describe('rateLimitMiddleware', () => {
    test('should call next() when rate limit allows', () => {
      mockRateLimiter.isAllowed.mockReturnValue(true);
      mockRateLimiter.getRemainingRequests.mockReturnValue({ minute: 5, burst: 3 });
      mockRateLimiter.getResetTimes.mockReturnValue({ minute: 1234567890, burst: 1234567890 });

      rateLimitMiddleware(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockNext).toHaveBeenCalled();
      expect(mockResponse.status).not.toHaveBeenCalled();
      expect(mockResponse.json).not.toHaveBeenCalled();
    });

    test('should return 429 when rate limit exceeded', () => {
      mockRateLimiter.isAllowed.mockReturnValue(false);
      mockRateLimiter.getRemainingRequests.mockReturnValue({ minute: 0, burst: 0 });
      mockRateLimiter.getResetTimes.mockReturnValue({ minute: 1234567890, burst: 1234567890 });

      rateLimitMiddleware(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockNext).not.toHaveBeenCalled();
      expect(mockResponse.status).toHaveBeenCalledWith(429);
      expect(mockResponse.json).toHaveBeenCalledWith({
        error: 'Rate Limit Exceeded',
        message: 'Too many requests. Please try again later.',
        statusCode: 429,
        remaining: { minute: 0, burst: 0 },
        resetTimes: { minute: 1234567890, burst: 1234567890 }
      });
    });

    test('should include rate limit information in response', () => {
      mockRateLimiter.isAllowed.mockReturnValue(false);
      mockRateLimiter.getRemainingRequests.mockReturnValue({ minute: 2, burst: 1 });
      mockRateLimiter.getResetTimes.mockReturnValue({ minute: 1234567890, burst: 1234567890 });

      rateLimitMiddleware(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          remaining: { minute: 2, burst: 1 },
          resetTimes: { minute: 1234567890, burst: 1234567890 }
        })
      );
    });
  });

  describe('responseTimeMiddleware', () => {
    test('should log response time on finish', () => {
      const consoleSpy = jest.spyOn(console, 'log').mockImplementation();

      responseTimeMiddleware(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockNext).toHaveBeenCalled();
      expect(mockResponse.on).toHaveBeenCalledWith('finish', expect.any(Function));

      // Simulate response finish
      const finishCallback = (mockResponse.on as jest.Mock).mock.calls[0][1];
      finishCallback();

      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringMatching(/GET \/users\/1 - \d+ - \d+ms/)
      );

      consoleSpy.mockRestore();
    });

    test('should handle different HTTP methods', () => {
      const consoleSpy = jest.spyOn(console, 'log').mockImplementation();
      mockRequest.method = 'POST';
      (mockRequest as any).path = '/users';

      responseTimeMiddleware(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      const finishCallback = (mockResponse.on as jest.Mock).mock.calls[0][1];
      finishCallback();

      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringMatching(/POST \/users - \d+ - \d+ms/)
      );

      consoleSpy.mockRestore();
    });

    test('should handle different status codes', () => {
      const consoleSpy = jest.spyOn(console, 'log').mockImplementation();
      mockResponse.statusCode = 404;

      responseTimeMiddleware(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      const finishCallback = (mockResponse.on as jest.Mock).mock.calls[0][1];
      finishCallback();

      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringMatching(/GET \/users\/1 - 404 - \d+ms/)
      );

      consoleSpy.mockRestore();
    });

    test('should calculate response time correctly', () => {
      const consoleSpy = jest.spyOn(console, 'log').mockImplementation();
      jest.useFakeTimers();

      responseTimeMiddleware(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      const finishCallback = (mockResponse.on as jest.Mock).mock.calls[0][1];
      
      // Advance time by 100ms
      jest.advanceTimersByTime(100);
      finishCallback();

      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringMatching(/GET \/users\/1 - \d+ - 100ms/)
      );

      consoleSpy.mockRestore();
      jest.useRealTimers();
    });

    test('should handle multiple response finish events', () => {
      const consoleSpy = jest.spyOn(console, 'log').mockImplementation();

      responseTimeMiddleware(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      const finishCallback = (mockResponse.on as jest.Mock).mock.calls[0][1];
      
      // Call finish multiple times
      finishCallback();
      finishCallback();
      finishCallback();

      expect(consoleSpy).toHaveBeenCalledTimes(3);

      consoleSpy.mockRestore();
    });
  });

  describe('Edge Cases', () => {
    test('should handle missing request properties', () => {
      const consoleSpy = jest.spyOn(console, 'log').mockImplementation();
      const minimalRequest = {};
      const minimalResponse = {
        on: jest.fn(),
        statusCode: 200
      };

      responseTimeMiddleware(
        minimalRequest as Request,
        minimalResponse as any,
        mockNext
      );

      const finishCallback = (minimalResponse.on as jest.Mock).mock.calls[0][1];
      finishCallback();

      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringMatching(/undefined undefined - 200 - \d+ms/)
      );

      consoleSpy.mockRestore();
    });

    test('should handle rate limiter errors gracefully', () => {
      mockRateLimiter.isAllowed.mockImplementation(() => {
        throw new Error('Rate limiter error');
      });
      mockRateLimiter.getRemainingRequests.mockReturnValue({ minute: 0, burst: 0 });
      mockRateLimiter.getResetTimes.mockReturnValue({ minute: 1234567890, burst: 1234567890 });

      expect(() => {
        rateLimitMiddleware(
          mockRequest as Request,
          mockResponse as Response,
          mockNext
        );
      }).toThrow('Rate limiter error');
    });
  });
});
