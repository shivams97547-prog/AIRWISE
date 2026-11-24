/**
 * logger.js
 * Structured logging utility for AIRWISE backend.
 *
 * Rules:
 *   - NEVER logs API keys, tokens, passwords, database URLs, or personal data.
 *   - Sanitizes URLs and request parameters before logging.
 *   - Structured format: timestamp, level, service, action, duration, details.
 */

const SENSITIVE_QUERY_PARAMS = ['key', 'apikey', 'api_key', 'appid', 'token', 'secret', 'password'];
const SENSITIVE_META_KEYS = [
  'password', 'email', 'name', 'token', 'secret', 'hasasthma', 'hasallergies',
  'haschildren', 'hasseniors', 'preferences', 'environmentalprofile', 'authorization', 'cookie'
];

/**
 * Sanitizes URLs and query strings to redact credentials.
 */
export function sanitizeUrl(url) {
  if (!url || typeof url !== 'string') return '';
  try {
    const parsed = new URL(url, 'http://localhost');
    for (const param of SENSITIVE_QUERY_PARAMS) {
      if (parsed.searchParams.has(param)) {
        parsed.searchParams.set(param, '[REDACTED]');
      }
    }
    return parsed.pathname + parsed.search;
  } catch {
    return url.replace(/([?&](?:key|appid|token|secret)=)[^&]+/gi, '$1[REDACTED]');
  }
}

/**
 * Sanitizes request headers to remove auth tokens.
 */
export function sanitizeHeaders(headers = {}) {
  const sanitized = { ...headers };
  for (const h of Object.keys(sanitized)) {
    const lower = h.toLowerCase();
    if (lower === 'authorization' || lower === 'x-api-key' || lower.includes('token') || lower.includes('secret')) {
      sanitized[h] = '[REDACTED]';
    }
  }
  return sanitized;
}

/**
 * Sanitizes metadata objects to remove private profile and authentication fields.
 */
export function sanitizeMeta(meta = {}) {
  if (!meta || typeof meta !== 'object') return {};
  const cleaned = {};
  for (const [key, value] of Object.entries(meta)) {
    const lower = key.toLowerCase();
    if (SENSITIVE_META_KEYS.includes(lower)) {
      cleaned[key] = '[REDACTED]';
    } else if (value && typeof value === 'object' && !Array.isArray(value)) {
      cleaned[key] = sanitizeMeta(value);
    } else {
      cleaned[key] = value;
    }
  }
  return cleaned;
}

export const logger = {
  info(service, action, meta = {}) {
    console.log(JSON.stringify({
      timestamp: new Date().toISOString(),
      level: 'INFO',
      service,
      action,
      ...sanitizeMeta(meta),
    }));
  },

  warn(service, action, meta = {}) {
    console.warn(JSON.stringify({
      timestamp: new Date().toISOString(),
      level: 'WARN',
      service,
      action,
      ...sanitizeMeta(meta),
    }));
  },

  error(service, action, err, meta = {}) {
    console.error(JSON.stringify({
      timestamp: new Date().toISOString(),
      level: 'ERROR',
      service,
      action,
      errorCode: err?.code || 'UNKNOWN_ERROR',
      errorMessage: err?.message || String(err),
      status: err?.status || err?.response?.status || 500,
      ...sanitizeMeta(meta),
    }));
  },
};
