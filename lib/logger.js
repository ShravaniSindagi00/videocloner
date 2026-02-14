import winston from 'winston';
import os from 'os';
import path from 'path';
import fs from 'fs';

// Detect serverless/read-only environments (Vercel, AWS Lambda, etc.)
const isServerless = !!(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);

// Helper to get descriptive service name
function getServiceName() {
  if (process.env.SERVICE_NAME) return process.env.SERVICE_NAME;
  return 'worker';
}

const logFormat = winston.format.combine(
  winston.format.timestamp(),
  winston.format.json()
);

// Build transports based on environment
const transports = [];

if (isServerless) {
  // On Vercel / serverless: use console transport only
  // Logs automatically appear in the Vercel log viewer
  transports.push(new winston.transports.Console({ level: 'info' }));
} else {
  // Local / writable environments: use file-based logging
  const DailyRotateFile = (await import('winston-daily-rotate-file')).default;

  const LOG_DIR = process.env.LOG_DIR || path.join(process.cwd(), 'logs');

  // Ensure log directory exists
  if (!fs.existsSync(LOG_DIR)) {
    fs.mkdirSync(LOG_DIR, { recursive: true });
  }

  // Ensure current log file exists immediately
  const now = new Date();
  const dateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const currentLogFile = path.join(LOG_DIR, `application-${dateStr}.log`);
  if (!fs.existsSync(currentLogFile)) {
    fs.writeFileSync(currentLogFile, '', { flag: 'a' });
  }

  transports.push(new DailyRotateFile({
    dirname: LOG_DIR,
    filename: 'application-%DATE%.log',
    datePattern: 'YYYY-MM-DD',
    zippedArchive: true,
    maxSize: '20m',
    maxFiles: '14d',
    level: 'info',
  }));
}

const logger = winston.createLogger({
  level: 'info',
  format: logFormat,
  defaultMeta: {
    service: getServiceName(),
    pid: process.pid,
    host: os.hostname(),
  },
  transports,
});

/**
 * Intercepts console.log, console.warn, and console.error
 * and redirects them to the winston logger while preserving original output.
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
