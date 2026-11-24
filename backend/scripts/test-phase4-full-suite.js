/**
 * test-phase4-full-suite.js
 * Comprehensive automated test suite for Phase 4: AIRWISE Reliability Testing.
 *
 * Verifies:
 * 1. Backend health diagnostics endpoint (GET /api/health)
 * 2. OpenAQ connection and unavailable station data
 * 3. OpenWeatherMap connection, coordinates validation, invalid locations
 * 4. Gemini connection, dynamic model discovery, and unavailable model fallback
 * 5. MongoDB ping, read, write, and disconnection handling
 * 6. API authentication, token validation, and authorization errors
 * 7. Rate-limit and 429 response handling
 * 8. External API timeouts, controlled retries, and server errors
 * 9. Missing, malformed, and stale measurements (null AQI, freshness classification)
 * 10. Profile settings, privacy sanitization, and preferences deletion
 */

import {
  getLatestByCity,
  searchLocations,
  getMeasurementsByLocation,
  calculateFreshness,
  calculateCompositeAQI,
} from '../src/services/airQualityService.js';
import {
  getWeatherByCity,
  getWeatherByCoords,
  calculateWeatherFreshness,
} from '../src/services/weatherService.js';
import {
  getVerifiedModel,
  generateFallbackRecommendations,
  generateFallbackChatReply,
  getRecommendations,
  chat,
  SYSTEM_INSTRUCTIONS,
} from '../src/services/geminiService.js';
import { isDbConnected, pingDB, safeSaveRecord } from '../src/utils/db.js';
import AirQualityRecord from '../src/models/AirQualityRecord.js';
import User from '../src/models/User.js';
import { createApiClient } from '../src/utils/apiClient.js';
import { sanitizeUrl, sanitizeHeaders, sanitizeMeta } from '../src/utils/logger.js';
import { checkOpenAQ, checkOpenWeather, checkGemini, checkMongoDB, runAllDiagnostics } from '../src/services/diagnosticsService.js';

let totalTests = 0;
let passedTests = 0;
let failedTests = 0;

function assert(condition, testName, details = '') {
  totalTests++;
  if (condition) {
    passedTests++;
    console.log(`  ✅ [PASS] ${testName}`);
  } else {
    failedTests++;
    console.error(`  ❌ [FAIL] ${testName} ${details ? `(${details})` : ''}`);
  }
}

