// Phase 1 CO normalization tests
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { convertCoMeasurement } from '../airQualityService.js';

// Helper to build a measurement object similar to what `normMeasurement` returns.
function mk(value, unit) {
  return { value: String(value), unit };
}

// 1. µg/m³ conversion – µ (U+00B5) symbol
test('µg/m³ conversion – micro symbol µ', () => {
  const m = mk(850, 'µg/m³');
  const out = convertCoMeasurement(m);
  assert.ok(out !== null);
  assert.strictEqual(out, 850 / 1000);
});

// 2. µg/m³ conversion – μ (Greek mu) symbol
test('µg/m³ conversion – micro symbol μ (Greek mu)', () => {
  const m = mk(1230, 'μg/m³');
  const out = convertCoMeasurement(m);
  assert.ok(out !== null);
  assert.strictEqual(out, 1230 / 1000);
});

// 3. mg/m³ passthrough – unchanged reference
test('mg/m³ passthrough (no conversion)', () => {
  const m = mk(2.5, 'mg/m³');
  const out = convertCoMeasurement(m);
  // The helper returns the same object when unit already contains "mg"
  assert.strictEqual(out, 2.5);
});

// 4. Missing unit – should be rejected (null)
test('missing unit is treated as unsupported', () => {
  const m = mk(500, undefined);
  const out = convertCoMeasurement(m);
  assert.equal(out, null);
});

// 5. Empty string unit – also reject
test('empty unit string is treated as unsupported', () => {
  const m = mk(500, '');
  const out = convertCoMeasurement(m);
  assert.equal(out, null);
});

// 6. Unsupported unit – reject
test('unsupported unit leads to null', () => {
  const m = mk(500, 'ppm');
  const out = convertCoMeasurement(m);
  assert.equal(out, null);
});

// 7. Non‑numeric value – reject
test('non‑numeric value returns null', () => {
  const m = mk('abc', 'µg/m³');
  const out = convertCoMeasurement(m);
  assert.equal(out, null);
});

// 8. Small positive µg/m³ value retains precision after conversion
test('small positive µg/m³ value retains precision after conversion', () => {
  const m = mk(4.5, 'µg/m³'); // 4.5 µg = 0.0045 mg
  const out = convertCoMeasurement(m);
  assert.ok(out !== null);
  assert.strictEqual(out, 4.5 / 1000);
});

// 9. Double conversion protection – already mg stays unchanged
test('double conversion is prevented (already mg/m³)', () => {
  const m = mk(0.85, 'mg/m³');
  const out = convertCoMeasurement(m);
  assert.strictEqual(out, 0.85);
});