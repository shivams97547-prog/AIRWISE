/**
 * aqiEngine.js
 * Authoritative Air Quality Index (AQI) Calculation Engine.
 *
 * Implements:
 * 1. Official Indian Central Pollution Control Board (CPCB) National AQI (NAQI) Standard (2014/2015).
 *    - Strict minimum criteria: At least 3 pollutants required, with at least one being PM2.5 or PM10.
 *    - Sub-index breakpoints for PM10, PM2.5, NO2, O3, CO, SO2, NH3.
 *    - Prominent pollutant identification.
 * 2. Official US Environmental Protection Agency (US-EPA) AQI Standard.
 *    - Breakpoints for PM2.5, PM10, O3, NO2, SO2, CO.
 * 3. Never calculates an official index when required measurements are absent (no fake data).
 */

// ── CPCB Breakpoint Tables (24h avg µg/m³, except CO 8h mg/m³) ───────────────
const CPCB_BREAKPOINTS = {
  pm10: [
    { cLow: 0,   cHigh: 50,  iLow: 0,   iHigh: 50  },
    { cLow: 51,  cHigh: 100, iLow: 51,  iHigh: 100 },
    { cLow: 101, cHigh: 250, iLow: 101, iHigh: 200 },
    { cLow: 251, cHigh: 350, iLow: 201, iHigh: 300 },
    { cLow: 351, cHigh: 430, iLow: 301, iHigh: 400 },
    { cLow: 431, cHigh: 600, iLow: 401, iHigh: 500 },
  ],
  pm25: [
    { cLow: 0,   cHigh: 30,  iLow: 0,   iHigh: 50  },
    { cLow: 31,  cHigh: 60,  iLow: 51,  iHigh: 100 },
    { cLow: 61,  cHigh: 90,  iLow: 101, iHigh: 200 },
    { cLow: 91,  cHigh: 120, iLow: 201, iHigh: 300 },
    { cLow: 121, cHigh: 250, iLow: 301, iHigh: 400 },
    { cLow: 251, cHigh: 500, iLow: 401, iHigh: 500 },
  ],
  no2: [
    { cLow: 0,   cHigh: 40,  iLow: 0,   iHigh: 50  },
    { cLow: 41,  cHigh: 80,  iLow: 51,  iHigh: 100 },
    { cLow: 81,  cHigh: 180, iLow: 101, iHigh: 200 },
    { cLow: 181, cHigh: 280, iLow: 201, iHigh: 300 },
    { cLow: 281, cHigh: 400, iLow: 301, iHigh: 400 },
    { cLow: 401, cHigh: 800, iLow: 401, iHigh: 500 },
  ],
  o3: [
    { cLow: 0,   cHigh: 50,  iLow: 0,   iHigh: 50  },
    { cLow: 51,  cHigh: 100, iLow: 51,  iHigh: 100 },
    { cLow: 101, cHigh: 168, iLow: 101, iHigh: 200 },
    { cLow: 169, cHigh: 208, iLow: 201, iHigh: 300 },
    { cLow: 209, cHigh: 748, iLow: 301, iHigh: 400 },
    { cLow: 749, cHigh: 1000, iLow: 401, iHigh: 500 },
  ],
  co: [
    { cLow: 0,    cHigh: 1.0,  iLow: 0,   iHigh: 50  },
    { cLow: 1.1,  cHigh: 2.0,  iLow: 51,  iHigh: 100 },
    { cLow: 2.1,  cHigh: 10.0, iLow: 101, iHigh: 200 },
    { cLow: 10.1, cHigh: 17.0, iLow: 201, iHigh: 300 },
    { cLow: 17.1, cHigh: 34.0, iLow: 301, iHigh: 400 },
    { cLow: 34.1, cHigh: 50.0, iLow: 401, iHigh: 500 },
  ],
  so2: [
    { cLow: 0,    cHigh: 40,   iLow: 0,   iHigh: 50  },
    { cLow: 41,   cHigh: 80,   iLow: 51,  iHigh: 100 },
    { cLow: 81,   cHigh: 380,  iLow: 101, iHigh: 200 },
    { cLow: 381,  cHigh: 800,  iLow: 201, iHigh: 300 },
    { cLow: 801,  cHigh: 1600, iLow: 301, iHigh: 400 },
    { cLow: 1601, cHigh: 2000, iLow: 401, iHigh: 500 },
  ],
  nh3: [
    { cLow: 0,    cHigh: 200,  iLow: 0,   iHigh: 50  },
    { cLow: 201,  cHigh: 400,  iLow: 51,  iHigh: 100 },
    { cLow: 401,  cHigh: 800,  iLow: 101, iHigh: 200 },
    { cLow: 801,  cHigh: 1200, iLow: 201, iHigh: 300 },
    { cLow: 1201, cHigh: 1800, iLow: 301, iHigh: 400 },
    { cLow: 1801, cHigh: 2400, iLow: 401, iHigh: 500 },
  ],
};

