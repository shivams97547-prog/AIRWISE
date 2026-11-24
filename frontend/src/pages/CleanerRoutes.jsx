import React, { useState } from 'react';
import {
  Navigation, Bike, Footprints, Bus, Car, ShieldCheck, AlertCircle, ArrowRight,
  TrendingDown, Clock, Leaf, MapPin, Gauge, Sparkles, CheckCircle2, ChevronRight
} from 'lucide-react';
import Card from '../components/Card.jsx';
import { getAqiCategory } from '../components/AqiGauge.jsx';

const ROUTE_PRESETS = [
  { origin: 'Bandra West (Residential)', destination: 'Nariman Point (Business Bay)', city: 'Mumbai' },
  { origin: 'Powai Lakefront', destination: 'BKC Financial Center', city: 'Mumbai' },
  { origin: 'Dwarka Sector 14', destination: 'Connaught Place', city: 'Delhi' },
  { origin: 'Kensington Gardens', destination: 'City of London', city: 'London' },
];

export default function CleanerRoutes() {
  const [origin, setOrigin] = useState(ROUTE_PRESETS[0].origin);
  const [destination, setDestination] = useState(ROUTE_PRESETS[0].destination);
  const [mode, setMode] = useState('cycling');
  const [selectedRoute, setSelectedRoute] = useState('clean');

  // Simulated clean vs arterial route data
  const routes = {
    clean: {
      id: 'clean',
      title: 'Green Canopy & Coastal Parkway',
      badge: 'RECOMMENDED CLEAN ROUTE',
      badgeColor: '#10B981',
      avgAqi: 68,
      pm25: 19.4,
      duration: mode === 'cycling' ? '28 mins' : mode === 'walking' ? '54 mins' : mode === 'transit' ? '22 mins' : '26 mins',
      distance: '9.4 km',
      inhalationEstimate: '42 µg PM2.5',
      reduction: '38% less particulate exposure',
      safetyScore: '92 / 100',
      highlights: ['Avoids heavy diesel corridors', 'Adjacent to green tree buffers', 'Elevated ocean breeze dispersion'],
      segments: [
        { name: 'Carter Road Promenade', aqi: 52, status: 'Good', len: '2.8 km' },
        { name: 'Worli Sea Link Arterial (Filtered)', aqi: 74, status: 'Moderate', len: '4.2 km' },
        { name: 'Marine Drive Coastal Path', aqi: 65, status: 'Moderate', len: '2.4 km' },
      ],
    },
    fast: {
      id: 'fast',
      title: 'Western Expressway Arterial',
      badge: 'HIGH EXPOSURE TRAFFIC CORRIDOR',
      badgeColor: '#EF4444',
      avgAqi: 154,
      pm25: 62.8,
      duration: mode === 'cycling' ? '24 mins' : mode === 'walking' ? '48 mins' : mode === 'transit' ? '18 mins' : '19 mins',
      distance: '8.1 km',
      inhalationEstimate: '118 µg PM2.5',
      reduction: 'Baseline traffic exposure',
      safetyScore: '48 / 100',
      highlights: ['High congestion stop-and-go exhaust', 'Stagnant particulate concentration', 'Elevated NO₂ levels'],
      segments: [
        { name: 'SV Road Junction', aqi: 168, status: 'Unhealthy', len: '2.5 km' },
        { name: 'Kalanagar Flyover Underpass', aqi: 182, status: 'Unhealthy', len: '3.1 km' },
        { name: 'Mahim Causeway Bottleneck', aqi: 142, status: 'Sensitive', len: '2.5 km' },
      ],
    },
  };

  const cleanCat = getAqiCategory(routes.clean.avgAqi);
  const fastCat = getAqiCategory(routes.fast.avgAqi);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '1300px', margin: '0 auto' }}>
      {/* Header */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
          <h1 style={{ fontSize: '24px', fontWeight: 800, color: '#F8FAFC', letterSpacing: '-0.5px' }}>
            Cleaner Routes Navigator
          </h1>
          <span style={{ fontSize: '11px', fontWeight: 700, padding: '3px 8px', borderRadius: '6px', background: 'rgba(16, 185, 129, 0.15)', color: '#10B981', border: '1px solid rgba(16, 185, 129, 0.3)' }}>
            ECO-PATHFINDER
          </span>
          <span style={{ fontSize: '10px', fontWeight: 700, padding: '2px 8px', borderRadius: '4px', background: '#1E293B', color: '#94A3B8' }}>
            ALGORITHM v1.8
          </span>
        </div>
        <p style={{ color: '#94A3B8', fontSize: '14px', margin: 0 }}>
          Find routes optimized to minimize toxic fine particulate (PM2.5) inhalation during your daily commute.
        </p>
      </div>

      {/* Origin & Destination Bar */}
      <Card style={{ background: '#111B30', border: '1px solid #1E293B' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto auto', gap: '14px', alignItems: 'center' }} className="routes-input-grid">
          <div>
            <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: '#94A3B8', textTransform: 'uppercase', marginBottom: '6px' }}>
              Origin (Starting Point)
            </label>
            <div style={{ position: 'relative' }}>
              <MapPin size={16} color="#3B82F6" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
              <input
                type="text"
                value={origin}
                onChange={(e) => setOrigin(e.target.value)}
                style={{
                  width: '100%', boxSizing: 'border-box',
                  background: '#162440', border: '1px solid #1E293B',
                  borderRadius: '10px', padding: '10px 14px 10px 38px',
                  color: '#F8FAFC', fontSize: '13px', outline: 'none',
                }}
              />
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: '#94A3B8', textTransform: 'uppercase', marginBottom: '6px' }}>
              Destination (Arrival Point)
            </label>
            <div style={{ position: 'relative' }}>
              <Navigation size={16} color="#22D3EE" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
              <input
                type="text"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                style={{
                  width: '100%', boxSizing: 'border-box',
                  background: '#162440', border: '1px solid #1E293B',
                  borderRadius: '10px', padding: '10px 14px 10px 38px',
                  color: '#F8FAFC', fontSize: '13px', outline: 'none',
                }}
              />
            </div>
          </div>

          {/* Transit Mode Selector */}
          <div>
            <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: '#94A3B8', textTransform: 'uppercase', marginBottom: '6px' }}>
              Commute Mode
            </label>
            <div style={{ display: 'flex', background: '#162440', padding: '4px', borderRadius: '10px', border: '1px solid #1E293B' }}>
              {[
                { id: 'cycling', icon: Bike, label: 'Cycling' },
                { id: 'walking', icon: Footprints, label: 'Walk' },
                { id: 'transit', icon: Bus, label: 'Metro' },
                { id: 'car', icon: Car, label: 'Auto/Car' },
              ].map(m => {
                const Icon = m.icon;
                const active = mode === m.id;
                return (
                  <button
                    key={m.id}
                    onClick={() => setMode(m.id)}
                    title={m.label}
                    style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      background: active ? '#3B82F6' : 'transparent',
                      color: active ? '#FFF' : '#94A3B8',
                      border: 'none', borderRadius: '7px',
                      padding: '8px 12px', cursor: 'pointer',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <Icon size={16} />
                  </button>
                );
              })}
            </div>
          </div>

          <div style={{ paddingTop: '20px' }}>
            <button
              onClick={() => {}}
              style={{
                display: 'flex', alignItems: 'center', gap: '6px',
                background: 'linear-gradient(135deg, #3B82F6, #22D3EE)',
                color: '#FFF', border: 'none', borderRadius: '10px',
                padding: '11px 18px', fontSize: '13px', fontWeight: 700,
                cursor: 'pointer', whiteSpace: 'nowrap',
              }}
            >
              Analyze Exposure
            </button>
          </div>
        </div>

        {/* Quick Presets */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '14px', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '11px', color: '#64748B', fontWeight: 600 }}>Frequent Presets:</span>
          {ROUTE_PRESETS.map((p, idx) => (
            <button
              key={idx}
              onClick={() => { setOrigin(p.origin); setDestination(p.destination); }}
              style={{
                background: '#162440', border: '1px solid #1E293B',
                borderRadius: '6px', padding: '3px 8px', fontSize: '11px',
                color: '#94A3B8', cursor: 'pointer',
              }}
            >
              {p.origin.split(' ')[0]} → {p.destination.split(' ')[0]}
            </button>
          ))}
        </div>
      </Card>

      {/* Comparison Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }} className="routes-comparison-grid">
        {/* Route 1: Clean Air Route */}
        <div
          onClick={() => setSelectedRoute('clean')}
          style={{
            cursor: 'pointer',
            border: selectedRoute === 'clean' ? '2px solid #10B981' : '1px solid #1E293B',
            borderRadius: '16px',
            background: '#111B30',
            padding: '20px',
            transition: 'all 0.2s ease',
            boxShadow: selectedRoute === 'clean' ? '0 0 24px rgba(16, 185, 129, 0.15)' : 'none',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '14px' }}>
            <div>
              <span style={{ fontSize: '10px', fontWeight: 800, padding: '3px 8px', borderRadius: '4px', background: 'rgba(16, 185, 129, 0.2)', color: '#10B981', border: '1px solid rgba(16, 185, 129, 0.4)' }}>
                {routes.clean.badge}
              </span>
              <h2 style={{ fontSize: '18px', fontWeight: 800, color: '#F8FAFC', margin: '8px 0 2px 0' }}>
                {routes.clean.title}
              </h2>
              <span style={{ fontSize: '12px', color: '#94A3B8' }}>via Coastline & Dedicated Bikeway</span>
            </div>

            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '32px', fontWeight: 900, color: cleanCat.color, lineHeight: 1 }}>
                {routes.clean.avgAqi}
              </div>
              <span style={{ fontSize: '11px', fontWeight: 700, color: cleanCat.color }}>
                {cleanCat.label}
              </span>
            </div>
          </div>

          {/* Key Metrics Chips */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', marginBottom: '16px' }}>
            <div style={{ background: '#162440', padding: '10px', borderRadius: '10px', border: '1px solid #1E293B' }}>
              <span style={{ fontSize: '11px', color: '#64748B', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <Clock size={12} /> Duration
              </span>
              <div style={{ fontSize: '16px', fontWeight: 800, color: '#F8FAFC', marginTop: '2px' }}>
                {routes.clean.duration}
              </div>
              <span style={{ fontSize: '10px', color: '#94A3B8' }}>{routes.clean.distance}</span>
            </div>

            <div style={{ background: '#162440', padding: '10px', borderRadius: '10px', border: '1px solid #1E293B' }}>
              <span style={{ fontSize: '11px', color: '#64748B', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <TrendingDown size={12} color="#10B981" /> PM2.5 Intake
              </span>
              <div style={{ fontSize: '16px', fontWeight: 800, color: '#10B981', marginTop: '2px' }}>
                {routes.clean.inhalationEstimate}
              </div>
              <span style={{ fontSize: '10px', color: '#10B981', fontWeight: 600 }}>-38% Intake</span>
            </div>

            <div style={{ background: '#162440', padding: '10px', borderRadius: '10px', border: '1px solid #1E293B' }}>
              <span style={{ fontSize: '11px', color: '#64748B', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <ShieldCheck size={12} color="#3B82F6" /> Clean Score
              </span>
              <div style={{ fontSize: '16px', fontWeight: 800, color: '#3B82F6', marginTop: '2px' }}>
                {routes.clean.safetyScore}
              </div>
              <span style={{ fontSize: '10px', color: '#38BDF8', fontWeight: 600 }}>Optimal</span>
            </div>
          </div>

          {/* Turn by turn segments */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '16px' }}>
            <span style={{ fontSize: '11px', fontWeight: 700, color: '#94A3B8', textTransform: 'uppercase' }}>
              Waypoints & Corridor AQI
            </span>
            {routes.clean.segments.map((seg, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#162440', padding: '8px 12px', borderRadius: '8px' }}>
                <span style={{ fontSize: '12px', color: '#CBD5E1' }}>{seg.name}</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '11px', color: '#64748B' }}>{seg.len}</span>
                  <span style={{ fontSize: '11px', fontWeight: 700, padding: '2px 6px', borderRadius: '4px', background: seg.aqi <= 50 ? 'rgba(16,185,129,0.2)' : 'rgba(245,158,11,0.2)', color: seg.aqi <= 50 ? '#10B981' : '#F59E0B' }}>
                    {seg.aqi} AQI
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Highlights checklist */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {routes.clean.highlights.map((h, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: '#94A3B8' }}>
                <CheckCircle2 size={13} color="#10B981" />
                <span>{h}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Route 2: Fastest Arterial Highway */}
        <div
          onClick={() => setSelectedRoute('fast')}
          style={{
            cursor: 'pointer',
            border: selectedRoute === 'fast' ? '2px solid #EF4444' : '1px solid #1E293B',
            borderRadius: '16px',
            background: '#111B30',
            padding: '20px',
            transition: 'all 0.2s ease',
            boxShadow: selectedRoute === 'fast' ? '0 0 24px rgba(239, 68, 68, 0.15)' : 'none',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '14px' }}>
            <div>
              <span style={{ fontSize: '10px', fontWeight: 800, padding: '3px 8px', borderRadius: '4px', background: 'rgba(239, 68, 68, 0.2)', color: '#EF4444', border: '1px solid rgba(239, 68, 68, 0.4)' }}>
                {routes.fast.badge}
              </span>
              <h2 style={{ fontSize: '18px', fontWeight: 800, color: '#F8FAFC', margin: '8px 0 2px 0' }}>
                {routes.fast.title}
              </h2>
              <span style={{ fontSize: '12px', color: '#94A3B8' }}>via Main Highway Bypass</span>
            </div>

            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '32px', fontWeight: 900, color: fastCat.color, lineHeight: 1 }}>
                {routes.fast.avgAqi}
              </div>
              <span style={{ fontSize: '11px', fontWeight: 700, color: fastCat.color }}>
                {fastCat.label}
              </span>
            </div>
          </div>

          {/* Key Metrics Chips */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', marginBottom: '16px' }}>
            <div style={{ background: '#162440', padding: '10px', borderRadius: '10px', border: '1px solid #1E293B' }}>
              <span style={{ fontSize: '11px', color: '#64748B', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <Clock size={12} /> Duration
              </span>
              <div style={{ fontSize: '16px', fontWeight: 800, color: '#F8FAFC', marginTop: '2px' }}>
                {routes.fast.duration}
              </div>
              <span style={{ fontSize: '10px', color: '#94A3B8' }}>{routes.fast.distance}</span>
            </div>

            <div style={{ background: '#162440', padding: '10px', borderRadius: '10px', border: '1px solid #1E293B' }}>
              <span style={{ fontSize: '11px', color: '#64748B', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <AlertCircle size={12} color="#EF4444" /> PM2.5 Intake
              </span>
              <div style={{ fontSize: '16px', fontWeight: 800, color: '#EF4444', marginTop: '2px' }}>
                {routes.fast.inhalationEstimate}
              </div>
              <span style={{ fontSize: '10px', color: '#EF4444', fontWeight: 600 }}>High Risk</span>
            </div>

            <div style={{ background: '#162440', padding: '10px', borderRadius: '10px', border: '1px solid #1E293B' }}>
              <span style={{ fontSize: '11px', color: '#64748B', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <ShieldCheck size={12} color="#64748B" /> Clean Score
              </span>
              <div style={{ fontSize: '16px', fontWeight: 800, color: '#EF4444', marginTop: '2px' }}>
                {routes.fast.safetyScore}
              </div>
              <span style={{ fontSize: '10px', color: '#EF4444', fontWeight: 600 }}>Avoid</span>
            </div>
          </div>

          {/* Turn by turn segments */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '16px' }}>
            <span style={{ fontSize: '11px', fontWeight: 700, color: '#94A3B8', textTransform: 'uppercase' }}>
              Waypoints & Corridor AQI
            </span>
            {routes.fast.segments.map((seg, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#162440', padding: '8px 12px', borderRadius: '8px' }}>
                <span style={{ fontSize: '12px', color: '#CBD5E1' }}>{seg.name}</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '11px', color: '#64748B' }}>{seg.len}</span>
                  <span style={{ fontSize: '11px', fontWeight: 700, padding: '2px 6px', borderRadius: '4px', background: 'rgba(239,68,68,0.2)', color: '#EF4444' }}>
                    {seg.aqi} AQI
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Warning notes */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {routes.fast.highlights.map((h, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: '#EF4444' }}>
                <AlertCircle size={13} color="#EF4444" />
                <span>{h}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Hourly Departure Advisory Bar */}
      <Card title="Time-of-Day Departure Advisory">
        <p style={{ fontSize: '13px', color: '#94A3B8', margin: '0 0 14px 0' }}>
          Atmospheric thermal inversions trap surface particulate matter during peak traffic hours. Plan your trip around cleaner windows:
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '10px' }}>
          {[
            { hour: '06:00 - 08:00 AM', aqi: '62', status: 'Optimal Window', color: '#10B981', tip: 'Low thermal inversion' },
            { hour: '08:30 - 10:30 AM', aqi: '158', status: 'Peak Inversion', color: '#EF4444', tip: 'Rush hour congestion' },
            { hour: '11:00 AM - 03:00 PM', aqi: '95', status: 'Moderate', color: '#F59E0B', tip: 'Solar dispersion' },
            { hour: '05:30 - 08:30 PM', aqi: '172', status: 'Severe Hazard', color: '#EF4444', tip: 'Evening peak traffic' },
            { hour: '09:00 PM onwards', aqi: '84', status: 'Acceptable', color: '#10B981', tip: 'Clearing corridor' },
          ].map((item, idx) => (
            <div key={idx} style={{ background: '#162440', padding: '12px', borderRadius: '10px', border: `1px solid ${item.color}33`, textAlign: 'center' }}>
              <div style={{ fontSize: '11px', color: '#94A3B8', fontWeight: 600 }}>{item.hour}</div>
              <div style={{ fontSize: '20px', fontWeight: 800, color: item.color, margin: '4px 0 2px 0' }}>
                {item.aqi} AQI
              </div>
              <div style={{ fontSize: '11px', fontWeight: 700, color: item.color }}>{item.status}</div>
              <div style={{ fontSize: '10px', color: '#64748B', marginTop: '4px' }}>{item.tip}</div>
            </div>
          ))}
        </div>
      </Card>

      <style>{`
        @media (max-width: 900px) {
          .routes-input-grid {
            grid-template-columns: 1fr !important;
          }
          .routes-comparison-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
}
