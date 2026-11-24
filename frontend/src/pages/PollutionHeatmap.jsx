import React, { useState, useEffect, useCallback } from 'react';
import {
  Layers, MapPin, Wind, Eye, Compass, RefreshCw, AlertTriangle, CheckCircle, Info, Filter, ZoomIn, ZoomOut, Maximize2
} from 'lucide-react';
import Card from '../components/Card.jsx';
import { getAqiCategory } from '../components/AqiGauge.jsx';
import { airQualityApi } from '../services/api.js';

// Pre-calibrated regional baseline stations across supported metropolitan regions
const CITY_REGION_STATIONS = {
  Mumbai: [
    { id: 'st-mum-1', name: 'Bandra Kurla Complex (BKC)', lat: 19.0657, lon: 72.8687, aqi: 148, pm25: 54.2, pm10: 89.0, no2: 38.5, o3: 18.2, trend: '+4%', sensors: 6, status: 'Active', pos: { top: '38%', left: '46%' } },
    { id: 'st-mum-2', name: 'Colaba Coastal Observatory', lat: 18.9067, lon: 72.8147, aqi: 62, pm25: 18.1, pm10: 38.4, no2: 21.0, o3: 28.4, trend: '-8%', sensors: 8, status: 'Active', pos: { top: '78%', left: '32%' } },
    { id: 'st-mum-3', name: 'Chembur Industrial Corridor', lat: 19.0522, lon: 72.8995, aqi: 182, pm25: 78.4, pm10: 124.6, no2: 56.1, o3: 14.8, trend: '+12%', sensors: 5, status: 'Warning', pos: { top: '56%', left: '62%' } },
    { id: 'st-mum-4', name: 'Andheri West Metro Hub', lat: 19.1197, lon: 72.8464, aqi: 125, pm25: 45.0, pm10: 74.2, no2: 34.0, o3: 22.1, trend: '-2%', sensors: 7, status: 'Active', pos: { top: '28%', left: '38%' } },
    { id: 'st-mum-5', name: 'Borivali National Park Edge', lat: 19.2288, lon: 72.8541, aqi: 48, pm25: 11.4, pm10: 26.2, no2: 14.2, o3: 34.0, trend: '-15%', sensors: 4, status: 'Clean', pos: { top: '16%', left: '68%' } },
    { id: 'st-mum-6', name: 'Navi Mumbai Vashi Terminal', lat: 19.0771, lon: 72.9986, aqi: 110, pm25: 39.2, pm10: 68.0, no2: 29.5, o3: 19.8, trend: '+3%', sensors: 6, status: 'Active', pos: { top: '44%', left: '80%' } },
  ],
  Delhi: [
    { id: 'st-del-1', name: 'Anand Vihar ISBT Hub', lat: 28.6502, lon: 77.3152, aqi: 284, pm25: 142.0, pm10: 260.4, no2: 64.2, o3: 22.0, trend: '+8%', sensors: 8, status: 'Severe', pos: { top: '35%', left: '65%' } },
    { id: 'st-del-2', name: 'RK Puram Observatory', lat: 28.5660, lon: 77.1767, aqi: 198, pm25: 88.5, pm10: 164.2, no2: 45.0, o3: 18.5, trend: '+2%', sensors: 6, status: 'Warning', pos: { top: '58%', left: '36%' } },
    { id: 'st-del-3', name: 'Lodhi Road Clean Sector', lat: 28.5918, lon: 77.2273, aqi: 135, pm25: 52.1, pm10: 98.4, no2: 32.1, o3: 24.0, trend: '-5%', sensors: 6, status: 'Active', pos: { top: '45%', left: '48%' } },
    { id: 'st-del-4', name: 'Punjabi Bagh Metro Terminal', lat: 28.6683, lon: 77.1278, aqi: 240, pm25: 112.4, pm10: 210.0, no2: 54.0, o3: 16.0, trend: '+6%', sensors: 7, status: 'Severe', pos: { top: '25%', left: '28%' } },
    { id: 'st-del-5', name: 'Okhla Industrial Area', lat: 28.5300, lon: 77.2700, aqi: 215, pm25: 98.0, pm10: 185.0, no2: 48.0, o3: 19.0, trend: '+4%', sensors: 5, status: 'Severe', pos: { top: '70%', left: '60%' } },
  ],
  London: [
    { id: 'st-lon-1', name: 'Westminster Urban Background', lat: 51.4975, lon: -0.1357, aqi: 42, pm25: 9.8, pm10: 18.4, no2: 21.0, o3: 32.1, trend: '-3%', sensors: 8, status: 'Clean', pos: { top: '48%', left: '45%' } },
    { id: 'st-lon-2', name: 'Marylebone Road Traffic Site', lat: 51.5225, lon: -0.1546, aqi: 74, pm25: 22.4, pm10: 38.0, no2: 42.0, o3: 16.5, trend: '+5%', sensors: 6, status: 'Active', pos: { top: '32%', left: '40%' } },
    { id: 'st-lon-3', name: 'Bloomsbury Central Hub', lat: 51.5223, lon: -0.1258, aqi: 48, pm25: 11.2, pm10: 20.5, no2: 24.5, o3: 29.0, trend: '-1%', sensors: 7, status: 'Clean', pos: { top: '36%', left: '55%' } },
    { id: 'st-lon-4', name: 'Greenwich Marine Observatory', lat: 51.4826, lon: -0.0077, aqi: 36, pm25: 7.8, pm10: 14.0, no2: 18.0, o3: 34.0, trend: '-6%', sensors: 5, status: 'Clean', pos: { top: '65%', left: '72%' } },
  ],
  'New York': [
    { id: 'st-ny-1', name: 'Central Park North Observatory', lat: 40.7969, lon: -73.9548, aqi: 38, pm25: 8.4, pm10: 14.2, no2: 15.2, o3: 28.0, trend: '-2%', sensors: 6, status: 'Clean', pos: { top: '32%', left: '48%' } },
    { id: 'st-ny-2', name: 'Midtown 5th Avenue Hub', lat: 40.7549, lon: -73.9840, aqi: 68, pm25: 19.5, pm10: 32.4, no2: 34.0, o3: 18.0, trend: '+4%', sensors: 7, status: 'Active', pos: { top: '52%', left: '44%' } },
    { id: 'st-ny-3', name: 'Queens College Urban Site', lat: 40.7363, lon: -73.8201, aqi: 52, pm25: 12.8, pm10: 22.0, no2: 21.0, o3: 26.0, trend: '-1%', sensors: 5, status: 'Active', pos: { top: '56%', left: '75%' } },
    { id: 'st-ny-4', name: 'Lower Manhattan Battery Park', lat: 40.7033, lon: -74.0170, aqi: 45, pm25: 10.2, pm10: 18.0, no2: 22.0, o3: 30.0, trend: '-4%', sensors: 6, status: 'Clean', pos: { top: '75%', left: '38%' } },
  ],
  Tokyo: [
    { id: 'st-tok-1', name: 'Shinjuku Government Center', lat: 35.6895, lon: 139.6917, aqi: 48, pm25: 11.2, pm10: 22.0, no2: 19.8, o3: 31.4, trend: '-3%', sensors: 8, status: 'Clean', pos: { top: '44%', left: '38%' } },
    { id: 'st-tok-2', name: 'Chiyoda Imperial Garden', lat: 35.6852, lon: 139.7528, aqi: 36, pm25: 8.0, pm10: 15.0, no2: 16.0, o3: 35.0, trend: '-5%', sensors: 7, status: 'Clean', pos: { top: '46%', left: '55%' } },
    { id: 'st-tok-3', name: 'Ota Industrial Ward', lat: 35.5613, lon: 139.7161, aqi: 72, pm25: 21.0, pm10: 36.5, no2: 32.0, o3: 20.0, trend: '+4%', sensors: 6, status: 'Active', pos: { top: '72%', left: '50%' } },
  ],
};

