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

const app  = express();
const PORT = process.env.PORT || 5001;

// ── Core middleware ───────────────────────────────────────────────────────────
app.use(helmet());
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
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
app.use((err, _req, res, _next) => {
  const status = err.status || 500;
  const code   = err.code   || 'INTERNAL_ERROR';

  if (status >= 500) {
    console.error(`[ERROR] ${code}: ${err.message}`, err.stack || '');
  }

  res.status(status).json({
    ok:    false,
    error: err.message || 'Internal server error',
    code,
  });
});

// ── MongoDB connection (reusable connection manager) ─────────────────────────
connectDB();

// ── Start server ──────────────────────────────────────────────────────────────
app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n🚀  AIRWISE backend  →  http://localhost:${PORT}`);
  console.log(`    OpenAQ key:       ${process.env.OPENAQ_API_KEY     ? '✅ set' : '❌ missing (AQI will not work)'}`);
  console.log(`    OpenWeather key:  ${process.env.OPENWEATHER_API_KEY ? '✅ set' : '❌ missing (weather will not work)'}`);
  console.log(`    Gemini key:       ${process.env.GEMINI_API_KEY      ? '✅ set' : '❌ missing (AI features disabled)'}`);
  console.log(`    MongoDB:          ${process.env.MONGODB_URI        ? '✅ configured' : '❌ not set'}\n`);
});
