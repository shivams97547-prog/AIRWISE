// Backend Authentication Middleware – P0 Tests
// Uses Node's built‑in test runner (node:test) and assert.

import { strict as assert } from 'node:assert';
import { test, describe } from 'node:test';
import jwt from 'jsonwebtoken';

// ---------------------------------------------------------------------------
// Test setup – deterministic secret and User model stub
// ---------------------------------------------------------------------------
const TEST_SECRET = 'test-secret';
process.env.JWT_SECRET = TEST_SECRET; // Must be set **before** importing the middleware.

// Dynamically import the middleware and User model after the env var is set.
let protect;
let User;
const mockUser = {
  _id: '12345',
  email: 'test@example.com',
  name: 'Test User',
};

await (async () => {
  const mod = await import('../../middleware/auth.js');
  protect = mod.protect;
  const userMod = await import('../../models/User.js');
  User = userMod.default;
  // Stub User.findById to avoid real DB access and support .select().
  User.findById = (id) => ({
    select: () => Promise.resolve(id === mockUser._id ? mockUser : null),
  });
})();

// Helper to invoke the middleware and capture the result.
function invoke(req) {
  return new Promise((resolve) => {
    const res = {};
    const next = (err) => {
      if (err) resolve({ error: err });
      else resolve({ success: true, user: req.user });
    };
    protect(req, res, next);
  });
}

// ---------------------------------------------------------------------------
// Test cases
// ---------------------------------------------------------------------------

describe('Authentication middleware – error handling', () => {
  test('missing Authorization header', async () => {
    const result = await invoke({ headers: {} });
    assert.ok(result.error);
    assert.equal(result.error.statusCode, 401);
    assert.match(result.error.message, /Not authenticated/i);
  });

  test('malformed JWT', async () => {
    const result = await invoke({ headers: { authorization: 'Bearer not.a.jwt' } });
    assert.ok(result.error);
    assert.equal(result.error.statusCode, 401);
    assert.match(result.error.message, /Invalid token/i);
  });

  test('expired JWT', async () => {
    // Create a token that expires almost immediately.
    const token = jwt.sign({ id: mockUser._id }, TEST_SECRET, { expiresIn: '1s' });
    // Wait for it to expire.
    await new Promise((r) => setTimeout(r, 1500));
    const result = await invoke({ headers: { authorization: `Bearer ${token}` } });
    assert.ok(result.error);
    assert.equal(result.error.statusCode, 401);
    // Verify we received the TokenExpired error code.
    assert.equal(result.error.code, 'TOKEN_EXPIRED');
    assert.match(result.error.message, /Token expired/i);
  });
});

describe('Authentication middleware – success path', () => {
  test('valid JWT populates req.user', async () => {
    const token = jwt.sign({ id: mockUser._id }, TEST_SECRET, { expiresIn: '1h' });
    const result = await invoke({ headers: { authorization: `Bearer ${token}` } });
    assert.ok(result.success);
    assert.deepEqual(result.user, mockUser);
  });
});
