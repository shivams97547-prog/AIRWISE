/**
 * geminiService.js
 * Resilient, verified wrapper for Google Gemini Generative AI API.
 * Docs: https://ai.google.dev/api/generate-content
 *
 * Reliability & Safety rules:
 *  - API key stays exclusively on backend server.
 *  - Model ID is configurable via GEMINI_MODEL and dynamically verified against project capabilities.
 *  - Does NOT blindly assume gemini-1.5-flash is available; verifies models list and falls back cleanly.
 *  - Controlled retries with exponential backoff on transient 5xx/timeouts/rate-limits.
 *  - Strict data grounding: forbidden from inventing AQI, pollutants, or weather numbers.
 *  - Distinguishes measured data, educational concepts, and AI suggestions.
 *  - STRICT MEDICAL SAFETY: No medical diagnosis, treatment plans, or guaranteed health outcomes.
 *  - Deterministic educational fallback when Gemini is offline, missing key, or rate-limited.
 */

import axios from 'axios';
import { AppError } from '../utils/errors.js';
import { logger } from '../utils/logger.js';

const GEMINI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta';
const DEFAULT_MODEL = process.env.GEMINI_MODEL?.trim() || 'gemini-1.5-flash';
const TIMEOUT_MS = parseInt(process.env.GEMINI_TIMEOUT_MS, 10) || 15000;

// Model verification cache (refreshed every 30 minutes)
let verifiedModelCache = {
  model: null,
  verifiedAt: 0,
};

// ── API Key Guard ─────────────────────────────────────────────────────────────
export function requireApiKey() {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) {
    throw new AppError('Gemini API key is not configured in backend/.env', 503, 'KEY_MISSING');
  }
  return key;
}

// ── Dynamic Model Verification & Fallback ─────────────────────────────────────
/**
 * Verifies whether the configured GEMINI_MODEL is available for this API project.
 * If not, discovers and selects an available model that supports `generateContent`.
 */
