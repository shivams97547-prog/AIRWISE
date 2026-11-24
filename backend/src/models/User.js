/**
 * User.js
 * Mongoose model for AIRWISE registered users and environmental preferences.
 *
 * Privacy guidelines:
 *  - Stores ONLY minimal account credentials and user-configured environmental threshold toggles.
 *  - NEVER collects medical history, diagnoses, clinical records, or prescription details.
 *  - Environmental profile preferences are treated as optional non-clinical sensitivity preferences.
 */

import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const environmentalProfileSchema = new mongoose.Schema(
  {
    hasAsthma:    { type: Boolean, default: false },
    hasAllergies: { type: Boolean, default: false },
    hasChildren:  { type: Boolean, default: false },
    hasSeniors:   { type: Boolean, default: false },
    unitSystem:   { type: String, enum: ['metric', 'imperial'], default: 'metric' },
    aqiStandard:  { type: String, enum: ['usepa', 'in_cpcb', 'eu_aqi', 'uk_daqi'], default: 'usepa' },
  },
  { _id: false },
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email address is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [emailRegex, 'Please provide a valid email address'],
      index: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false,
    },
    language: {
      type: String,
      enum: ['en', 'hi', 'bn'],
      default: 'en',
    },
    defaultCity: {
      type: String,
      default: 'Mumbai',
      trim: true,
      maxlength: [100, 'City name cannot exceed 100 characters'],
    },
    preferences: {
      aqiAlerts:    { type: Boolean, default: true },
      dailyDigest:  { type: Boolean, default: true },
      weeklyReport: { type: Boolean, default: false },
    },
    environmentalProfile: {
      type: environmentalProfileSchema,
      default: () => ({}),
    },
  },
  { timestamps: true },
);

// Hash password before save
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

// Instance method: compare password
userSchema.methods.comparePassword = function (candidate) {
  return bcrypt.compare(candidate, this.password);
};

export default mongoose.models.User || mongoose.model('User', userSchema);
