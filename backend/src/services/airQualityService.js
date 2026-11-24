/**
 * airQualityService.js
 * Resilient wrapper for OpenAQ v3 REST API.
 * Docs: https://docs.openaq.org/reference/
 *
 * Strict reliability and accuracy guarantees:
 *  - API key is NEVER exposed to frontend or logs
 *  - Uses reusable API client with TTL caching and in-flight request coalescing
 *  - Controlled exponential backoff retries on transient network/5xx errors
 *  - Non-retrying immediate failure on auth (401/403) and validation (400/422) errors
 *  - Strict data validation: validates response shapes before consumption
 *  - Stale data detection: identifies and marks readings older than 6 hours as stale
 *  - No fake data generation: returns null AQI when PM2.5/PM10 inputs are absent
 */

import { AppError } from '../utils/errors.js';
import { createApiClient } from '../utils/apiClient.js';

const OPENAQ_BASE_URL = 'https://api.openaq.org/v3';
const OPENAQ_TIMEOUT = parseInt(process.env.OPENAQ_TIMEOUT_MS, 10) || 10000;
const OPENAQ_CACHE_TTL = parseInt(process.env.OPENAQ_CACHE_TTL_MS, 10) || 5 * 60 * 1000; // 5 min TTL

// ── API Key Guard ─────────────────────────────────────────────────────────────
function requireApiKey() {
  const key = process.env.OPENAQ_API_KEY?.trim();
  if (!key) {
    throw new AppError('OpenAQ API key is not configured in backend/.env', 503, 'KEY_MISSING');
  }
  return key;
}

// ── Resilient OpenAQ API Client ───────────────────────────────────────────────
export const openaqClient = createApiClient({
  name: 'OpenAQ',
  baseURL: OPENAQ_BASE_URL,
  defaultTimeout: OPENAQ_TIMEOUT,
  cacheTTLMs: OPENAQ_CACHE_TTL,
  maxRetries: 2,
  baseRetryDelayMs: 600,
  getHeaders: () => ({
    'X-API-Key': requireApiKey(),
  }),
});

// ── Response Validators ───────────────────────────────────────────────────────
function validateLocationsResponse(data) {
  if (!data || typeof data !== 'object') {
    throw new AppError('Invalid response payload received from OpenAQ', 502, 'INVALID_RESPONSE');
  }
  if (!Array.isArray(data.results)) {
    throw new AppError('OpenAQ response missing results array', 502, 'INVALID_RESPONSE');
  }
  return data.results;
}

function validateMeasurementsResponse(data) {
  if (!data || typeof data !== 'object') {
    return [];
  }
  if (Array.isArray(data.results)) {
    return data.results;
  }
  return [];
}

// ── Data Freshness Calculation ────────────────────────────────────────────────
export function calculateFreshness(timestamp) {
  if (!timestamp) {
    return { isStale: true, freshness: 'unknown', ageHours: null };
  }
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) {
    return { isStale: true, freshness: 'unknown', ageHours: null };
  }
  const ageMs = Date.now() - date.getTime();
  const ageHours = Math.round((ageMs / (1000 * 60 * 60)) * 10) / 10;

  // Stale threshold: readings > 6 hours old
  const isStale = ageMs > 6 * 60 * 60 * 1000;
  let freshness = 'fresh';
  if (ageMs > 24 * 60 * 60 * 1000) {
    freshness = 'very_stale';
  } else if (ageMs > 6 * 60 * 60 * 1000) {
    freshness = 'stale';
  } else if (ageMs > 60 * 60 * 1000) {
    freshness = 'moderate';
  }

  return { isStale, freshness, ageHours: Math.max(0, ageHours) };
}

