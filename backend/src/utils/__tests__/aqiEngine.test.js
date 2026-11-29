// AQI Engine test suite for AIRWISE
// Uses Node.js built‑in test and assert modules.
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  calculateCpcbSubIndex,
  calculateEpaSubIndex,
  calculateCpcbAQI,
  calculateEpaAQI,
  calculateCompositeAQI,
  getCpcbCategory,
  getEpaCategory,
} from '../aqiEngine.js';

// Helper linear interpolation (same as engine) for expected values
function expectedSubIndex(conc, bps) {
  if (conc == null || Number.isNaN(conc) || conc < 0) return null;
  const c = parseFloat(conc);
  const maxHigh = bps[bps.length - 1].cHigh;
  const bounded = Math.min(c, maxHigh);
  const bp = bps.find(b => bounded >= b.cLow && bounded <= b.cHigh) || bps[bps.length - 1];
  const sub = ((bp.iHigh - bp.iLow) / (bp.cHigh - bp.cLow)) * (bounded - bp.cLow) + bp.iLow;
  return Math.round(sub);
}

// ---------------------------------------------------------------------------
// 1. CPCB sub‑index calculations – known breakpoints
// ---------------------------------------------------------------------------

test('CPCB pm25 sub‑index at middle of first bracket', () => {
  const val = 15; // µg/m³, between 0‑30
  const expected = expectedSubIndex(val, {
    pm25: [
      { cLow: 0, cHigh: 30, iLow: 0, iHigh: 50 },
      { cLow: 31, cHigh: 60, iLow: 51, iHigh: 100 },
      { cLow: 61, cHigh: 90, iLow: 101, iHigh: 200 },
      { cLow: 91, cHigh: 120, iLow: 201, iHigh: 300 },
      { cLow: 121, cHigh: 250, iLow: 301, iHigh: 400 },
      { cLow: 251, cHigh: 500, iLow: 401, iHigh: 500 },
    ],
  }.pm25);
  const result = calculateCpcbSubIndex('pm25', val);
  assert.strictEqual(result, expected);
});

test('CPCB pm10 sub‑index at upper bound of second bracket', () => {
  const val = 100; // µg/m³, second bracket 51‑100
  const bps = [
    { cLow: 0, cHigh: 50, iLow: 0, iHigh: 50 },
    { cLow: 51, cHigh: 100, iLow: 51, iHigh: 100 },
    { cLow: 101, cHigh: 250, iLow: 101, iHigh: 200 },
    { cLow: 251, cHigh: 350, iLow: 201, iHigh: 300 },
    { cLow: 351, cHigh: 430, iLow: 301, iHigh: 400 },
    { cLow: 431, cHigh: 600, iLow: 401, iHigh: 500 },
  ];
  const expected = expectedSubIndex(val, bps);
  const result = calculateCpcbSubIndex('pm10', val);
  assert.strictEqual(result, expected);
});

test('CPCB CO sub‑index at 0.5 mg/m³ (first bracket)', () => {
  const val = 0.5; // mg/m³
  const bps = [
    { cLow: 0, cHigh: 1.0, iLow: 0, iHigh: 50 },
    { cLow: 1.1, cHigh: 2.0, iLow: 51, iHigh: 100 },
    { cLow: 2.1, cHigh: 10.0, iLow: 101, iHigh: 200 },
    { cLow: 10.1, cHigh: 17.0, iLow: 201, iHigh: 300 },
    { cLow: 17.1, cHigh: 34.0, iLow: 301, iHigh: 400 },
    { cLow: 34.1, cHigh: 50.0, iLow: 401, iHigh: 500 },
  ];
  const expected = expectedSubIndex(val, bps);
  const result = calculateCpcbSubIndex('co', val);
  assert.strictEqual(result, expected);
});

// ---------------------------------------------------------------------------
// 2. EPA sub‑index calculations – known breakpoints
// ---------------------------------------------------------------------------