// ── US EPA Breakpoint Tables ─────────────────────────────────────────────────
const EPA_BREAKPOINTS = {
  pm25: [
    { cLow: 0,     cHigh: 12.0,  iLow: 0,   iHigh: 50  },
    { cLow: 12.1,  cHigh: 35.4,  iLow: 51,  iHigh: 100 },
    { cLow: 35.5,  cHigh: 55.4,  iLow: 101, iHigh: 150 },
    { cLow: 55.5,  cHigh: 150.4, iLow: 151, iHigh: 200 },
    { cLow: 150.5, cHigh: 250.4, iLow: 201, iHigh: 300 },
    { cLow: 250.5, cHigh: 500.4, iLow: 301, iHigh: 500 },
  ],
  pm10: [
    { cLow: 0,   cHigh: 54,  iLow: 0,   iHigh: 50  },
    { cLow: 55,  cHigh: 154, iLow: 51,  iHigh: 100 },
    { cLow: 155, cHigh: 254, iLow: 101, iHigh: 150 },
    { cLow: 255, cHigh: 354, iLow: 151, iHigh: 200 },
    { cLow: 355, cHigh: 424, iLow: 201, iHigh: 300 },
    { cLow: 425, cHigh: 604, iLow: 301, iHigh: 500 },
  ],
  no2: [
    { cLow: 0,   cHigh: 53,   iLow: 0,   iHigh: 50  },
    { cLow: 54,  cHigh: 100,  iLow: 51,  iHigh: 100 },
    { cLow: 101, cHigh: 360,  iLow: 101, iHigh: 150 },
    { cLow: 361, cHigh: 649,  iLow: 151, iHigh: 200 },
    { cLow: 650, cHigh: 1249, iLow: 201, iHigh: 300 },
    { cLow: 1250, cHigh: 2049, iLow: 301, iHigh: 500 },
  ],
  o3: [
    { cLow: 0,   cHigh: 54,  iLow: 0,   iHigh: 50  },
    { cLow: 55,  cHigh: 70,  iLow: 51,  iHigh: 100 },
    { cLow: 71,  cHigh: 85,  iLow: 101, iHigh: 150 },
    { cLow: 86,  cHigh: 105, iLow: 151, iHigh: 200 },
    { cLow: 106, cHigh: 200, iLow: 201, iHigh: 300 },
    { cLow: 201, cHigh: 400, iLow: 301, iHigh: 500 },
  ],
  so2: [
    { cLow: 0,   cHigh: 35,  iLow: 0,   iHigh: 50  },
    { cLow: 36,  cHigh: 75,  iLow: 51,  iHigh: 100 },
    { cLow: 76,  cHigh: 185, iLow: 101, iHigh: 150 },
    { cLow: 186, cHigh: 304, iLow: 151, iHigh: 200 },
    { cLow: 305, cHigh: 604, iLow: 201, iHigh: 300 },
    { cLow: 605, cHigh: 1004, iLow: 301, iHigh: 500 },
  ],
  co: [
    { cLow: 0,    cHigh: 4.4,  iLow: 0,   iHigh: 50  },
    { cLow: 4.5,  cHigh: 9.4,  iLow: 51,  iHigh: 100 },
    { cLow: 9.5,  cHigh: 12.4, iLow: 101, iHigh: 150 },
    { cLow: 12.5, cHigh: 15.4, iLow: 151, iHigh: 200 },
    { cLow: 15.5, cHigh: 30.4, iLow: 201, iHigh: 300 },
    { cLow: 30.5, cHigh: 50.4, iLow: 301, iHigh: 500 },
  ],
};

