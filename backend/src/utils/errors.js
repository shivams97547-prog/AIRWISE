/**
 * Centralized error class used across the backend.
 * Attach a numeric `status` and an optional machine-readable `code` so the
 * frontend can distinguish categories (e.g. NOT_FOUND vs UPSTREAM_ERROR).
 */
export class AppError extends Error {
  constructor(message, status = 500, code = 'INTERNAL_ERROR') {
    super(message);
    this.status = status;
    this.statusCode = status;
    this.code   = code;
    this.errorCode = code;
  }
}

/**
 * Wraps an async route handler so we never need try/catch boilerplate.
 */
export const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);