test('EPA pm25 sub‑index at 6 µg/m³ (first bracket)', () => {
  const val = 6; // µg/m³
  const bps = [
    { cLow: 0, cHigh: 12.0, iLow: 0, iHigh: 50 },
    { cLow: 12.1, cHigh: 35.4, iLow: 51, iHigh: 100 },
    { cLow: 35.5, cHigh: 55.4, iLow: 101, iHigh: 150 },
    { cLow: 55.5, cHigh: 150.4, iLow: 151, iHigh: 200 },
    { cLow: 150.5, cHigh: 250.4, iLow: 201, iHigh: 300 },
    { cLow: 250.5, cHigh: 500.4, iLow: 301, iHigh: 500 },
  ];
  const expected = expectedSubIndex(val, bps);
  const result = calculateEpaSubIndex('pm25', val);
  assert.strictEqual(result, expected);
});

test('EPA O3 sub‑index at 27 ppb (first bracket)', () => {
  const val = 27; // ppb
  const bps = [
    { cLow: 0, cHigh: 54, iLow: 0, iHigh: 50 },
    { cLow: 55, cHigh: 70, iLow: 51, iHigh: 100 },
    { cLow: 71, cHigh: 85, iLow: 101, iHigh: 150 },
    { cLow: 86, cHigh: 105, iLow: 151, iHigh: 200 },
    { cLow: 106, cHigh: 200, iLow: 201, iHigh: 300 },
    { cLow: 201, cHigh: 400, iLow: 301, iHigh: 500 },
  ];
  const expected = expectedSubIndex(val, bps);
  const result = calculateEpaSubIndex('o3', val);
  assert.strictEqual(result, expected);
});

// ---------------------------------------------------------------------------
// 3. Category boundaries – CPCB
// ---------------------------------------------------------------------------

test('CPCB category at boundary values', () => {
  assert.deepStrictEqual(getCpcbCategory(50).label, 'Good');
  assert.deepStrictEqual(getCpcbCategory(51).label, 'Satisfactory');
  assert.deepStrictEqual(getCpcbCategory(100).label, 'Satisfactory');
  assert.deepStrictEqual(getCpcbCategory(101).label, 'Moderate');
  assert.deepStrictEqual(getCpcbCategory(200).label, 'Moderate');
  assert.deepStrictEqual(getCpcbCategory(201).label, 'Poor');
  assert.deepStrictEqual(getCpcbCategory(300).label, 'Poor');
  assert.deepStrictEqual(getCpcbCategory(301).label, 'Very Poor');
  assert.deepStrictEqual(getCpcbCategory(400).label, 'Very Poor');
  assert.deepStrictEqual(getCpcbCategory(401).label, 'Severe');
});

// ---------------------------------------------------------------------------
// 4. Category boundaries – EPA
// ---------------------------------------------------------------------------

test('EPA category at boundary values', () => {
  assert.deepStrictEqual(getEpaCategory(50).label, 'Good');
  assert.deepStrictEqual(getEpaCategory(51).label, 'Moderate');
  assert.deepStrictEqual(getEpaCategory(100).label, 'Moderate');
  assert.deepStrictEqual(getEpaCategory(101).label, 'Unhealthy for Sensitive');
  assert.deepStrictEqual(getEpaCategory(150).label, 'Unhealthy for Sensitive');
  assert.deepStrictEqual(getEpaCategory(151).label, 'Unhealthy');
  assert.deepStrictEqual(getEpaCategory(200).label, 'Unhealthy');
  assert.deepStrictEqual(getEpaCategory(201).label, 'Very Unhealthy');
  assert.deepStrictEqual(getEpaCategory(300).label, 'Very Unhealthy');
  assert.deepStrictEqual(getEpaCategory(301).label, 'Hazardous');
});

// ---------------------------------------------------------------------------
// 5. Composite EPA AQI (pm2.5 vs pm10)
// ---------------------------------------------------------------------------

test('Composite EPA AQI picks higher sub‑index', () => {
  const pm25 = { value: '6' }; // approx 25
  const pm10 = { value: '120' }; // falls in second EPA bracket 55‑154 => approx 79
  const result = calculateCompositeAQI(pm25, pm10);
  // Compute expected using engine helpers
  const expected = Math.max(
    calculateEpaSubIndex('pm25', parseFloat(pm25.value)),
    calculateEpaSubIndex('pm10', parseFloat(pm10.value))
  );
  assert.strictEqual(result, expected);
});

