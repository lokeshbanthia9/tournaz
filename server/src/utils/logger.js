import winston from 'winston';
import DailyRotateFile from 'winston-daily-rotate-file';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LOG_DIR = path.join(__dirname, '../../logs');

const { combine, timestamp, printf, colorize, errors, json, splat } = winston.format;

// ── Formats ──────────────────────────────────────────────────────────────────

const consoleFormat = combine(
  colorize({ all: true }),
  timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  errors({ stack: true }),
  splat(),
  printf(({ level, message, timestamp, stack, ...meta }) => {
    const metaStr = Object.keys(meta).length ? `\n  ${JSON.stringify(meta, null, 2)}` : '';
    return `[${timestamp}] ${level}: ${stack || message}${metaStr}`;
  })
);

const fileFormat = combine(
  timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  errors({ stack: true }),
  splat(),
  json()
);

// ── Transports ────────────────────────────────────────────────────────────────

// All logs (info and above) → combined.log, rotated daily
const combinedTransport = new DailyRotateFile({
  dirname: LOG_DIR,
  filename: 'combined-%DATE%.log',
  datePattern: 'YYYY-MM-DD',
  zippedArchive: true,
  maxSize: '20m',
  maxFiles: '14d',
  level: 'info',
  format: fileFormat,
});

// Errors only → error.log, rotated daily
const errorTransport = new DailyRotateFile({
  dirname: LOG_DIR,
  filename: 'error-%DATE%.log',
  datePattern: 'YYYY-MM-DD',
  zippedArchive: true,
  maxSize: '20m',
  maxFiles: '30d',
  level: 'error',
  format: fileFormat,
});

// ── Logger instance ───────────────────────────────────────────────────────────

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  transports: [
    combinedTransport,
    errorTransport,
  ],
  exitOnError: false,
});

// Console output: warn and error only
if (process.env.NODE_ENV === 'production') {
  logger.add(new winston.transports.Console({ level: 'warn', format: fileFormat }));
} else {
  logger.add(new winston.transports.Console({ level: 'warn', format: consoleFormat }));
}

combinedTransport.on('rotate', (oldFile, newFile) => {
  logger.info('Log file rotated', { oldFile, newFile });
});

export default logger;
