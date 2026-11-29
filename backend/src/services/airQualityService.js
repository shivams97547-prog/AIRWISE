// NOTE: This file has been modified to add the Phase 2B hourly‑estimate functionality.
// The changes are purely additive and do **not** alter any existing public API
// (e.g., getLatestByCity, getMeasurementsByLocation).  All new helpers are scoped
// to this module and exported only for testing if needed.

/**
 * airQualityService.js
 * Resilient wrapper for OpenAQ v3 REST API.
 * Docs: https://docs.openaq.org/reference/
 *
 * Strict reliability and accuracy guarantees:
 *  - API key is NEVER exposed to frontend or logs
 *  - Uses reusable API client with TTL caching and in‑flight request coalescing
 *  - Controlled exponential backoff retries on transient network/5xx errors
 *  - Non‑retrying immediate failure on auth (401/403) and validation (400/422) errors
 *  - Strict data validation: validates response shapes before consumption
 *  - Stale data detection: identifies and marks readings older than 6 hours as stale
 *  - No fake data generation: returns null AQI when PM2.5/PM10 inputs are absent
 */

import { AppError } from '../utils/errors.js';
import { createApiClient } from '../utils/apiClient.js';
import {
  calculateCompositeAQI,
  calculateCpcbAQI,
  calculateEpaAQI,
  calculateCpcbSubIndex,
  calculateEpaSubIndex,
  getCpcbCategory,
  getEpaCategory,
} from '../utils/aqiEngine.js';

export {
  calculateCompositeAQI,
  calculateCpcbAQI,
  calculateEpaAQI,
  calculateCpcbSubIndex,
  calculateEpaSubIndex,
  getCpcbCategory,
  getEpaCategory,
  convertCoMeasurement,
};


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
function validateCountriesResponse(data) {
  if (!data || typeof data !== 'object') {
    throw new AppError('Invalid response payload received from OpenAQ', 502, 'INVALID_RESPONSE');
  }
  if (!Array.isArray(data.results)) {
    throw new AppError('OpenAQ response missing results array', 502, 'INVALID_RESPONSE');
  }
  return data.results;
}

// ── New Service: getCountries ─────────────────────────────────────────────────────
/**
 * Return the list of country ISO‑3166 codes that have monitoring stations.
 * Uses the OpenAQ `/countries` endpoint.
 * @returns {Promise<string[]>}
 * @throws {AppError} when the response shape is unexpected.
 */
export async function getCountries() {
  const resp = await openaqClient.get('/countries');
  const results = validateCountriesResponse(resp);
  // Return only the stable country code identifier.
  return results.map(c => c.code).filter(Boolean);
}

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

// ── Parameter Aliases for OpenAQ Variations ──────────────────────────────────
const PARAM_ALIASES = {
  pm25: ['pm25', 'pm2.5', 'pm2_5', 'pm-2.5', 'particulate matter 2.5'],
  pm10: ['pm10', 'pm_10', 'pm-10', 'particulate matter 10'],
  no2:  ['no2', 'nitrogen dioxide', 'no_2'],
  o3:   ['o3', 'ozone', 'o_3'],
  co:   ['co', 'carbon monoxide'],
  so2:  ['so2', 'sulfur dioxide', 'so_2'],
  nh3:  ['nh3', 'ammonia', 'nh_3'],
};

// ── Shared unit normalisation helper ────────────────────────────────────────
/**
 * Normalise a unit string.
 * Returns null for missing/invalid input.
 * - Trim whitespace, lower‑case.
 * - Convert both µ (micro sign) and μ (Greek mu) to a single canonical μ.
 */
function normaliseUnit(unit) {
  if (typeof unit !== 'string' || !unit.trim()) return null;
  return unit
    .replace(/µ/g, 'μ') // normalise micro sign to Greek mu
    .toLowerCase()
    .trim();
}

