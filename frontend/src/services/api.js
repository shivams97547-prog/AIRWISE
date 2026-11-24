/**
 * services/api.js
 * ──────────────────────────────────────────────────────────────────────────────
 * Thin API client — all calls route through the Vite dev-proxy (/api → :5001)
 * or the same origin in production.
 *
 * IMPORTANT: No API keys ever appear here. Keys live in backend/.env only.
 * ──────────────────────────────────────────────────────────────────────────────
 */

const BASE = '/api';

// ── Core fetch wrapper ────────────────────────────────────────────────────────
async function request(path, options = {}) {
  const token = localStorage.getItem('airwise_token');
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  let res;
  try {
    res = await fetch(`${BASE}${path}`, { ...options, headers });
  } catch (networkErr) {
    // Fetch itself threw — backend is not reachable
    const err = new Error('Cannot reach the AIRWISE backend. Is it running on port 5001?');
    err.status = 0;
    err.code   = 'NETWORK_ERROR';
    throw err;
  }

  const json = await res.json().catch(() => ({
    ok:    false,
    error: 'Server returned a non-JSON response',
    code:  'PARSE_ERROR',
  }));

  if (!res.ok) {
    const err = new Error(json.error || `HTTP ${res.status}`);
    err.status = res.status;
    err.code   = json.code || 'HTTP_ERROR';
    throw err;
  }

  return json;
}

// ── Air Quality (OpenAQ v3) ───────────────────────────────────────────────────
export const airQualityApi = {
  /** Latest AQI + pollutants for a city name */
  getCurrent:  (city)             => request(`/air-quality/current?city=${encodeURIComponent(city)}`),
  /** Search stations by city/name query */
  search:      (q)                => request(`/air-quality/search?q=${encodeURIComponent(q)}`),
  /** Full measurements for one station id */
  getLocation: (id)               => request(`/air-quality/location/${encodeURIComponent(id)}`),
  /** Historical AQI records stored from past fetches (requires MongoDB) */
  getHistory:  (city, limit = 50) => request(`/air-quality/history?city=${encodeURIComponent(city)}&limit=${limit}`),
  /** Countries that have monitoring stations */
  getCountries: ()                => request('/air-quality/countries'),
};

// ── Weather (OpenWeatherMap) ──────────────────────────────────────────────────
export const weatherApi = {
  /** Current weather by city name */
  getCurrent:    (city)       => request(`/weather/current?city=${encodeURIComponent(city)}`),
  /** Current weather by coordinates (browser geolocation) */
  getByCoords:   (lat, lon)   => request(`/weather/current?lat=${lat}&lon=${lon}`),
};

// ── AI (Google Gemini via backend) ────────────────────────────────────────────
export const aiApi = {
  /**
   * Get 3-5 AI recommendations based on the current AQI + weather context.
   * @param {object} ctx — { city, aqi, status, pollutants, weather, source, fetchedAt }
   */
  getRecommendations: (ctx) =>
    request('/ai/recommendations', { method: 'POST', body: JSON.stringify(ctx) }),

  /**
   * Send a chat message to AIRWISE AI.
   * @param {string}   message  — user's question
   * @param {object[]} history  — [{role:'user'|'assistant', text}]
   * @param {object}   context  — current AQI/weather snapshot (optional)
   */
  chat: (message, history = [], context = {}) =>
    request('/ai/chat', { method: 'POST', body: JSON.stringify({ message, history, context }) }),
};

// ── Auth & Profile ────────────────────────────────────────────────────────────
export const authApi = {
  register: (name, email, password) =>
    request('/auth/register', { method: 'POST', body: JSON.stringify({ name, email, password }) }),
  login: (email, password) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  getProfile: () =>
    request('/auth/profile'),
  updateProfile: (profileData) =>
    request('/auth/profile', { method: 'PUT', body: JSON.stringify(profileData) }),
  resetSensitivityPreferences: () =>
    request('/auth/profile/preferences', { method: 'DELETE' }),
};

// ── Health & diagnostics ──────────────────────────────────────────────────────
export const healthApi = {
  /** Checks backend status + which API keys are configured (never reveals the keys) */
  check: () => request('/health'),
  /** Test each API key — safe, never exposes key values */
  testAll:        () => request('/test/all'),
  testOpenAQ:     () => request('/test/openaq'),
  testOpenWeather: () => request('/test/openweather'),
  testGemini:     () => request('/test/gemini'),
};
