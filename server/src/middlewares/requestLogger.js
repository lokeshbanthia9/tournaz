import logger from '../utils/logger.js';

/**
 * Logs every incoming HTTP request and its response.
 * Attaches req.log so controllers can add request-scoped context.
 */
export const requestLogger = (req, res, next) => {
  const start = Date.now();

  // Scrub sensitive fields from logged bodies
  const SENSITIVE = new Set(['password', 'confirmPassword', 'adminSecret', 'token']);
  const sanitize = (obj) => {
    if (!obj || typeof obj !== 'object') return obj;
    return Object.fromEntries(
      Object.entries(obj).map(([k, v]) => [k, SENSITIVE.has(k) ? '[REDACTED]' : v])
    );
  };

  // Attach a child logger carrying request context
  req.log = logger.child({
    requestId: req.headers['x-request-id'] || crypto.randomUUID(),
    method: req.method,
    url: req.originalUrl,
    ip: req.ip,
  });

  req.log.info('Incoming request', {
    body: sanitize(req.body),
    query: req.query,
  });

  res.on('finish', () => {
    const duration = Date.now() - start;
    const level = res.statusCode >= 500 ? 'error'
                : res.statusCode >= 400 ? 'warn'
                : 'info';

    req.log[level]('Request completed', {
      status: res.statusCode,
      durationMs: duration,
    });
  });

  next();
};
