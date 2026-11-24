/**
 * test.js — Express router
 * Base: /api/test
 *
 * Safe diagnostics endpoints that validate external connectivity WITHOUT exposing credentials.
 * Evaluates service health in-process with strict timeouts.
 */

import { Router } from 'express';
import {
  checkOpenAQ,
  checkOpenWeather,
  checkGemini,
  checkMongoDB,
  runAllDiagnostics,
} from '../services/diagnosticsService.js';

const router = Router();

router.get('/openaq', async (_req, res) => {
  const result = await checkOpenAQ();
  res.json(result);
});

router.get('/openweather', async (_req, res) => {
  const result = await checkOpenWeather();
  res.json(result);
});

router.get('/gemini', async (_req, res) => {
  const result = await checkGemini();
  res.json(result);
});

router.get('/mongodb', async (_req, res) => {
  const result = await checkMongoDB();
  res.json(result);
});

router.get('/all', async (_req, res) => {
  const diagnostics = await runAllDiagnostics();
  res.json({
    ok: diagnostics.ok,
    status: diagnostics.status,
    serverTimestamp: diagnostics.serverTimestamp,
    uptimeSeconds: diagnostics.uptimeSeconds,
    environment: diagnostics.environment,
    results: diagnostics.services,
  });
});

export default router;
