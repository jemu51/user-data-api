import { UserService } from '../../src/userService';
import { User, MockUsers } from '../../src/types';

jest.mock('../../src/mockData', () => {
  const mockUsers: MockUsers = {
    1: { id: 1, name: "John Doe", email: "john@example.com" },
    2: { id: 2, name: "Jane Smith", email: "jane@example.com" },
    3: { id: 3, name: "Alice Johnson", email: "alice@example.com" }
  };

  return {
    mockUsers
  };
});

// Import the mocked module
import { mockUsers } from '../../src/mockData';

describe('UserService', () => {
  let userService: UserService;

  beforeEach(() => {
    userService = new UserService();
  });

  afterEach(() => {
    jest.clearAllTimers();
    jest.useRealTimers();
  });

  describe('getUserById', () => {
    test('should return cached user if available', async () => {
      // First call to populate cache
      await userService.getUserById(1);

      // Second call should use cache
      const user = await userService.getUserById(1);
      expect(user).toEqual({ id: 1, name: 'John Doe', email: 'john@example.com' });
    });

    test('should fetch from mock data for existing users', async () => {
      const user = await userService.getUserById(2);
      expect(user).toEqual({ id: 2, name: 'Jane Smith', email: 'jane@example.com' });
    });

    test('should generate user for non-existent IDs', async () => {
      const user = await userService.getUserById(999);
      expect(user).toEqual({ id: 999, name: 'User 999', email: 'user999@example.com' });
    });

    test('should handle concurrent requests for same user', async () => {
      const promises = [
        userService.getUserById(1),
        userService.getUserById(1),
        userService.getUserById(1)
      ];

      const results = await Promise.all(promises);

      expect(results).toHaveLength(3);
      expect(results[0]).toEqual({ id: 1, name: 'John Doe', email: 'john@example.com' });
      expect(results[1]).toEqual({ id: 1, name: 'John Doe', email: 'john@example.com' });
      expect(results[2]).toEqual({ id: 1, name: 'John Doe', email: 'john@example.com' });
    });

    test('should handle concurrent requests for different users', async () => {
      const promises = [
        userService.getUserById(1),
        userService.getUserById(2),
        userService.getUserById(3)
      ];

      const results = await Promise.all(promises);

      expect(results).toHaveLength(3);
      expect(results[0]).toEqual({ id: 1, name: 'John Doe', email: 'john@example.com' });
      expect(results[1]).toEqual({ id: 2, name: 'Jane Smith', email: 'jane@example.com' });
      expect(results[2]).toEqual({ id: 3, name: 'Alice Johnson', email: 'alice@example.com' });
    });
  });

  describe('createUser', () => {
    test('should create new user with correct ID', () => {
      const newUser = userService.createUser('Test User', 'test@example.com');
      expect(newUser.name).toBe('Test User');
      expect(newUser.email).toBe('test@example.com');
      expect(newUser.id).toBeGreaterThan(0);
    });

    test('should add new user to mock data', () => {
      const newUser = userService.createUser('Test User', 'test@example.com');

      // Verify it's cached
      const cachedUser = userService.getUserById(newUser.id);
      expect(cachedUser).resolves.toEqual(newUser);
    });

    test('should cache newly created user', () => {
      const newUser = userService.createUser('Test User', 'test@example.com');
      expect(userService.getCacheSize()).toBeGreaterThan(0);
    });

    test('should handle multiple user creations', () => {
      const user1 = userService.createUser('User 1', 'user1@example.com');
      const user2 = userService.createUser('User 2', 'user2@example.com');

      expect(user1.id).not.toBe(user2.id);
    });
  });

  describe('Cache Management', () => {
    test('should return cache statistics', () => {
      const stats = userService.getCacheStats();
      expect(stats).toHaveProperty('size');
      expect(stats).toHaveProperty('hits');
      expect(stats).toHaveProperty('misses');
      expect(stats).toHaveProperty('averageResponseTime');
    });

    test('should clear cache', async () => {
      // Add some data to cache
      await userService.getUserById(1);
      expect(userService.getCacheSize()).toBeGreaterThan(0);

      userService.clearCache();
      expect(userService.getCacheSize()).toBe(0);
    });

    test('should track cache size correctly', async () => {
      expect(userService.getCacheSize()).toBe(0);

      await userService.getUserById(1);
      expect(userService.getCacheSize()).toBe(1);

      await userService.getUserById(2);
      expect(userService.getCacheSize()).toBe(2);
    });
  });

  describe('Performance Tracking', () => {
    test('should track response times', async () => {
      const startTime = Date.now();
      await userService.getUserById(1);

      const stats = userService.getCacheStats();
      expect(stats.averageResponseTime).toBeGreaterThan(0);
    });

    test('should calculate average response time correctly', async () => {
      // Make multiple requests
      await userService.getUserById(1);
      await userService.getUserById(2);
      await userService.getUserById(3);

      const stats = userService.getCacheStats();
      expect(stats.averageResponseTime).toBeGreaterThan(0);
    });
  });

  describe('Error Handling', () => {
    test('should handle invalid user IDs gracefully', async () => {
      // This should not throw an error
      const user = await userService.getUserById(-1);
      expect(user).toEqual({ id: -1, name: "User -1", email: "user-1@example.com" });
    });

    test('should handle very large user IDs', async () => {
      const user = await userService.getUserById(999999);
      expect(user).toEqual({ id: 999999, name: "User 999999", email: "user999999@example.com" });
    });
  });

  describe('Concurrent Operations', () => {
    test('should handle concurrent user creation and retrieval', async () => {
      const createPromise = userService.createUser('Concurrent User', 'concurrent@example.com');
      const retrievePromise = userService.getUserById(1);

      const [createdUser, retrievedUser] = await Promise.all([createPromise, retrievePromise]);

      expect(createdUser.name).toBe('Concurrent User');
      expect(retrievedUser.id).toBe(1);
    });

    test('should handle multiple concurrent operations', async () => {
      const operations = [
        userService.getUserById(1),
        userService.createUser('User A', 'a@example.com'),
        userService.getUserById(2),
        userService.createUser('User B', 'b@example.com')
      ];

      const results = await Promise.all(operations);
      expect(results).toHaveLength(4);
    });
  });

  describe('Cache Behavior', () => {
    test('should not cache if user already exists in cache', async () => {
      // First call - should cache
      await userService.getUserById(1);
      const initialSize = userService.getCacheSize();

      // Second call - should use cache, not add to it
      await userService.getUserById(1);
      const finalSize = userService.getCacheSize();

      expect(finalSize).toBe(initialSize);
    });

    test('should update cache statistics correctly', async () => {
      const initialStats = userService.getCacheStats();

      // Make a request
      await userService.getUserById(1);

      const updatedStats = userService.getCacheStats();
      expect(updatedStats.misses).toBeGreaterThan(initialStats.misses);
    });
  });
});
