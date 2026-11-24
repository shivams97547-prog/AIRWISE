/**
 * airQuality.js — Express router
 * Base: /api/air-quality
 *
 * Routes:
 *   GET  /current?city=     → latest AQI + pollutants for a city
 *   GET  /search?q=         → list of matching monitoring stations
 *   GET  /location/:id      → full measurements for one station
 *   GET  /history?city=     → stored historical AQI records (needs MongoDB)
 *   GET  /countries         → list of countries with monitoring data
 */

import { Router } from 'express';
import { asyncHandler, AppError } from '../utils/errors.js';
import {
  getLatestByCity,
  searchLocations,
  getMeasurementsByLocation,
  getCountries,
} from '../services/airQualityService.js';
import AirQualityRecord from '../models/AirQualityRecord.js';
import { isDbConnected, safeSaveRecord } from '../utils/db.js';

const router = Router();

// ── GET /api/air-quality/current?city=Mumbai ──────────────────────────────────
router.get(
  '/current',
  asyncHandler(async (req, res) => {
    const city = (req.query.city || '').trim();
    if (!city) throw new AppError('city query parameter is required', 400, 'VALIDATION_ERROR');
    if (city.length > 100) throw new AppError('city name is too long', 400, 'VALIDATION_ERROR');

    const data = await getLatestByCity(city);

    // Persist to DB non-blocking — only if database is connected
    if (data.aqi != null && isDbConnected()) {
      safeSaveRecord(AirQualityRecord, data);
    }

    res.json({ ok: true, data });
  }),
);

// ── GET /api/air-quality/search?q=Mumbai ─────────────────────────────────────
router.get(
  '/search',
  asyncHandler(async (req, res) => {
    const q = (req.query.q || '').trim();
    if (!q) throw new AppError('q query parameter is required', 400, 'VALIDATION_ERROR');
    if (q.length > 100) throw new AppError('search query is too long', 400, 'VALIDATION_ERROR');

    const data = await searchLocations(q);
    res.json({ ok: true, data, count: data.length });
  }),
);

// ── GET /api/air-quality/location/:id ────────────────────────────────────────
router.get(
  '/location/:id',
  asyncHandler(async (req, res) => {
    const id = req.params.id?.trim();
    if (!id) throw new AppError('Location id is required', 400, 'VALIDATION_ERROR');

    const data = await getMeasurementsByLocation(id);
    res.json({ ok: true, data });
  }),
);

// ── GET /api/air-quality/history?city=Mumbai&limit=50 ────────────────────────
router.get(
  '/history',
  asyncHandler(async (req, res) => {
    const city  = (req.query.city || '').trim();
    const limit = Math.min(parseInt(req.query.limit) || 50, 200);
    if (!city) throw new AppError('city query parameter is required', 400, 'VALIDATION_ERROR');

    // Return empty history immediately if database is not connected (prevent buffering stall)
    if (!isDbConnected()) {
      return res.json({
        ok:      true,
        data:    [],
        message: 'MongoDB history is offline or not configured. Data will be saved once MONGODB_URI is set.',
      });
    }

    const records = await AirQualityRecord.find({ city })
      .sort({ fetchedAt: -1 })
      .limit(limit)
      .select('aqi pollutants fetchedAt status stationUpdatedAt -_id')
      .lean();

    if (!records.length) {
      return res.json({
        ok:      true,
        data:    [],
        message: 'No historical records stored yet — history is built up over time as the dashboard refreshes.',
      });
    }

    res.json({ ok: true, data: records, count: records.length });
  }),
);

// ── GET /api/air-quality/countries ───────────────────────────────────────────
router.get(
  '/countries',
  asyncHandler(async (_req, res) => {
    const data = await getCountries();
    res.json({ ok: true, data, count: data.length });
  }),
);

export default router;
