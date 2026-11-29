// Negative measurement validation tests
import test from 'node:test';
import assert from 'node:assert/strict';
import { convertCoMeasurement } from '../airQualityService.js';
import { calculateCpcbSubIndex } from '../../utils/aqiEngine.js';

// 1. Negative PM2.5 should be rejected (CPCB sub‑index returns null)
test('negative PM2.5 measurement is rejected', () => {
  const result = calculateCpcbSubIndex('pm25', -10);
  assert.equal(result, null);
});

// 2. Negative CO measurement is rejected by convertCoMeasurement
function rawMeasurement(value, unit) { return { value, unit }; }
test('negative CO measurement is rejected', () => {
  const m = rawMeasurement(-0.5, 'mg/m³');
  const out = convertCoMeasurement(m);
  assert.equal(out, null);
});

// 3. Zero measurement remains valid for CO conversion
test('zero CO measurement stays valid', () => {
  const m = rawMeasurement(0, 'mg/m³');
  const out = convertCoMeasurement(m);
  assert.strictEqual(out, 0);
});

// 4. Positive CO conversion unchanged
test('µg/m³ CO conversion still works', () => {
  const m = rawMeasurement(850, 'µg/m³');
  const out = convertCoMeasurement(m);
  assert.strictEqual(out, 0.85);
});
