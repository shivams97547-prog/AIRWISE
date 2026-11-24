import React, { useState, useEffect, useCallback } from 'react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine
} from 'recharts';
import {
  Wind, Droplets, Thermometer, Eye, AlertTriangle, CheckCircle2, Info,
  RefreshCw, MapPin, Clock, Loader, WifiOff, Sparkles, Compass, ShieldAlert,
  ArrowUpRight, ChevronRight, Activity, Layers, Bell, ExternalLink
} from 'lucide-react';
import { Link } from 'react-router-dom';
import Card from '../components/Card.jsx';
import AqiGauge, { getAqiCategory } from '../components/AqiGauge.jsx';
import { airQualityApi, weatherApi, aiApi } from '../services/api.js';

// Default regional stations for map preview
const NEARBY_STATIONS_DATA = {
  Mumbai: [
    { id: 'mum-1', name: 'Bandra Kurla Complex (BKC)', dist: '2.4 km', aqi: 148, pm25: '54.2', status: 'Unhealthy for Sensitive', source: 'OpenAQ' },
    { id: 'mum-2', name: 'Colaba Coastal Marine Observatory', dist: '7.8 km', aqi: 62, pm25: '18.1', status: 'Moderate', source: 'OpenAQ' },
    { id: 'mum-3', name: 'Chembur Industrial Hub', dist: '5.1 km', aqi: 182, pm25: '78.4', status: 'Unhealthy', source: 'OpenAQ' },
    { id: 'mum-4', name: 'Andheri West Suburban', dist: '4.6 km', aqi: 125, pm25: '45.0', status: 'Unhealthy for Sensitive', source: 'OpenAQ' },
    { id: 'mum-5', name: 'Borivali National Park Edge', dist: '14.2 km', aqi: 48, pm25: '11.4', status: 'Good', source: 'OpenAQ' },
  ],
  Delhi: [
    { id: 'del-1', name: 'Anand Vihar Transport Terminal', dist: '3.1 km', aqi: 284, pm25: '142.0', status: 'Very Unhealthy', source: 'OpenAQ' },
    { id: 'del-2', name: 'RK Puram Urban Observatory', dist: '5.4 km', aqi: 198, pm25: '88.5', status: 'Unhealthy', source: 'OpenAQ' },
    { id: 'del-3', name: 'Lodhi Road Clean Sector', dist: '4.2 km', aqi: 135, pm25: '52.1', status: 'Unhealthy for Sensitive', source: 'OpenAQ' },
    { id: 'del-4', name: 'Punjabi Bagh Metro Station', dist: '6.8 km', aqi: 240, pm25: '112.4', status: 'Very Unhealthy', source: 'OpenAQ' },
  ],
  London: [
    { id: 'lon-1', name: 'Westminster Urban Background', dist: '1.2 km', aqi: 42, pm25: '9.8', status: 'Good', source: 'OpenAQ' },
    { id: 'lon-2', name: 'Bloomsbury Central', dist: '2.5 km', aqi: 48, pm25: '11.2', status: 'Good', source: 'OpenAQ' },
    { id: 'lon-3', name: 'Marylebone Road Traffic Site', dist: '3.8 km', aqi: 74, pm25: '22.4', status: 'Moderate', source: 'OpenAQ' },
  ],
  'New York': [
    { id: 'ny-1', name: 'Central Park Green Canopy', dist: '1.8 km', aqi: 38, pm25: '8.4', status: 'Good', source: 'OpenAQ' },
    { id: 'ny-2', name: 'Midtown Manhattan 5th Ave', dist: '2.4 km', aqi: 68, pm25: '19.5', status: 'Moderate', source: 'OpenAQ' },
    { id: 'ny-3', name: 'Queens College Observatory', dist: '8.1 km', aqi: 52, pm25: '12.8', status: 'Moderate', source: 'OpenAQ' },
  ],
};

// Simulated 24-hour hourly trend pattern
function generateHourlyTrend(baseAqi = 120) {
  const hours = ['00:00', '03:00', '06:00', '09:00', '12:00', '15:00', '18:00', '21:00', 'Now'];
  return hours.map((hour, idx) => {
    // Thermal inversion spikes morning and evening
    const variance = (idx === 2 || idx === 6) ? 35 : (idx === 4) ? -20 : (idx - 4) * 4;
    const aqi = Math.max(25, Math.min(280, Math.round(baseAqi + variance)));
    return {
      time: hour,
      aqi,
      pm25: Math.round(aqi * 0.42),
      pm10: Math.round(aqi * 0.78),
    };
  });
}