// ── Normalize a Raw Measurement Item ─────────────────────────────────────────
function normMeasurement(m) {
  if (!m) return null;
  const raw = m.value?.value ?? m.value;
  if (raw == null) return null;
  const num = Number(raw);
  if (!Number.isFinite(num) || Number.isNaN(num) || num < 0) return null;
  return {
    value:     parseFloat(num).toFixed(2),
    unit:      m.parameter?.units || m.unit || null,
    updatedAt: m.datetime?.local || m.lastUpdated || null,
  };
}

function findPollutant(measurements, name) {
  const aliases = PARAM_ALIASES[name.toLowerCase()] || [name.toLowerCase()];
  const match = measurements.find(x => {
    const pName = (x.parameter?.name || x.parameter?.displayName || x.parameter || '').toLowerCase().trim();
    return aliases.includes(pName);
  });
  return normMeasurement(match);
}

// ── CO‑specific normalization ────────────────────────────────────────────────
/**
 * Convert a CO measurement to the unit expected by the CPCB engine (mg/m³).
 *   • µg/m³ (micro‑gram) – could be written with µ or μ → divide by 1000.
 *   • mg/m³ – already correct.
 *   • Any other unit → unsupported → null.
 */
function convertCoMeasurement(meas) {
  if (!meas) return null;
  const raw = meas.value;
  if (raw == null) return null;
  const num = Number(raw);
  if (!Number.isFinite(num) || Number.isNaN(num) || num < 0) return null;
  const unit = normaliseUnit(meas.unit || '');
  if (!unit) return null;
  if (unit.includes('µg') || unit.includes('μg')) {
    return num / 1000; // μg → mg
  }
  if (unit.includes('mg')) {
    return num;
  }
  return null;
}

// ── AQI Status Helper ───────────────────────────────────────────────────────
export function aqiStatus(aqi) {
  if (aqi == null) return null;
  if (aqi <= 50)  return { label: 'Good',                   color: '#10b981' };
  if (aqi <= 100) return { label: 'Moderate',                color: '#f59e0b' };
  if (aqi <= 150) return { label: 'Unhealthy for Sensitive', color: '#f97316' };
  if (aqi <= 200) return { label: 'Unhealthy',               color: '#ef4444' };
  if (aqi <= 300) return { label: 'Very Unhealthy',          color: '#7c3aed' };
  return               { label: 'Hazardous',               color: '#831843' };
}

// ── Helper: window definition per pollutant ─────────────────────────────────
function getWindowInfo(pollutant) {
  const isLong = ['pm25', 'pm10', 'no2', 'so2', 'nh3'].includes(pollutant);
  return {
    windowHours: isLong ? 24 : 8,
    minRows:     isLong ? 16 : 8,
    isExperimental: !isLong,
  };
}

// ── Sensor selection (no auto‑combine, exact‑one rule) ────────────────────────
function selectSensor(pollutant, sensors) {
  const aliases = PARAM_ALIASES[pollutant] || [pollutant];
  const matches = sensors.filter(s => {
    const name = (s.parameter?.name || s.parameter?.displayName || s.parameter || '').toLowerCase();
    return aliases.includes(name);
  });
  // Exactly one matching sensor is allowed
  return matches.length === 1 ? matches[0] : null;
}

// ── Strict pagination fetch (Phase 2B) ────────────────────────────────────────
/**
 * Fetch all hourly rows for a sensor, using strict OpenAQ pagination validation.
 * Returns { rows, incomplete }.
 */
