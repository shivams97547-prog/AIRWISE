import React, { useState, useCallback, useEffect } from 'react';
import {
  Search, MapPin, Gauge, AlertCircle, Info, Loader, WifiOff, Clock,
  Filter, Globe, Activity, ChevronRight, CheckCircle2, Shield, Sparkles
} from 'lucide-react';
import Card from '../components/Card.jsx';
import { getAqiCategory } from '../components/AqiGauge.jsx';
import { airQualityApi } from '../services/api.js';

// Pre-configured global baseline stations (clearly tagged as reference baseline)
const GLOBAL_EXPLORER_PRESETS = [
  { id: 'exp-mum-1', name: 'Bandra Kurla Complex (BKC)', city: 'Mumbai', country: 'India', aqi: 148, pollutants: { pm25: { value: '54.2', unit: 'µg/m³' }, pm10: { value: '89.0', unit: 'µg/m³' }, no2: { value: '38.5', unit: 'ppb' }, o3: { value: '18.2', unit: 'ppb' } }, source: 'OpenAQ Reference', updatedAt: null, isLive: false, isPreset: true },
  { id: 'exp-del-1', name: 'Anand Vihar Transport Hub', city: 'Delhi', country: 'India', aqi: 284, pollutants: { pm25: { value: '142.0', unit: 'µg/m³' }, pm10: { value: '260.4', unit: 'µg/m³' }, no2: { value: '64.2', unit: 'ppb' }, o3: { value: '22.0', unit: 'ppb' } }, source: 'OpenAQ Reference', updatedAt: null, isLive: false, isPreset: true },
  { id: 'exp-lon-1', name: 'Westminster Urban Background', city: 'London', country: 'United Kingdom', aqi: 42, pollutants: { pm25: { value: '9.8', unit: 'µg/m³' }, pm10: { value: '18.4', unit: 'µg/m³' }, no2: { value: '21.0', unit: 'ppb' }, o3: { value: '32.1', unit: 'ppb' } }, source: 'OpenAQ Reference', updatedAt: null, isLive: false, isPreset: true },
  { id: 'exp-nyc-1', name: 'Central Park North Observatory', city: 'New York', country: 'United States', aqi: 38, pollutants: { pm25: { value: '8.4', unit: 'µg/m³' }, pm10: { value: '14.2', unit: 'µg/m³' }, no2: { value: '15.2', unit: 'ppb' }, o3: { value: '28.0', unit: 'ppb' } }, source: 'OpenAQ Reference', updatedAt: null, isLive: false, isPreset: true },
  { id: 'exp-tok-1', name: 'Shinjuku Government Center', city: 'Tokyo', country: 'Japan', aqi: 48, pollutants: { pm25: { value: '11.2', unit: 'µg/m³' }, pm10: { value: '22.0', unit: 'µg/m³' }, no2: { value: '19.8', unit: 'ppb' }, o3: { value: '31.4', unit: 'ppb' } }, source: 'OpenAQ Reference', updatedAt: null, isLive: false, isPreset: true },
];

