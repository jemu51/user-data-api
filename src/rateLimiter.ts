interface RateLimitWindow {
  count: number;
  resetTime: number;
}

interface BurstWindow {
  count: number;
  resetTime: number;
}

export class RateLimiter {
  private minuteWindow: RateLimitWindow = { count: 0, resetTime: Date.now() + 60000 };
  private burstWindow: BurstWindow = { count: 0, resetTime: Date.now() + 10000 };
  private readonly maxRequestsPerMinute = 10;
  private readonly maxBurstRequests = 5;
  private readonly burstWindowMs = 10000; // 10 seconds

  isAllowed(): boolean {
    const now = Date.now();

    // Reset minute window if expired
    if (now > this.minuteWindow.resetTime) {
      this.minuteWindow = { count: 0, resetTime: now + 60000 };
    }

    // Reset burst window if expired
    if (now > this.burstWindow.resetTime) {
      this.burstWindow = { count: 0, resetTime: now + this.burstWindowMs };
    }

    // Check burst limit first
    if (this.burstWindow.count >= this.maxBurstRequests) {
      return false;
    }

    // Check minute limit
    if (this.minuteWindow.count >= this.maxRequestsPerMinute) {
      return false;
    }

    // Increment counters
    this.minuteWindow.count++;
    this.burstWindow.count++;

    return true;
  }

  getRemainingRequests(): { minute: number; burst: number } {
    const now = Date.now();

    // Reset windows if expired
    if (now > this.minuteWindow.resetTime) {
      this.minuteWindow = { count: 0, resetTime: now + 60000 };
    }
    if (now > this.burstWindow.resetTime) {
      this.burstWindow = { count: 0, resetTime: now + this.burstWindowMs };
    }

    return {
      minute: Math.max(0, this.maxRequestsPerMinute - this.minuteWindow.count),
      burst: Math.max(0, this.maxBurstRequests - this.burstWindow.count)
    };
  }

  getResetTimes(): { minute: number; burst: number } {
    return {
      minute: this.minuteWindow.resetTime,
      burst: this.burstWindow.resetTime
    };
  }
}
