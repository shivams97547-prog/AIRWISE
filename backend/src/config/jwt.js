/**
 * config/jwt.js
 * Single source of truth for JWT configuration, signing, and verification.
 * Enforces security rules:
 *  - Refuses to run in production if JWT_SECRET is missing.
 *  - Generates an ephemeral cryptographically secure secret in development if missing.
 *  - Guarantees signing and verification always use identical secrets.
 */

import crypto from 'crypto';
import { logger } from '../utils/logger.js';

let secret = process.env.JWT_SECRET?.trim();

if (!secret) {
  if (process.env.NODE_ENV === 'production') {
    logger.error('Security', 'FATAL_CONFIG_MISSING', new Error('FATAL: JWT_SECRET must be explicitly set in production environment. Refusing to boot.'));
    process.exit(1);
  } else {
    // In dev/test when unset: generate a cryptographically strong ephemeral secret
    secret = crypto.randomBytes(32).toString('hex');
    logger.warn('Security', 'EPHEMERAL_JWT_SECRET_IN_USE', {
      message: 'JWT_SECRET was not set in environment. Generated an ephemeral in-memory secret for this session.',
    });
  }
}

export const JWT_SECRET = secret;
export const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';
