import { User } from '../../src/types';

export const createMockUser = (id: number, name?: string, email?: string): User => ({
  id,
  name: name || `User ${id}`,
  email: email || `user${id}@example.com`
});

export const createMockUsers = (count: number): User[] => {
  const users: User[] = [];
  for (let i = 1; i <= count; i++) {
    users.push(createMockUser(i));
  }
  return users;
};

export const sleep = (ms: number): Promise<void> => {
  return new Promise(resolve => setTimeout(resolve, ms));
};

export const generateRandomId = (): number => {
  return Math.floor(Math.random() * 1000000) + 1;
};

export const createTestRequest = (method: string, path: string, body?: any) => ({
  method,
  path,
  body,
  params: {},
  query: {},
  headers: {}
});

export const createTestResponse = () => {
  const res: any = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
    send: jest.fn().mockReturnThis(),
    on: jest.fn()
  };
  return res;
};

export const mockConsole = () => {
  const originalConsole = { ...console };
  const mockConsole = {
    log: jest.fn(),
    error: jest.fn(),
    warn: jest.fn(),
    info: jest.fn(),
    debug: jest.fn()
  };
  
  Object.assign(console, mockConsole);
  
  return {
    mockConsole,
    restore: () => Object.assign(console, originalConsole)
  };
};

export const waitForCondition = async (
  condition: () => boolean,
  timeout: number = 5000,
  interval: number = 100
): Promise<void> => {
  const startTime = Date.now();
  
  while (Date.now() - startTime < timeout) {
    if (condition()) {
      return;
    }
    await sleep(interval);
  }
  
  throw new Error(`Condition not met within ${timeout}ms`);
};

export const measureExecutionTime = async <T>(
  fn: () => Promise<T>
): Promise<{ result: T; executionTime: number }> => {
  const startTime = Date.now();
  const result = await fn();
  const executionTime = Date.now() - startTime;
  
  return { result, executionTime };
};

export const createRateLimitTestScenario = () => {
  const requests: Promise<any>[] = [];
  
  return {
    addRequest: (requestFn: () => Promise<any>) => {
      requests.push(requestFn());
    },
    executeAll: () => Promise.all(requests),
    getCount: () => requests.length
  };
};

export const validateUserResponse = (user: any): void => {
  expect(user).toHaveProperty('id');
  expect(user).toHaveProperty('name');
  expect(user).toHaveProperty('email');
  expect(typeof user.id).toBe('number');
  expect(typeof user.name).toBe('string');
  expect(typeof user.email).toBe('string');
  expect(user.name.length).toBeGreaterThan(0);
  expect(user.email).toMatch(/^[^\s@]+@[^\s@]+\.[^\s@]+$/);
};

export const validateErrorResponse = (response: any, expectedStatus: number, expectedError: string): void => {
  expect(response).toHaveProperty('error');
  expect(response).toHaveProperty('message');
  expect(response).toHaveProperty('statusCode');
  expect(response.statusCode).toBe(expectedStatus);
  expect(response.error).toBe(expectedError);
  expect(typeof response.message).toBe('string');
  expect(response.message.length).toBeGreaterThan(0);
};

export const validateCacheStats = (stats: any): void => {
  expect(stats).toHaveProperty('currentSize');
  expect(stats).toHaveProperty('hits');
  expect(stats).toHaveProperty('misses');
  expect(stats).toHaveProperty('averageResponseTime');
  expect(typeof stats.currentSize).toBe('number');
  expect(typeof stats.hits).toBe('number');
  expect(typeof stats.misses).toBe('number');
  expect(typeof stats.averageResponseTime).toBe('number');
  expect(stats.currentSize).toBeGreaterThanOrEqual(0);
  expect(stats.hits).toBeGreaterThanOrEqual(0);
  expect(stats.misses).toBeGreaterThanOrEqual(0);
  expect(stats.averageResponseTime).toBeGreaterThanOrEqual(0);
};
