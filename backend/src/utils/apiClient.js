/**
 * apiClient.js
 * Reusable, resilient HTTP client wrapper for external API integrations (OpenAQ & OpenWeather).
 *
 * Capabilities:
 *   1. Configurable request timeouts.
 *   2. In-memory TTL caching with stale-while-revalidate capability.
 *   3. In-flight request de-duplication (coalesces identical concurrent requests).
 *   4. Exponential backoff retry with jitter for transient errors (5xx, timeouts, network drops).
 *   5. Strict non-retry for 400, 401, 403, 404 errors.
 *   6. Respects HTTP 429 and Retry-After headers.
 *   7. Structured sanitizing logging.
 */

import axios from 'axios';
import { AppError } from './errors.js';
import { logger, sanitizeUrl } from './logger.js';

export function createApiClient({
  name = 'ExternalAPI',
  baseURL = '',
  defaultTimeout = 10000,
  cacheTTLMs = 5 * 60 * 1000, // 5 minutes default
  maxRetries = 2,
  baseRetryDelayMs = 500,
  getHeaders = () => ({}),
  adapter = null,
}) {
  const cache = new Map();
  const inFlightRequests = new Map();

  function buildCacheKey(method, endpoint, params) {
    const sortedParams = params ? JSON.stringify(Object.keys(params).sort().reduce((acc, k) => {
      acc[k] = params[k];
      return acc;
    }, {})) : '';
    return `${method.toUpperCase()}:${endpoint}:${sortedParams}`;
  }

  function getFromCache(cacheKey) {
    const entry = cache.get(cacheKey);
    if (!entry) return null;
    const now = Date.now();
    if (now < entry.expiresAt) {
      return { data: entry.data, isStale: false, cachedAt: entry.cachedAt };
    }
    // Expired
    cache.delete(cacheKey);
    return null;
  }

  function setInCache(cacheKey, data) {
    if (cacheTTLMs <= 0) return;
    const now = Date.now();
    // Keep cache bounded to 250 items to avoid memory leaks
    if (cache.size > 250) {
      const oldestKey = cache.keys().next().value;
      if (oldestKey) cache.delete(oldestKey);
    }
    cache.set(cacheKey, {
      data,
      cachedAt: now,
      expiresAt: now + cacheTTLMs,
    });
  }

  function isRetryable(err) {
    if (!err) return false;
    const status = err.response?.status;

    // Never retry client/auth errors or not found
    if (status === 400 || status === 401 || status === 403 || status === 404 || status === 422) {
      return false;
    }

    // Rate limits (429) retryable only if Retry-After is small
    if (status === 429) {
      const retryAfter = err.response?.headers?.['retry-after'];
      if (retryAfter && Number(retryAfter) <= 3) {
        return true;
      }
      return false;
    }

    // Network timeouts or connection drops
    if (err.code === 'ECONNABORTED' || err.code === 'ERR_NETWORK' || err.code === 'ECONNRESET' || err.code === 'ETIMEDOUT') {
      return true;
    }

    // Upstream server errors
    if (status >= 500 && status <= 504) {
      return true;
    }

    return false;
  }

  async function executeRequest(config, attempt = 0) {
    const startTime = Date.now();
    const sanitizedPath = sanitizeUrl(config.url || '');

    try {
      const headers = {
        ...getHeaders(),
        ...(config.headers || {}),
      };

      const res = await axios({
        baseURL,
        timeout: config.timeout || defaultTimeout,
        ...config,
        headers,
        ...(adapter ? { adapter } : {}),
      });

      const durationMs = Date.now() - startTime;
      logger.info(name, 'UPSTREAM_SUCCESS', {
        path: sanitizedPath,
        status: res.status,
        durationMs,
        attempt: attempt + 1,
      });

      return res.data;
    } catch (err) {
      const durationMs = Date.now() - startTime;
      const status = err.response?.status;
      const headers = err.response?.headers || {};
      const retryAfter = headers['retry-after'];

      logger.warn(name, 'UPSTREAM_FAILURE', {
        path: sanitizedPath,
        status: status || 0,
        errorCode: err.code,
        errorMessage: err.message,
        durationMs,
        attempt: attempt + 1,
      });

      // Handle controlled retries
      if (attempt < maxRetries && isRetryable(err)) {
        let delayMs = Math.min(baseRetryDelayMs * Math.pow(2, attempt) + Math.random() * 150, 4000);
        if (status === 429 && retryAfter) {
          delayMs = Math.max(delayMs, Number(retryAfter) * 1000);
        }

        logger.info(name, 'RETRY_SCHEDULED', {
          path: sanitizedPath,
          nextAttempt: attempt + 2,
          delayMs: Math.round(delayMs),
        });

        await new Promise(r => setTimeout(r, delayMs));
        return executeRequest(config, attempt + 1);
      }

      // Final failure mapper
      if (err instanceof AppError) {
        throw err;
      }
      if (err.code === 'ECONNABORTED' || err.code === 'ETIMEDOUT') {
        throw new AppError(`${name} request timed out after ${config.timeout || defaultTimeout}ms`, 504, 'UPSTREAM_TIMEOUT');
      }
      if (status === 401 || status === 403) {
        throw new AppError(`Invalid or rejected credentials for ${name}`, 502, 'INVALID_API_KEY');
      }
      if (status === 404) {
        throw new AppError(`Resource not found on ${name}`, 404, 'NOT_FOUND');
      }
      if (status === 429) {
        throw new AppError(`${name} rate limit exceeded. Please try again later.`, 429, 'RATE_LIMITED');
      }
      if (status >= 500) {
        throw new AppError(`${name} service error (HTTP ${status})`, 502, 'UPSTREAM_ERROR');
      }

      throw new AppError(err.response?.data?.message || err.message || `${name} request failed`, status || 500, 'UPSTREAM_ERROR');
    }
  }

  return {
    async get(endpoint, { params = {}, headers = {}, timeout, skipCache = false } = {}) {
      const cacheKey = buildCacheKey('GET', endpoint, params);

      // 1. Check TTL cache
      if (!skipCache) {
        const cached = getFromCache(cacheKey);
        if (cached) {
          logger.info(name, 'CACHE_HIT', { path: sanitizeUrl(endpoint) });
          return cached.data;
        }
      }

      // 2. Check in-flight requests (request coalescing / de-duplication)
      if (inFlightRequests.has(cacheKey)) {
        logger.info(name, 'REQUEST_COALESCED', { path: sanitizeUrl(endpoint) });
        return inFlightRequests.get(cacheKey);
      }

      // 3. Execute request and register in-flight promise
      const requestPromise = (async () => {
        try {
          const data = await executeRequest({
            method: 'GET',
            url: endpoint,
            params,
            headers,
            timeout,
          });
          setInCache(cacheKey, data);
          return data;
        } finally {
          inFlightRequests.delete(cacheKey);
        }
      })();

      inFlightRequests.set(cacheKey, requestPromise);
      return requestPromise;
    },

    clearCache() {
      cache.clear();
      inFlightRequests.clear();
      logger.info(name, 'CACHE_CLEARED');
    },

    getStats() {
      return {
        cachedEntries: cache.size,
        inFlightRequests: inFlightRequests.size,
      };
    },
  };
}
