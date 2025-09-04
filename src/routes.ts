import { Router, Request, Response } from 'express';
import { UserService } from './userService';
import { CreateUserRequest, ErrorResponse } from './types';

const router: Router = Router();
const userService = new UserService();

// GET /users/:id
router.get('/users/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const id = parseInt(req.params.id || '');

    if (isNaN(id)) {
      const errorResponse: ErrorResponse = {
        error: 'Invalid ID',
        message: 'User ID must be a valid number',
        statusCode: 400
      };
      res.status(400).json(errorResponse);
      return;
    }

    const user = await userService.getUserById(id);
    res.json(user);
  } catch (error) {
    const errorResponse: ErrorResponse = {
      error: 'User Not Found',
      message: 'The requested user does not exist',
      statusCode: 404
    };
    res.status(404).json(errorResponse);
  }
});

// POST /users
router.post('/users', (req: Request, res: Response): void => {
  try {
    const { name, email }: CreateUserRequest = req.body;

    if (!name || !email) {
      const errorResponse: ErrorResponse = {
        error: 'Validation Error',
        message: 'Name and email are required',
        statusCode: 400
      };
      res.status(400).json(errorResponse);
      return;
    }

    const newUser = userService.createUser(name, email);
    res.status(201).json({
      ...newUser,
      message: 'User created successfully'
    });
  } catch (error) {
    const errorResponse: ErrorResponse = {
      error: 'Creation Failed',
      message: 'Failed to create user',
      statusCode: 500
    };
    res.status(500).json(errorResponse);
  }
});

// GET /cache-status
router.get('/cache-status', (req: Request, res: Response): void => {
  const stats = userService.getCacheStats();
  res.json({
    currentSize: stats.size,
    hits: stats.hits,
    misses: stats.misses,
    averageResponseTime: Math.round(stats.averageResponseTime)
  });
});

// DELETE /cache
router.delete('/cache', (req: Request, res: Response): void => {
  userService.clearCache();
  res.json({
    message: 'Cache cleared successfully',
    statusCode: 200
  });
});

export default router;
