/**
 * AirQualityRecord.js
 * Mongoose model for historical air-quality snapshots.
 * Includes schema validation and query performance indexes.
 */

import mongoose from 'mongoose';

const pollutantSchema = new mongoose.Schema(
  {
    value: { type: String, trim: true },
    unit: { type: String, default: 'µg/m³', trim: true },
    updatedAt: { type: String },
  },
  { _id: false },
);

const airQualityRecordSchema = new mongoose.Schema(
  {
    city: {
      type: String,
      required: [true, 'City name is required'],
      trim: true,
      maxlength: [100, 'City name exceeds 100 characters'],
      index: true,
    },
    station: { type: String, trim: true, default: '' },
    country: { type: String, trim: true, default: '' },
    latitude: {
      type: Number,
      min: [-90, 'Latitude must be >= -90'],
      max: [90, 'Latitude must be <= 90'],
      default: null,
    },
    longitude: {
      type: Number,
      min: [-180, 'Longitude must be >= -180'],
      max: [180, 'Longitude must be <= 180'],
      default: null,
    },
    aqi: {
      type: Number,
      min: [0, 'AQI must be >= 0'],
      max: [1000, 'AQI must be <= 1000'],
      default: null,
    },
    status: {
      label: { type: String, trim: true },
      color: { type: String, trim: true },
    },
    pollutants: {
      pm25: pollutantSchema,
      pm10: pollutantSchema,
      no2:  pollutantSchema,
      o3:   pollutantSchema,
      co:   pollutantSchema,
      so2:  pollutantSchema,
    },
    source: {
      type: String,
      default: 'OpenAQ v3',
      trim: true,
    },
    fetchedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    measurementTime: { type: String, default: null },
    stationUpdatedAt: { type: String, default: null },
  },
  { timestamps: true },
);

// Compound index for efficient historical queries by city sorted by date
airQualityRecordSchema.index({ city: 1, fetchedAt: -1 });

export default mongoose.models.AirQualityRecord || mongoose.model('AirQualityRecord', airQualityRecordSchema);
