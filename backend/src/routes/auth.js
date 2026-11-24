/**
 * auth.js — Authentication & Profile Express router
 * Base: /api/auth
 *
 * Routes:
 *   POST   /register             → create new account
 *   POST   /login                → log in and return JWT token
 *   GET    /profile              → get current user profile & preferences (protected)
 *   PUT    /profile              → update profile & environmental preferences (protected)
 *   DELETE /profile/preferences  → clear environmental sensitivity preferences (protected)
 */

import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { asyncHandler, AppError } from '../utils/errors.js';
import User from '../models/User.js';
import { protect } from '../middleware/auth.js';
import { isDbConnected } from '../utils/db.js';
import { JWT_SECRET, JWT_EXPIRES_IN } from '../config/jwt.js';

const router = Router();

function signToken(id) {
  return jwt.sign({ id }, JWT_SECRET, {
    expiresIn: JWT_EXPIRES_IN,
  });
}

function checkDatabase() {
  if (!isDbConnected() && User.db?.readyState !== 1) {
    throw new AppError('Database service is currently offline or unconfigured.', 503, 'SERVICE_UNAVAILABLE');
  }
}

// ── POST /api/auth/register ──────────────────────────────────────────────────
router.post(
  '/register',
  asyncHandler(async (req, res) => {
    checkDatabase();

    const { name, email, password, defaultCity } = req.body;
    if (!name || !email || !password) {
      throw new AppError('Name, email and password are required.', 400, 'VALIDATION_ERROR');
    }
    if (typeof password !== 'string' || password.length < 6) {
      throw new AppError('Password must be at least 6 characters.', 400, 'VALIDATION_ERROR');
    }
    if (password.length > 128) {
      throw new AppError('Password cannot exceed 128 characters.', 400, 'VALIDATION_ERROR');
    }

    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      throw new AppError('An account with that email already exists.', 409, 'CONFLICT');
    }

    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
      defaultCity: defaultCity?.trim() || 'Mumbai',
    });

    const token = signToken(user._id);

    res.status(201).json({
      ok: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        language: user.language,
        defaultCity: user.defaultCity,
        environmentalProfile: user.environmentalProfile || {},
      },
    });
  }),
);

// ── POST /api/auth/login ─────────────────────────────────────────────────────
router.post(
  '/login',
  asyncHandler(async (req, res) => {
    checkDatabase();

    const { email, password } = req.body;
    if (!email || !password) {
      throw new AppError('Email and password are required.', 400, 'VALIDATION_ERROR');
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
    if (!user || !(await user.comparePassword(password))) {
      throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
    }

    const token = signToken(user._id);
    res.json({
      ok: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        language: user.language,
        defaultCity: user.defaultCity,
        environmentalProfile: user.environmentalProfile || {},
      },
    });
  }),
);

// ── GET /api/auth/profile ────────────────────────────────────────────────────
router.get(
  '/profile',
  protect,
  asyncHandler(async (req, res) => {
    checkDatabase();
    const user = await User.findById(req.user._id).select('-password');
    if (!user) throw new AppError('User profile not found.', 404, 'NOT_FOUND');

    res.json({
      ok: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        language: user.language,
        defaultCity: user.defaultCity,
        preferences: user.preferences,
        environmentalProfile: user.environmentalProfile || {},
      },
    });
  }),
);

// ── PUT /api/auth/profile ────────────────────────────────────────────────────
router.put(
  '/profile',
  protect,
  asyncHandler(async (req, res) => {
    checkDatabase();
    const { name, defaultCity, language, preferences, environmentalProfile } = req.body;

    const updates = {};
    if (name) updates.name = String(name).trim().slice(0, 100);
    if (defaultCity) updates.defaultCity = String(defaultCity).trim().slice(0, 100);
    if (language && ['en', 'hi', 'bn'].includes(language)) updates.language = language;
    if (preferences && typeof preferences === 'object') updates.preferences = preferences;

    if (environmentalProfile && typeof environmentalProfile === 'object') {
      updates.environmentalProfile = {
        hasAsthma: Boolean(environmentalProfile.hasAsthma),
        hasAllergies: Boolean(environmentalProfile.hasAllergies),
        hasChildren: Boolean(environmentalProfile.hasChildren),
        hasSeniors: Boolean(environmentalProfile.hasSeniors),
        unitSystem: ['metric', 'imperial'].includes(environmentalProfile.unitSystem)
          ? environmentalProfile.unitSystem
          : 'metric',
        aqiStandard: ['usepa', 'in_cpcb', 'eu_aqi', 'uk_daqi'].includes(environmentalProfile.aqiStandard)
          ? environmentalProfile.aqiStandard
          : 'usepa',
      };
    }

    const updatedUser = await User.findByIdAndUpdate(req.user._id, { $set: updates }, { new: true, runValidators: true }).select('-password');

    res.json({
      ok: true,
      message: 'Profile and environmental preferences updated successfully.',
      user: {
        id: updatedUser._id,
        name: updatedUser.name,
        email: updatedUser.email,
        language: updatedUser.language,
        defaultCity: updatedUser.defaultCity,
        preferences: updatedUser.preferences,
        environmentalProfile: updatedUser.environmentalProfile || {},
      },
    });
  }),
);

// ── DELETE /api/auth/profile/preferences ─────────────────────────────────────
// Clears/resets all saved environmental vulnerability profile settings
router.delete(
  '/profile/preferences',
  protect,
  asyncHandler(async (req, res) => {
    checkDatabase();

    const resetProfile = {
      hasAsthma: false,
      hasAllergies: false,
      hasChildren: false,
      hasSeniors: false,
      unitSystem: 'metric',
      aqiStandard: 'usepa',
    };

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      { $set: { environmentalProfile: resetProfile } },
      { new: true },
    ).select('-password');

    res.json({
      ok: true,
      message: 'Environmental sensitivity preferences have been reset to defaults.',
      environmentalProfile: updatedUser?.environmentalProfile || resetProfile,
    });
  }),
);

export default router;