// ---------------------------------------------------------------------------
// 6. CPCB overall AQI with eligibility criteria
// ---------------------------------------------------------------------------

test('CPCB AQI with insufficient pollutants returns meetsCriteria false', () => {
  const pollutants = { pm25: { value: 15 } }; // only one
  const result = calculateCpcbAQI(pollutants);
  assert.strictEqual(result.meetsCriteria, false);
  assert.strictEqual(result.aqi, null);
});

test('CPCB AQI with three pollutants including particulate meets criteria', () => {
  const pollutants = {
    pm25: { value: 15 }, // valid
    no2: { value: 50 },   // valid
    co: { value: 0.5 },   // valid (mg/m³)
  };
  const result = calculateCpcbAQI(pollutants);
  assert.strictEqual(result.meetsCriteria, true);
  // Expected AQI = max of sub‑indices
  const expected = Math.max(
    calculateCpcbSubIndex('pm25', 15),
    calculateCpcbSubIndex('no2', 50),
    calculateCpcbSubIndex('co', 0.5)
  );
  assert.strictEqual(result.aqi, expected);
  // Prominent pollutant should be the one with max index (uppercase)
  const maxKey = Object.entries({
    pm25: calculateCpcbSubIndex('pm25', 15),
    no2: calculateCpcbSubIndex('no2', 50),
    co: calculateCpcbSubIndex('co', 0.5),
  }).reduce((a, b) => (b[1] > a[1] ? b : a))[0].toUpperCase();
  assert.strictEqual(result.prominentPollutant, maxKey);
});

// ---------------------------------------------------------------------------
// 7. Handling of missing / null / zero / negative / non‑numeric inputs
// ---------------------------------------------------------------------------

test('Sub‑index helpers return null for missing or invalid inputs', () => {
  assert.strictEqual(calculateCpcbSubIndex('pm25', null), null);
  assert.strictEqual(calculateCpcbSubIndex('pm25', undefined), null);
  assert.strictEqual(calculateCpcbSubIndex('pm25', ''), null);
  assert.strictEqual(calculateCpcbSubIndex('pm25', -5), null);
  assert.strictEqual(calculateCpcbSubIndex('pm25', 'abc'), null);
});

test('CPCB AQI ignores invalid pollutant entries', () => {
  const pollutants = {
    pm25: { value: 15 },
    no2: { value: -10 }, // invalid, should be ignored
    unknown: { value: 100 }, // not a recognised key
  };
  const result = calculateCpcbAQI(pollutants);
  // Only pm25 is valid, therefore criteria not met
  assert.strictEqual(result.meetsCriteria, false);
  assert.strictEqual(result.subIndices.hasOwnProperty('pm25'), true);
  assert.strictEqual(result.subIndices.hasOwnProperty('no2'), false);
});

// ---------------------------------------------------------------------------
// 8. Invalid pollutant name handling for sub‑index functions
// ---------------------------------------------------------------------------

test('calculateCpcbSubIndex returns null for unknown pollutant name', () => {
  assert.strictEqual(calculateCpcbSubIndex('foobar', 10), null);
});

test('calculateEpaSubIndex returns null for unknown pollutant name', () => {
  assert.strictEqual(calculateEpaSubIndex('foobar', 10), null);
});

// ---------------------------------------------------------------------------
// 9. Legacy composite function consistency with EPA sub‑indices
// ---------------------------------------------------------------------------

test('calculateCompositeAQI matches EPA sub‑indices when both present', () => {
  const pm25 = { value: '8' }; // approx 33
  const pm10 = { value: '60' }; // falls in second EPA bracket => approx 68
  const result = calculateCompositeAQI(pm25, pm10);
  const expected = Math.max(
    calculateEpaSubIndex('pm25', 8),
    calculateEpaSubIndex('pm10', 60)
  );
  assert.strictEqual(result, expected);
});

test('calculateCompositeAQI returns null when both inputs missing', () => {
  const result = calculateCompositeAQI(null, null);
  assert.strictEqual(result, null);
});
