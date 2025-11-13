import winston from 'winston';
import config from '../config';

// Custom format for console output
const consoleFormat = winston.format.printf(({ timestamp, level, message, ...meta }) => {
  let log = `${timestamp} [${level.toUpperCase()}]: ${message}`;
  
  // Only include additional metadata if it's not just the service name
  const additionalMeta = { ...meta };
  delete additionalMeta.service;
  
  if (Object.keys(additionalMeta).length > 0) {
    log += ` ${JSON.stringify(additionalMeta)}`;
  }
  
  return log;
});

// In Docker/production, use process.stdout/stderr directly to avoid buffering issues
const useDirectConsole = config.nodeEnv === 'production' || process.env.DOCKER_ENV === 'true';

const transports: winston.transport[] = [
  // File transports (always use these)
  new winston.transports.File({ 
    filename: 'logs/error.log', 
    level: 'error',
    format: winston.format.json()
  }),
  new winston.transports.File({ 
    filename: 'logs/combined.log',
    format: winston.format.json()
  }),
];

// Add console transport with direct stdout for Docker compatibility
if (useDirectConsole) {
  // In Docker, write directly to process.stdout to avoid buffering
  transports.push(
    new winston.transports.Stream({
      stream: process.stdout,
      format: winston.format.combine(
        winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
        consoleFormat
      ),
    })
  );
} else {
  // Development - use console transport with colors
  transports.push(
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
        winston.format.colorize(),
        consoleFormat
      ),
    })
  );
}

const logger = winston.createLogger({
  level: config.nodeEnv === 'production' ? 'info' : 'debug',
  format: winston.format.combine(
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    winston.format.errors({ stack: true }),
    winston.format.splat()
  ),
  defaultMeta: { service: 'apr-service' },
  transports,
});

export default logger;