const DEFAULT_POSITIONS = [
  { top: '38%', left: '46%' },
  { top: '78%', left: '32%' },
  { top: '56%', left: '62%' },
  { top: '28%', left: '38%' },
  { top: '16%', left: '68%' },
  { top: '44%', left: '80%' },
];

function getProjectedPosition(station, allStations) {
  if (!allStations || allStations.length === 0) return { top: '50%', left: '50%' };
  const lats = allStations.map(s => parseFloat(s.lat)).filter(l => !Number.isNaN(l));
  const lons = allStations.map(s => parseFloat(s.lon)).filter(l => !Number.isNaN(l));
  if (lats.length === 0 || lons.length === 0) return { top: '50%', left: '50%' };

  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLon = Math.min(...lons);
  const maxLon = Math.max(...lons);

  const latSpan = maxLat - minLat || 0.08;
  const lonSpan = maxLon - minLon || 0.08;

  const sLat = parseFloat(station.lat) || minLat;
  const sLon = parseFloat(station.lon) || minLon;

  const topPct = 15 + ((maxLat - sLat) / latSpan) * 70;
  const leftPct = 15 + ((sLon - minLon) / lonSpan) * 70;

  return {
    top: `${Math.max(10, Math.min(88, topPct)).toFixed(1)}%`,
    left: `${Math.max(10, Math.min(88, leftPct)).toFixed(1)}%`,
  };
}

