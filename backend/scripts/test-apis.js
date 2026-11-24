#!/usr/bin/env node
/**
 * scripts/test-apis.js
 * ──────────────────────────────────────────────────────────────────────────────
 * Run BEFORE wiring the backend to the dashboard.
 * Tests each API key directly — no frontend involved.
 *
 * Usage (from the backend/ directory):
 *   node scripts/test-apis.js
 *
 * What it checks:
 *   1. .env is loaded and keys are present
 *   2. OpenAQ v3  — searches for "London" locations
 *   3. OpenWeather — fetches current weather for London
 *   4. Gemini 1.5 Flash — sends a minimal prompt
 * ──────────────────────────────────────────────────────────────────────────────
 */

import { readFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dir = dirname(fileURLToPath(import.meta.url));

// ── Load .env manually (without dotenv dependency in this script) ─────────────
function loadEnv() {
  try {
    const envPath = resolve(__dir, '../.env');
    const lines = readFileSync(envPath, 'utf8').split('\n');
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq < 0) continue;
      const key = trimmed.slice(0, eq).trim();
      const val = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
      if (key && !process.env[key]) process.env[key] = val;
    }
    console.log('✅  Loaded backend/.env\n');
  } catch {
    console.warn('⚠️   Could not read backend/.env — will use process environment\n');
  }
}

loadEnv();

// ── Colour helpers ────────────────────────────────────────────────────────────
const G = s => `\x1b[32m${s}\x1b[0m`;  // green
const R = s => `\x1b[31m${s}\x1b[0m`;  // red
const Y = s => `\x1b[33m${s}\x1b[0m`;  // yellow
const B = s => `\x1b[1m${s}\x1b[0m`;   // bold

let passed = 0, failed = 0;

function pass(label, detail) {
  passed++;
  console.log(`  ${G('✅')} ${B(label)}: ${detail}`);
}
function fail(label, detail) {
  failed++;
  console.log(`  ${R('❌')} ${B(label)}: ${detail}`);
}
function skip(label, detail) {
  console.log(`  ${Y('⚠️ ')} ${B(label)}: ${detail}`);
}

// ── Test runner ───────────────────────────────────────────────────────────────
async function test(name, fn) {
  console.log(`\n${B('▸')} ${name}`);
  try {
    await fn();
  } catch (e) {
    fail(name, e.message);
  }
}

// ── 1. Environment check ──────────────────────────────────────────────────────
await test('Environment variables', async () => {
  const keys = ['OPENAQ_API_KEY', 'OPENWEATHER_API_KEY', 'GEMINI_API_KEY'];
  for (const k of keys) {
    if (process.env[k]) pass(k, 'set ✓ (value hidden)');
    else skip(k, 'NOT SET — add it to backend/.env');
  }
});

// ── 2. OpenAQ ─────────────────────────────────────────────────────────────────
await test('OpenAQ v3 — location search (London)', async () => {
  const key = process.env.OPENAQ_API_KEY;
  if (!key) { skip('OpenAQ', 'skipped — OPENAQ_API_KEY not set'); return; }

  const url = 'https://api.openaq.org/v3/locations?city=London&limit=3';
  const r = await fetch(url, {
    headers: { 'X-API-Key': key },
    signal:  AbortSignal.timeout(10000),
  });

  if (r.status === 401 || r.status === 403) {
    fail('OpenAQ', `Key rejected — HTTP ${r.status}. Get a free key at https://explore.openaq.org/register`);
    return;
  }
  if (r.status === 429) {
    skip('OpenAQ', 'Rate limited (429). Key is valid but quota exceeded — wait a few minutes.');
    return;
  }
  if (!r.ok) { fail('OpenAQ', `HTTP ${r.status}`); return; }

  const data = await r.json();
  const count = data?.results?.length ?? 0;
  if (count > 0) {
    const first = data.results[0];
    pass('OpenAQ', `${count} station(s) returned — first: "${first.name}" (id: ${first.id})`);
  } else {
    skip('OpenAQ', 'Key works but no results for "London" — API may be filtering');
  }
});

// ── 3. OpenWeather ────────────────────────────────────────────────────────────
await test('OpenWeather — current weather (London)', async () => {
  const key = process.env.OPENWEATHER_API_KEY;
  if (!key) { skip('OpenWeather', 'skipped — OPENWEATHER_API_KEY not set'); return; }

  const url = `https://api.openweathermap.org/data/2.5/weather?q=London&appid=${key}&units=metric`;
  const r = await fetch(url, { signal: AbortSignal.timeout(8000) });

  if (r.status === 401) {
    fail('OpenWeather', 'Key rejected (401). Note: new keys take ~2 hours to activate. Get one at https://home.openweathermap.org/users/sign_up');
    return;
  }
  if (r.status === 429) {
    skip('OpenWeather', 'Rate limited (429). Key valid but quota exceeded.');
    return;
  }
  if (!r.ok) { fail('OpenWeather', `HTTP ${r.status}`); return; }

  const data = await r.json();
  const temp = data?.main?.temp;
  if (temp != null) {
    pass('OpenWeather', `London: ${Math.round(temp)}°C, ${data.weather?.[0]?.description || '—'}`);
  } else {
    fail('OpenWeather', 'No temperature in response');
  }
});

// ── 4. Google Gemini ──────────────────────────────────────────────────────────
await test('Google Gemini 1.5 Flash — minimal prompt', async () => {
  const key = process.env.GEMINI_API_KEY;
  if (!key) { skip('Gemini', 'skipped — GEMINI_API_KEY not set'); return; }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${key}`;
  const body = {
    contents: [{ role: 'user', parts: [{ text: 'Reply with only the word PONG.' }] }],
    generationConfig: { maxOutputTokens: 10, temperature: 0 },
  };

  const r = await fetch(url, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify(body),
    signal:  AbortSignal.timeout(15000),
  });

  if (r.status === 400) {
    const e = await r.json().catch(() => ({}));
    fail('Gemini', `Bad request (400): ${e?.error?.message || 'unknown'}`);
    return;
  }
  if (r.status === 401 || r.status === 403) {
    fail('Gemini', `Key rejected (${r.status}). Get one free at https://aistudio.google.com/app/apikey`);
    return;
  }
  if (r.status === 429) {
    skip('Gemini', 'Rate limited (429). Key is valid but quota exceeded — wait a moment.');
    return;
  }
  if (!r.ok) { fail('Gemini', `HTTP ${r.status}`); return; }

  const data = await r.json();
  const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
  if (reply) {
    pass('Gemini', `Model replied: "${reply}" — model: ${data?.modelVersion || 'gemini-1.5-flash'}`);
  } else {
    fail('Gemini', 'No reply in response — check safety filters');
  }
});

// ── Summary ───────────────────────────────────────────────────────────────────
console.log('\n' + '─'.repeat(60));
console.log(`${B('Results')}: ${G(`${passed} passed`)}  ${failed > 0 ? R(`${failed} failed`) : '0 failed'}`);
if (failed === 0 && passed > 0) {
  console.log(G('\n🎉 All configured APIs are working! You can start the backend.'));
} else if (failed > 0) {
  console.log(R('\n⚠️  Some APIs failed. Fix the issues above before starting the backend.'));
} else {
  console.log(Y('\n📋 No API keys are set yet. Add them to backend/.env and re-run this script.'));
}
console.log('─'.repeat(60) + '\n');