/**
 * Linear sub-index calculation using official piecewise linear interpolation.
 */
function interpolateSubIndex(conc, bpList) {
  // Reject null/undefined, empty strings, whitespace‑only strings, NaN, Infinity, non‑numeric strings, and negative values.
  if (conc == null) return null;
  if (typeof conc === 'string' && conc.trim() === '') return null;
  const num = Number(conc);
  if (!Number.isFinite(num) || Number.isNaN(num) || num < 0) return null;
  const c = num;
  const maxHigh = bpList[bpList.length - 1].cHigh;
  const boundedC = Math.min(c, maxHigh);
  const bp = bpList.find(b => boundedC >= b.cLow && boundedC <= b.cHigh) || bpList[bpList.length - 1];
  const subIndex = ((bp.iHigh - bp.iLow) / (bp.cHigh - bp.cLow)) * (boundedC - bp.cLow) + bp.iLow;
  return Math.round(subIndex);
}

/**
 * Calculate pollutant sub-index for EPA.
 */
export function calculateEpaSubIndex(pollutantName, rawValue) {
  const bps = EPA_BREAKPOINTS[pollutantName.toLowerCase()];
  if (!bps) return null;
  return interpolateSubIndex(rawValue, bps);
}

/**
 * Calculate pollutant sub-index for Indian CPCB.
 */
export function calculateCpcbSubIndex(pollutantName, rawValue) {
  const bps = CPCB_BREAKPOINTS[pollutantName.toLowerCase()];
  if (!bps) return null;
  return interpolateSubIndex(rawValue, bps);
}

/**
 * CPCB Category descriptor & color palette.
 */
export function getCpcbCategory(aqi) {
  if (aqi == null) return null;
  if (aqi <= 50)  return { label: 'Good',          color: '#10B981', desc: 'Minimal impact' };
  if (aqi <= 100) return { label: 'Satisfactory',  color: '#34D399', desc: 'Minor breathing discomfort to sensitive people' };
  if (aqi <= 200) return { label: 'Moderate',      color: '#F59E0B', desc: 'Breathing discomfort to people with lungs, asthma and heart diseases' };
  if (aqi <= 300) return { label: 'Poor',          color: '#F97316', desc: 'Breathing discomfort to most people on prolonged exposure' };
  if (aqi <= 400) return { label: 'Very Poor',     color: '#EF4444', desc: 'Respiratory illness on prolonged exposure' };
  return                 { label: 'Severe',        color: '#831843', desc: 'Affects healthy people and seriously impacts those with existing diseases' };
}

/**
 * US EPA Category descriptor & color palette.
 */
export function getEpaCategory(aqi) {
  if (aqi == null) return null;
  if (aqi <= 50)  return { label: 'Good',                   color: '#10B981', desc: 'Air quality is satisfactory and poses little or no risk' };
  if (aqi <= 100) return { label: 'Moderate',               color: '#F59E0B', desc: 'Air quality is acceptable for most people' };
  if (aqi <= 150) return { label: 'Unhealthy for Sensitive',color: '#F97316', desc: 'Sensitive individuals may experience minor symptoms' };
  if (aqi <= 200) return { label: 'Unhealthy',              color: '#EF4444', desc: 'Everyone may begin to experience health effects' };
  if (aqi <= 300) return { label: 'Very Unhealthy',         color: '#7C3AED', desc: 'Health alert: increased likelihood of adverse effects' };
  return                 { label: 'Hazardous',              color: '#831843', desc: 'Emergency conditions: entire population affected' };
}