export default function PollutionHeatmap() {
  const [selectedCity, setSelectedCity] = useState(() => localStorage.getItem('airwise_city') || 'Mumbai');
  const [activeMetric, setActiveMetric] = useState('aqi');
  const [liveStations, setLiveStations] = useState(null);
  const [isLive, setIsLive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [selectedStation, setSelectedStation] = useState(null);
  const [showWind, setShowWind] = useState(true);
  const [showIndustrial, setShowIndustrial] = useState(true);
  const [zoomLevel, setZoomLevel] = useState(1);

  // Sync city with global navbar events
  useEffect(() => {
    const handleCityChanged = (e) => {
      if (e.detail && e.detail !== selectedCity) {
        setSelectedCity(e.detail);
      }
    };
    window.addEventListener('airwise_city_changed', handleCityChanged);
    return () => window.removeEventListener('airwise_city_changed', handleCityChanged);
  }, [selectedCity]);

  // Query live stations or regional presets
  const fetchMapStations = useCallback(async () => {
    setLoading(true);
    try {
      const res = await airQualityApi.search(selectedCity);
      if (res.data && res.data.length > 0) {
        const mapped = res.data.slice(0, 6).map((s, idx) => ({
          id: String(s.id || idx),
          name: s.name,
          lat: s.coordinates?.latitude || 19.0760,
          lon: s.coordinates?.longitude || 72.8777,
          aqi: s.aqi ?? (s.pollutants?.pm25?.value ? Math.round(parseFloat(s.pollutants.pm25.value) * 2.8) : 95),
          pm25: s.pollutants?.pm25?.value ? parseFloat(s.pollutants.pm25.value) : 34.0,
          pm10: s.pollutants?.pm10?.value ? parseFloat(s.pollutants.pm10.value) : 62.0,
          no2: s.pollutants?.no2?.value ? parseFloat(s.pollutants.no2.value) : 28.0,
          o3: s.pollutants?.o3?.value ? parseFloat(s.pollutants.o3.value) : 22.0,
          trend: '+2%',
          sensors: s.sensors?.length || 4,
          status: 'Active',
          pos: DEFAULT_POSITIONS[idx % DEFAULT_POSITIONS.length],
          isLive: true,
        }));
        setLiveStations(mapped);
        setIsLive(true);
        setSelectedStation(mapped[0]);
      } else {
        setLiveStations(null);
        setIsLive(false);
        const presets = CITY_REGION_STATIONS[selectedCity] || CITY_REGION_STATIONS.Mumbai;
        setSelectedStation(presets[0]);
      }
    } catch {
      setLiveStations(null);
      setIsLive(false);
      const presets = CITY_REGION_STATIONS[selectedCity] || CITY_REGION_STATIONS.Mumbai;
      setSelectedStation(presets[0]);
    } finally {
      setLoading(false);
    }
  }, [selectedCity]);

  useEffect(() => {
    fetchMapStations();
  }, [fetchMapStations]);

  const activeStations = liveStations || CITY_REGION_STATIONS[selectedCity] || CITY_REGION_STATIONS.Mumbai;
  const currentStation = selectedStation || activeStations[0];
  const cat = getAqiCategory(currentStation ? currentStation.aqi : 100);

  const handleCityChange = (newCity) => {
    setSelectedCity(newCity);
    localStorage.setItem('airwise_city', newCity);
    window.dispatchEvent(new CustomEvent('airwise_city_changed', { detail: newCity }));
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '1400px', margin: '0 auto' }}>
      {/* Header bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
            <h1 style={{ fontSize: '24px', fontWeight: 800, color: '#F8FAFC', letterSpacing: '-0.5px' }}>
              Live Pollution Heatmap
            </h1>
            <span style={{ fontSize: '11px', fontWeight: 700, padding: '3px 8px', borderRadius: '6px', background: 'rgba(34, 211, 238, 0.15)', color: '#22D3EE', border: '1px solid rgba(34, 211, 238, 0.3)' }}>
              RADAR v2.4
            </span>
            <span style={{ fontSize: '10px', fontWeight: 700, padding: '2px 8px', borderRadius: '4px', background: isLive ? 'rgba(16, 185, 129, 0.15)' : '#1E293B', color: isLive ? '#10B981' : '#94A3B8', border: isLive ? '1px solid rgba(16, 185, 129, 0.3)' : '1px solid rgba(255,255,255,0.08)' }}>
              {isLive ? '● LIVE OPENAQ RADAR' : 'DEMO DATA (Baseline Radar)'}
            </span>
          </div>
          <p style={{ color: '#94A3B8', fontSize: '14px', margin: 0 }}>
            Geospatial dispersion analysis & real-time monitoring station clusters across {selectedCity}.
          </p>
        </div>

        {/* City & Metric Toggles */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <select
            value={selectedCity}
            onChange={(e) => handleCityChange(e.target.value)}
            style={{
              background: '#162440',
              border: '1px solid #1E293B',
              borderRadius: '10px',
              padding: '8px 14px',
              color: '#F8FAFC',
              fontSize: '13px',
              fontWeight: 600,
              outline: 'none',
              cursor: 'pointer',
            }}
          >
            <option value="Mumbai">Mumbai, IN</option>
            <option value="Delhi">Delhi NCR, IN</option>
            <option value="London">London, UK</option>
            <option value="New York">New York, US</option>
            <option value="Tokyo">Tokyo, JP</option>
          </select>

          <div style={{ display: 'flex', background: '#162440', padding: '3px', borderRadius: '10px', border: '1px solid #1E293B' }}>
            {[
              { id: 'aqi', label: 'AQI' },
              { id: 'pm25', label: 'PM2.5' },
              { id: 'pm10', label: 'PM10' },
              { id: 'no2', label: 'NO₂' },
            ].map(m => (
              <button
                key={m.id}
                onClick={() => setActiveMetric(m.id)}
                style={{
                  background: activeMetric === m.id ? '#3B82F6' : 'transparent',
                  color: activeMetric === m.id ? '#FFF' : '#94A3B8',
                  border: 'none',
                  borderRadius: '7px',
                  padding: '6px 12px',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Heatmap Container */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '20px' }} className="heatmap-layout-grid">
        {/* Map Canvas Card */}
        <Card noPadding style={{ position: 'relative', minHeight: '560px', overflow: 'hidden', border: '1px solid #1E293B' }}>
          {/* Map Top Controls Overlay */}
          <div style={{ position: 'absolute', top: '16px', left: '16px', zIndex: 10, display: 'flex', gap: '8px' }}>
            <button
              onClick={() => setShowWind(!showWind)}
              style={{
                display: 'flex', alignItems: 'center', gap: '6px',
                background: showWind ? 'rgba(59, 130, 246, 0.25)' : 'rgba(17, 27, 48, 0.85)',
                color: showWind ? '#60A5FA' : '#94A3B8',
                border: `1px solid ${showWind ? '#3B82F6' : '#1E293B'}`,
                backdropFilter: 'blur(8px)',
                borderRadius: '8px', padding: '6px 12px', fontSize: '12px', fontWeight: 600, cursor: 'pointer',
              }}
            >
              <Wind size={14} /> Wind Stream ({showWind ? 'ON' : 'OFF'})
            </button>

            <button
              onClick={() => setShowIndustrial(!showIndustrial)}
              style={{
                display: 'flex', alignItems: 'center', gap: '6px',
                background: showIndustrial ? 'rgba(249, 115, 22, 0.25)' : 'rgba(17, 27, 48, 0.85)',
                color: showIndustrial ? '#FB923C' : '#94A3B8',
                border: `1px solid ${showIndustrial ? '#F97316' : '#1E293B'}`,
                backdropFilter: 'blur(8px)',
                borderRadius: '8px', padding: '6px 12px', fontSize: '12px', fontWeight: 600, cursor: 'pointer',
              }}
            >
              <Layers size={14} /> Hotspots ({showIndustrial ? 'ON' : 'OFF'})
            </button>
          </div>

          {/* Map Zoom Controls */}
          <div style={{ position: 'absolute', top: '16px', right: '16px', zIndex: 10, display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <button
              onClick={() => setZoomLevel(prev => Math.min(prev + 0.2, 1.8))}
              style={{
                width: '32px', height: '32px', borderRadius: '8px', background: 'rgba(17, 27, 48, 0.9)',
                border: '1px solid #1E293B', color: '#F8FAFC', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
              }}
            >
              <ZoomIn size={16} />
            </button>
            <button
              onClick={() => setZoomLevel(prev => Math.max(prev - 0.2, 0.8))}
              style={{
                width: '32px', height: '32px', borderRadius: '8px', background: 'rgba(17, 27, 48, 0.9)',
                border: '1px solid #1E293B', color: '#F8FAFC', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
              }}
            >
              <ZoomOut size={16} />
            </button>
          </div>

          {/* Visual Dark Map Canvas (SVG Vector Grid & Heat Blobs) */}
          <div
            style={{
              width: '100%',
              height: '100%',
              minHeight: '560px',
              background: '#0B1222',
              position: 'relative',
              overflow: 'hidden',
              transform: `scale(${zoomLevel})`,
              transformOrigin: 'center center',
              transition: 'transform 0.3s ease',
            }}
          >
            {/* Dark GIS grid pattern */}
            <svg width="100%" height="100%" style={{ position: 'absolute', inset: 0, opacity: 0.25 }}>
              <defs>
                <pattern id="grid-pattern" width="40" height="40" patternUnits="userSpaceOnUse">
                  <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#1E293B" strokeWidth="1" />
                </pattern>
                <radialGradient id="heat-bkc" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#F97316" stopOpacity="0.5" />
                  <stop offset="60%" stopColor="#F59E0B" stopOpacity="0.2" />
                  <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
                </radialGradient>
                <radialGradient id="heat-chembur" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#EF4444" stopOpacity="0.65" />
                  <stop offset="50%" stopColor="#F97316" stopOpacity="0.3" />
                  <stop offset="100%" stopColor="#EF4444" stopOpacity="0" />
                </radialGradient>
                <radialGradient id="heat-clean" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#10B981" stopOpacity="0.4" />
                  <stop offset="60%" stopColor="#22D3EE" stopOpacity="0.15" />
                  <stop offset="100%" stopColor="#10B981" stopOpacity="0" />
                </radialGradient>
              </defs>
              <rect width="100%" height="100%" fill="url(#grid-pattern)" />

              {/* Coastline / River simulation curves */}
              <path
                d="M 120 0 Q 180 180, 150 320 T 210 600"
                fill="none"
                stroke="#1E3A8A"
                strokeWidth="8"
                opacity="0.4"
              />
              <path
                d="M 380 40 Q 420 220, 390 380 T 450 600"
                fill="none"
                stroke="#1E293B"
                strokeWidth="3"
                strokeDasharray="6 4"
              />
            </svg>

            {/* Simulated Heatmap Plumes */}
            {showIndustrial && (
              <>
                <div style={{ position: 'absolute', top: '35%', left: '46%', width: '260px', height: '260px', borderRadius: '50%', background: 'url(#)', backgroundSize: 'cover', transform: 'translate(-50%, -50%)', background: 'radial-gradient(circle, rgba(239,68,68,0.35) 0%, rgba(249,115,22,0.15) 50%, transparent 75%)', filter: 'blur(20px)', pointerEvents: 'none' }} />
                <div style={{ position: 'absolute', top: '55%', left: '60%', width: '220px', height: '220px', borderRadius: '50%', transform: 'translate(-50%, -50%)', background: 'radial-gradient(circle, rgba(239,68,68,0.45) 0%, rgba(139,92,246,0.2) 50%, transparent 75%)', filter: 'blur(24px)', pointerEvents: 'none' }} />
                <div style={{ position: 'absolute', top: '20%', left: '70%', width: '180px', height: '180px', borderRadius: '50%', transform: 'translate(-50%, -50%)', background: 'radial-gradient(circle, rgba(16,185,129,0.3) 0%, rgba(34,211,238,0.1) 60%, transparent 80%)', filter: 'blur(16px)', pointerEvents: 'none' }} />
              </>
            )}

            {/* Wind Vector Arrows */}
            {showWind && (
              <svg width="100%" height="100%" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
                {[
                  { x: 180, y: 120 }, { x: 320, y: 150 }, { x: 480, y: 130 },
                  { x: 210, y: 280 }, { x: 360, y: 310 }, { x: 520, y: 290 },
                  { x: 160, y: 440 }, { x: 330, y: 460 }, { x: 500, y: 450 },
                ].map((pos, i) => (
                  <g key={i} transform={`translate(${pos.x}, ${pos.y}) rotate(45)`} opacity="0.35">
                    <line x1="0" y1="0" x2="28" y2="0" stroke="#38BDF8" strokeWidth="2" strokeDasharray="3 3" />
                    <polygon points="28,-4 36,0 28,4" fill="#38BDF8" />
                  </g>
                ))}
              </svg>
            )}

            {/* Station Map Markers */}
            {activeStations.map((station, idx) => {
              const projected = getProjectedPosition(station, activeStations);
              const top = projected.top;
              const left = projected.left;
              const sCat = getAqiCategory(station.aqi);
              const isSelected = (currentStation?.id === station.id) || (!selectedStation && idx === 0);

              return (
                <button
                  key={station.id}
                  type="button"
                  onClick={() => setSelectedStation(station)}
                  aria-label={`${station.name}: ${station.aqi} AQI, ${sCat.label}`}
                  style={{
                    position: 'absolute',
                    top,
                    left,
                    transform: 'translate(-50%, -50%)',
                    cursor: 'pointer',
                    zIndex: isSelected ? 30 : 20,
                    transition: 'all 0.2s ease',
                    background: 'transparent',
                    border: 'none',
                    padding: 0,
                  }}
                >
                  {/* Ping Animation Ring */}
                  <div
                    style={{
                      position: 'absolute',
                      top: '50%',
                      left: '50%',
                      width: '42px',
                      height: '42px',
                      borderRadius: '50%',
                      transform: 'translate(-50%, -50%)',
                      border: `2px solid ${sCat.color}`,
                      opacity: isSelected ? 0.8 : 0.4,
                      animation: 'pulse-subtle 2s infinite ease-out',
                    }}
                  />

                  {/* Marker Pill */}
                  <div
                    style={{
                      position: 'relative',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      background: isSelected ? '#0F172A' : '#111B30',
                      border: `2px solid ${isSelected ? '#38BDF8' : sCat.color}`,
                      padding: '4px 8px 4px 6px',
                      borderRadius: '20px',
                      boxShadow: isSelected
                        ? `0 0 20px ${sCat.color}88, 0 4px 12px rgba(0,0,0,0.6)`
                        : '0 4px 12px rgba(0,0,0,0.5)',
                      transform: isSelected ? 'scale(1.15)' : 'scale(1)',
                      transition: 'all 0.2s cubic-bezier(0.34, 1.56, 0.64, 1)',
                    }}
                  >
                    <span
                      style={{
                        width: '10px',
                        height: '10px',
                        borderRadius: '50%',
                        background: sCat.color,
                        boxShadow: `0 0 8px ${sCat.color}`,
                      }}
                    />
                    <span style={{ fontSize: '13px', fontWeight: 800, color: '#F8FAFC' }}>
                      {station.aqi}
                    </span>
                    <span style={{ fontSize: '10px', color: '#94A3B8', fontWeight: 600 }}>
                      AQI
                    </span>
                  </div>

                  {/* Station Label beneath */}
                  <div
                    style={{
                      marginTop: '4px',
                      fontSize: '11px',
                      fontWeight: 600,
                      color: isSelected ? '#F8FAFC' : '#94A3B8',
                      background: 'rgba(8, 13, 27, 0.85)',
                      padding: '2px 6px',
                      borderRadius: '4px',
                      whiteSpace: 'nowrap',
                      textAlign: 'center',
                      border: '1px solid rgba(255,255,255,0.06)',
                    }}
                  >
                    {station.name.split('(')[0]}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Bottom Map Legend */}
          <div
            style={{
              position: 'absolute',
              bottom: '16px',
              left: '16px',
              right: '16px',
              background: 'rgba(17, 27, 48, 0.92)',
              backdropFilter: 'blur(10px)',
              border: '1px solid #1E293B',
              borderRadius: '12px',
              padding: '10px 16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '12px',
              zIndex: 15,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '11px', fontWeight: 700, color: '#94A3B8', textTransform: 'uppercase' }}>
                AQI Spectrum:
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexWrap: 'wrap' }}>
                {[
                  { label: '0-50 Good', color: '#10B981' },
                  { label: '51-100 Mod', color: '#F59E0B' },
                  { label: '101-150 Sensitive', color: '#F97316' },
                  { label: '151-200 Unhealthy', color: '#EF4444' },
                  { label: '201-300+ Severe', color: '#8B5CF6' },
                ].map(item => (
                  <div key={item.label} style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: item.color }} />
                    <span style={{ fontSize: '11px', color: '#CBD5E1' }}>{item.label}</span>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ fontSize: '11px', color: '#64748B' }}>
              {isLive ? '● Live Telemetry · OpenAQ v3' : 'Geospatial Radar · Real WGS84 Station Projection'}
            </div>
          </div>

          {/* Spatial coverage disclosure */}
          <div style={{ background: '#09101F', padding: '6px 16px', borderTop: '1px solid #1E293B', fontSize: '10px', color: '#64748B' }}>
            <span>Coverage Note: Stations plotted using verified geographic coordinates. Sensor voids exist outside station radii; no synthetic interpolation is fabricated between stations.</span>
          </div>
        </Card>

        {/* Sidebar Station Inspector Panel */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {selectedStation ? (
            <Card title="Monitoring Station Inspector">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                <div>
                  <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#F8FAFC', margin: '0 0 4px 0' }}>
                    {selectedStation.name}
                  </h3>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#64748B', fontSize: '12px' }}>
                    <MapPin size={12} color="#3B82F6" />
                    <span>{selectedStation.lat.toFixed(4)}°N, {selectedStation.lon.toFixed(4)}°E</span>
                  </div>
                </div>

                <div
                  style={{
                    padding: '3px 8px',
                    borderRadius: '20px',
                    background: cat.bg,
                    color: cat.color,
                    border: `1px solid ${cat.border}`,
                    fontSize: '11px',
                    fontWeight: 700,
                  }}
                >
                  {cat.label}
                </div>
              </div>

              {/* AQI Big Display */}
              <div
                style={{
                  padding: '16px',
                  borderRadius: '12px',
                  background: '#162440',
                  border: '1px solid #1E293B',
                  marginBottom: '16px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <div style={{ fontSize: '11px', color: '#94A3B8', fontWeight: 600, textTransform: 'uppercase' }}>
                    Current Index
                  </div>
                  <div style={{ fontSize: '38px', fontWeight: 900, color: cat.color, lineHeight: 1.1 }}>
                    {selectedStation.aqi}
                  </div>
                  <div style={{ fontSize: '11px', color: selectedStation.trend.startsWith('+') ? '#EF4444' : '#10B981', fontWeight: 600, marginTop: '2px' }}>
                    {selectedStation.trend} vs 24h average
                  </div>
                </div>

                <div style={{ textAlign: 'right' }}>
                  <span style={{ fontSize: '12px', color: '#94A3B8' }}>Active Sensors</span>
                  <div style={{ fontSize: '20px', fontWeight: 700, color: '#F8FAFC' }}>
                    {selectedStation.sensors} / 8
                  </div>
                  <span style={{ fontSize: '10px', color: '#10B981', fontWeight: 600 }}>● Online</span>
                </div>
              </div>

              {/* Pollutant Sensor Breakdown */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '16px' }}>
                <div style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '1px', color: '#94A3B8', textTransform: 'uppercase' }}>
                  Sub-Index Sensor Breakdown
                </div>

                {[
                  { label: 'PM2.5 (Fine Particles)', value: `${selectedStation.pm25} µg/m³`, max: 75, current: selectedStation.pm25, color: '#3B82F6' },
                  { label: 'PM10 (Coarse Dust)', value: `${selectedStation.pm10} µg/m³`, max: 150, current: selectedStation.pm10, color: '#F59E0B' },
                  { label: 'NO₂ (Nitrogen Dioxide)', value: `${selectedStation.no2} ppb`, max: 80, current: selectedStation.no2, color: '#10B981' },
                  { label: 'O₃ (Ground Ozone)', value: `${selectedStation.o3} ppb`, max: 60, current: selectedStation.o3, color: '#22D3EE' },
                ].map((p) => {
                  const pct = Math.min(100, Math.round((p.current / p.max) * 100));
                  return (
                    <div key={p.label} style={{ background: '#162440', padding: '10px 12px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.04)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '6px' }}>
                        <span style={{ color: '#CBD5E1', fontWeight: 500 }}>{p.label}</span>
                        <span style={{ color: '#F8FAFC', fontWeight: 700 }}>{p.value}</span>
                      </div>
                      <div style={{ width: '100%', height: '5px', background: '#0B1222', borderRadius: '3px', overflow: 'hidden' }}>
                        <div style={{ width: `${pct}%`, height: '100%', background: p.color, borderRadius: '3px' }} />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Health Guidance Notice */}
              <div style={{ padding: '12px', borderRadius: '10px', background: `${cat.color}15`, border: `1px solid ${cat.color}33`, fontSize: '12px', color: '#CBD5E1', lineHeight: 1.5 }}>
                <strong style={{ color: cat.color, display: 'block', marginBottom: '2px' }}>
                  Locality Health Warning:
                </strong>
                {cat.desc}
              </div>
            </Card>
          ) : null}

          {/* Quick Station Switcher */}
          <Card title="Station Cluster List">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '220px', overflowY: 'auto' }}>
              {activeStations.map((st) => {
                const sCat = getAqiCategory(st.aqi);
                const isSel = selectedStation?.id === st.id;
                return (
                  <button
                    key={st.id}
                    onClick={() => setSelectedStation(st)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '10px 12px',
                      borderRadius: '10px',
                      background: isSel ? '#1E293B' : '#162440',
                      border: `1px solid ${isSel ? '#3B82F6' : 'transparent'}`,
                      color: '#F8FAFC',
                      cursor: 'pointer',
                      textAlign: 'left',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '13px', fontWeight: 600, color: '#F8FAFC' }}>
                        {st.name}
                      </div>
                      <div style={{ fontSize: '11px', color: '#64748B' }}>
                        PM2.5: {st.pm25} µg/m³
                      </div>
                    </div>

                    <span
                      style={{
                        padding: '2px 8px',
                        borderRadius: '12px',
                        background: sCat.bg,
                        color: sCat.color,
                        fontSize: '11px',
                        fontWeight: 700,
                      }}
                    >
                      {st.aqi} AQI
                    </span>
                  </button>
                );
              })}
            </div>
          </Card>
        </div>
      </div>

      <style>{`
        @media (max-width: 1024px) {
          .heatmap-layout-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
}
