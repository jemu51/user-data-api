export interface User {
  id: number;
  name: string;
  email: string;
}

export interface MockUsers {
  [key: number]: User;
}

export interface CacheStats {
  hits: number;
  misses: number;
  size: number;
  averageResponseTime: number;
}

export interface CacheStatus {
  currentSize: number;
  hits: number;
  misses: number;
  averageResponseTime: number;
}

export interface CreateUserRequest {
  name: string;
  email: string;
}

export interface CreateUserResponse {
  id: number;
  name: string;
  email: string;
  message: string;
}

export interface ErrorResponse {
  error: string;
  message: string;
  statusCode: number;
}