export async function getVerifiedModel(key, forceRefresh = false) {
  const now = Date.now();
  if (!forceRefresh && verifiedModelCache.model && (now - verifiedModelCache.verifiedAt < 30 * 60 * 1000)) {
    return verifiedModelCache.model;
  }

  const requestedModel = process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;

  try {
    const res = await axios.get(`${GEMINI_BASE_URL}/models`, {
      params: { key },
      timeout: 5000,
    });

    const models = res.data?.models || [];
    const usableModels = models
      .filter(m => (m.supportedGenerationMethods || []).includes('generateContent'))
      .map(m => m.name.replace(/^models\//, ''));

    // 1. Check if configured model is available
    if (usableModels.includes(requestedModel)) {
      verifiedModelCache = { model: requestedModel, verifiedAt: now };
      return requestedModel;
    }

    // 2. Fallback search among preferred models
    const preferenceList = ['gemini-1.5-flash', 'gemini-2.0-flash', 'gemini-1.5-flash-8b', 'gemini-1.5-pro', 'gemini-pro'];
    const fallback = preferenceList.find(p => usableModels.includes(p)) || usableModels[0] || requestedModel;

    logger.info('Gemini', 'MODEL_FALLBACK_SELECTED', {
      requestedModel,
      selectedFallback: fallback,
      availableCount: usableModels.length,
    });

    verifiedModelCache = { model: fallback, verifiedAt: now };
    return fallback;
  } catch (err) {
    logger.warn('Gemini', 'MODEL_LIST_QUERY_FAILED', {
      errorMessage: err.message,
      usingFallback: requestedModel,
    });
    // If listing fails (e.g. offline/timeout), use the requested model
    return requestedModel;
  }
}

// ── Error mapper ──────────────────────────────────────────────────────────────
function handleGeminiError(err, context = '') {
  const status = err.response?.status;
  const msg    = err.response?.data?.error?.message;

  if (err.code === 'ECONNABORTED' || err.code === 'ERR_NETWORK') {
    throw new AppError(`Gemini request timed out (${context || 'AI generation'})`, 504, 'UPSTREAM_TIMEOUT');
  }
  if (status === 400) {
    throw new AppError(`Invalid request to Gemini: ${msg || 'Bad request parameters'}`, 400, 'BAD_REQUEST');
  }
  if (status === 401 || status === 403) {
    throw new AppError('Invalid or unauthorized Gemini API key', 502, 'INVALID_API_KEY');
  }
  if (status === 404) {
    throw new AppError(`Gemini model not found or unavailable for this project: ${msg || 'Model 404'}`, 404, 'MODEL_NOT_FOUND');
  }
  if (status === 429) {
    throw new AppError('Gemini quota or rate limit exceeded — please try again shortly', 429, 'RATE_LIMITED');
  }
  if (status === 503) {
    throw new AppError('Gemini service temporarily overloaded or unavailable', 503, 'UPSTREAM_UNAVAILABLE');
  }

  throw new AppError(
    msg || `Gemini error: ${err.message}`,
    status || 502,
    'UPSTREAM_ERROR',
  );
}

// ── Strict System Instructions & Guardrails ──────────────────────────────────
export const SYSTEM_INSTRUCTIONS = `
You are AIRWISE AI, an environmental air quality intelligence assistant built into the AIRWISE platform.

CORE PRINCIPLES & STRICT BOUNDARIES:
1. DATA ACCURACY: NEVER invent, estimate, predict, or guess AQI values, PM2.5, PM10, ozone, NO2, temperature, humidity, or any numerical sensor readings.
2. ABSOLUTE GROUNDING: Only refer to measurements explicitly provided in the verified context. If an AQI or pollutant field is listed as "unavailable" or "unknown", explicitly state that ground sensor data is currently unavailable for that location.
3. THREE-TIER CONTENT DISTINCTION:
   - Clearly label measured live readings as verified sensor telemetry.
   - Frame environmental mechanisms (e.g. thermal inversion, particulate penetration) as general educational information.
   - Present daily advice as AI-generated suggestions.
4. MEDICAL SAFETY & DISCLAIMER:
   - NEVER provide medical diagnoses, clinical treatment instructions, prescription advice, or guaranteed health outcomes.
   - User profile settings (e.g. sensitivity to asthma, allergies, children, seniors) are user-reported awareness preferences, NOT medical records or diagnoses.
   - For any respiratory symptoms, chest discomfort, or medical concerns, always instruct the user to consult a licensed healthcare professional.
5. NO UNSUPPORTED FORECASTS: AIRWISE reports current verified telemetry; do not fabricate future hourly predictions without verified forecast feeds.
6. TONE & LANGUAGE: Practical, calm, scientifically grounded, and concise. Respond in the language used by the user (English, Hindi, or Bengali).
`.trim();

// ── Fallback Generators (Safe, Deterministic Educational Guidance) ─────────────
export function generateFallbackRecommendations(context) {
  const aqi = typeof context.aqi === 'number' ? context.aqi : null;

  if (aqi == null) {
    return [
      { type: 'info', text: 'Live sensor telemetry is currently unavailable for this station. Check indoor ventilation and local municipal updates.' },
      { type: 'tip',  text: 'Keep windows closed during peak vehicle transit hours (7-9 AM, 6-8 PM) as a baseline particulate safeguard.' },
      { type: 'info', text: 'Educational Note: Fine PM2.5 particles penetrate deep into the alveolar region; consider certified True HEPA filtration indoors.' },
    ];
  }

  if (aqi <= 50) {
    return [
      { type: 'tip',  text: 'Air quality is satisfactory. Ideal conditions for outdoor recreation, exercise, and natural ventilation.' },
      { type: 'info', text: 'Measured particulate levels meet standard clean air environmental safety guidelines.' },
      { type: 'tip',  text: 'Open windows to allow fresh cross-ventilation and circulate indoor air.' },
    ];
  }

  if (aqi <= 100) {
    return [
      { type: 'info', text: 'Air quality is acceptable. Exceptionally sensitive individuals may consider moderating prolonged heavy outdoor exertion.' },
      { type: 'tip',  text: 'Check home air purifier pre-filters and keep ventilation balanced.' },
      { type: 'info', text: 'Educational Note: Moderate AQI may carry localized dust or pollen spikes near high-traffic corridors.' },
    ];
  }

  if (aqi <= 150) {
    return [
      { type: 'warn', text: 'Unhealthy for sensitive groups. Children, elderly individuals, and those with respiratory sensitivities should reduce intense outdoor activity.' },
      { type: 'tip',  text: 'Run indoor air purifiers with True HEPA filters on medium-high speed.' },
      { type: 'info', text: 'Plan cleaner commuting routes away from congested arterial traffic where vehicle exhaust concentrates.' },
    ];
  }

  return [
    { type: 'warn', text: 'Elevated pollution levels detected. Avoid strenuous outdoor activities and keep windows tightly sealed.' },
    { type: 'tip',  text: 'Wear a well-fitted N95 / KN95 respirator mask if outdoor travel is unavoidable.' },
    { type: 'warn', text: 'Run indoor air purifiers continuously and hydrate regularly. Consult a physician for persistent respiratory discomfort.' },
  ];
}

export function generateFallbackChatReply(userMessage, context = {}) {
  const city = context.city || 'your area';
  const aqiText = context.aqi != null ? `Current verified AQI for ${city} is ${context.aqi} (${context.status?.label || 'reporting'}).` : `Live ground telemetry for ${city} is currently unavailable.`;

  return (
    `**[AIRWISE Offline Guidance System]**\n\n` +
    `${aqiText}\n\n` +
    `*Measured Telemetry*: Telemetry grounded in OpenAQ/OpenWeather monitors when available.\n` +
    `*General Educational Guidance*: Fine particulate matter (PM2.5) consists of microscopic combustion particles (<2.5 µm) that bypass upper nasal defenses. In elevated pollution, maintaining sealed indoor air with True HEPA purifiers and wearing certified N95 respirators outdoors helps limit inhalation exposure.\n` +
    `*Medical Disclaimer*: This information is provided for environmental awareness only and is not a medical diagnosis or treatment plan. For specific health symptoms, always consult a qualified healthcare professional.`
  );
}

// ── Execute Gemini Request with Controlled Retry ──────────────────────────────
async function executeGeminiRequest(endpoint, payload, attempt = 0) {
  try {
    const res = await axios.post(endpoint, payload, { timeout: TIMEOUT_MS });
    return res.data;
  } catch (err) {
    const status = err.response?.status;
    const isRetryable =
      attempt < 2 &&
      (err.code === 'ECONNABORTED' || err.code === 'ERR_NETWORK' || status === 503 || (status === 429 && Number(err.response?.headers?.['retry-after']) <= 3));

    if (isRetryable) {
      const delayMs = 600 * Math.pow(2, attempt) + Math.random() * 200;
      logger.info('Gemini', 'RETRYING_REQUEST', { attempt: attempt + 1, delayMs: Math.round(delayMs) });
      await new Promise(r => setTimeout(r, delayMs));
      return executeGeminiRequest(endpoint, payload, attempt + 1);
    }

    handleGeminiError(err, 'generateContent');
  }
}

// ── Helper to extract candidate text ──────────────────────────────────────────
function extractText(data) {
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new AppError('Empty response payload from Gemini', 502, 'EMPTY_RESPONSE');
  return text.trim();
}

function stripFences(text) {
  return text.replace(/```json?\n?/g, '').replace(/```/g, '').trim();
}

// ─────────────────────────────────────────────────────────────────────────────
// PUBLIC API
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Generate AI recommendations based on verified AIRWISE data.
 */
export async function getRecommendations(context = {}) {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) {
    return {
      recommendations: generateFallbackRecommendations(context),
      model: 'baseline-expert-rules',
      fetchedAt: new Date().toISOString(),
      isAI: false,
      isFallback: true,
      notice: 'Gemini API key is not configured. Serving verified baseline environmental rules.',
    };
  }

  try {
    const activeModel = await getVerifiedModel(key);
    const endpoint = `${GEMINI_BASE_URL}/models/${activeModel}:generateContent?key=${key}`;

    const prompt = `
${SYSTEM_INSTRUCTIONS}

VERIFIED AIRWISE DATA SNAPSHOT (Do NOT invent numbers):
- Location: ${context.city || 'unspecified'}
- Station: ${context.station || 'regional sensor hub'}
- Verified AQI: ${context.aqi ?? 'Data unavailable'}
- Status Category: ${context.status?.label ?? 'Data unavailable'}
- PM2.5: ${context.pollutants?.pm25?.value ? `${context.pollutants.pm25.value} ${context.pollutants.pm25.unit || 'µg/m³'}` : 'Data unavailable'}
- PM10:  ${context.pollutants?.pm10?.value ? `${context.pollutants.pm10.value} ${context.pollutants.pm10.unit || 'µg/m³'}` : 'Data unavailable'}
- Weather: ${context.weather?.condition ?? '—'}, Temp: ${context.weather?.temperature ?? '—'}, Humidity: ${context.weather?.humidity ?? '—'}
- Telemetry Source: ${context.source ?? 'OpenAQ v3'}
- Observation Time: ${context.measurementTime || context.fetchedAt || 'Recent'}
- Stale Status: ${context.isStale ? 'Warning: Station data is stale (>6h old)' : 'Fresh telemetry'}

Based ONLY on the verified data above:
Provide 3-5 concise, practical daily recommendations for general citizens.
Clearly distinguish measured facts from AI suggestions.
Never provide medical diagnosis or treatment instructions.
Format STRICTLY as a JSON array (no markdown code blocks, no extra text):
[{"type":"tip|warn|info","text":"recommendation text here"}]
`.trim();

    const data = await executeGeminiRequest(endpoint, {
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.25,
        maxOutputTokens: 600,
        topP: 0.8,
      },
    });

    const rawText = extractText(data);
    const cleaned = stripFences(rawText);

    let recommendations;
    try {
      recommendations = JSON.parse(cleaned);
      if (!Array.isArray(recommendations) || recommendations.length === 0) {
        throw new Error('Invalid recommendations array');
      }
      recommendations = recommendations
        .filter(r => r && typeof r.text === 'string' && r.text.trim())
        .map(r => ({
          type: ['tip', 'warn', 'info'].includes(r.type) ? r.type : 'info',
          text: r.text.trim(),
        }));
    } catch {
      recommendations = generateFallbackRecommendations(context);
    }

    return {
      recommendations,
      model: activeModel,
      fetchedAt: new Date().toISOString(),
      isAI: true,
      isFallback: false,
    };
  } catch (err) {
    logger.warn('Gemini', 'RECOMMENDATIONS_FALLBACK_TRIGGERED', { message: err.message });
    return {
      recommendations: generateFallbackRecommendations(context),
      model: 'baseline-expert-rules',
      fetchedAt: new Date().toISOString(),
      isAI: false,
      isFallback: true,
      notice: `Gemini unavailable (${err.message}). Displaying calibrated baseline environmental guidance.`,
    };
  }
}