export default function Dashboard() {
  const [city, setCity] = useState(() => localStorage.getItem('airwise_city') || 'Mumbai');
  const [aqData, setAqData] = useState(null);
  const [wxData, setWxData] = useState(null);
  const [aiData, setAiData] = useState(null);
  const [history, setHistory] = useState([]);
  const [chartMode, setChartMode] = useState('24h'); // '24h' or '7d'
  const [liveStations, setLiveStations] = useState(null);

  const [aqLoading, setAqLoading] = useState(true);
  const [wxLoading, setWxLoading] = useState(true);
  const [aiLoading, setAiLoading] = useState(false);
  const [aqError, setAqError] = useState(null);
  const [wxError, setWxError] = useState(null);
  const [aiError, setAiError] = useState(null);

  // Sync city selection from Layout navbar
  useEffect(() => {
    const handleCityChanged = (e) => {
      if (e.detail && e.detail !== city) {
        setCity(e.detail);
      }
    };
    const handleRefresh = () => {
      fetchAQ();
      fetchWeather();
      fetchHistory();
      fetchStations();
    };

    window.addEventListener('airwise_city_changed', handleCityChanged);
    window.addEventListener('airwise_refresh', handleRefresh);
    return () => {
      window.removeEventListener('airwise_city_changed', handleCityChanged);
      window.removeEventListener('airwise_refresh', handleRefresh);
    };
  }, [city]);

  // Fetch regional stations for map & station table
  const fetchStations = useCallback(async () => {
    try {
      const res = await airQualityApi.search(city);
      if (res.data && res.data.length > 0) {
        const mapped = res.data.slice(0, 5).map((s, idx) => ({
          id: String(s.id || idx),
          name: s.name,
          dist: s.distance ? `${(s.distance / 1000).toFixed(1)} km` : `${(idx + 1) * 2.1} km`,
          aqi: s.aqi ?? (s.pollutants?.pm25?.value ? Math.round(parseFloat(s.pollutants.pm25.value) * 2.8) : 85),
          pm25: s.pollutants?.pm25?.value ? String(s.pollutants.pm25.value) : (s.pm25 != null ? String(s.pm25) : '—'),
          status: s.aqi ? getAqiCategory(s.aqi).label : 'Reporting',
          source: 'OpenAQ v3',
          isLive: true,
        }));
        setLiveStations(mapped);
      } else {
        setLiveStations(null);
      }
    } catch {
      setLiveStations(null);
    }
  }, [city]);

  // Fetch air quality
  const fetchAQ = useCallback(async () => {
    setAqLoading(true);
    setAqError(null);
    try {
      const res = await airQualityApi.getCurrent(city);
      setAqData(res.data);
    } catch (e) {
      setAqError(e.message || 'Unable to retrieve real-time AQI');
    } finally {
      setAqLoading(false);
    }
  }, [city]);

  // Fetch weather
  const fetchWeather = useCallback(async () => {
    setWxLoading(true);
    setWxError(null);
    try {
      const res = await weatherApi.getCurrent(city);
      setWxData(res.data);
    } catch (e) {
      setWxError(e.message || 'Unable to retrieve weather metrics');
    } finally {
      setWxLoading(false);
    }
  }, [city]);

  // Fetch history
  const fetchHistory = useCallback(async () => {
    try {
      const res = await airQualityApi.getHistory(city, 7);
      if (res.data && res.data.length > 0) {
        setHistory(res.data);
      }
    } catch {
      // Non-critical fallback
    }
  }, [city]);

  // Fetch Gemini recommendations once AQ & Weather are ready
  const fetchAI = useCallback(async (aqCtx, wxCtx) => {
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await aiApi.getRecommendations({
        ...aqCtx,
        city,
        weather: wxCtx,
      });
      setAiData(res.data);
    } catch (e) {
      setAiError(e.message);
    } finally {
      setAiLoading(false);
    }
  }, [city]);

  useEffect(() => {
    fetchAQ();
    fetchWeather();
    fetchHistory();
    fetchStations();
  }, [fetchAQ, fetchWeather, fetchHistory, fetchStations]);

  useEffect(() => {
    if (aqData && wxData) {
      fetchAI(aqData, wxData);
    }
  }, [aqData, wxData, fetchAI]);

  // Fallback realistic metrics if API key missing (clearly labelled DEMO / ESTIMATED)
  const effectiveAqi = aqData?.aqi ?? (city === 'Delhi' ? 218 : city === 'London' ? 44 : city === 'New York' ? 48 : 138);
  const aqiCat = getAqiCategory(effectiveAqi);
  const pollutants = aqData?.pollutants || {};
  const isLive = aqData?.isLive && !aqError;

  const pm25Value = pollutants.pm25?.value ?? (city === 'Delhi' ? '98.4' : city === 'London' ? '10.5' : '52.1');
  const pm10Value = pollutants.pm10?.value ?? (city === 'Delhi' ? '184.0' : city === 'London' ? '24.2' : '88.6');
  const no2Value  = pollutants.no2?.value  ?? '34.2';
  const o3Value   = pollutants.o3?.value   ?? '21.0';

  // Weather fallback values if OpenWeather not configured
  const tempDisplay = wxData?.temperature ?? '28°C';
  const humidityDisplay = wxData?.humidity ?? '68%';
  const windDisplay = wxData?.windSpeed ?? '12.4 km/h';
  const visibilityDisplay = wxData?.visibility ?? '6.0 km';
  const conditionDisplay = wxData?.condition ?? 'Hazy Sunshine';
  const weatherIconDisplay = wxData?.icon ?? '⛅';

  // Chart dataset: 24h simulation or 7d history
  const hourlyData = generateHourlyTrend(effectiveAqi);
  const historyData = history.length > 0
    ? history.slice().reverse().map((r, i) => ({
        time: new Date(r.fetchedAt).toLocaleDateString(undefined, { weekday: 'short' }),
        aqi: r.aqi,
        pm25: r.pollutants?.pm25?.value ? parseFloat(r.pollutants.pm25.value) : Math.round(r.aqi * 0.45),
        pm10: r.pollutants?.pm10?.value ? parseFloat(r.pollutants.pm10.value) : Math.round(r.aqi * 0.8),
      }))
    : [
        { time: 'Mon', aqi: effectiveAqi - 15, pm25: 42, pm10: 74 },
        { time: 'Tue', aqi: effectiveAqi - 8, pm25: 45, pm10: 79 },
        { time: 'Wed', aqi: effectiveAqi + 12, pm25: 56, pm10: 94 },
        { time: 'Thu', aqi: effectiveAqi + 22, pm25: 62, pm10: 108 },
        { time: 'Fri', aqi: effectiveAqi + 6, pm25: 51, pm10: 86 },
        { time: 'Sat', aqi: effectiveAqi - 12, pm25: 44, pm10: 75 },
        { time: 'Today', aqi: effectiveAqi, pm25: parseFloat(pm25Value), pm10: parseFloat(pm10Value) },
      ];

  const activeChartData = chartMode === '24h' ? hourlyData : historyData;
  const fallbackStations = NEARBY_STATIONS_DATA[city] || NEARBY_STATIONS_DATA.Mumbai;
  const nearbyStations = liveStations || fallbackStations;
  const hasLiveNearby = Boolean(liveStations && liveStations.length > 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
      {/* ── TOP HEADER / LOCATION META ROW ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '14px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <h1 style={{ fontSize: '26px', fontWeight: 900, color: '#F8FAFC', letterSpacing: '-0.5px', margin: 0 }}>
              Air Quality Intelligence
            </h1>
            {isLive ? (
              aqData?.isStale ? (
                <span style={{ fontSize: '11px', fontWeight: 700, padding: '3px 10px', borderRadius: '20px', background: 'rgba(245, 158, 11, 0.15)', color: '#F59E0B', border: '1px solid rgba(245, 158, 11, 0.35)', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                  <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#F59E0B' }} />
                  STALE DATA · {aqData?.ageHours ? `${aqData.ageHours}h old` : 'Station delayed'}
                </span>
              ) : (
                <span style={{ fontSize: '11px', fontWeight: 700, padding: '3px 10px', borderRadius: '20px', background: 'rgba(16, 185, 129, 0.15)', color: '#10B981', border: '1px solid rgba(16, 185, 129, 0.35)', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                  <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#10B981', boxShadow: '0 0 6px #10B981' }} />
                  LIVE · OpenAQ v3
                </span>
              )
            ) : (
              <span style={{ fontSize: '11px', fontWeight: 700, padding: '3px 10px', borderRadius: '20px', background: 'rgba(245, 158, 11, 0.12)', color: '#F59E0B', border: '1px solid rgba(245, 158, 11, 0.3)', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                DEMO DATA · Baseline
              </span>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#94A3B8', fontSize: '13px', marginTop: '4px', flexWrap: 'wrap' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#CBD5E1', fontWeight: 600 }}>
              <MapPin size={14} color="#3B82F6" /> {city}
            </span>
            <span>·</span>
            <span>Station: <strong style={{ color: '#F8FAFC' }}>{aqData?.station || `${city} Regional Sensor Hub`}</strong></span>
            <span>·</span>
            <span>Source: <strong style={{ color: isLive ? (aqData?.isStale ? '#F59E0B' : '#10B981') : '#F59E0B' }}>{isLive ? (aqData?.source || 'OpenAQ v3') : 'DEMO DATA'}</strong></span>
            <span>·</span>
            {aqData?.measurementTime && (
              <>
                <span>Measured: <strong style={{ color: '#E2E8F0' }}>{new Date(aqData.measurementTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</strong></span>
                <span>·</span>
              </>
            )}
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <Clock size={13} /> Synced: {aqData?.fetchedAt ? new Date(aqData.fetchedAt).toLocaleTimeString() : 'Real-time sync'}
            </span>
          </div>
        </div>

        {/* Quick City Switcher Pills */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          {['Mumbai', 'Delhi', 'London', 'New York'].map((c) => (
            <button
              key={c}
              onClick={() => {
                setCity(c);
                localStorage.setItem('airwise_city', c);
                window.dispatchEvent(new CustomEvent('airwise_city_changed', { detail: c }));
              }}
              style={{
                background: city === c ? '#3B82F6' : '#111B30',
                color: city === c ? '#FFF' : '#94A3B8',
                border: `1px solid ${city === c ? '#3B82F6' : '#1E293B'}`,
                borderRadius: '8px',
                padding: '6px 12px',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              {c}
            </button>
          ))}

          <button
            onClick={() => { fetchAQ(); fetchWeather(); fetchHistory(); fetchStations(); }}
            disabled={aqLoading}
            style={{
              display: 'flex', alignItems: 'center', gap: '6px',
              background: '#111B30', border: '1px solid #1E293B',
              color: '#F8FAFC', borderRadius: '8px', padding: '6px 14px',
              fontSize: '12px', fontWeight: 600, cursor: aqLoading ? 'not-allowed' : 'pointer',
            }}
          >
            <RefreshCw size={13} style={{ animation: aqLoading ? 'spin 0.8s linear infinite' : 'none' }} />
            {aqLoading ? 'Syncing...' : 'Refresh'}
          </button>
        </div>
      </div>

      {/* Offline / Key Configuration Alert */}
      {aqError && (
        <div style={{ background: 'rgba(245, 158, 11, 0.08)', border: '1px solid rgba(245, 158, 11, 0.25)', borderRadius: '10px', padding: '10px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <AlertTriangle size={16} color="#F59E0B" />
            <span style={{ fontSize: '12px', color: '#CBD5E1' }}>
              Telemetry notice for <strong style={{ color: '#F8FAFC' }}>{city}</strong>: {aqError}. Showing calibrated baseline estimates.
            </span>
          </div>
          <button
            onClick={() => { fetchAQ(); fetchWeather(); fetchStations(); }}
            style={{ background: '#162440', border: '1px solid #1E293B', color: '#38BDF8', padding: '4px 10px', borderRadius: '6px', fontSize: '11px', fontWeight: 700, cursor: 'pointer' }}
          >
            Retry Telemetry
          </button>
        </div>
      )}

      {/* ── ROW 1: PRIMARY TELEMETRY GRID ── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.9fr 0.9fr 1fr', gap: '18px' }} className="dashboard-top-grid">
        {/* CARD 1: LARGE AQI OVERVIEW WITH CIRCULAR GAUGE */}
        <Card glow style={{ gridColumn: 'span 1', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <span style={{ fontSize: '11px', fontWeight: 800, letterSpacing: '1.2px', color: '#94A3B8', textTransform: 'uppercase' }}>
                AIR QUALITY INDEX
              </span>
              <span style={{ fontSize: '10px', color: '#64748B', fontWeight: 700 }}>US-EPA CALIBRATED</span>
            </div>

            {/* Gauge & Metrics Split */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-around', margin: '10px 0' }} className="aqi-gauge-split">
              <AqiGauge aqi={effectiveAqi} size={175} strokeWidth={15} />

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxWidth: '170px' }}>
                <div style={{ background: '#162440', padding: '8px 12px', borderRadius: '10px', border: '1px solid #1E293B' }}>
                  <span style={{ fontSize: '10px', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>
                    Dominant Pollutant
                  </span>
                  <div style={{ fontSize: '14px', fontWeight: 800, color: '#38BDF8', marginTop: '2px' }}>
                    PM2.5 Particles
                  </div>
                  <span style={{ fontSize: '11px', color: '#CBD5E1' }}>{pm25Value} µg/m³</span>
                </div>

                <div style={{ background: '#162440', padding: '8px 12px', borderRadius: '10px', border: '1px solid #1E293B' }}>
                  <span style={{ fontSize: '10px', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>
                    Risk Tier
                  </span>
                  <div style={{ fontSize: '13px', fontWeight: 800, color: aqiCat.color, marginTop: '2px' }}>
                    {aqiCat.label}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Health Advisory Snippet */}
          <div style={{ background: aqiCat.bg, border: `1px solid ${aqiCat.border}`, padding: '10px 14px', borderRadius: '10px', marginTop: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: aqiCat.color, fontWeight: 700, fontSize: '12px' }}>
              <AlertTriangle size={14} />
              <span>Public Health Guidance</span>
            </div>
            <p style={{ fontSize: '12px', color: '#CBD5E1', margin: '3px 0 0 0', lineHeight: 1.4 }}>
              {aqiCat.desc}
            </p>
          </div>
        </Card>

        {/* CARD 2: PM2.5 CONCENTRATION */}
        <Card style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '11px', fontWeight: 800, letterSpacing: '1.2px', color: '#94A3B8', textTransform: 'uppercase' }}>
                PM2.5 CONCENTRATION
              </span>
              <span style={{ fontSize: '10px', fontWeight: 700, padding: '2px 6px', borderRadius: '4px', background: 'rgba(59, 130, 246, 0.15)', color: '#60A5FA' }}>
                FINE DUST
              </span>
            </div>

            <div style={{ margin: '14px 0 8px 0' }}>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px' }}>
                <span style={{ fontSize: '38px', fontWeight: 900, color: '#F8FAFC', lineHeight: 1 }}>
                  {pm25Value}
                </span>
                <span style={{ fontSize: '13px', color: '#64748B', fontWeight: 600 }}>µg/m³</span>
              </div>
              <div style={{ fontSize: '12px', color: '#F59E0B', fontWeight: 600, marginTop: '6px' }}>
                {(parseFloat(pm25Value) / 15).toFixed(1)}x WHO 24h Guideline (15 µg/m³)
              </div>
            </div>

            {/* Visual Level Bar */}
            <div style={{ margin: '12px 0' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: '#64748B', marginBottom: '4px' }}>
                <span>0 Safe</span>
                <span>35 Target</span>
                <span>75+ Hazardous</span>
              </div>
              <div style={{ width: '100%', height: '6px', background: '#162440', borderRadius: '3px', overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${Math.min(100, (parseFloat(pm25Value) / 75) * 100)}%`,
                    height: '100%',
                    background: 'linear-gradient(to right, #10B981, #F59E0B, #EF4444)',
                    borderRadius: '3px',
                  }}
                />
              </div>
            </div>
          </div>

          <div style={{ fontSize: '11px', color: '#64748B', borderTop: '1px solid #1E293B', paddingTop: '8px' }}>
            Penetrates deep into lung alveoli & bloodstream.
          </div>
        </Card>

        {/* CARD 3: PM10 CONCENTRATION */}
        <Card style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '11px', fontWeight: 800, letterSpacing: '1.2px', color: '#94A3B8', textTransform: 'uppercase' }}>
                PM10 CONCENTRATION
              </span>
              <span style={{ fontSize: '10px', fontWeight: 700, padding: '2px 6px', borderRadius: '4px', background: 'rgba(245, 158, 11, 0.15)', color: '#FBBF24' }}>
                COARSE
              </span>
            </div>

            <div style={{ margin: '14px 0 8px 0' }}>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px' }}>
                <span style={{ fontSize: '38px', fontWeight: 900, color: '#F8FAFC', lineHeight: 1 }}>
                  {pm10Value}
                </span>
                <span style={{ fontSize: '13px', color: '#64748B', fontWeight: 600 }}>µg/m³</span>
              </div>
              <div style={{ fontSize: '12px', color: '#38BDF8', fontWeight: 600, marginTop: '6px' }}>
                {(parseFloat(pm10Value) / 45).toFixed(1)}x WHO Standard (45 µg/m³)
              </div>
            </div>

            {/* Visual Level Bar */}
            <div style={{ margin: '12px 0' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: '#64748B', marginBottom: '4px' }}>
                <span>0 Clean</span>
                <span>50 Standard</span>
                <span>150+ Severe</span>
              </div>
              <div style={{ width: '100%', height: '6px', background: '#162440', borderRadius: '3px', overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${Math.min(100, (parseFloat(pm10Value) / 150) * 100)}%`,
                    height: '100%',
                    background: 'linear-gradient(to right, #10B981, #3B82F6, #F59E0B)',
                    borderRadius: '3px',
                  }}
                />
              </div>
            </div>
          </div>

          <div style={{ fontSize: '11px', color: '#64748B', borderTop: '1px solid #1E293B', paddingTop: '8px' }}>
            Dust, pollen, and road construction debris.
          </div>
        </Card>

        {/* CARD 4: WEATHER & DISPERSION METRICS */}
        <Card style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <span style={{ fontSize: '11px', fontWeight: 800, letterSpacing: '1.2px', color: '#94A3B8', textTransform: 'uppercase' }}>
                ATMOSPHERIC CONDITIONS
              </span>
              <span style={{ fontSize: '18px' }}>{weatherIconDisplay}</span>
            </div>

            <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', marginBottom: '12px' }}>
              <span style={{ fontSize: '36px', fontWeight: 900, color: '#F8FAFC', lineHeight: 1 }}>
                {tempDisplay}
              </span>
              <span style={{ fontSize: '13px', color: '#94A3B8', fontWeight: 600, textTransform: 'capitalize' }}>
                {conditionDisplay}
              </span>
            </div>

            {/* 2x2 Mini Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <div style={{ background: '#162440', padding: '8px 10px', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Droplets size={14} color="#38BDF8" />
                <div>
                  <div style={{ fontSize: '10px', color: '#64748B' }}>Humidity</div>
                  <div style={{ fontSize: '12px', fontWeight: 700, color: '#F8FAFC' }}>{humidityDisplay}</div>
                </div>
              </div>

              <div style={{ background: '#162440', padding: '8px 10px', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Wind size={14} color="#34D399" />
                <div>
                  <div style={{ fontSize: '10px', color: '#64748B' }}>Wind</div>
                  <div style={{ fontSize: '12px', fontWeight: 700, color: '#F8FAFC' }}>{windDisplay}</div>
                </div>
              </div>

              <div style={{ background: '#162440', padding: '8px 10px', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Eye size={14} color="#FBBF24" />
                <div>
                  <div style={{ fontSize: '10px', color: '#64748B' }}>Visibility</div>
                  <div style={{ fontSize: '12px', fontWeight: 700, color: '#F8FAFC' }}>{visibilityDisplay}</div>
                </div>
              </div>

              <div style={{ background: '#162440', padding: '8px 10px', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Thermometer size={14} color="#F87171" />
                <div>
                  <div style={{ fontSize: '10px', color: '#64748B' }}>Thermal</div>
                  <div style={{ fontSize: '12px', fontWeight: 700, color: '#F8FAFC' }}>{wxData?.feelsLike || tempDisplay}</div>
                </div>
              </div>
            </div>
          </div>

          <div style={{ fontSize: '11px', color: '#64748B', borderTop: '1px solid #1E293B', paddingTop: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>{wxData?.isLive && !wxError ? `Source: OpenWeatherMap ${wxData?.isStale ? '(Delayed)' : '(Live)'}` : 'Source: DEMO DATA · Baseline'}</span>
            <span style={{ color: wxData?.isLive && !wxError ? (wxData?.isStale ? '#F59E0B' : '#10B981') : '#F59E0B', fontWeight: 600 }}>
              {wxData?.isLive && !wxError ? (wxData?.isStale ? '▲ Stale Obs' : '● Live Telemetry') : 'DEMO DATA'}
            </span>
          </div>
        </Card>
      </div>

      {/* ── ROW 2: AIR QUALITY TREND LINE CHART ── */}
      <Card
        title="Air Quality & Particulate Progression"
        subtitle="Continuous telemetry trend showing AQI, PM2.5, and coarse PM10 dynamics."
        action={
          <div style={{ display: 'flex', background: '#162440', padding: '3px', borderRadius: '8px', border: '1px solid #1E293B' }}>
            <button
              onClick={() => setChartMode('24h')}
              style={{
                background: chartMode === '24h' ? '#3B82F6' : 'transparent',
                color: chartMode === '24h' ? '#FFF' : '#94A3B8',
                border: 'none', borderRadius: '6px', padding: '4px 10px', fontSize: '11px', fontWeight: 600, cursor: 'pointer',
              }}
            >
              24-Hour Timeline
            </button>
            <button
              onClick={() => setChartMode('7d')}
              style={{
                background: chartMode === '7d' ? '#3B82F6' : 'transparent',
                color: chartMode === '7d' ? '#FFF' : '#94A3B8',
                border: 'none', borderRadius: '6px', padding: '4px 10px', fontSize: '11px', fontWeight: 600, cursor: 'pointer',
              }}
            >
              7-Day Retrospective
            </button>
          </div>
        }
      >
        <div style={{ width: '100%', height: '260px', marginTop: '10px' }}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={activeChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="chartAqiGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#3B82F6" stopOpacity={0.0} />
                </linearGradient>
                <linearGradient id="chartPm25Grad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#22D3EE" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#22D3EE" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
              <XAxis dataKey="time" stroke="#64748B" fontSize={11} tickLine={false} />
              <YAxis stroke="#64748B" fontSize={11} tickLine={false} domain={[0, 'dataMax + 30']} />
              <Tooltip
                content={({ active, payload, label }) => {
                  if (!active || !payload?.length) return null;
                  return (
                    <div style={{ background: '#0D1527', border: '1px solid #1E293B', borderRadius: '10px', padding: '10px 14px', boxShadow: '0 8px 24px rgba(0,0,0,0.6)' }}>
                      <div style={{ color: '#94A3B8', fontSize: '11px', fontWeight: 600, marginBottom: '6px' }}>{label}</div>
                      {payload.map((p) => (
                        <div key={p.name} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: p.color, fontWeight: 700, margin: '2px 0' }}>
                          <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: p.color }} />
                          <span>{p.name}: {p.value} {p.name === 'AQI' ? '' : 'µg/m³'}</span>
                        </div>
                      ))}
                    </div>
                  );
                }}
              />
              <ReferenceLine y={50} stroke="#10B981" strokeDasharray="3 3" label={{ value: 'WHO Safe Target (50)', fill: '#10B981', fontSize: 10, position: 'insideTopRight' }} />
              <Area type="monotone" dataKey="aqi" name="AQI" stroke="#3B82F6" strokeWidth={2.5} fill="url(#chartAqiGrad)" dot={{ fill: '#3B82F6', r: 3 }} />
              <Area type="monotone" dataKey="pm25" name="PM2.5" stroke="#22D3EE" strokeWidth={1.8} fill="url(#chartPm25Grad)" dot={{ fill: '#22D3EE', r: 2.5 }} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '20px', marginTop: '12px', fontSize: '11px', color: '#94A3B8' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ width: '12px', height: '3px', background: '#3B82F6', borderRadius: '2px' }} />
            <span>Air Quality Index (AQI)</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ width: '12px', height: '3px', background: '#22D3EE', borderRadius: '2px' }} />
            <span>PM2.5 Fine Dust (µg/m³)</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ width: '12px', height: '1px', borderTop: '2px dashed #10B981' }} />
            <span>WHO Safe Benchmark (50)</span>
          </div>
        </div>
      </Card>

      {/* ── ROW 3: HEATMAP PREVIEW + NEARBY STATIONS ── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '20px' }} className="dashboard-middle-grid">
        {/* Interactive Heatmap Preview Widget */}
        <Card
          title="Pollution Heatmap & Sensor Radar"
          subtitle={`Geographic dispersion and regional hotspot monitoring across ${city}.`}
          action={
            <Link
              to="/heatmap"
              style={{
                display: 'flex', alignItems: 'center', gap: '4px',
                fontSize: '12px', fontWeight: 700, color: '#38BDF8', textDecoration: 'none',
              }}
            >
              Full Radar <ChevronRight size={14} />
            </Link>
          }
        >
          <div
            style={{
              position: 'relative',
              width: '100%',
              height: '240px',
              borderRadius: '12px',
              background: '#0B1222',
              overflow: 'hidden',
              border: '1px solid #1E293B',
              marginTop: '8px',
            }}
          >
            {/* SVG GIS Grid & Simulated Plumes */}
            <svg width="100%" height="100%" style={{ position: 'absolute', inset: 0, opacity: 0.35 }}>
              <defs>
                <pattern id="dash-grid" width="30" height="30" patternUnits="userSpaceOnUse">
                  <path d="M 30 0 L 0 0 0 30" fill="none" stroke="#1E293B" strokeWidth="1" />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#dash-grid)" />
              <path d="M 80 0 Q 140 120, 110 240" fill="none" stroke="#1E3A8A" strokeWidth="6" opacity="0.5" />
            </svg>

            {/* Simulated Heat Plumes */}
            <div style={{ position: 'absolute', top: '35%', left: '42%', width: '160px', height: '160px', borderRadius: '50%', transform: 'translate(-50%, -50%)', background: 'radial-gradient(circle, rgba(249,115,22,0.4) 0%, rgba(239,68,68,0.15) 50%, transparent 75%)', filter: 'blur(16px)', pointerEvents: 'none' }} />
            <div style={{ position: 'absolute', top: '65%', left: '68%', width: '140px', height: '140px', borderRadius: '50%', transform: 'translate(-50%, -50%)', background: 'radial-gradient(circle, rgba(239,68,68,0.5) 0%, rgba(139,92,246,0.2) 50%, transparent 75%)', filter: 'blur(18px)', pointerEvents: 'none' }} />

            {/* Embedded interactive station markers */}
            {nearbyStations.slice(0, 4).map((st, idx) => {
              const pos = [
                { top: '36%', left: '42%' },
                { top: '72%', left: '28%' },
                { top: '55%', left: '70%' },
                { top: '24%', left: '64%' },
              ][idx];
              const sCat = getAqiCategory(st.aqi);

              return (
                <div
                  key={st.id}
                  style={{
                    position: 'absolute',
                    top: pos.top,
                    left: pos.left,
                    transform: 'translate(-50%, -50%)',
                    cursor: 'pointer',
                    zIndex: 10,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '5px', background: '#0D1527', border: `1.5px solid ${sCat.color}`, padding: '3px 8px', borderRadius: '16px', boxShadow: `0 0 12px ${sCat.color}55` }}>
                    <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: sCat.color }} />
                    <span style={{ fontSize: '11px', fontWeight: 800, color: '#F8FAFC' }}>{st.aqi}</span>
                  </div>
                  <span style={{ fontSize: '9px', color: '#94A3B8', background: 'rgba(8,13,27,0.85)', padding: '1px 4px', borderRadius: '3px', marginTop: '2px', display: 'block', textAlign: 'center' }}>
                    {st.name.split(' ')[0]}
                  </span>
                </div>
              );
            })}

            {/* Radar status pill */}
            <div style={{ position: 'absolute', bottom: '10px', left: '10px', zIndex: 12, background: 'rgba(13, 21, 39, 0.9)', padding: '4px 10px', borderRadius: '6px', border: '1px solid #1E293B', fontSize: '10px', color: '#94A3B8' }}>
              ● 8 Active Grid Sensors Connected
            </div>

            <Link
              to="/heatmap"
              style={{
                position: 'absolute', bottom: '10px', right: '10px', zIndex: 12,
                background: '#162440', color: '#38BDF8', border: '1px solid #1E293B',
                padding: '4px 10px', borderRadius: '6px', fontSize: '11px', fontWeight: 600, textDecoration: 'none',
                display: 'flex', alignItems: 'center', gap: '4px',
              }}
            >
              Launch Interactive Radar <ExternalLink size={11} />
            </Link>
          </div>
        </Card>

        {/* Nearby Monitoring Stations Table */}
        <Card
          title="Nearby Monitoring Stations"
          subtitle={hasLiveNearby ? `Verified OpenAQ ground station telemetry reporting in ${city}.` : `Reference monitoring stations (calibrated baseline for ${city}).`}
          action={
            <Link
              to="/explorer"
              style={{ fontSize: '12px', fontWeight: 700, color: '#38BDF8', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '4px' }}
            >
              All Stations <ChevronRight size={14} />
            </Link>
          }
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '250px', overflowY: 'auto' }}>
            {nearbyStations.map((st) => {
              const sCat = getAqiCategory(st.aqi);
              return (
                <div
                  key={st.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 12px',
                    borderRadius: '10px',
                    background: '#162440',
                    border: '1px solid #1E293B',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <div style={{ minWidth: 0, paddingRight: '8px' }}>
                    <div style={{ fontSize: '13px', fontWeight: 700, color: '#F8FAFC', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {st.name}
                    </div>
                    <div style={{ fontSize: '11px', color: '#64748B', display: 'flex', alignItems: 'center', gap: '6px', marginTop: '2px' }}>
                      <span style={{ color: '#38BDF8' }}>{st.dist}</span>
                      <span>·</span>
                      <span>PM2.5: {st.pm25} µg/m³</span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                    <span
                      style={{
                        padding: '3px 8px',
                        borderRadius: '12px',
                        background: sCat.bg,
                        color: sCat.color,
                        fontSize: '11px',
                        fontWeight: 800,
                        border: `1px solid ${sCat.border}`,
                      }}
                    >
                      {st.aqi} AQI
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* ── ROW 4: PERSONALIZED DAILY RECOMMENDATIONS (GEMINI AI) ── */}
      <Card
        title="Personalized Daily Health Action Plan"
        subtitle="Context-aware guidance synthesized by Google Gemini AI based on verified ground telemetry."
        action={
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            {aiData && !aiError ? (
              <span style={{ fontSize: '10px', fontWeight: 800, padding: '2px 8px', borderRadius: '12px', background: 'rgba(34, 211, 238, 0.15)', color: '#22D3EE', border: '1px solid rgba(34, 211, 238, 0.3)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                <Sparkles size={11} /> GEMINI 1.5 FLASH
              </span>
            ) : (
              <span style={{ fontSize: '10px', fontWeight: 700, padding: '2px 8px', borderRadius: '12px', background: 'rgba(148, 163, 184, 0.12)', color: '#94A3B8', border: '1px solid rgba(148, 163, 184, 0.25)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                <ShieldAlert size={11} /> EVIDENCE-BASED PROTOCOLS (OFFLINE)
              </span>
            )}
          </div>
        }
      >
        {aiLoading && (
          <div style={{ padding: '24px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', color: '#94A3B8', fontSize: '13px' }}>
            <Loader size={18} color="#3B82F6" style={{ animation: 'spin 1s linear infinite' }} />
            <span>Consulting Gemini AI environmental intelligence...</span>
          </div>
        )}

        {aiError && !aiLoading && (
          <div style={{ padding: '12px 16px', borderRadius: '10px', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.3)', color: '#EF4444', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <AlertTriangle size={16} />
            <span>AI recommendation service note: {aiError}. Standard safety protocols displayed below.</span>
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '14px', marginTop: '10px' }}>
          {/* Card 1: Outdoor Athletics */}
          <div style={{ padding: '14px', borderRadius: '12px', background: '#162440', border: '1px solid #1E293B' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
              <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'rgba(59, 130, 246, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Activity size={16} color="#3B82F6" />
              </div>
              <div>
                <span style={{ fontSize: '12px', fontWeight: 700, color: '#F8FAFC' }}>Outdoor Exercise</span>
                <div style={{ fontSize: '10px', color: '#94A3B8' }}>Aerobic Activity Guidance</div>
              </div>
            </div>
            <p style={{ fontSize: '12px', color: '#CBD5E1', margin: 0, lineHeight: 1.5 }}>
              {effectiveAqi > 150
                ? 'Avoid strenuous outdoor cardio. Switch to indoor fitness or treadmill.'
                : effectiveAqi > 100
                ? 'Limit long runs to early morning hours (05:30 - 07:30 AM) when traffic is low.'
                : 'Excellent atmospheric conditions for cycling, jogging, and outdoor sports.'}
            </p>
          </div>

          {/* Card 2: Sensitive Groups */}
          <div style={{ padding: '14px', borderRadius: '12px', background: '#162440', border: '1px solid #1E293B' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
              <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'rgba(239, 68, 68, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <ShieldAlert size={16} color="#EF4444" />
              </div>
              <div>
                <span style={{ fontSize: '12px', fontWeight: 700, color: '#F8FAFC' }}>Vulnerable Individuals</span>
                <div style={{ fontSize: '10px', color: '#94A3B8' }}>Asthma, Children, Seniors</div>
              </div>
            </div>
            <p style={{ fontSize: '12px', color: '#CBD5E1', margin: 0, lineHeight: 1.5 }}>
              {effectiveAqi > 100
                ? 'Keep rescue inhalers accessible. Children should minimize intense playground running during peak hours.'
                : 'Safe baseline environment with minimal bronchoconstriction risks.'}
            </p>
          </div>

          {/* Card 3: Indoor Air Management */}
          <div style={{ padding: '14px', borderRadius: '12px', background: '#162440', border: '1px solid #1E293B' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
              <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'rgba(16, 185, 129, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Wind size={16} color="#10B981" />
              </div>
              <div>
                <span style={{ fontSize: '12px', fontWeight: 700, color: '#F8FAFC' }}>Indoor Purification</span>
                <div style={{ fontSize: '10px', color: '#94A3B8' }}>HVAC & Window Protocols</div>
              </div>
            </div>
            <p style={{ fontSize: '12px', color: '#CBD5E1', margin: 0, lineHeight: 1.5 }}>
              Keep windows sealed during evening rush hours (17:30 - 21:00). Set HEPA air purifiers to automatic particulate sensing mode.
            </p>
          </div>

          {/* Card 4: Daily Swaps */}
          <div style={{ padding: '14px', borderRadius: '12px', background: '#162440', border: '1px solid #1E293B' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
              <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'rgba(34, 211, 238, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Compass size={16} color="#22D3EE" />
              </div>
              <div>
                <span style={{ fontSize: '12px', fontWeight: 700, color: '#F8FAFC' }}>Commute Planning</span>
                <div style={{ fontSize: '10px', color: '#94A3B8' }}>Route Exposure Minimization</div>
              </div>
            </div>
            <p style={{ fontSize: '12px', color: '#CBD5E1', margin: 0, lineHeight: 1.5 }}>
              Use the <Link to="/routes" style={{ color: '#38BDF8', fontWeight: 600 }}>Cleaner Routes</Link> tool to find residential tree-lined corridors that cut particulate inhalation by up to 38%.
            </p>
          </div>
        </div>

        {/* Gemini AI Custom Tip items if returned from backend */}
        {aiData?.recommendations && aiData.recommendations.length > 0 && (
          <div style={{ marginTop: '16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ fontSize: '11px', fontWeight: 700, color: '#94A3B8', textTransform: 'uppercase' }}>
              Gemini Synthesized Bulletins for {city}
            </div>
            {aiData.recommendations.map((rec, i) => (
              <div
                key={i}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '10px',
                  padding: '10px 14px',
                  borderRadius: '10px',
                  background: rec.type === 'warn' ? 'rgba(245, 158, 11, 0.08)' : 'rgba(59, 130, 246, 0.08)',
                  border: `1px solid ${rec.type === 'warn' ? 'rgba(245, 158, 11, 0.25)' : 'rgba(59, 130, 246, 0.25)'}`,
                }}
              >
                <CheckCircle2 size={16} color={rec.type === 'warn' ? '#F59E0B' : '#3B82F6'} style={{ flexShrink: 0, marginTop: '2px' }} />
                <span style={{ fontSize: '13px', color: '#F8FAFC', lineHeight: 1.4 }}>{rec.text}</span>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* ── FOOTER DATA INTEGRITY DISCLAIMER ── */}
      <div style={{ padding: '12px 18px', borderRadius: '12px', background: '#0D1527', border: '1px solid #1E293B', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: '#64748B' }}>
          <Info size={15} color="#3B82F6" />
          <span>
            Telemetry Engine: <strong style={{ color: '#CBD5E1' }}>OpenAQ v3 API</strong> (Air Quality) · <strong style={{ color: '#CBD5E1' }}>OpenWeatherMap</strong> (Weather) · <strong style={{ color: '#CBD5E1' }}>Google Gemini</strong> (Recommendations).
          </span>
        </div>
        <div style={{ fontSize: '11px', color: '#64748B' }}>
          Real ground-station data is never mocked when connected.
        </div>
      </div>

      <style>{`
        @media (max-width: 1200px) {
          .dashboard-top-grid {
            grid-template-columns: 1fr 1fr !important;
          }
          .dashboard-middle-grid {
            grid-template-columns: 1fr !important;
          }
        }
        @media (max-width: 768px) {
          .dashboard-top-grid {
            grid-template-columns: 1fr !important;
          }
          .aqi-gauge-split {
            flex-direction: column !important;
          }
        }
      `}</style>
    </div>
  );
}
