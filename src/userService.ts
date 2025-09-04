import { User, MockUsers } from './types';
import { mockUsers } from './mockData';
import { LRUCache, CacheStats } from './cache';
import { AsyncQueue } from './queue';

export class UserService {
  private cache: LRUCache;
  private queue: AsyncQueue;
  private pendingRequests: Map<number, Promise<User>> = new Map();

  constructor() {
    this.cache = new LRUCache();
    this.queue = new AsyncQueue();
  }

  async getUserById(id: number): Promise<User> {
    const startTime = Date.now();

    // Check cache first
    const cachedUser = this.cache.get(id);
    if (cachedUser) {
      this.cache.recordResponseTime(Date.now() - startTime);
      return cachedUser;
    }

    // Check if there's already a pending request for this user
    const pendingRequest = this.pendingRequests.get(id);
    if (pendingRequest) {
      const user = await pendingRequest;
      this.cache.recordResponseTime(Date.now() - startTime);
      return user;
    }

    // Create new request promise
    const requestPromise = this.fetchUserFromDatabase(id);
    this.pendingRequests.set(id, requestPromise);

    try {
      const user = await requestPromise;
      this.cache.set(id, user);
      this.cache.recordResponseTime(Date.now() - startTime);
      return user;
    } finally {
      this.pendingRequests.delete(id);
    }
  }

  private async fetchUserFromDatabase(id: number): Promise<User> {
    // Check mock data first
    if (mockUsers[id]) {
      // Simulate database delay
      await this.queue.add(id);
      return mockUsers[id];
    }

    // If not in mock data, simulate database call and return generated user
    await this.queue.add(id);
    return {
      id,
      name: `User ${id}`,
      email: `user${id}@example.com`
    };
  }

  createUser(name: string, email: string): User {
    const newId = Math.max(...Object.keys(mockUsers).map(Number)) + 1;
    const newUser: User = { id: newId, name, email };

    // Add to mock data
    (mockUsers as MockUsers)[newId] = newUser;

    // Cache the new user
    this.cache.set(newId, newUser);

    return newUser;
  }

  getCacheStats(): CacheStats {
    return this.cache.getStats();
  }

  clearCache(): void {
    this.cache.clear();
  }

  getCacheSize(): number {
    return this.cache.getSize();
  }
}