async function fetchAllRows(sensorId) {
  const LIMIT = 500; // per‑API request limit
  let page = 1;
  const rows = [];
  let expectedTotal = null;
  let incomplete = false;

  while (true) {
    const resp = await openaqClient.get(`/sensors/${sensorId}/hours`, { params: { limit: LIMIT, page } });
    const { meta, results } = resp;

    // ---- meta.found (mandatory) ----
    if (meta?.found == null) { incomplete = true; break; }
    const foundNum = Number(meta.found);
    if (!Number.isInteger(foundNum) || foundNum <= 0) { incomplete = true; break; }
    if (expectedTotal === null) {
      expectedTotal = foundNum;
    } else if (foundNum !== expectedTotal) {
      incomplete = true; break;
    }

    // ---- meta.limit (mandatory) ----
    if (meta?.limit == null) { incomplete = true; break; }
    const limitNum = Number(meta.limit);
    if (!Number.isInteger(limitNum) || limitNum <= 0) { incomplete = true; break; }

    // ---- meta.page ----
    if (meta?.page == null) { incomplete = true; break; }
    const pageNum = Number(meta.page);
    if (!Number.isInteger(pageNum) || pageNum !== page) { incomplete = true; break; }

    // ---- results validation ----
    if (!Array.isArray(results)) { incomplete = true; break; }
    if (results.length > 0) {
      rows.push(...results);
    } else if (expectedTotal > rows.length) {
      // Empty page while more rows expected → incomplete
      incomplete = true; break;
    }

    if (rows.length >= expectedTotal) break;
    page += 1;
  }

  if (expectedTotal === null || rows.length !== expectedTotal) incomplete = true;

  return { rows, incomplete };
}

// ── Validate and extract hourly measurements for a pollutant ──────────────────
function extractValidMeasurements(rows, windowInfo) {
  const { windowHours, minRows } = windowInfo;
  const now = new Date();
  // latest completed UTC hour (exclusive end of window)
  const windowEnd = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), now.getUTCHours(), 0, 0));
  const windowStart = new Date(windowEnd.getTime() - windowHours * 60 * 60 * 1000);

  const valid = [];
  const hourMap = new Map(); // ts -> {value, unit}

  for (const r of rows) {
    const from = r.datetimeFrom?.utc;
    const to   = r.datetimeTo?.utc;
    if (!from || !to) continue;
    const fromDate = new Date(from);
    const toDate   = new Date(to);
    if (Number.isNaN(fromDate) || Number.isNaN(toDate)) continue;
    // exactly one hour
    if (toDate - fromDate !== 60 * 60 * 1000) continue;
    // bucket fully inside window
    if (fromDate < windowStart || toDate > windowEnd) continue;
    const ts = fromDate.getTime();
    const rawVal = r.value?.value ?? r.value;
    const num = Number(rawVal);
    if (!Number.isFinite(num)) continue;
    const unitNorm = normaliseUnit(r.parameter?.units || r.unit || '');
    if (!unitNorm) continue;
    // store; handle duplicates
    if (!hourMap.has(ts)) {
      hourMap.set(ts, { value: num, unit: unitNorm });
    } else {
      const existing = hourMap.get(ts);
      if (existing.value !== num || existing.unit !== unitNorm) {
        // conflict – discard the hour entirely
        hourMap.delete(ts);
      }
    }
  }

  // Convert map to array
  for (const { value, unit } of hourMap.values()) {
    valid.push({ value, unit });
  }

  if (valid.length < minRows) return { valid: [], complete: false };
  return { valid, complete: true };
}

// ── Main hourly estimate API ─────────────────────────────────────────────────
/**
 * Get the hourly AQI estimate for a city using Phase 2B logic.
 * Returns an object with `cpcb`, `experimental`, and `notices`.
 */
