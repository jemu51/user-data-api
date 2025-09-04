import { Request, Response, NextFunction } from 'express';
import { RateLimiter } from './rateLimiter';

const rateLimiter = new RateLimiter();

export const rateLimitMiddleware = (req: Request, res: Response, next: NextFunction): void => {
  if (!rateLimiter.isAllowed()) {
    const remaining = rateLimiter.getRemainingRequests();
    const resetTimes = rateLimiter.getResetTimes();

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
