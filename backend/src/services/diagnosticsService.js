/**
 * diagnosticsService.js
 * Comprehensive diagnostic service for AIRWISE backend.
 *
 * Implements strict status codes:
 *   - 'Connected'
 *   - 'Degraded'
 *   - 'Disconnected'
 *   - 'Not Configured'
 *   - 'Not Tested'
 *
 * Safety rules:
 *   - Strict timeouts to prevent hanging indefinitely.
 *   - NEVER exposes API keys, database URLs, credentials, or internal paths.
 */

import axios from 'axios';
import mongoose from 'mongoose';

const TIMEOUT_MS = 5000;

/**
 * Diagnostic check for OpenAQ API
 */
export async function checkOpenAQ() {
  const key = process.env.OPENAQ_API_KEY?.trim();
  if (!key) {
    return {
      name: 'OpenAQ v3 API',
      status: 'Not Configured',
      configured: false,
      latencyMs: null,
      message: 'OPENAQ_API_KEY is not configured in backend/.env',
      lastChecked: new Date().toISOString(),
    };
  }

  const start = Date.now();
  try {
    const res = await axios.get('https://api.openaq.org/v3/locations', {
      timeout: TIMEOUT_MS,
      params: { limit: 1 },
      headers: { 'X-API-Key': key },
    });
    const latencyMs = Date.now() - start;
    const count = res.data?.results?.length ?? 0;

    return {
      name: 'OpenAQ v3 API',
      status: 'Connected',
      configured: true,
      latencyMs,
      message: `OpenAQ v3 API authenticated (${count} station sample received in ${latencyMs}ms)`,
      lastChecked: new Date().toISOString(),
    };
  } catch (err) {
    const latencyMs = Date.now() - start;
    const statusCode = err.response?.status;

    if (statusCode === 429) {
      return {
        name: 'OpenAQ v3 API',
        status: 'Degraded',
        configured: true,
        latencyMs,
        message: 'OpenAQ rate limit reached (HTTP 429) — quota temporarily throttled',
        lastChecked: new Date().toISOString(),
      };
    }

    if (statusCode === 401 || statusCode === 403) {
      return {
        name: 'OpenAQ v3 API',
        status: 'Disconnected',
        configured: true,
        latencyMs,
        message: 'API key rejected (HTTP 401/403) — verify key at https://explore.openaq.org',
        lastChecked: new Date().toISOString(),
      };
    }

    const isTimeout = err.code === 'ECONNABORTED' || err.message?.includes('timeout');
    return {
      name: 'OpenAQ v3 API',
      status: 'Disconnected',
      configured: true,
      latencyMs: isTimeout ? null : latencyMs,
      message: isTimeout ? `Request timed out after ${TIMEOUT_MS}ms` : (err.message || 'Connection failed'),
      lastChecked: new Date().toISOString(),
    };
  }
}

/**
 * Diagnostic check for OpenWeatherMap API
 */
export async function checkOpenWeather() {
  const key = process.env.OPENWEATHER_API_KEY?.trim();
  if (!key) {
    return {
      name: 'OpenWeatherMap API',
      status: 'Not Configured',
      configured: false,
      latencyMs: null,
      message: 'OPENWEATHER_API_KEY is not configured in backend/.env',
      lastChecked: new Date().toISOString(),
    };
  }

  const start = Date.now();
  try {
    const res = await axios.get('https://api.openweathermap.org/data/2.5/weather', {
      timeout: TIMEOUT_MS,
      params: { q: 'London', appid: key, units: 'metric' },
    });
    const latencyMs = Date.now() - start;
    const temp = res.data?.main?.temp;

    return {
      name: 'OpenWeatherMap API',
      status: 'Connected',
      configured: true,
      latencyMs,
      message: `OpenWeatherMap operational (test ping returned ${temp != null ? `${Math.round(temp)}°C` : 'data'} in ${latencyMs}ms)`,
      lastChecked: new Date().toISOString(),
    };
  } catch (err) {
    const latencyMs = Date.now() - start;
    const statusCode = err.response?.status;

    if (statusCode === 429) {
      return {
        name: 'OpenWeatherMap API',
        status: 'Degraded',
        configured: true,
        latencyMs,
        message: 'OpenWeather rate limit exceeded (HTTP 429)',
        lastChecked: new Date().toISOString(),
      };
    }

    if (statusCode === 401) {
      return {
        name: 'OpenWeatherMap API',
        status: 'Disconnected',
        configured: true,
        latencyMs,
        message: 'API key rejected (HTTP 401) — note: newly registered keys can take up to 2 hours to activate',
        lastChecked: new Date().toISOString(),
      };
    }

    const isTimeout = err.code === 'ECONNABORTED' || err.message?.includes('timeout');
    return {
      name: 'OpenWeatherMap API',
      status: 'Disconnected',
      configured: true,
      latencyMs: isTimeout ? null : latencyMs,
      message: isTimeout ? `Request timed out after ${TIMEOUT_MS}ms` : (err.message || 'Connection failed'),
      lastChecked: new Date().toISOString(),
    };
  }
}

/**
 * Diagnostic check for Google Gemini API
 */
