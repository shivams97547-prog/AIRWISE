/**
 * test-phase2-cpcb-aqi.js
 * Comprehensive unit test suite for Official CPCB NAQI and multi-pollutant EPA calculations.
 */

import assert from 'assert';
import {
  calculateCpcbSubIndex,
  calculateEpaSubIndex,
  calculateCpcbAQI,
  calculateEpaAQI,
  calculateCompositeAQI,
  getCpcbCategory,
} from '../src/utils/aqiEngine.js';

console.log('Starting Phase 2 CPCB & Multi-Pollutant AQI Test Suite...\n');

let passed = 0;
let failed = 0;

function test(description, fn) {
  try {
    fn();
    console.log(`  ✅ [PASS] ${description}`);
    passed++;
  } catch (err) {
    console.error(`  ❌ [FAIL] ${description}`);
    console.error(`     Error: ${err.message}`);
    failed++;
  }
}

// ── 1. CPCB Breakpoint Interpolation ─────────────────────────────────────────
console.log('--- 1. CPCB Breakpoint Interpolation ---');

test('CPCB PM2.5 Good range (0-30 µg/m³ -> 0-50 AQI)', () => {
  assert.strictEqual(calculateCpcbSubIndex('pm25', 15), 25);
  assert.strictEqual(calculateCpcbSubIndex('pm25', 30), 50);
});

test('CPCB PM2.5 Moderate range (61-90 µg/m³ -> 101-200 AQI)', () => {
  const idx = calculateCpcbSubIndex('pm25', 75);
  assert(idx >= 140 && idx <= 160, `Expected around 150, got ${idx}`);
});

test('CPCB PM10 Good range (0-50 µg/m³ -> 0-50 AQI)', () => {
  assert.strictEqual(calculateCpcbSubIndex('pm10', 25), 25);
  assert.strictEqual(calculateCpcbSubIndex('pm10', 50), 50);
});

test('CPCB NO2 Moderate range (81-180 µg/m³ -> 101-200 AQI)', () => {
  const idx = calculateCpcbSubIndex('no2', 130);
  assert(idx >= 145 && idx <= 155, `Expected around 150, got ${idx}`);
});

test('CPCB CO Sub-index calculation (in mg/m³)', () => {
  assert.strictEqual(calculateCpcbSubIndex('co', 0.5), 25);
  assert.strictEqual(calculateCpcbSubIndex('co', 1.0), 50);
});

// ── 2. CPCB Minimum Data Criteria Enforcement ────────────────────────────────
console.log('\n--- 2. CPCB Minimum Data Criteria ---');

test('CPCB rejects calculation when fewer than 3 pollutants are present', () => {
  const result = calculateCpcbAQI({
    pm25: { value: 45 },
    pm10: { value: 85 },
  });
  assert.strictEqual(result.isOfficial, false);
  assert.strictEqual(result.aqi, null);
  assert(result.notice.includes('requires at least 3 pollutants'));
});

test('CPCB rejects calculation when 3 pollutants are present but neither PM2.5 nor PM10 is included', () => {
  const result = calculateCpcbAQI({
    no2: { value: 60 },
    so2: { value: 20 },
    co:  { value: 1.2 },
  });
  assert.strictEqual(result.isOfficial, false);
  assert.strictEqual(result.aqi, null);
  assert.strictEqual(result.hasParticulate, false);
});

test('CPCB succeeds when at least 3 pollutants with PM2.5 are present', () => {
  const result = calculateCpcbAQI({
    pm25: { value: 55 },  // Satisfactory: around 92
    no2:  { value: 35 },  // Good: around 44
    so2:  { value: 25 },  // Good: around 31
  });
  assert.strictEqual(result.isOfficial, true);
  assert(result.aqi > 0);
  assert.strictEqual(result.prominentPollutant, 'PM25');
  assert.strictEqual(result.status.label, 'Satisfactory');
});

test('CPCB correctly identifies prominent pollutant', () => {
  const result = calculateCpcbAQI({
    pm25: { value: 20 },  // Good: ~33
    pm10: { value: 40 },  // Good: 40
    no2:  { value: 150 }, // Moderate: ~170 (Dominant!)
    so2:  { value: 20 },
  });
  assert.strictEqual(result.isOfficial, true);
  assert.strictEqual(result.prominentPollutant, 'NO2');
});

// ── 3. Multi-pollutant EPA Calculations ──────────────────────────────────────
console.log('\n--- 3. EPA Multi-pollutant Calculations ---');

test('EPA calculates AQI from PM2.5 and PM10', () => {
  const result = calculateEpaAQI({
    pm25: { value: 35.4 }, // 100
    pm10: { value: 54 },   // 50
  });
  assert.strictEqual(result.aqi, 100);
  assert.strictEqual(result.prominentPollutant, 'PM25');
});

test('EPA calculates AQI when Ozone is dominant', () => {
  const result = calculateEpaAQI({
    pm25: { value: 10 },   // Good
    o3:   { value: 95 },   // Unhealthy for Sensitive: ~174
  });
  assert(result.aqi > 100);
  assert.strictEqual(result.prominentPollutant, 'O3');
});

// ── 4. Backward Compatibility ────────────────────────────────────────────────
console.log('\n--- 4. Legacy Compatibility ---');

test('calculateCompositeAQI maintains existing EPA behavior', () => {
  assert.strictEqual(calculateCompositeAQI(null, null), null);
  assert.strictEqual(calculateCompositeAQI({ value: 0 }, null), 0);
  assert.strictEqual(calculateCompositeAQI({ value: 12.0 }, null), 50);
  assert.strictEqual(calculateCompositeAQI({ value: 35.4 }, null), 100);
});

console.log('\n======================================================');
console.log(`CPCB & EPA AQI TEST RESULTS: ${passed}/${passed + failed} PASSED (${failed} FAILED)`);
console.log('======================================================\n');

if (failed > 0) process.exit(1);