/**
 * Calculate Official Indian CPCB NAQI.
 * Enforces the strict statutory rule:
 * "At least three pollutants must be available with at least one being PM2.5 or PM10."
 */
export function calculateCpcbAQI(pollutants = {}) {
  const subIndices = {};
  let validCount = 0;
  let hasParticulate = false;

  const candidateKeys = ['pm10', 'pm25', 'no2', 'o3', 'co', 'so2', 'nh3'];

  for (const key of candidateKeys) {
    const p = pollutants[key];
    const val = p?.value != null ? parseFloat(p.value) : (typeof p === 'number' ? p : null);
    if (val != null && !Number.isNaN(val) && val >= 0) {
      const idx = calculateCpcbSubIndex(key, val);
      if (idx != null) {
        subIndices[key] = idx;
        validCount++;
        if (key === 'pm10' || key === 'pm25') {
          hasParticulate = true;
        }
      }
    }
  }

  // Check CPCB Minimum Data Criteria
  const meetsCriteria = validCount >= 3 && hasParticulate;

  if (!meetsCriteria) {
    // If criteria not met, CPCB does not allow an official composite AQI
    return {
      aqi: null,
      status: null,
      prominentPollutant: null,
      isOfficial: false,
      meetsCriteria: false,
      subIndices,
      validPollutantCount: validCount,
      hasParticulate,
      notice: 'CPCB requires at least 3 pollutants (with PM2.5 or PM10) for official AQI computation.',
    };
  }

  // Composite is the maximum sub-index
  let maxAqi = -1;
  let prominent = null;

  for (const [pName, idx] of Object.entries(subIndices)) {
    if (idx > maxAqi) {
      maxAqi = idx;
      prominent = pName.toUpperCase();
    }
  }

  return {
    aqi: maxAqi,
    status: getCpcbCategory(maxAqi),
    prominentPollutant: prominent,
    isOfficial: true,
    meetsCriteria: true,
    subIndices,
    validPollutantCount: validCount,
    hasParticulate: true,
  };
}

/**
 * Calculate US EPA Multi-pollutant AQI.
 */
export function calculateEpaAQI(pollutants = {}) {
  const subIndices = {};
  const candidateKeys = ['pm25', 'pm10', 'no2', 'o3', 'so2', 'co'];

  let maxAqi = null;
  let prominent = null;

  for (const key of candidateKeys) {
    const p = pollutants[key];
    const val = p?.value != null ? parseFloat(p.value) : (typeof p === 'number' ? p : null);
    if (val != null && !Number.isNaN(val) && val >= 0) {
      const idx = calculateEpaSubIndex(key, val);
      if (idx != null) {
        subIndices[key] = idx;
        if (maxAqi == null || idx > maxAqi) {
          maxAqi = idx;
          prominent = key.toUpperCase();
        }
      }
    }
  }

  return {
    aqi: maxAqi,
    status: getEpaCategory(maxAqi),
    prominentPollutant: prominent,
    subIndices,
  };
}

/**
 * Legacy-compatible Composite AQI calculation (for existing test suites and baseline EPA).
 */
export function calculateCompositeAQI(pm25, pm10) {
  const v25 = pm25?.value != null ? parseFloat(pm25.value) : (typeof pm25 === 'number' ? pm25 : null);
  const v10 = pm10?.value != null ? parseFloat(pm10.value) : (typeof pm10 === 'number' ? pm10 : null);

  const aqi25 = v25 != null && !Number.isNaN(v25) ? interpolateSubIndex(v25, EPA_BREAKPOINTS.pm25) : null;
  const aqi10 = v10 != null && !Number.isNaN(v10) ? interpolateSubIndex(v10, EPA_BREAKPOINTS.pm10) : null;

  if (aqi25 != null && aqi10 != null) return Math.max(aqi25, aqi10);
  return aqi25 ?? aqi10 ?? null;
}