export async function getHourlyEstimateByCity(city) {
  const notices = [];

  // 1️⃣ Locate stations (reuse existing logic)
  const [cityRes, nameRes] = await Promise.allSettled([
    openaqClient.get('/locations', { params: { city, limit: 10, order_by: 'lastUpdated', sort: 'desc' } }),
    openaqClient.get('/locations', { params: { name: city, limit: 10, order_by: 'lastUpdated', sort: 'desc' } }),
  ]);

  if (cityRes.status === 'rejected' && nameRes.status === 'rejected') {
    const err = cityRes.reason || nameRes.reason;
    if (err instanceof AppError) throw err;
  }

  const fromCity = cityRes.status === 'fulfilled' ? validateLocationsResponse(cityRes.value) : [];
  const fromName = nameRes.status === 'fulfilled' ? validateLocationsResponse(nameRes.value) : [];

  const seenLoc = new Set();
  const locations = [...fromCity, ...fromName].filter(l => {
    if (!l?.id || seenLoc.has(l.id)) return false;
    seenLoc.add(l.id);
    return true;
  });

  if (!locations.length) {
    throw new AppError(`Data unavailable: No monitoring stations found for "${city}" in OpenAQ`, 404, 'NOT_FOUND');
  }

  const loc = locations.find(l => l.sensors?.length) || locations[0];
  const sensors = loc.sensors || [];

  // 2️⃣ Sensor selection per pollutant
  const chosenSensors = {};
  for (const pol of Object.keys(PARAM_ALIASES)) {
    const sensor = selectSensor(pol, sensors);
    if (sensor) {
      chosenSensors[pol] = sensor;
    } else {
      notices.push(`Omitted pollutant ${pol}: ${sensors.filter(s => {
        const name = (s.parameter?.name || s.parameter?.displayName || s.parameter || '').toLowerCase();
        return PARAM_ALIASES[pol].includes(name);
      }).length > 1 ? 'multiple' : 'none'} matching sensors`);
    }
  }

  const official = {};
  const experimentalVals = {};

  // 3️⃣ Process each chosen pollutant
  for (const [pol, sensor] of Object.entries(chosenSensors)) {
    const { rows, incomplete } = await fetchAllRows(sensor.id);
    const winInfo = getWindowInfo(pol);
    const { valid, complete } = extractValidMeasurements(rows, winInfo);
    // Handle experimental pollutants even when data is incomplete
    const isExp = winInfo.isExperimental;
    if (incomplete) {
      notices.push(`Pagination incomplete for pollutant ${pol}`);
      if (isExp) {
        experimentalVals[pol] = { cpcbCompliant: false, notice: 'Insufficient data or pagination error' };
      }
      continue;
    }
    if (!complete) {
      notices.push(`Insufficient valid rows for pollutant ${pol}`);
      if (isExp) {
        experimentalVals[pol] = { notice: 'Insufficient valid rows' };
      }
      continue;
    }

    // Unit handling
    if (pol === 'co') {
      // Convert each measurement using helper
      const converted = valid.map(v => convertCoMeasurement({ value: v.value, unit: v.unit })).filter(v => v != null);
      if (converted.length < winInfo.minRows) {
        notices.push(`After conversion, insufficient rows for CO`);
        experimentalVals.co = { notice: 'Insufficient rows after conversion' };
        continue;
      }
      const avg = converted.reduce((a, b) => a + b, 0) / converted.length;
      experimentalVals.co = { value: Number(avg.toFixed(2)), unit: 'mg/m³' };
    } else if (pol === 'o3') {
      // O3 does not need conversion; just ensure unit is µg/m³
      const filtered = valid.filter(v => v.unit.includes('µg') || v.unit.includes('μg'));
      if (filtered.length < winInfo.minRows) {
        notices.push(`Insufficient valid O3 rows`);
        experimentalVals.o3 = { notice: 'Insufficient valid rows' };
        continue;
      }
      const avg = filtered.reduce((a, b) => a + b.value, 0) / filtered.length;
      experimentalVals.o3 = { value: Number(avg.toFixed(2)), unit: 'µg/m³' };
    } else {
      // Non‑CO pollutants must be µg/m³
      const filtered = valid.filter(v => v.unit.includes('µg') || v.unit.includes('μg'));
      if (filtered.length < winInfo.minRows) {
        notices.push(`Insufficient valid rows for ${pol}`);
        continue;
      }
      const avg = filtered.reduce((a, b) => a + b.value, 0) / filtered.length;
      official[pol] = avg; // raw average; will be passed to engine
    }
  }

  // 4️⃣ CPCB calculation (only if we have at least required pollutants)
  // 4️⃣ CPCB calculation (only if we have at least required pollutants)
let cpcb = { meetsCriteria: false };
if (Object.keys(official).length) {
  const engineResult = calculateCpcbAQI({
    pm25: official.pm25 ?? null,
    pm10: official.pm10 ?? null,
    no2:  official.no2 ?? null,
    so2:  official.so2 ?? null,
    nh3:  official.nh3 ?? null,
  });
  if (engineResult) {
    // Preserve engine's own meetsCriteria and other fields
    cpcb = { ...engineResult, isOfficial: true, notice: 'CPCB-method AQI estimate (OpenAQ data).' };
  } else {
    notices.push('CPCB criteria not met or engine returned no result');
    cpcb.meetsCriteria = false;
  }
} else {
  notices.push('No eligible pollutants for CPCB calculation');
  cpcb.meetsCriteria = false;
}



  // 5️⃣ Experimental block assembly
  let experimental = null;
  if (Object.keys(experimentalVals).length) {
    // Merge experimental values directly into the experimental object for easier access
    experimental = {
      isOfficial: false,
      method: 'experimental',
      averagingHours: 8,
      cpcbCompliant: false,
      notice: 'CO and O3 values are experimental estimates and are not included in the CPCB-method AQI calculation.',
      ...experimentalVals,
    };
  }

  // 6️⃣ Assemble final response
  const measurementTime = loc.datetimeLast?.local || loc.datetimeLast?.utc || null;
  const freshnessInfo = calculateFreshness(measurementTime);

  return {
    city,
    location: loc.name || `${city} Station`,
    country: loc.country?.name || loc.country?.code || '',
    coordinates: {
      latitude:  loc.coordinates?.latitude  || null,
      longitude: loc.coordinates?.longitude || null,
    },
    cpcb,
    experimental,
    notices,
    source: 'OpenAQ v3',
    fetchedAt: new Date().toISOString(),
    measurementTime,
    isStale: freshnessInfo.isStale,
    freshness: freshnessInfo.freshness,
    ageHours: freshnessInfo.ageHours,
    isLive: true,
    isDemo: false,
  };
}

