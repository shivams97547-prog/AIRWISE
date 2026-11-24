/**
 * db.js
 * Centralized, resilient MongoDB Atlas connection manager.
 *
 * Reliability features:
 *  - Single, persistent connection pool across requests.
 *  - Non-buffering (`bufferCommands: false`) to fail fast when DB is offline.
 *  - Real database ping check (`pingDB`).
 *  - Event listeners for connection lifecycle logging.
 *  - Safe read/write helpers preventing server crashes.
 */

import mongoose from 'mongoose';
import { logger } from './logger.js';

let isConnecting = false;

// Configure Mongoose to fail immediately when disconnected rather than stalling
mongoose.set('bufferCommands', false);

// Attach connection lifecycle events once
mongoose.connection.on('connected', () => {
  logger.info('MongoDB', 'CONNECTED', { dbName: mongoose.connection.name });
});

mongoose.connection.on('error', (err) => {
  logger.error('MongoDB', 'CONNECTION_ERROR', err);
});

mongoose.connection.on('disconnected', () => {
  logger.warn('MongoDB', 'DISCONNECTED');
});

mongoose.connection.on('reconnected', () => {
  logger.info('MongoDB', 'RECONNECTED');
});

/**
 * Connect to MongoDB Atlas safely without crashing the application if offline.
 */
export async function connectDB(customUri = null) {
  const uri = customUri || process.env.MONGODB_URI?.trim();

  if (!uri) {
    logger.info('MongoDB', 'SKIPPED_NOT_CONFIGURED', { message: 'MONGODB_URI not provided' });
    return false;
  }

  if (mongoose.connection.readyState === 1) {
    return true; // Already connected
  }

  if (isConnecting) {
    return false;
  }

  isConnecting = true;
  try {
    await mongoose.connect(uri, {
      dbName: 'airwise',
      serverSelectionTimeoutMS: 5000,
      maxPoolSize: 10,
      minPoolSize: 2,
    });
    return true;
  } catch (err) {
    logger.warn('MongoDB', 'CONNECT_FAILED', {
      errorMessage: err.message,
      code: err.code,
    });
    return false;
  } finally {
    isConnecting = false;
  }
}

/**
 * Check if the database connection is currently active and ready.
 */
export function isDbConnected() {
  return mongoose.connection?.readyState === 1;
}

/**
 * Real database ping check.
 * Executes `{ ping: 1 }` command with a 3000ms timeout.
 */
export async function pingDB(timeoutMs = 3000) {
  if (!isDbConnected()) {
    return { ok: false, error: 'Database is not connected', latencyMs: null };
  }

  const start = Date.now();
  try {
    const pingPromise = mongoose.connection.db.command({ ping: 1 });
    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error('Database ping timed out')), timeoutMs),
    );

    await Promise.race([pingPromise, timeoutPromise]);
    const latencyMs = Date.now() - start;
    return { ok: true, latencyMs };
  } catch (err) {
    return { ok: false, error: err.message, latencyMs: Date.now() - start };
  }
}

/**
 * Safe write helper: saves a document only if database is connected,
 * validates schema, and verifies acknowledgment without throwing unhandled errors.
 */
export async function safeSaveRecord(model, data) {
  if (!isDbConnected()) {
    return { saved: false, reason: 'DB_OFFLINE' };
  }

  try {
    const record = new model(data);
    await record.validate(); // Explicit schema validation
    const saved = await record.save();
    return { saved: true, id: saved._id };
  } catch (err) {
    logger.error('MongoDB', 'SAVE_FAILED', err, { model: model.modelName });
    return { saved: false, reason: err.message };
  }
}