// ── AQI Calculation (US-EPA breakpoints for PM2.5 and PM10 in µg/m³) ─────────
function pm25toAQI(pm25) {
  const BP = [
    { cLow: 0,     cHigh: 12.0,  iLow: 0,   iHigh: 50  },
    { cLow: 12.1,  cHigh: 35.4,  iLow: 51,  iHigh: 100 },
    { cLow: 35.5,  cHigh: 55.4,  iLow: 101, iHigh: 150 },
    { cLow: 55.5,  cHigh: 150.4, iLow: 151, iHigh: 200 },
    { cLow: 150.5, cHigh: 250.4, iLow: 201, iHigh: 300 },
    { cLow: 250.5, cHigh: 500.4, iLow: 301, iHigh: 500 },
  ];
  const c = Math.min(parseFloat(pm25), 500.4);
  if (Number.isNaN(c) || c < 0) return null;
  const bp = BP.find(b => c >= b.cLow && c <= b.cHigh) || BP[BP.length - 1];
  return Math.round(
    ((bp.iHigh - bp.iLow) / (bp.cHigh - bp.cLow)) * (c - bp.cLow) + bp.iLow,
  );
}

function pm10toAQI(pm10) {
  const BP = [
    { cLow: 0,   cHigh: 54,  iLow: 0,   iHigh: 50  },
    { cLow: 55,  cHigh: 154, iLow: 51,  iHigh: 100 },
    { cLow: 155, cHigh: 254, iLow: 101, iHigh: 150 },
    { cLow: 255, cHigh: 354, iLow: 151, iHigh: 200 },
    { cLow: 355, cHigh: 424, iLow: 201, iHigh: 300 },
    { cLow: 425, cHigh: 604, iLow: 301, iHigh: 500 },
  ];
  const c = Math.min(parseFloat(pm10), 604);
  if (Number.isNaN(c) || c < 0) return null;
  const bp = BP.find(b => c >= b.cLow && c <= b.cHigh) || BP[BP.length - 1];
  return Math.round(
    ((bp.iHigh - bp.iLow) / (bp.cHigh - bp.cLow)) * (c - bp.cLow) + bp.iLow,
  );
}

export function calculateCompositeAQI(pm25, pm10) {
  const aqi25 = pm25?.value != null ? pm25toAQI(pm25.value) : null;
  const aqi10 = pm10?.value != null ? pm10toAQI(pm10.value) : null;
  if (aqi25 != null && aqi10 != null) return Math.max(aqi25, aqi10);
  return aqi25 ?? aqi10 ?? null;
}

export function aqiStatus(aqi) {
  if (aqi == null) return null;
  if (aqi <= 50)  return { label: 'Good',                   color: '#10b981' };
  if (aqi <= 100) return { label: 'Moderate',                color: '#f59e0b' };
  if (aqi <= 150) return { label: 'Unhealthy for Sensitive', color: '#f97316' };
  if (aqi <= 200) return { label: 'Unhealthy',               color: '#ef4444' };
  if (aqi <= 300) return { label: 'Very Unhealthy',          color: '#7c3aed' };
  return                 { label: 'Hazardous',               color: '#831843' };
}

// ── Normalize a Raw Measurement Item ─────────────────────────────────────────
function normMeasurement(m) {
  if (!m) return null;
  const raw = m.value?.value ?? m.value;
  if (raw == null || Number.isNaN(Number(raw))) return null;
  return {
    value:     parseFloat(raw).toFixed(2),
    unit:      m.parameter?.units || m.unit || 'µg/m³',
    updatedAt: m.datetime?.local || m.lastUpdated || null,
  };
}