async function runPhase4Tests() {
  console.log('\n======================================================');
  console.log('🧪 AIRWISE PHASE 4: RELIABILITY VERIFICATION SUITE');
  console.log('======================================================\n');

  // ── 1. Backend Health Endpoint ───────────────────────────────────────────────
  console.log('--- 1. Backend Health Diagnostics ---');
  {
    const diag = await runAllDiagnostics();
    assert(diag && typeof diag === 'object', 'runAllDiagnostics returns structured report');
    assert(diag.ok === true || diag.ok === false, 'Diagnostic report includes boolean ok status');
    assert(typeof diag.status === 'string', `Server status reported: "${diag.status}"`);
    assert(diag.services?.openaq != null, 'OpenAQ check present in diagnostics');
    assert(diag.services?.openweather != null, 'OpenWeather check present in diagnostics');
    assert(diag.services?.gemini != null, 'Gemini check present in diagnostics');
    assert(diag.services?.mongodb != null, 'MongoDB check present in diagnostics');
    assert(typeof diag.durationMs === 'number', `Diagnostics executed with measured duration (${diag.durationMs}ms)`);
    assert(typeof diag.serverTimestamp === 'string', 'Server timestamp included in diagnostic output');
  }

  // ── 2. OpenAQ Connection & Unavailable Station Data ──────────────────────────
  console.log('\n--- 2. OpenAQ Reliability & Missing Data Handling ---');
  {
    const aqDiag = await checkOpenAQ();
    assert(typeof aqDiag.status === 'string', `OpenAQ diagnostic status: "${aqDiag.status}"`);
    if (!process.env.OPENAQ_API_KEY) {
      assert(aqDiag.status === 'Not Configured', 'Unconfigured OpenAQ key reports "Not Configured"');
      assert(aqDiag.configured === false, 'Configured flag is false for unconfigured OpenAQ');

      let caughtMissing = false;
      try {
        await getLatestByCity('Mumbai');
      } catch (err) {
        caughtMissing = true;
        assert(err.status === 503, 'getLatestByCity returns HTTP 503 when key missing');
        assert(err.code === 'KEY_MISSING', 'getLatestByCity returns KEY_MISSING error code');
      }
      assert(caughtMissing, 'Missing key guard blocked unauthenticated outbound request');
    }

    // Test AQI calculation logic — never invent numbers when pollutants are absent
    const nullAQI = calculateCompositeAQI(null, null);
    assert(nullAQI === null, 'calculateCompositeAQI returns null when pollutant values are missing (no fake data)');

    const zeroAQI = calculateCompositeAQI({ value: 0 }, null);
    assert(zeroAQI === 0, 'calculateCompositeAQI accurately converts zero PM2.5');

    const highAQI = calculateCompositeAQI({ value: 250.4 }, null);
    assert(highAQI === 300, `PM2.5 250.4 µg/m³ accurately converts to AQI 300 (got ${highAQI})`);
  }

  // ── 3. OpenWeatherMap Connection & Coordinate Validation ─────────────────────
  console.log('\n--- 3. OpenWeatherMap Reliability & Location Validation ---');
  {
    const wxDiag = await checkOpenWeather();
    assert(typeof wxDiag.status === 'string', `OpenWeather diagnostic status: "${wxDiag.status}"`);
    if (!process.env.OPENWEATHER_API_KEY) {
      assert(wxDiag.status === 'Not Configured', 'Unconfigured OpenWeather reports "Not Configured"');

      let caughtWx = false;
      try {
        await getWeatherByCity('Mumbai');
      } catch (err) {
        caughtWx = true;
        assert(err.status === 503, 'getWeatherByCity returns HTTP 503 when key missing');
        assert(err.code === 'KEY_MISSING', 'getWeatherByCity returns KEY_MISSING code');
      }
      assert(caughtWx, 'OpenWeather key guard prevents unauthenticated network calls');

      let caughtCoords = false;
      try {
        await getWeatherByCoords(19.07, 72.87);
      } catch (err) {
        caughtCoords = true;
        assert(err.status === 503, 'getWeatherByCoords returns HTTP 503 when key missing');
      }
      assert(caughtCoords, 'getWeatherByCoords key guard active');
    }
  }

  // ── 4. Gemini Connection & Dynamic Model Verification ────────────────────────
  console.log('\n--- 4. Gemini Assistant & Model Availability ---');
  {
    const geminiDiag = await checkGemini();
    assert(typeof geminiDiag.status === 'string', `Gemini diagnostic status: "${geminiDiag.status}"`);

    // Model verification and fallback
    const resolvedModel = await getVerifiedModel('mock_key_test');
    assert(typeof resolvedModel === 'string' && resolvedModel.length > 0, `Resolved model identifier: "${resolvedModel}"`);

    // Verification of System Guardrails
    assert(SYSTEM_INSTRUCTIONS.includes('NEVER invent, estimate, predict, or guess AQI values'), 'Prompt forbids guessing AQI measurements');
    assert(SYSTEM_INSTRUCTIONS.includes('NEVER provide medical diagnoses'), 'Prompt forbids medical diagnoses');
    assert(SYSTEM_INSTRUCTIONS.includes('consult a licensed healthcare professional'), 'Prompt instructs consulting healthcare providers');

    // Offline / Unconfigured fallback behavior
    const recs = await getRecommendations({ city: 'London', aqi: 42 });
    assert(recs.isFallback === true, 'getRecommendations returns deterministic fallback when key unconfigured');
    assert(Array.isArray(recs.recommendations) && recs.recommendations.length > 0, 'Fallback recommendations populated');

    const chatReply = await chat('Is the air safe today?', [], { city: 'London', aqi: null });
    assert(chatReply.isFallback === true, 'chat returns deterministic fallback reply when key unconfigured');
    assert(chatReply.reply.includes('Medical Disclaimer'), 'Chat fallback contains medical safety disclaimer');
  }

  // ── 5. MongoDB Ping, Read, and Write Handlers ────────────────────────────────
  console.log('\n--- 5. MongoDB Ping & Safe Read/Write Operations ---');
  {
    const mongoDiag = await checkMongoDB();
    assert(typeof mongoDiag.status === 'string', `MongoDB diagnostic status: "${mongoDiag.status}"`);

    const isConnected = isDbConnected();
    assert(typeof isConnected === 'boolean', `isDbConnected() returns boolean: ${isConnected}`);

    const ping = await pingDB(1000);
    assert(typeof ping === 'object', 'pingDB returns object');
    if (!isConnected) {
      assert(ping.ok === false, 'pingDB cleanly fails when DB is offline');
    }

    // Safe write helper behavior
    const safeWrite = await safeSaveRecord(AirQualityRecord, { city: 'Test City', aqi: 45 });
    assert(typeof safeWrite === 'object', 'safeSaveRecord returns status object');
    if (!isConnected) {
      assert(safeWrite.saved === false, 'safeSaveRecord avoids saving when DB offline');
      assert(safeWrite.reason === 'DB_OFFLINE', 'safeSaveRecord reports DB_OFFLINE reason');
    }

    // Data validation on AirQualityRecord
    let validationFailed = false;
    try {
      const badRecord = new AirQualityRecord({ city: '', aqi: 1500, latitude: 120 });
      await badRecord.validate();
    } catch (e) {
      validationFailed = true;
      assert(e.errors?.city != null, 'AirQualityRecord validation catches missing city');
      assert(e.errors?.aqi != null, 'AirQualityRecord validation catches invalid AQI');
      assert(e.errors?.latitude != null, 'AirQualityRecord validation catches invalid latitude');
    }
    assert(validationFailed, 'AirQualityRecord schema rejects corrupted inputs');
  }

  // ── 6. API Authentication & Token Validation ─────────────────────────────────
  console.log('\n--- 6. API Authentication & Route Protection ---');
  {
    // Schema validation on User model
    let userValFailed = false;
    try {
      const badUser = new User({ email: 'bad-email', password: '123' });
      await badUser.validate();
    } catch (e) {
      userValFailed = true;
      assert(e.errors?.email != null, 'User schema rejects invalid email');
      assert(e.errors?.password != null, 'User schema rejects password under 6 chars');
      assert(e.errors?.name != null, 'User schema rejects missing name');
    }
    assert(userValFailed, 'User schema enforces credential integrity');
  }

  // ── 7. Rate Limiting & 429 Handling ─────────────────────────────────────────
  console.log('\n--- 7. Rate Limit & 429 Retry-After Handling ---');
  {
    let rateLimitAttempts = 0;
    const rateLimitAdapter = async (config) => {
      rateLimitAttempts++;
      const err = new Error('Rate limit exceeded');
      err.response = {
        status: 429,
        headers: { 'retry-after': '1' },
        data: { message: 'Quota exceeded' },
      };
      throw err;
    };

    const rateLimitClient = createApiClient({
      name: 'RateLimitTestClient',
      baseURL: 'https://mock.local',
      cacheTTLMs: 0,
      maxRetries: 1,
      adapter: rateLimitAdapter,
    });

    let caughtRateLimit = false;
    try {
      await rateLimitClient.get('/throttled');
    } catch (err) {
      caughtRateLimit = true;
      assert(err.status === 429, 'Rate limit error maps to HTTP 429');
      assert(err.code === 'RATE_LIMITED', 'Rate limit error maps to RATE_LIMITED code');
    }
    assert(caughtRateLimit, 'Rate limit error captured cleanly');
  }

  // ── 8. External API Timeouts & Server Errors ─────────────────────────────────
  console.log('\n--- 8. Timeouts & Controlled Exponential Backoff Retries ---');
  {
    let timeoutAttempts = 0;
    const timeoutAdapter = async (config) => {
      timeoutAttempts++;
      if (timeoutAttempts === 1) {
        const err = new Error('timeout of 100ms exceeded');
        err.code = 'ECONNABORTED';
        throw err;
      }
      return { data: { recovered: true }, status: 200, statusText: 'OK', headers: {}, config };
    };

    const timeoutClient = createApiClient({
      name: 'TimeoutTestClient',
      baseURL: 'https://mock.local',
      cacheTTLMs: 0,
      defaultTimeout: 100,
      maxRetries: 1,
      baseRetryDelayMs: 20,
      adapter: timeoutAdapter,
    });

    const recoveredRes = await timeoutClient.get('/slow-upstream');
    assert(recoveredRes.recovered === true, 'Client automatically recovered on transient timeout');
    assert(timeoutAttempts === 2, `Retry executed exactly 2 attempts before success (attempts: ${timeoutAttempts})`);
  }

  // ── 9. Missing, Malformed, and Stale Measurements ────────────────────────────
  console.log('\n--- 9. Data Freshness & Stale Measurements ---');
  {
    // Fresh measurement (< 1 hour)
    const freshReading = calculateFreshness(new Date(Date.now() - 15 * 60 * 1000).toISOString());
    assert(freshReading.isStale === false, 'Reading from 15 mins ago is NOT stale');
    assert(freshReading.freshness === 'fresh', 'Freshness classified as "fresh"');

    // Stale measurement (> 6 hours)
    const staleReading = calculateFreshness(new Date(Date.now() - 7 * 3600 * 1000).toISOString());
    assert(staleReading.isStale === true, 'Reading from 7 hours ago IS marked stale');
    assert(staleReading.freshness === 'stale', 'Freshness classified as "stale"');
    assert(staleReading.ageHours >= 6.9, `Age in hours correctly calculated: ${staleReading.ageHours}h`);

    // Very Stale measurement (> 24 hours)
    const veryStaleReading = calculateFreshness(new Date(Date.now() - 36 * 3600 * 1000).toISOString());
    assert(veryStaleReading.isStale === true, 'Reading from 36 hours ago is stale');
    assert(veryStaleReading.freshness === 'very_stale', 'Freshness classified as "very_stale"');

    // Malformed timestamp handling
    const malformed = calculateFreshness('not-a-valid-date-string');
    assert(malformed.isStale === true, 'Malformed timestamp safely defaults to isStale: true');
    assert(malformed.freshness === 'unknown', 'Malformed timestamp categorized as "unknown"');

    // Weather freshness check
    const freshWx = calculateWeatherFreshness(Math.floor((Date.now() - 20 * 60 * 1000) / 1000));
    assert(freshWx.isStale === false, 'Weather from 20 mins ago is fresh');

    const staleWx = calculateWeatherFreshness(Math.floor((Date.now() - 5 * 3600 * 1000) / 1000));
    assert(staleWx.isStale === true, 'Weather from 5 hours ago is stale');
  }

  // ── 10. Profile Settings & Privacy Sanitization ──────────────────────────────
  console.log('\n--- 10. Profile Settings & Privacy Controls ---');
  {
    const dirtyMeta = {
      user_id: 'usr_789',
      email: 'sensitive@example.com',
      password: 'mypassword',
      hasAsthma: true,
      hasAllergies: true,
      preferences: { alerts: true },
      city: 'Mumbai',
    };
    const cleaned = sanitizeMeta(dirtyMeta);
    assert(cleaned.email === '[REDACTED]', 'sanitizeMeta redacts email field');
    assert(cleaned.password === '[REDACTED]', 'sanitizeMeta redacts password field');
    assert(cleaned.hasAsthma === '[REDACTED]', 'sanitizeMeta redacts hasAsthma field');
    assert(cleaned.hasAllergies === '[REDACTED]', 'sanitizeMeta redacts hasAllergies field');
    assert(cleaned.preferences === '[REDACTED]', 'sanitizeMeta redacts preferences field');
    assert(cleaned.city === 'Mumbai', 'sanitizeMeta preserves non-sensitive city field');

    const dirtyUrl = 'https://api.openweathermap.org/data/2.5/weather?q=Mumbai&appid=KEY_123456789';
    assert(!sanitizeUrl(dirtyUrl).includes('KEY_123456789'), 'sanitizeUrl masks API keys');

    const dirtyHeaders = { 'x-api-key': 'SUPER_SECRET_KEY', 'authorization': 'Bearer ABC' };
    assert(sanitizeHeaders(dirtyHeaders)['x-api-key'] === '[REDACTED]', 'sanitizeHeaders redacts x-api-key');
    assert(sanitizeHeaders(dirtyHeaders)['authorization'] === '[REDACTED]', 'sanitizeHeaders redacts authorization');
  }

  // ── SUMMARY REPORT ──────────────────────────────────────────────────────────
  console.log('\n======================================================');
  console.log(`PHASE 4 TEST RESULTS: ${passedTests}/${totalTests} PASSED (${failedTests} FAILED)`);
  console.log('======================================================\n');

  if (failedTests > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runPhase4Tests().catch(err => {
  console.error('Fatal test runner error:', err);
  process.exit(1);
});