/**
 * Chat with the AIRWISE AI assistant.
 */
export async function chat(userMessage, history = [], context = {}) {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) {
    return {
      reply: generateFallbackChatReply(userMessage, context),
      model: 'baseline-safety-engine',
      fetchedAt: new Date().toISOString(),
      isAI: false,
      isFallback: true,
      notice: 'Gemini API key is not configured in backend/.env. Operating in educational guidance mode.',
    };
  }

  try {
    const activeModel = await getVerifiedModel(key);
    const endpoint = `${GEMINI_BASE_URL}/models/${activeModel}:generateContent?key=${key}`;

    const systemContext = `
${SYSTEM_INSTRUCTIONS}

VERIFIED LIVE TELEMETRY CONTEXT (Do NOT invent numbers; if unavailable, state so):
- City: ${context.city || 'unspecified'}
- Station: ${context.station || 'regional sensor'}
- AQI: ${context.aqi ?? 'Data unavailable'}
- Status: ${context.status?.label ?? 'Data unavailable'}
- Weather: ${context.weather?.condition ?? '—'}, Temp: ${context.weather?.temperature ?? '—'}
- Source: ${context.source ?? 'OpenAQ v3'}
- Stale Flag: ${context.isStale ? 'YES (older than 6 hours)' : 'Fresh'}
`.trim();

    const contents = [
      { role: 'user', parts: [{ text: systemContext }] },
      { role: 'model', parts: [{ text: 'Understood. I will strictly follow all AIRWISE rules, ground my response only in verified data, distinguish measured facts from AI suggestions, and never offer medical diagnoses.' }] },
      ...history.slice(-8).map(h => ({
        role: h.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: String(h.text || '') }],
      })),
      { role: 'user', parts: [{ text: userMessage }] },
    ];

    const data = await executeGeminiRequest(endpoint, {
      contents,
      generationConfig: {
        temperature: 0.4,
        maxOutputTokens: 800,
        topP: 0.85,
      },
      safetySettings: [
        { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_MEDIUM_AND_ABOVE' },
        { category: 'HARM_CATEGORY_HARASSMENT',        threshold: 'BLOCK_MEDIUM_AND_ABOVE' },
      ],
    });

    const reply = extractText(data);

    return {
      reply,
      model: activeModel,
      fetchedAt: new Date().toISOString(),
      isAI: true,
      isFallback: false,
    };
  } catch (err) {
    logger.warn('Gemini', 'CHAT_FALLBACK_TRIGGERED', { message: err.message });
    return {
      reply: generateFallbackChatReply(userMessage, context),
      model: 'baseline-safety-engine',
      fetchedAt: new Date().toISOString(),
      isAI: false,
      isFallback: true,
      notice: `Gemini unavailable (${err.message}). Displaying calibrated environmental guidance.`,
    };
  }
}