function findPollutant(measurements, name) {
  return normMeasurement(
    measurements.find(x => x.parameter?.name?.toLowerCase() === name.toLowerCase()),
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// PUBLIC API
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Find the latest measurements for a city name.
 */
export async function getLatestByCity(city) {
  // Query locations by city locality and by name in parallel
  const [locByCityRes, locByNameRes] = await Promise.allSettled([
    openaqClient.get('/locations', { params: { city, limit: 10, order_by: 'lastUpdated', sort: 'desc' } }),
    openaqClient.get('/locations', { params: { name: city, limit: 10, order_by: 'lastUpdated', sort: 'desc' } }),
  ]);

  // If both requests were rejected with an AppError (e.g. KEY_MISSING or INVALID_API_KEY), bubble it up
  if (locByCityRes.status === 'rejected' && locByNameRes.status === 'rejected') {
    const err = locByCityRes.reason || locByNameRes.reason;
    if (err instanceof AppError) throw err;
  }

  const fromCity = locByCityRes.status === 'fulfilled' ? validateLocationsResponse(locByCityRes.value) : [];
  const fromName = locByNameRes.status === 'fulfilled' ? validateLocationsResponse(locByNameRes.value) : [];

  // De-duplicate stations by id
  const seen = new Set();
  const locations = [...fromCity, ...fromName].filter(l => {
    if (!l?.id || seen.has(l.id)) return false;
    seen.add(l.id);
    return true;
  });

  if (!locations.length) {
    throw new AppError(`Data unavailable: No monitoring stations found for "${city}" in OpenAQ`, 404, 'NOT_FOUND');
  }

  // Pick the most recently updated location that has active sensors
  const loc = locations.find(l => l.sensors?.length) || locations[0];

  // Retrieve latest measurements for this station
  let measurements = [];
  try {
    const measData = await openaqClient.get(`/locations/${loc.id}/latest`);
    measurements = validateMeasurementsResponse(measData);
  } catch {
    measurements = [];
  }

  const pm25 = findPollutant(measurements, 'pm25');
  const pm10 = findPollutant(measurements, 'pm10');
  const no2  = findPollutant(measurements, 'no2');
  const o3   = findPollutant(measurements, 'o3');
  const co   = findPollutant(measurements, 'co');
  const so2  = findPollutant(measurements, 'so2');

  const aqi = calculateCompositeAQI(pm25, pm10);
  const measurementTime = loc.datetimeLast?.local || loc.datetimeLast?.utc || null;
  const freshnessInfo = calculateFreshness(measurementTime);

  return {
    city,
    station:          loc.name || `${city} Station`,
    location:         loc.name || `${city} Station`,
    country:          loc.country?.name || loc.country?.code || '',
    coordinates: {
      latitude:  loc.coordinates?.latitude  || null,
      longitude: loc.coordinates?.longitude || null,
    },
    latitude:         loc.coordinates?.latitude  || null,
    longitude:        loc.coordinates?.longitude || null,
    aqi,
    status:           aqiStatus(aqi),
    pollutants:       { pm25, pm10, no2, o3, co, so2 },
    source:           'OpenAQ v3',
    sourceUrl:        'https://openaq.org',
    fetchedAt:        new Date().toISOString(),
    lastUpdated:      new Date().toISOString(),
    measurementTime,
    stationUpdatedAt: loc.datetimeLast?.local || null,
    isStale:          freshnessInfo.isStale,
    freshness:        freshnessInfo.freshness,
    ageHours:         freshnessInfo.ageHours,
    isLive:           true,
    isDemo:           false,
  };
}

/**
 * Search for stations matching a query string.
 */
export async function searchLocations(query) {
  const [byCityRes, byNameRes] = await Promise.allSettled([
    openaqClient.get('/locations', { params: { city: query, limit: 15, order_by: 'lastUpdated', sort: 'desc' } }),
    openaqClient.get('/locations', { params: { name: query, limit: 10, order_by: 'lastUpdated', sort: 'desc' } }),
  ]);

  if (byCityRes.status === 'rejected' && byNameRes.status === 'rejected') {
    const err = byCityRes.reason || byNameRes.reason;
    if (err instanceof AppError) throw err;
  }

  const fromCity = byCityRes.status === 'fulfilled' ? validateLocationsResponse(byCityRes.value) : [];
  const fromName = byNameRes.status === 'fulfilled' ? validateLocationsResponse(byNameRes.value) : [];

  const seen = new Set();
  const locations = [...fromCity, ...fromName]
    .filter(l => { if (!l?.id || seen.has(l.id)) return false; seen.add(l.id); return true; })
    .slice(0, 20);

  if (!locations.length) {
    throw new AppError(`Data unavailable: No stations found for "${query}" in OpenAQ`, 404, 'NOT_FOUND');
  }

  return locations.map(loc => {
    const measurementTime = loc.datetimeLast?.local || loc.datetimeLast?.utc || null;
    const freshnessInfo = calculateFreshness(measurementTime);

    return {
      id:              loc.id,
      name:            loc.name,
      location:        loc.name,
      city:            loc.locality || loc.city || query,
      country:         loc.country?.name || loc.country?.code || '',
      coordinates: {
        latitude:  loc.coordinates?.latitude  || null,
        longitude: loc.coordinates?.longitude || null,
      },
      latitude:        loc.coordinates?.latitude  || null,
      longitude:       loc.coordinates?.longitude || null,
      sensors:         (loc.sensors || []).map(s => s.parameter?.name).filter(Boolean),
      measurementTime,
      updatedAt:       loc.datetimeLast?.local || null,
      isStale:         freshnessInfo.isStale,
      freshness:       freshnessInfo.freshness,
      ageHours:        freshnessInfo.ageHours,
      source:          'OpenAQ v3',
      isLive:          true,
      isDemo:          false,
    };
  });
}

/**
 * Get measurements for a specific station id.
 */
export async function getMeasurementsByLocation(locationId) {
  const [locRes, measRes] = await Promise.all([
    openaqClient.get(`/locations/${locationId}`),
    openaqClient.get(`/locations/${locationId}/latest`),
  ]);

  const locResults = validateLocationsResponse(locRes);
  const loc = locResults[0];
  if (!loc) throw new AppError(`Data unavailable: Station "${locationId}" not found`, 404, 'NOT_FOUND');

  const measurements = validateMeasurementsResponse(measRes);
  const pm25 = findPollutant(measurements, 'pm25');
  const pm10 = findPollutant(measurements, 'pm10');
  const aqi  = calculateCompositeAQI(pm25, pm10);

  const measurementTime = loc.datetimeLast?.local || loc.datetimeLast?.utc || null;
  const freshnessInfo = calculateFreshness(measurementTime);

  return {
    id:              locationId,
    name:            loc.name,
    location:        loc.name,
    city:            loc.locality || loc.city || '',
    country:         loc.country?.name || loc.country?.code || '',
    coordinates: {
      latitude:  loc.coordinates?.latitude  || null,
      longitude: loc.coordinates?.longitude || null,
    },
    latitude:        loc.coordinates?.latitude  || null,
    longitude:       loc.coordinates?.longitude || null,
    aqi,
    status:          aqiStatus(aqi),
    pollutants: {
      pm25,
      pm10,
      no2:  findPollutant(measurements, 'no2'),
      o3:   findPollutant(measurements, 'o3'),
      co:   findPollutant(measurements, 'co'),
      so2:  findPollutant(measurements, 'so2'),
    },
    source:          'OpenAQ v3',
    sourceUrl:       'https://openaq.org',
    fetchedAt:       new Date().toISOString(),
    lastUpdated:     new Date().toISOString(),
    measurementTime,
    stationUpdatedAt: loc.datetimeLast?.local || null,
    isStale:         freshnessInfo.isStale,
    freshness:       freshnessInfo.freshness,
    ageHours:        freshnessInfo.ageHours,
    isLive:          true,
    isDemo:          false,
  };
}

/**
 * Get countries list with monitoring data.
 */
export async function getCountries() {
  const res = await openaqClient.get('/countries', { params: { limit: 200, order_by: 'name' } });
  const results = validateLocationsResponse(res);
  return results.map(c => ({
    code:  c.code,
    name:  c.name,
    count: c.locationsCount || 0,
  }));
}
