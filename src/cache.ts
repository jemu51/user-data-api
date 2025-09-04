import { User } from './types';

interface CacheEntry {
  data: User;
  timestamp: number;
  lastAccessed: number;
}

export interface CacheStats {
  hits: number;
  misses: number;
  size: number;
  totalResponseTime: number;
  requestCount: number;
  averageResponseTime: number;
}

export class LRUCache {
  private cache: Map<number, CacheEntry> = new Map();
  private readonly ttl: number = 60000; // 60 seconds in milliseconds
  private stats: Omit<CacheStats, 'averageResponseTime'> = {
    hits: 0,
    misses: 0,
    size: 0,
    totalResponseTime: 0,
    requestCount: 0
  };

  constructor() {
    // Start background task to clear stale entries
    setInterval(() => {
      this.clearStaleEntries();
    }, 10000); // Check every 10 seconds
  }

  get(key: number): User | null {
    const entry = this.cache.get(key);

    if (!entry) {
      this.stats.misses++;
      return null;
    }

    // Check if entry is stale
    if (Date.now() - entry.timestamp > this.ttl) {
      this.cache.delete(key);
      this.stats.misses++;
      this.stats.size = this.cache.size;
      return null;
    }

    // Update last accessed time for LRU
    entry.lastAccessed = Date.now();
    this.cache.set(key, entry);
    this.stats.hits++;

    return entry.data;
  }

  set(key: number, value: User): void {
    const entry: CacheEntry = {
      data: value,
      timestamp: Date.now(),
      lastAccessed: Date.now()
    };

    this.cache.set(key, entry);
    this.stats.size = this.cache.size;
  }

  delete(key: number): boolean {
    const deleted = this.cache.delete(key);
    if (deleted) {
      this.stats.size = this.cache.size;
    }
    return deleted;
  }

  clear(): void {
    this.cache.clear();
    this.stats.size = 0;
  }

  getStats(): CacheStats {
    return {
      ...this.stats,
      averageResponseTime: this.stats.requestCount > 0
        ? this.stats.totalResponseTime / this.stats.requestCount
        : 0
    };
  }

  recordResponseTime(responseTime: number): void {
    this.stats.totalResponseTime += responseTime;
    this.stats.requestCount++;
  }

  private clearStaleEntries(): void {
    const now = Date.now();
    for (const [key, entry] of this.cache.entries()) {
      if (now - entry.timestamp > this.ttl) {
        this.cache.delete(key);
      }
    }
    this.stats.size = this.cache.size;
  }

  getSize(): number {
    return this.cache.size;
  }
}
