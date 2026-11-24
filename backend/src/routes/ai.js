/**
 * ai.js — Express router
 * Base: /api/ai
 *
 * Routes:
 *   POST /recommendations   → Gemini-generated tips based on AQI + weather context
 *   POST /chat              → multi-turn chat with AIRWISE AI assistant
 */

import { Router } from 'express';
import { asyncHandler, AppError } from '../utils/errors.js';
import { getRecommendations, chat } from '../services/geminiService.js';

const router = Router();

// ── POST /api/ai/recommendations ─────────────────────────────────────────────
// Body: { city, aqi, status, pollutants, weather, source, fetchedAt }
router.post(
  '/recommendations',
  asyncHandler(async (req, res) => {
    const ctx = req.body;
    if (!ctx || typeof ctx !== 'object' || Array.isArray(ctx)) {
      throw new AppError('Request body must be a JSON context object', 400, 'VALIDATION_ERROR');
    }

    // Soft validation — warn if key fields are missing but don't block
    if (!ctx.city && ctx.aqi == null) {
      throw new AppError('Context must include at least city or aqi', 400, 'VALIDATION_ERROR');
    }

    const data = await getRecommendations(ctx);
    res.json({ ok: true, data });
  }),
);

// ── POST /api/ai/chat ─────────────────────────────────────────────────────────
// Body: { message: string, history: [{role, text}], context: object }
router.post(
  '/chat',
  asyncHandler(async (req, res) => {
    const { message, history = [], context = {} } = req.body;

    if (!message || typeof message !== 'string' || !message.trim()) {
      throw new AppError('message field is required and must be a non-empty string', 400, 'VALIDATION_ERROR');
    }
    if (message.length > 1000) {
      throw new AppError('Message exceeds maximum length of 1000 characters', 400, 'VALIDATION_ERROR');
    }
    if (!Array.isArray(history)) {
      throw new AppError('history must be an array', 400, 'VALIDATION_ERROR');
    }

    const data = await chat(message.trim(), history, context);
    res.json({ ok: true, data });
  }),
);

export default router;