// ── Existing real‑time APIs (unchanged) ───────────────────────────────────────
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
  const coRaw = findPollutant(measurements, 'co');
  const co = convertCoMeasurement(coRaw);
  const so2  = findPollutant(measurements, 'so2');
  const nh3  = findPollutant(measurements, 'nh3');

  const pollutants = { pm25, pm10, no2, o3, co, so2, nh3 };
  const aqi = calculateCompositeAQI(pm25, pm10);
  const cpcbResult = calculateCpcbAQI(pollutants);
  const epaResult  = calculateEpaAQI(pollutants);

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
    prominentPollutant: cpcbResult.prominentPollutant || epaResult.prominentPollutant || (pm25 ? 'PM2.5' : 'PM10'),
    cpcb:             cpcbResult,
    epa:              epaResult,
    pollutants,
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
  const no2  = findPollutant(measurements, 'no2');
  const o3   = findPollutant(measurements, 'o3');
  const coRaw = findPollutant(measurements, 'co');
  const co = convertCoMeasurement(coRaw);
  const so2  = findPollutant(measurements, 'so2');
  const nh3  = findPollutant(measurements, 'nh3');

  const pollutants = { pm25, pm10, no2, o3, co, so2, nh3 };
  const aqi  = calculateCompositeAQI(pm25, pm10);
  const cpcbResult = calculateCpcbAQI(pollutants);
  const epaResult  = calculateEpaAQI(pollutants);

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
    prominentPollutant: cpcbResult.prominentPollutant || epaResult.prominentPollutant || (pm25 ? 'PM2.5' : 'PM10'),
    cpcb:            cpcbResult,
    epa:             epaResult,
    pollutants,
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
