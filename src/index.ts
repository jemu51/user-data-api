import express from 'express';
import cors from 'cors';
import bodyParser from 'body-parser';
import routes from './routes';
import { rateLimitMiddleware, responseTimeMiddleware } from './middleware';

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Custom middleware
app.use(responseTimeMiddleware);
app.use(rateLimitMiddleware);

// Routes
app.use('/', routes);

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    message: 'User Data API is running',
    timestamp: new Date().toISOString()
  });
});

// 404 handler - must be after all other routes
app.use((req, res) => {
  res.status(404).json({
    error: 'Not Found',
    message: 'The requested endpoint does not exist',
    statusCode: 404
  });
});

// Error handler
app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Error:', err);
  res.status(500).json({
    error: 'Internal Server Error',
    message: 'Something went wrong on the server',
    statusCode: 500
  });
});

app.listen(PORT, () => {
  console.log(`🚀 User Data API server is running on port ${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/health`);
  console.log(`👥 Users endpoint: http://localhost:${PORT}/users/:id`);
  console.log(`📈 Cache status: http://localhost:${PORT}/cache-status`);
  console.log(`🗑️  Clear cache: DELETE http://localhost:${PORT}/cache`);
  console.log(`➕ Create user: POST http://localhost:${PORT}/users`);
});
