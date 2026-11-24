/**
 * weatherService.js
 * Resilient wrapper for OpenWeatherMap Current Weather API (data/2.5/weather).
 * Docs: https://openweathermap.org/current
 *
 * Strict reliability and accuracy guarantees:
 *  - API key is NEVER sent to the frontend or browser
 *  - Uses reusable API client with TTL caching and in-flight request coalescing
 *  - Configurable timeouts and exponential backoff retry for network/5xx errors
 *  - Non-retrying immediate failure on auth (401/403) and validation errors
 *  - Response validation: confirms critical payload fields exist before consumption
 *  - Freshness tracking: marks weather observations older than 3 hours as stale
 */

import { AppError } from '../utils/errors.js';
import { createApiClient } from '../utils/apiClient.js';

const OPENWEATHER_BASE_URL = 'https://api.openweathermap.org/data/2.5';
const OPENWEATHER_TIMEOUT = parseInt(process.env.OPENWEATHER_TIMEOUT_MS, 10) || 8000;
const OPENWEATHER_CACHE_TTL = parseInt(process.env.OPENWEATHER_CACHE_TTL_MS, 10) || 10 * 60 * 1000; // 10 min

// ── API Key Guard ─────────────────────────────────────────────────────────────
function requireApiKey() {
  const key = process.env.OPENWEATHER_API_KEY?.trim();
  if (!key) {
    throw new AppError('OpenWeather API key is not configured in backend/.env', 503, 'KEY_MISSING');
  }
  return key;
}

// ── Resilient OpenWeather API Client ──────────────────────────────────────────
export const weatherClient = createApiClient({
  name: 'OpenWeather',
  baseURL: OPENWEATHER_BASE_URL,
  defaultTimeout: OPENWEATHER_TIMEOUT,
  cacheTTLMs: OPENWEATHER_CACHE_TTL,
  maxRetries: 2,
  baseRetryDelayMs: 500,
});

// ── Response Validator ────────────────────────────────────────────────────────
function validateWeatherResponse(data) {
  if (!data || typeof data !== 'object') {
    throw new AppError('Empty or invalid response from OpenWeather', 502, 'INVALID_RESPONSE');
  }
  if (!data.main || typeof data.main.temp !== 'number') {
    throw new AppError('Missing essential temperature data in OpenWeather response', 502, 'INVALID_RESPONSE');
  }
  if (!Array.isArray(data.weather) || data.weather.length === 0) {
    throw new AppError('Missing weather condition data in OpenWeather response', 502, 'INVALID_RESPONSE');
  }
  return data;
}

// ── Weather Condition → Emoji ─────────────────────────────────────────────────
function weatherIcon(id) {
  if (!id) return '🌡️';
  const n = parseInt(id, 10);
  if (n >= 200 && n < 300) return '⛈️';
  if (n >= 300 && n < 400) return '🌦️';
  if (n >= 500 && n < 600) return '🌧️';
  if (n >= 600 && n < 700) return '❄️';
  if (n >= 700 && n < 800) return '🌫️';
  if (n === 800)            return '☀️';
  if (n === 801 || n === 802) return '⛅';
  return '☁️';
}

// ── Data Freshness Calculation ────────────────────────────────────────────────
export function calculateWeatherFreshness(dtSeconds) {
  if (!dtSeconds) {
    return { isStale: false, freshness: 'fresh', ageMinutes: 0 };
  }
  const date = new Date(dtSeconds * 1000);
  const ageMs = Date.now() - date.getTime();
  const ageMinutes = Math.round(ageMs / (1000 * 60));
  const ageHours = Math.round((ageMs / (1000 * 60 * 60)) * 10) / 10;

  // Stale threshold: weather observations > 3 hours old
  const isStale = ageMs > 3 * 60 * 60 * 1000;
  let freshness = 'fresh';
  if (ageMs > 6 * 60 * 60 * 1000) {
    freshness = 'very_stale';
  } else if (ageMs > 3 * 60 * 60 * 1000) {
    freshness = 'stale';
  } else if (ageMs > 60 * 60 * 1000) {
    freshness = 'moderate';
  }

  return { isStale, freshness, ageMinutes: Math.max(0, ageMinutes), ageHours: Math.max(0, ageHours) };
}

// ── Normalizer ────────────────────────────────────────────────────────────────
function normalizeWeatherData(data) {
  validateWeatherResponse(data);

  const w = data.weather[0];
  const freshnessInfo = calculateWeatherFreshness(data.dt);
  const measurementTime = data.dt ? new Date(data.dt * 1000).toISOString() : new Date().toISOString();

  return {
    city:        data.name || 'Unknown',
    location:    data.name || 'Unknown',
    country:     data.sys?.country || '',
    coordinates: {
      latitude:  data.coord?.lat ?? null,
      longitude: data.coord?.lon ?? null,
      lat:       data.coord?.lat ?? null,
      lon:       data.coord?.lon ?? null,
    },
    temperature:    `${Math.round(data.main.temp)}°C`,
    temperatureRaw:  Math.round(data.main.temp),
    feelsLike:   `${Math.round(data.main.feels_like)}°C`,
    tempMin:     `${Math.round(data.main.temp_min)}°C`,
    tempMax:     `${Math.round(data.main.temp_max)}°C`,
    humidity:    `${data.main.humidity}%`,
    humidityRaw:  data.main.humidity,
    pressure:    `${data.main.pressure} hPa`,
    windSpeed:   data.wind?.speed != null ? `${(data.wind.speed * 3.6).toFixed(1)} km/h` : '—',
    windDeg:     data.wind?.deg ?? null,
    windGust:    data.wind?.gust != null ? `${(data.wind.gust * 3.6).toFixed(1)} km/h` : null,
    visibility:  data.visibility != null ? `${(data.visibility / 1000).toFixed(1)} km` : '—',
    cloudiness:  `${data.clouds?.all ?? 0}%`,
    condition:   w.description || '',
    conditionId: w.id,
    icon:        weatherIcon(w.id),
    iconCode:    w.icon,
    sunrise:     data.sys?.sunrise ? new Date(data.sys.sunrise * 1000).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : null,
    sunset:      data.sys?.sunset  ? new Date(data.sys.sunset  * 1000).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : null,
    timezone:    data.timezone,
    source:      'OpenWeatherMap',
    sourceUrl:   'https://openweathermap.org',
    fetchedAt:   new Date().toISOString(),
    lastUpdated: new Date().toISOString(),
    measurementTime,
    isStale:     freshnessInfo.isStale,
    freshness:   freshnessInfo.freshness,
    ageMinutes:  freshnessInfo.ageMinutes,
    isLive:      true,
    isDemo:      false,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// PUBLIC API
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Get current weather for a city name.
 */
export async function getWeatherByCity(city) {
  const appid = requireApiKey();

  const rawData = await weatherClient.get('/weather', {
    params: {
      q:     city,
      appid,
      units: 'metric',
      lang:  'en',
    },
  });

  return normalizeWeatherData(rawData);
}

/**
 * Get weather by geographic coordinates.
 */
export async function getWeatherByCoords(lat, lon) {
  const appid = requireApiKey();

  const rawData = await weatherClient.get('/weather', {
    params: {
      lat,
      lon,
      appid,
      units: 'metric',
      lang:  'en',
    },
  });

  return normalizeWeatherData(rawData);
}
