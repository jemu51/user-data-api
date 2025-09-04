import { Request, Response, NextFunction } from 'express';
import { RateLimiter } from './rateLimiter';

let rateLimiter: RateLimiter | null = null;

const getRateLimiter = (): RateLimiter => {
  if (!rateLimiter) {
    rateLimiter = new RateLimiter();
  }
  return rateLimiter;
};

export const rateLimitMiddleware = (req: Request, res: Response, next: NextFunction): void => {
  const limiter = getRateLimiter();
  if (!limiter.isAllowed()) {
    const remaining = limiter.getRemainingRequests();
    const resetTimes = limiter.getResetTimes();

    res.status(429).json({
      error: 'Rate Limit Exceeded',
      message: 'Too many requests. Please try again later.',
      statusCode: 429,
      remaining: remaining,
      resetTimes: resetTimes
    });
    return;
  }

  next();
};

export const responseTimeMiddleware = (req: Request, res: Response, next: NextFunction): void => {
  const startTime = Date.now();

  res.on('finish', () => {
    const responseTime = Date.now() - startTime;
    console.log(`${req.method} ${req.path} - ${res.statusCode} - ${responseTime}ms`);
  });

  next();
};
