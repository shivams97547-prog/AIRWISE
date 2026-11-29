// hourlyEstimate.test.js
// Node.js built‑in test framework
import test from 'node:test';
import assert from 'node:assert/strict';
import * as service from '../../services/airQualityService.js';

// Helper to replace the client getter temporarily
function mockClient(responses) {
  const original = service.openaqClient.get;
  service.openaqClient.get = async (url, opts = {}) => {
    const key = `${url}|${JSON.stringify(opts.params || {})}`;
    if (key in responses) return responses[key];
    throw new Error(`Unexpected request ${key}`);
  };
  return () => { service.openaqClient.get = original; };
}

// Mock data utilities
function makeLocation(id, sensors = []) {
  return { id, name: `Loc${id}`, sensors, datetimeLast: { utc: new Date().toISOString() } };
}
function makeSensor(id, param) {
  return { id, parameter: { name: param } };
}
function makeHourRow({ from, to, value, unit }) {
  return {
    datetimeFrom: { utc: from },
    datetimeTo:   { utc: to },
    value:        { value },
    parameter:    { units: unit },
  };
}

// Test 1 – unit normalisation treats µg/m³ and μg/m³ the same
test('normaliseUnit treats µ and μ identically via convertCoMeasurement', async () => {
  const { convertCoMeasurement } = await import('../../services/airQualityService.js');
  const out1 = convertCoMeasurement({ value: '1230', unit: 'µg/m³' });
  const out2 = convertCoMeasurement({ value: '1230', unit: 'μg/m³' });
  assert.strictEqual(out1, 1.23);
  assert.strictEqual(out2, 1.23);
});

// Test 2 – successful pagination and valid window for PM2.5
test('hourly estimate PM2.5 with valid pagination and sufficient rows', async t => {
  const now = new Date();
  const windowEnd = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), now.getUTCHours(), 0, 0));
  const rows = [];
  for (let i = 0; i < 16; i++) {
    const from = new Date(windowEnd.getTime() - (24 - i) * 60 * 60 * 1000).toISOString();
    const to   = new Date(windowEnd.getTime() - (23 - i) * 60 * 60 * 1000).toISOString();
    rows.push(makeHourRow({ from, to, value: 10 + i, unit: 'µg/m³' }));
  }

  const responses = {
    // locations search (city & name) – return one location with a PM2.5 sensor
    "/locations|{\"city\":\"TestCity\",\"limit\":10,\"order_by\":\"lastUpdated\",\"sort\":\"desc\"}": {
      results: [makeLocation('loc1', [makeSensor('s1', 'pm25')])]
    },
    "/locations|{\"name\":\"TestCity\",\"limit\":10,\"order_by\":\"lastUpdated\",\"sort\":\"desc\"}": { results: [] },
    // sensor hours – single page, meta complete
    "/sensors/s1/hours|{\"limit\":500,\"page\":1}": {
      meta: { found: 16, limit: 500, page: 1 },
      results: rows,
    },
  };

  const restore = mockClient(responses);
  const result = await service.getHourlyEstimateByCity('TestCity');
  restore();
  assert.ok(!result.cpcb.meetsCriteria, 'CPCB criteria should not be met');
  assert.equal(result.experimental, null, 'No experimental data expected');
});

// Test 3 – pagination missing meta.found should mark experimental CO as incomplete
test('hourly estimate CO with missing meta.found marks incomplete', async t => {
  const responses = {
    "/locations|{\"city\":\"TestCo\",\"limit\":10,\"order_by\":\"lastUpdated\",\"sort\":\"desc\"}": {
      results: [makeLocation('loc2', [makeSensor('co1', 'co')])]
    },
    "/locations|{\"name\":\"TestCo\",\"limit\":10,\"order_by\":\"lastUpdated\",\"sort\":\"desc\"}": { results: [] },
    // CO sensor missing meta.found
    "/sensors/co1/hours|{\"limit\":500,\"page\":1}": {
      meta: { limit: 500, page: 1 },
      results: [],
    },
  };

  const restore = mockClient(responses);
  const result = await service.getHourlyEstimateByCity('TestCo');
  restore();
  assert.ok(result.experimental.co, 'Experimental CO entry should exist');
  assert.equal(result.experimental.co.cpcbCompliant, false);
  assert.equal(result.experimental.co.notice, 'Insufficient data or pagination error');
});