export default function AirQualityExplorer() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState(null);
  const [current, setCurrent] = useState(GLOBAL_EXPLORER_PRESETS[0]);
  const [loading, setLoading] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState(null);
  const [detailError, setDetailError] = useState(null);
  const [isDemo, setIsDemo] = useState(false);

  const handleSearch = useCallback(async (searchQuery) => {
    const q = (searchQuery || query).trim();
    if (!q) return;
    setLoading(true);
    setError(null);
    try {
      const res = await airQualityApi.search(q);
      if (res.data && res.data.length > 0) {
        setResults(res.data);
        setIsDemo(false);
        // Automatically fetch details of first station
        handleSelectStation(res.data[0]);
      } else {
        setError(`No active OpenAQ monitoring stations found for "${q}".`);
      }
    } catch (e) {
      setError(e.message || 'Error querying OpenAQ stations');
      // If error occurs, fall back to filtered presets
      const filtered = GLOBAL_EXPLORER_PRESETS.filter(p => p.city.toLowerCase().includes(q.toLowerCase()) || p.country.toLowerCase().includes(q.toLowerCase()));
      if (filtered.length > 0) {
        setResults(filtered);
        setIsDemo(true);
        setCurrent(filtered[0]);
      }
    } finally {
      setLoading(false);
    }
  }, [query]);

  const handleSelectStation = useCallback(async (station) => {
    if (!station) return;
    if (station.pollutants && !station.id.startsWith('live-')) {
      setCurrent(station);
      return;
    }
    setDetailLoading(true);
    setDetailError(null);
    try {
      const res = await airQualityApi.getLocation(station.id);
      setCurrent(res.data);
    } catch (e) {
      setDetailError(e.message);
      setCurrent(station);
    } finally {
      setDetailLoading(false);
    }
  }, []);

  const displayList = results ?? GLOBAL_EXPLORER_PRESETS;
  const currentCat = getAqiCategory(current?.aqi);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '22px', maxWidth: '1400px', margin: '0 auto' }}>
      {/* Header */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
          <h1 style={{ fontSize: '24px', fontWeight: 900, color: '#F8FAFC', letterSpacing: '-0.5px', margin: 0 }}>
            Global Air Quality Explorer
          </h1>
          <span style={{ fontSize: '11px', fontWeight: 700, padding: '3px 8px', borderRadius: '6px', background: 'rgba(59, 130, 246, 0.15)', color: '#38BDF8', border: '1px solid rgba(59, 130, 246, 0.3)' }}>
            OPENAQ V3 DISCOVERY
          </span>
        </div>
        <p style={{ color: '#94A3B8', fontSize: '14px', margin: 0 }}>
          Search global cities, query atmospheric telemetry sensors, and inspect multi-pollutant sub-indices.
        </p>
      </div>

      {/* Search and Filter Card */}
      <Card>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <Search size={18} color="#64748B" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)' }} />
            <input
              type="text"
              placeholder="Search by city, metropolitan region or country (e.g. Mumbai, Delhi, London, Paris, Tokyo)..."
              value={query}
              onChange={e => setQuery(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSearch()}
              style={{
                width: '100%', boxSizing: 'border-box',
                background: '#162440', border: '1px solid #1E293B',
                borderRadius: '12px', padding: '12px 14px 12px 42px',
                fontSize: '14px', color: '#F8FAFC', outline: 'none',
              }}
            />
          </div>

          <button
            onClick={() => handleSearch()}
            disabled={!query.trim() || loading}
            style={{
              padding: '12px 22px', borderRadius: '12px', border: 'none',
              background: query.trim() && !loading ? 'linear-gradient(135deg, #3B82F6, #22D3EE)' : '#162440',
              color: '#FFFFFF', fontSize: '14px', fontWeight: 700,
              cursor: query.trim() ? 'pointer' : 'not-allowed',
              display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0,
            }}
          >
            {loading ? <Loader size={16} style={{ animation: 'spin 1s linear infinite' }} /> : <Search size={16} />}
            <span>{loading ? 'Querying...' : 'Search Sensors'}</span>
          </button>
        </div>

        {/* Quick Search Preset Tags */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '12px', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '11px', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>
            Quick Regions:
          </span>
          {['Mumbai', 'Delhi', 'London', 'New York', 'Tokyo', 'Paris', 'Bengaluru'].map(cityPreset => (
            <button
              key={cityPreset}
              onClick={() => {
                setQuery(cityPreset);
                handleSearch(cityPreset);
              }}
              style={{
                background: '#162440', border: '1px solid #1E293B',
                borderRadius: '6px', padding: '3px 10px', fontSize: '11px',
                color: '#CBD5E1', cursor: 'pointer', transition: 'all 0.15s ease',
              }}
            >
              {cityPreset}
            </button>
          ))}
        </div>

        {error && !loading && (
          <div style={{ marginTop: '12px', padding: '10px 14px', borderRadius: '8px', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.25)', color: '#EF4444', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}
      </Card>

      {/* Main Split Grid: Station List vs Inspector Panel */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '20px' }} className="explorer-split-grid">
        {/* Left: Station Cards List */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 4px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <MapPin size={16} color="#3B82F6" />
              <span style={{ fontWeight: 800, fontSize: '14px', color: '#F8FAFC' }}>
                {results ? `${results.length} Ground Stations Found` : 'Global Baseline Stations'}
              </span>
            </div>
            <span style={{ fontSize: '11px', color: '#64748B' }}>
              Click station to inspect sensor sub-indices
            </span>
          </div>

          {displayList.map(station => {
            const aqi = station.aqi;
            const sCat = getAqiCategory(aqi);
            const isSelected = current?.id === station.id;

            return (
              <Card
                key={station.id}
                onClick={() => handleSelectStation(station)}
                style={{
                  cursor: 'pointer',
                  border: isSelected ? '2px solid #3B82F6' : '1px solid #1E293B',
                  background: isSelected ? '#152442' : '#111B30',
                  boxShadow: isSelected ? '0 0 20px rgba(59, 130, 246, 0.2)' : 'none',
                  transition: 'all 0.2s ease',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                  <div>
                    <h3 style={{ fontSize: '15px', fontWeight: 800, color: '#F8FAFC', margin: '0 0 2px 0' }}>
                      {station.name}
                    </h3>
                    <div style={{ fontSize: '12px', color: '#94A3B8', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span>{station.city || station.locality}</span>
                      {station.country && <span>· {station.country}</span>}
                    </div>
                  </div>

                  <span
                    style={{
                      padding: '3px 10px',
                      borderRadius: '20px',
                      background: sCat.bg,
                      color: sCat.color,
                      fontSize: '11px',
                      fontWeight: 800,
                      border: `1px solid ${sCat.border}`,
                    }}
                  >
                    {sCat.label}
                  </span>
                </div>

                {/* AQI & Pollutant pills */}
                <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
                    <span style={{ fontSize: '32px', fontWeight: 900, color: sCat.color, lineHeight: 1 }}>
                      {aqi ?? '—'}
                    </span>
                    <span style={{ fontSize: '11px', color: '#64748B', fontWeight: 600 }}>AQI</span>
                  </div>

                  {station.pollutants?.pm25 && (
                    <div style={{ fontSize: '12px', color: '#CBD5E1', background: '#162440', padding: '4px 10px', borderRadius: '6px', border: '1px solid #1E293B' }}>
                      PM2.5: <strong style={{ color: '#38BDF8' }}>{station.pollutants.pm25.value} {station.pollutants.pm25.unit}</strong>
                    </div>
                  )}
                </div>

                {/* Data Source & Status Meta */}
                <div style={{ fontSize: '10px', color: '#64748B', marginTop: '10px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '4px' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Clock size={11} /> {station.isPreset ? 'Global Reference Baseline' : `Synced: ${new Date(station.updatedAt || Date.now()).toLocaleTimeString()}`}
                  </span>
                  <span style={{ color: station.isPreset ? '#F59E0B' : '#10B981', fontWeight: 600 }}>
                    {station.isPreset ? 'DEMO DATA (Reference)' : 'OpenAQ Live'}
                  </span>
                </div>
              </Card>
            );
          })}
        </div>

        {/* Right: Detailed Station Inspector Panel */}
        <div style={{ position: 'sticky', top: '88px', height: 'fit-content' }}>
          <Card title="Station Telemetry Inspector" glow>
            {detailLoading && (
              <div style={{ padding: '20px', display: 'flex', alignItems: 'center', gap: '10px', color: '#94A3B8', fontSize: '13px' }}>
                <Loader size={16} color="#3B82F6" style={{ animation: 'spin 1s linear infinite' }} />
                <span>Fetching station sub-indices from OpenAQ...</span>
              </div>
            )}

            {detailError && (
              <div style={{ padding: '10px 14px', borderRadius: '8px', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.25)', color: '#EF4444', fontSize: '12px', marginBottom: '14px' }}>
                <WifiOff size={14} style={{ display: 'inline', marginRight: '6px' }} />
                <span>{detailError}</span>
              </div>
            )}

            {current && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div>
                  <h2 style={{ fontSize: '18px', fontWeight: 800, color: '#F8FAFC', margin: '0 0 4px 0' }}>
                    {current.name}
                  </h2>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#94A3B8', fontSize: '13px' }}>
                    <MapPin size={13} color="#3B82F6" />
                    <span>{current.city || current.locality}, {current.country}</span>
                  </div>
                </div>

                {/* AQI Overview block */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#162440', padding: '16px 20px', borderRadius: '12px', border: '1px solid #1E293B' }}>
                  <div>
                    <span style={{ fontSize: '11px', color: '#94A3B8', fontWeight: 700, textTransform: 'uppercase' }}>
                      Composite AQI
                    </span>
                    <div style={{ fontSize: '42px', fontWeight: 900, color: currentCat.color, lineHeight: 1.1 }}>
                      {current.aqi ?? '—'}
                    </div>
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '13px', fontWeight: 800, color: currentCat.color }}>
                      {currentCat.label}
                    </div>
                    <span style={{ fontSize: '11px', color: '#64748B' }}>US EPA Standard</span>
                  </div>
                </div>

                {/* Multi-pollutant Breakdown Grid */}
                <div>
                  <span style={{ fontSize: '11px', fontWeight: 800, letterSpacing: '1px', color: '#94A3B8', textTransform: 'uppercase', display: 'block', marginBottom: '8px' }}>
                    Multi-Pollutant Sensors
                  </span>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    {[
                      { key: 'pm25', label: 'PM2.5 (Fine)', color: '#3B82F6' },
                      { key: 'pm10', label: 'PM10 (Coarse)', color: '#F59E0B' },
                      { key: 'no2',  label: 'NO₂ (Nitrogen)', color: '#10B981' },
                      { key: 'o3',   label: 'O₃ (Ozone)', color: '#22D3EE' },
                    ].map(p => {
                      const val = current.pollutants?.[p.key];
                      return (
                        <div key={p.key} style={{ background: '#162440', padding: '12px', borderRadius: '10px', border: '1px solid #1E293B' }}>
                          <span style={{ fontSize: '11px', color: '#94A3B8', fontWeight: 600 }}>{p.label}</span>
                          <div style={{ fontSize: '20px', fontWeight: 800, color: val ? '#F8FAFC' : '#64748B', margin: '4px 0 2px 0' }}>
                            {val ? val.value : '—'}
                          </div>
                          <span style={{ fontSize: '10px', color: '#64748B' }}>{val ? val.unit : 'Not reported'}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Health Warning Guidance */}
                <div style={{ background: currentCat.bg, border: `1px solid ${currentCat.border}`, padding: '12px 14px', borderRadius: '10px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: currentCat.color, fontWeight: 700, fontSize: '12px', marginBottom: '4px' }}>
                    <Shield size={14} />
                    <span>Environmental Health Advisory</span>
                  </div>
                  <p style={{ fontSize: '12px', color: '#CBD5E1', margin: 0, lineHeight: 1.4 }}>
                    {currentCat.desc}
                  </p>
                </div>
              </div>
            )}
          </Card>
        </div>
      </div>

      <style>{`
        @media (max-width: 960px) {
          .explorer-split-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
}
