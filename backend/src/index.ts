import express from 'express';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import config from './config';
import logger from './utils/logger';
import routes from './routes';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import {
  setupReimbursementCron,
  setupPositionSyncCron,
  setupAlertCleanupCron,
} from './cron/reimbursement.cron';
import pool from './database/pool';

// Log startup immediately (before logger is configured)
console.log('=== APR Service Backend Initializing ===');
console.log(`Node.js version: ${process.version}`);
console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);

// Create Express app
const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.',
});
app.use('/api/', limiter);

// Logging middleware
app.use((req, res, next) => {
  logger.info(`${req.method} ${req.path}`, {
    query: req.query,
    ip: req.ip,
  });
  next();
});

// API routes
app.use('/api', routes);

// Error handling
app.use(notFoundHandler);
app.use(errorHandler);

// Database connection test
async function testDatabaseConnection(): Promise<void> {
  try {
    await pool.query('SELECT NOW()');
    logger.info('Database connection successful');
  } catch (error) {
    logger.error('Database connection failed:', error);
    process.exit(1);
  }
}

// Start server
async function startServer(): Promise<void> {
  try {
    // Test database connection
    await testDatabaseConnection();

    // Setup cron jobs
    if (config.nodeEnv === 'production' || process.env.ENABLE_CRON === 'true') {
      setupReimbursementCron();
      setupPositionSyncCron();
      setupAlertCleanupCron();
      logger.info('Cron jobs enabled');
    } else {
      logger.info('Cron jobs disabled (set ENABLE_CRON=true to enable in development)');
    }

    // Start listening
    app.listen(config.port, () => {
      logger.info(`🚀 Server running on port ${config.port}`);
      logger.info(`📊 Environment: ${config.nodeEnv}`);
      logger.info(`🔗 API available at http://localhost:${config.port}/api`);
      logger.info(`💊 Health check: http://localhost:${config.port}/api/health`);
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
}

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  process.exit(0);
});

process.on('SIGINT', () => {
  logger.info('SIGINT received, shutting down gracefully');
  process.exit(0);
});

// Start the server
startServer();

export default app;