// Test 4 – duplicate timestamp rows are discarded, leading to insufficient rows
test('duplicate hour rows cause insufficient rows', async t => {
  const now = new Date();
  const windowEnd = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), now.getUTCHours(), 0, 0));
  const rows = [];
  // create 8 rows but duplicate the first hour
  for (let i = 0; i < 7; i++) {
    const from = new Date(windowEnd.getTime() - (8 - i) * 60 * 60 * 1000).toISOString();
    const to   = new Date(windowEnd.getTime() - (7 - i) * 60 * 60 * 1000).toISOString();
    rows.push(makeHourRow({ from, to, value: 20, unit: 'µg/m³' }));
  }
  // duplicate hour
  const dupFrom = new Date(windowEnd.getTime() - 8 * 60 * 60 * 1000).toISOString();
  const dupTo   = new Date(windowEnd.getTime() - 7 * 60 * 60 * 1000).toISOString();
  rows.push(makeHourRow({ from: dupFrom, to: dupTo, value: 25, unit: 'µg/m³' }));

  const responses = {
    "/locations|{\"city\":\"DupCity\",\"limit\":10,\"order_by\":\"lastUpdated\",\"sort\":\"desc\"}": {
      results: [makeLocation('loc3', [makeSensor('s3', 'pm25')])]
    },
    "/locations|{\"name\":\"DupCity\",\"limit\":10,\"order_by\":\"lastUpdated\",\"sort\":\"desc\"}": { results: [] },
    "/sensors/s3/hours|{\"limit\":500,\"page\":1}": {
      meta: { found: 8, limit: 500, page: 1 },
      results: rows,
    },
  };

  const restore = mockClient(responses);
  const result = await service.getHourlyEstimateByCity('DupCity');
  restore();
  // PM2.5 should be missing because only 7 distinct rows (<16) -> experimental not used for PM
  assert.ok(!result.cpcb.meetsCriteria, 'CPCB criteria not met due to insufficient rows');
});

// Test 5 – CO conversion from µg/m³ to mg/m³ works and average is computed
test('CO conversion from µg/m³ to mg/m³', async t => {
  const now = new Date();
  const windowEnd = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), now.getUTCHours(), 0, 0));
  const rows = [];
  for (let i = 0; i < 8; i++) {
    const from = new Date(windowEnd.getTime() - (8 - i) * 60 * 60 * 1000).toISOString();
    const to   = new Date(windowEnd.getTime() - (7 - i) * 60 * 60 * 1000).toISOString();
    rows.push(makeHourRow({ from, to, value: 1000, unit: 'µg/m³' })); // 1000 µg = 1 mg
  }
  const responses = {
    "/locations|{\"city\":\"COCity\",\"limit\":10,\"order_by\":\"lastUpdated\",\"sort\":\"desc\"}": {
      results: [makeLocation('loc4', [makeSensor('co2', 'co')])]
    },
    "/locations|{\"name\":\"COCity\",\"limit\":10,\"order_by\":\"lastUpdated\",\"sort\":\"desc\"}": { results: [] },
    "/sensors/co2/hours|{\"limit\":500,\"page\":1}": {
      meta: { found: 8, limit: 500, page: 1 },
      results: rows,
    },
  };
  const restore = mockClient(responses);
  const result = await service.getHourlyEstimateByCity('COCity');
  restore();
  assert.ok(result.experimental.co, 'Experimental CO result should be present');
  // each row converts to 1 mg, average should be 1.00
  assert.equal(result.experimental.co.value, 1);
});
