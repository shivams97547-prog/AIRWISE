import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import rateLimit from 'express-rate-limit';

// ── Load env first ────────────────────────────────────────────────────────────
dotenv.config();

// ── Routes ────────────────────────────────────────────────────────────────────
import airQualityRoutes from './routes/airQuality.js';
import weatherRoutes    from './routes/weather.js';
import aiRoutes         from './routes/ai.js';
import authRoutes       from './routes/auth.js';
import testRoutes       from './routes/test.js';
import { runAllDiagnostics } from './services/diagnosticsService.js';
import { connectDB } from './utils/db.js';
import { logger } from './utils/logger.js';
import './config/jwt.js'; // Validates JWT configuration on boot

const app  = express();
const PORT = process.env.PORT || 5001;

// ── Production Secrets Validation ─────────────────────────────────────────────
if (process.env.NODE_ENV === 'production') {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    logger.error('Security', 'INSUFFICIENT_SECRET', new Error('JWT_SECRET must be at least 32 characters in production'));
    process.exit(1);
  }
}

// ── Core middleware ───────────────────────────────────────────────────────────
app.use(helmet());

const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173,http://127.0.0.1:5173')
  .split(',')
  .map(o => o.trim())
  .filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    // Allow non-browser requests (no origin header, like curl or tests)
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin) || allowedOrigins.includes('*')) {
      return callback(null, true);
    }
    callback(new Error(`Origin ${origin} not permitted by CORS policy`));
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
}));
app.use(express.json({ limit: '20kb' }));
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// ── Rate limiting ─────────────────────────────────────────────────────────────
app.use(rateLimit({
  windowMs:        15 * 60 * 1000, // 15 min
  max:             100,
  standardHeaders: true,
  legacyHeaders:   false,
  message:         { ok: false, error: 'Too many requests — please wait 15 minutes.' },
}));

// ── Health & Diagnostics check ───────────────────────────────────────────────
app.get('/api/health', async (_req, res) => {
  try {
    const diagnostics = await runAllDiagnostics();
    res.json(diagnostics);
  } catch (err) {
    res.status(500).json({
      ok: false,
      status: 'Error',
      serverTimestamp: new Date().toISOString(),
      error: 'Health diagnostics check encountered an unexpected error',
    });
  }
});

// Root route – provides a friendly status for '/' requests
app.get('/', (_req, res) => {
  res.json({ ok: true, message: 'AIRWISE backend is running', version: '0.1.0' });
});

// ── API routes ────────────────────────────────────────────────────────────────
app.use('/api/auth',        authRoutes);
app.use('/api/air-quality', airQualityRoutes);
app.use('/api/weather',     weatherRoutes);
app.use('/api/ai',          aiRoutes);
app.use('/api/test',        testRoutes);  // key validation — development helper

// ── 404 handler ───────────────────────────────────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({ ok: false, error: 'Route not found', code: 'NOT_FOUND' });
});

// ── Global error handler ──────────────────────────────────────────────────────
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, _next) => {
  const status = err.status || err.statusCode || 500;
  const code   = err.code   || err.errorCode  || 'INTERNAL_ERROR';

  logger.error('Express', code, err, {
    path: req.originalUrl,
    method: req.method,
    status,
  });

  const isProduction = process.env.NODE_ENV === 'production';
  const clientMessage = (status >= 500 && isProduction)
    ? 'An unexpected internal server error occurred.'
    : (err.message || 'Internal server error');

  res.status(status).json({
    ok:    false,
    error: clientMessage,
    code,
  });
});

// ── MongoDB connection (reusable connection manager) ─────────────────────────
connectDB();

// ── Start server ──────────────────────────────────────────────────────────────
const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n🚀  AIRWISE backend  →  http://localhost:${PORT}`);
  console.log(`    OpenAQ key:       ${process.env.OPENAQ_API_KEY     ? '✅ set' : '❌ missing (AQI will not work)'}`);
  console.log(`    OpenWeather key:  ${process.env.OPENWEATHER_API_KEY ? '✅ set' : '❌ missing (weather will not work)'}`);
  console.log(`    Gemini key:       ${process.env.GEMINI_API_KEY      ? '✅ set' : '❌ missing (AI features disabled)'}`);
  console.log(`    MongoDB:          ${process.env.MONGODB_URI        ? '✅ configured' : '❌ not set'}\n`);
});

// ── Graceful Shutdown ────────────────────────────────────────────────────────
function gracefulShutdown(signal) {
  logger.info('Process', 'SHUTDOWN_SIGNAL_RECEIVED', { signal });
  server.close(async () => {
    logger.info('Express', 'HTTP_SERVER_CLOSED');
    try {
      if (mongoose.connection.readyState === 1) {
        await mongoose.connection.close(false);
        logger.info('MongoDB', 'CONNECTION_CLOSED_CLEANLY');
      }
    } catch (dbErr) {
      logger.error('MongoDB', 'SHUTDOWN_ERROR', dbErr);
    }
    process.exit(0);
  });

  // Force exit if cleanup hangs
  setTimeout(() => {
    logger.warn('Process', 'SHUTDOWN_TIMED_OUT', { message: 'Forcefully terminating process' });
    process.exit(1);
  }, 10000).unref();
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT',  () => gracefulShutdown('SIGINT'));