export async function checkGemini() {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) {
    return {
      name: 'Google Gemini AI',
      status: 'Not Configured',
      configured: false,
      latencyMs: null,
      message: 'GEMINI_API_KEY is not configured in backend/.env',
      lastChecked: new Date().toISOString(),
    };
  }

  const start = Date.now();
  const model = process.env.GEMINI_MODEL?.trim() || 'gemini-1.5-flash';
  try {
    const res = await axios.post(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`,
      {
        contents: [{ role: 'user', parts: [{ text: 'Respond with PONG' }] }],
        generationConfig: { maxOutputTokens: 5, temperature: 0 },
      },
      { timeout: 7000 },
    );
    const latencyMs = Date.now() - start;
    const reply = res.data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';

    return {
      name: 'Google Gemini AI',
      status: 'Connected',
      configured: true,
      latencyMs,
      message: `Gemini (${model}) operational (handshake response: "${reply}" in ${latencyMs}ms)`,
      lastChecked: new Date().toISOString(),
    };
  } catch (err) {
    const latencyMs = Date.now() - start;
    const statusCode = err.response?.status;

    if (statusCode === 429) {
      return {
        name: 'Google Gemini AI',
        status: 'Degraded',
        configured: true,
        latencyMs,
        message: 'Gemini rate / quota limit reached (HTTP 429)',
        lastChecked: new Date().toISOString(),
      };
    }

    if (statusCode === 400 || statusCode === 401 || statusCode === 403) {
      return {
        name: 'Google Gemini AI',
        status: 'Disconnected',
        configured: true,
        latencyMs,
        message: 'API key rejected or unauthorized (HTTP 400/401/403) — check https://aistudio.google.com/app/apikey',
        lastChecked: new Date().toISOString(),
      };
    }

    const isTimeout = err.code === 'ECONNABORTED' || err.message?.includes('timeout');
    return {
      name: 'Google Gemini AI',
      status: 'Disconnected',
      configured: true,
      latencyMs: isTimeout ? null : latencyMs,
      message: isTimeout ? 'Request timed out after 7000ms' : (err.message || 'Connection failed'),
      lastChecked: new Date().toISOString(),
    };
  }
}

/**
 * Diagnostic check for MongoDB Atlas
 * Safely validates connection and executes an isolated, ephemeral read/write probe
 * Guarantees cleanup in a finally block to never leave test records in the database.
 */
export async function checkMongoDB() {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    return {
      name: 'MongoDB Atlas',
      status: 'Not Configured',
      configured: false,
      latencyMs: null,
      message: 'MONGODB_URI is not configured in backend/.env',
      lastChecked: new Date().toISOString(),
    };
  }

  const start = Date.now();
  const readyState = mongoose.connection?.readyState;

  if (readyState === 1) {
    // Generate unique temporary probe ID
    const probeId = `probe_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    const collection = mongoose.connection.collection('_telemetry_probes');

    try {
      // Step 1: Admin ping with strict 3-second timeout
      await Promise.race([
        mongoose.connection.db.admin().ping(),
        new Promise((_, reject) => setTimeout(() => reject(new Error('Database ping timed out')), 3000)),
      ]);

      // Step 2: Safe write probe with isolated test record
      await collection.insertOne({
        _id: probeId,
        probe: true,
        createdAt: new Date(),
      });

      // Step 3: Safe read probe
      const readDoc = await collection.findOne({ _id: probeId });
      if (!readDoc) {
        throw new Error('Database read probe could not locate inserted probe record');
      }

      const latencyMs = Date.now() - start;

      return {
        name: 'MongoDB Atlas',
        status: 'Connected',
        configured: true,
        latencyMs,
        message: `Database connected and verified (read/write probe in ${latencyMs}ms)`,
        lastChecked: new Date().toISOString(),
      };
    } catch (err) {
      const isAuthOrReadOnly = err.code === 13 || err.message?.toLowerCase().includes('not authorized');
      return {
        name: 'MongoDB Atlas',
        status: isAuthOrReadOnly ? 'Degraded' : 'Disconnected',
        configured: true,
        latencyMs: Date.now() - start,
        message: isAuthOrReadOnly
          ? 'Database connected in read-only mode (write operations restricted)'
          : `Database probe failed: ${err.message}`,
        lastChecked: new Date().toISOString(),
      };
    } finally {
      // Guaranteed cleanup: remove probe document even on errors or partial writes
      await collection.deleteOne({ _id: probeId }).catch(() => {});
    }
  }

  if (readyState === 2) {
    return {
      name: 'MongoDB Atlas',
      status: 'Degraded',
      configured: true,
      latencyMs: null,
      message: 'Database is currently establishing a connection',
      lastChecked: new Date().toISOString(),
    };
  }

  return {
    name: 'MongoDB Atlas',
    status: 'Disconnected',
    configured: true,
    latencyMs: null,
    message: 'Database is currently disconnected (features safely disabled)',
    lastChecked: new Date().toISOString(),
  };
}

/**
 * Run all diagnostics in parallel with timeouts and safe aggregation
 */
export async function runAllDiagnostics() {
  const startTime = Date.now();
  const [openaq, openweather, gemini, mongodb] = await Promise.all([
    checkOpenAQ(),
    checkOpenWeather(),
    checkGemini(),
    checkMongoDB(),
  ]);
  const totalDurationMs = Date.now() - startTime;

  // Determine overall backend system health status
  const statuses = [openaq.status, openweather.status, gemini.status, mongodb.status];
  let overallHealth = 'Healthy';
  if (statuses.includes('Degraded')) {
    overallHealth = 'Degraded';
  } else if (statuses.every(s => s === 'Not Configured')) {
    overallHealth = 'Baseline (Unconfigured)';
  } else if (statuses.includes('Disconnected') && !statuses.includes('Connected')) {
    overallHealth = 'Partial Connectivity';
  }

  return {
    ok: true,
    status: overallHealth,
    serverTimestamp: new Date().toISOString(),
    uptimeSeconds: Math.round(process.uptime()),
    environment: process.env.NODE_ENV === 'production' ? 'production' : 'development',
    durationMs: totalDurationMs,
    services: {
      openaq,
      openweather,
      gemini,
      mongodb,
    },
  };
}
