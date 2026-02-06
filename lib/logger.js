import winston from 'winston';
import DailyRotateFile from 'winston-daily-rotate-file';
import os from 'os';
import path from 'path';
import fs from 'fs';

const LOG_DIR = process.env.LOG_DIR || path.join(process.cwd(), 'logs');

// Ensure log directory exists
if (!fs.existsSync(LOG_DIR)) {
  fs.mkdirSync(LOG_DIR, { recursive: true });
}

// Function to ensure current log file exists immediately
function ensureLogFile() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const dateStr = `${year}-${month}-${day}`;
  
  const currentLogFile = path.join(LOG_DIR, `application-${dateStr}.log`);
  if (!fs.existsSync(currentLogFile)) {
    fs.writeFileSync(currentLogFile, '', { flag: 'a' });
  }
}

// Initialize
ensureLogFile();

// Helper to get descriptive service name
function getServiceName() {
  if (process.env.SERVICE_NAME) return process.env.SERVICE_NAME;
  return 'worker';
}

const logFormat = winston.format.combine(
  winston.format.timestamp(),
  winston.format.json()
);

const transport = new DailyRotateFile({
  dirname: LOG_DIR,
  filename: 'application-%DATE%.log',
  datePattern: 'YYYY-MM-DD',
  zippedArchive: true,
  maxSize: '20m',
  maxFiles: '14d',
  level: 'info',
});

const logger = winston.createLogger({
  level: 'info',
  format: logFormat,
  defaultMeta: {
    service: getServiceName(),
    pid: process.pid,
    host: os.hostname(),
  },
  transports: [transport],
});

// Also log to console in non-production if needed, 
// but here we are intercepting console, so we must be careful not to create an infinite loop.
// The transport above handles file writing.

/**
 * Intercepts console.log, console.warn, and console.error
 * and redirects them to the winston logger while preserved original output.
 */
const INTERCEPTED = Symbol('INTERCEPTED');

export function interceptConsole(serviceName) {
  if (console[INTERCEPTED]) {
    if (serviceName) logger.defaultMeta.service = serviceName;
    return;
  }
  console[INTERCEPTED] = true;

  if (serviceName) {
    logger.defaultMeta.service = serviceName;
  }

  const originalLog = console.log.bind(console);
  const originalWarn = console.warn.bind(console);
  const originalError = console.error.bind(console);

  console.log = (...args) => {
    originalLog(...args);
    const message = args.map(arg => (typeof arg === 'object' ? JSON.stringify(arg) : arg)).join(' ');
    logger.info(message);
  };

  console.warn = (...args) => {
    originalWarn(...args);
    const message = args.map(arg => (typeof arg === 'object' ? JSON.stringify(arg) : arg)).join(' ');
    logger.warn(message);
  };

  console.error = (...args) => {
    originalError(...args);
    const message = args.map(arg => (typeof arg === 'object' ? JSON.stringify(arg, Object.getOwnPropertyNames(arg)) : arg)).join(' ');
    logger.error(message);
  };

  originalLog(`[logger] console intercepted for service: ${logger.defaultMeta.service}`);
}

export default logger;
