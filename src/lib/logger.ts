
import winston from 'winston';
import path from 'path';

// Ensure logs directory exists, though Winston can create it if configured.
// For serverless environments, file transport might not be suitable without a writable file system.
const logsDir = path.join(process.cwd(), 'logs');

const { combine, timestamp, printf, errors, json, colorize } = winston.format;

const logFormat = printf(({ level, message, timestamp: ts, service, ...metadata }) => {
  let msg = `${ts} [${service || 'application'}] ${level}: ${message} `;
  if (metadata && Object.keys(metadata).length > 0) {
    // Ensure metadata is stringified, especially if it contains objects/arrays.
    // Winston's splat format usually handles this, but being explicit can help.
    const metaString = JSON.stringify(metadata, (key, value) => {
        // Handle BigInt if it appears, though less common in typical audit logs
        if (typeof value === 'bigint') {
            return value.toString();
        }
        return value;
    });
    if (metaString !== '{}') { // Avoid printing empty metadata objects
        msg += metaString;
    }
  }
  return msg.trim();
});

const logger = winston.createLogger({
  level: process.env.NODE_ENV === 'development' ? 'debug' : 'info',
  format: combine(
    errors({ stack: true }), // Log stack traces for errors
    timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    json() // Alternative: Use json() for structured JSON logs to file
  ),
  defaultMeta: { service: 'audit-service' },
  transports: [
    // Console transport with colorization and simpler format for development
    new winston.transports.Console({
      format: combine(
        colorize(),
        timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
        logFormat
      ),
    }),
    // File transport for production/persistent logging
    new winston.transports.File({
      filename: path.join(logsDir, 'audit.log'),
      level: 'info', // Log info and above to file
      maxsize: 5242880, // 5MB
      maxFiles: 5,
      tailable: true,
      format: combine( // File logs should typically be structured (JSON)
        timestamp(),
        errors({ stack: true }),
        json()
      )
    }),
    new winston.transports.File({
      filename: path.join(logsDir, 'error.log'),
      level: 'error', // Log only errors to this file
      maxsize: 5242880, // 5MB
      maxFiles: 3,
      tailable: true,
      format: combine(
        timestamp(),
        errors({ stack: true }),
        json()
      )
    }),
  ],
  exceptionHandlers: [ // Catch unhandled exceptions
    new winston.transports.File({ filename: path.join(logsDir, 'exceptions.log') })
  ],
  rejectionHandlers: [ // Catch unhandled promise rejections
    new winston.transports.File({ filename: path.join(logsDir, 'rejections.log') })
  ]
});

export default logger;
