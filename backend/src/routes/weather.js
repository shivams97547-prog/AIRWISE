/**
 * weather.js — Express router
 * Base: /api/weather
 *
 * Routes:
 *   GET  /current?city=        → current weather for a city name
 *   GET  /current?lat=&lon=    → current weather by coordinates
 */

import { Router } from 'express';
import { asyncHandler, AppError } from '../utils/errors.js';
import { getWeatherByCity, getWeatherByCoords } from '../services/weatherService.js';

const router = Router();

// ── GET /api/weather/current?city=Mumbai  OR  ?lat=19.07&lon=72.87 ───────────
router.get(
  '/current',
  asyncHandler(async (req, res) => {
    const city = (req.query.city || '').trim();
    const lat  = parseFloat(req.query.lat);
    const lon  = parseFloat(req.query.lon);

    // Coordinates take priority over city name (for browser geolocation)
    if (!Number.isNaN(lat) && !Number.isNaN(lon)) {
      if (lat < -90 || lat > 90 || lon < -180 || lon > 180) {
        throw new AppError('Invalid coordinates — lat must be -90..90, lon -180..180', 400, 'VALIDATION_ERROR');
      }
      const data = await getWeatherByCoords(lat, lon);
      return res.json({ ok: true, data });
    }

    if (!city) {
      throw new AppError('city query parameter (or lat + lon) is required', 400, 'VALIDATION_ERROR');
    }
    if (city.length > 100) {
      throw new AppError('city name is too long', 400, 'VALIDATION_ERROR');
    }

    const data = await getWeatherByCity(city);
    res.json({ ok: true, data });
  }),
);

export default router;
