import React, { useState, useEffect, useCallback } from 'react';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend, ReferenceLine
} from 'recharts';
import {
  BarChart2, TrendingDown, TrendingUp, Calendar, Download, Printer,
  ShieldCheck, AlertTriangle, CheckCircle2, ChevronRight, FileText
} from 'lucide-react';
import Card from '../components/Card.jsx';
import { getAqiCategory } from '../components/AqiGauge.jsx';
import { airQualityApi } from '../services/api.js';

const WEEKLY_METRICS = [
  { day: 'Monday', short: 'Mon', aqi: 54, pm25: 14.2, pm10: 28.0, status: 'Good', peakHour: '08:00 AM' },
  { day: 'Tuesday', short: 'Tue', aqi: 68, pm25: 19.5, pm10: 38.2, status: 'Moderate', peakHour: '09:00 AM' },
  { day: 'Wednesday', short: 'Wed', aqi: 82, pm25: 26.8, pm10: 48.0, status: 'Moderate', peakHour: '06:30 PM' },
  { day: 'Thursday', short: 'Thu', aqi: 142, pm25: 52.4, pm10: 84.1, status: 'Sensitive', peakHour: '07:00 PM' },
  { day: 'Friday', short: 'Fri', aqi: 128, pm25: 46.0, pm10: 76.5, status: 'Sensitive', peakHour: '08:30 PM' },
  { day: 'Saturday', short: 'Sat', aqi: 95, pm25: 32.1, pm10: 58.0, status: 'Moderate', peakHour: '11:00 AM' },
  { day: 'Sunday', short: 'Sun', aqi: 62, pm25: 18.0, pm10: 34.0, status: 'Moderate', peakHour: '07:00 AM' },
];

export default function WeeklyReports() {
  const [metricView, setMetricView] = useState('aqi'); // 'aqi' or 'pm'
  const [city, setCity] = useState(() => localStorage.getItem('airwise_city') || 'Mumbai');
  const [liveHistory, setLiveHistory] = useState(null);
  const [isLive, setIsLive] = useState(false);

  useEffect(() => {
    const handleCityChanged = (e) => {
      if (e.detail && e.detail !== city) {
        setCity(e.detail);
      }
    };
    window.addEventListener('airwise_city_changed', handleCityChanged);
    return () => window.removeEventListener('airwise_city_changed', handleCityChanged);
  }, [city]);

  const fetchHistory = useCallback(async () => {
    try {
      const res = await airQualityApi.getHistory(city, 7);
      if (res.data && res.data.length >= 3) {
        const mapped = res.data.map(r => ({
          day: new Date(r.fetchedAt).toLocaleDateString(undefined, { weekday: 'long' }),
          short: new Date(r.fetchedAt).toLocaleDateString(undefined, { weekday: 'short' }),
          aqi: r.aqi,
          pm25: r.pollutants?.pm25?.value ? parseFloat(r.pollutants.pm25.value) : Math.round(r.aqi * 0.42),
          pm10: r.pollutants?.pm10?.value ? parseFloat(r.pollutants.pm10.value) : Math.round(r.aqi * 0.78),
          status: getAqiCategory(r.aqi).label,
          peakHour: new Date(r.fetchedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        }));
        setLiveHistory(mapped);
        setIsLive(true);
      } else {
        setLiveHistory(null);
        setIsLive(false);
      }
    } catch {
      setLiveHistory(null);
      setIsLive(false);
    }
  }, [city]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const activeMetrics = liveHistory || WEEKLY_METRICS;
  const avgAqi = Math.round(activeMetrics.reduce((acc, m) => acc + m.aqi, 0) / activeMetrics.length);
  const avgPm25 = (activeMetrics.reduce((acc, m) => acc + m.pm25, 0) / activeMetrics.length).toFixed(1);
  const cleanestDay = [...activeMetrics].sort((a, b) => a.aqi - b.aqi)[0];
  const peakDay = [...activeMetrics].sort((a, b) => b.aqi - a.aqi)[0];

  const handlePrint = () => {
    window.print();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '22px', maxWidth: '1200px', margin: '0 auto' }}>
      {/* Header bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '14px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
            <h1 style={{ fontSize: '24px', fontWeight: 900, color: '#F8FAFC', letterSpacing: '-0.5px', margin: 0 }}>
              Weekly Air Quality Intelligence Report
            </h1>
            <span style={{ fontSize: '11px', fontWeight: 700, padding: '3px 8px', borderRadius: '6px', background: isLive ? 'rgba(16, 185, 129, 0.15)' : 'rgba(245, 158, 11, 0.15)', color: isLive ? '#10B981' : '#F59E0B', border: isLive ? '1px solid rgba(16, 185, 129, 0.3)' : '1px solid rgba(245, 158, 11, 0.3)' }}>
              {isLive ? '7-DAY LIVE RETROSPECTIVE' : 'DEMO DATA · 7-Day Baseline'}
            </span>
          </div>
          <p style={{ color: '#94A3B8', fontSize: '14px', margin: 0 }}>
            Comprehensive historical telemetry analysis and exposure trends for {city}.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            onClick={handlePrint}
            style={{
              display: 'flex', alignItems: 'center', gap: '6px',
              background: '#162440', border: '1px solid #1E293B',
              borderRadius: '8px', padding: '8px 14px', color: '#CBD5E1',
              fontSize: '13px', fontWeight: 600, cursor: 'pointer',
            }}
          >
            <Printer size={15} /> Print / Export PDF
          </button>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
        <Card style={{ background: '#111B30' }}>
          <span style={{ fontSize: '11px', fontWeight: 700, color: '#94A3B8', textTransform: 'uppercase' }}>
            Weekly Average AQI
          </span>
          <div style={{ fontSize: '36px', fontWeight: 900, color: '#F59E0B', margin: '6px 0 2px 0' }}>
            {avgAqi}
          </div>
          <span style={{ fontSize: '11px', color: '#F59E0B', fontWeight: 600 }}>
            Moderate aggregate tier
          </span>
        </Card>

        <Card style={{ background: '#111B30' }}>
          <span style={{ fontSize: '11px', fontWeight: 700, color: '#94A3B8', textTransform: 'uppercase' }}>
            Mean PM2.5 Inhalation
          </span>
          <div style={{ fontSize: '36px', fontWeight: 900, color: '#38BDF8', margin: '6px 0 2px 0' }}>
            {avgPm25} <span style={{ fontSize: '14px', color: '#CBD5E1' }}>µg/m³</span>
          </div>
          <span style={{ fontSize: '11px', color: '#94A3B8' }}>
            2.0x WHO 24h benchmark
          </span>
        </Card>

        <Card style={{ background: '#111B30' }}>
          <span style={{ fontSize: '11px', fontWeight: 700, color: '#94A3B8', textTransform: 'uppercase' }}>
            Cleanest Day
          </span>
          <div style={{ fontSize: '36px', fontWeight: 900, color: '#10B981', margin: '6px 0 2px 0' }}>
            {cleanestDay.short}
          </div>
          <span style={{ fontSize: '11px', color: '#10B981', fontWeight: 600 }}>
            {cleanestDay.aqi} AQI · Excellent marine breeze
          </span>
        </Card>

        <Card style={{ background: '#111B30' }}>
          <span style={{ fontSize: '11px', fontWeight: 700, color: '#94A3B8', textTransform: 'uppercase' }}>
            Peak Pollution Day
          </span>
          <div style={{ fontSize: '36px', fontWeight: 900, color: '#EF4444', margin: '6px 0 2px 0' }}>
            {peakDay.short}
          </div>
          <span style={{ fontSize: '11px', color: '#EF4444', fontWeight: 600 }}>
            {peakDay.aqi} AQI · Strong thermal inversion
          </span>
        </Card>
      </div>

      {/* Main 7-Day Chart */}
      <Card
        title="7-Day Air Quality & Particulate Dynamics"
        action={
          <div style={{ display: 'flex', background: '#162440', padding: '3px', borderRadius: '8px', border: '1px solid #1E293B' }}>
            <button
              onClick={() => setMetricView('aqi')}
              style={{
                background: metricView === 'aqi' ? '#3B82F6' : 'transparent',
                color: metricView === 'aqi' ? '#FFF' : '#94A3B8',
                border: 'none', borderRadius: '6px', padding: '4px 10px', fontSize: '11px', fontWeight: 600, cursor: 'pointer',
              }}
            >
              Composite AQI
            </button>
            <button
              onClick={() => setMetricView('pm')}
              style={{
                background: metricView === 'pm' ? '#3B82F6' : 'transparent',
                color: metricView === 'pm' ? '#FFF' : '#94A3B8',
                border: 'none', borderRadius: '6px', padding: '4px 10px', fontSize: '11px', fontWeight: 600, cursor: 'pointer',
              }}
            >
              PM2.5 vs PM10
            </button>
          </div>
        }
      >
        <div style={{ width: '100%', height: '280px', marginTop: '10px' }}>
          <ResponsiveContainer width="100%" height="100%">
            {metricView === 'aqi' ? (
              <AreaChart data={activeMetrics} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="weekAqi" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                <XAxis dataKey="short" stroke="#64748B" fontSize={12} tickLine={false} />
                <YAxis stroke="#64748B" fontSize={12} tickLine={false} />
                <Tooltip
                  content={({ active, payload, label }) => {
                    if (!active || !payload?.length) return null;
                    return (
                      <div style={{ background: '#0D1527', border: '1px solid #1E293B', borderRadius: '10px', padding: '10px 14px' }}>
                        <div style={{ color: '#94A3B8', fontSize: '11px', marginBottom: '4px' }}>{label}</div>
                        <div style={{ fontSize: '14px', fontWeight: 800, color: '#3B82F6' }}>
                          AQI: {payload[0].value}
                        </div>
                      </div>
                    );
                  }}
                />
                <ReferenceLine y={50} stroke="#10B981" strokeDasharray="3 3" label={{ value: 'WHO Target (50)', fill: '#10B981', fontSize: 10 }} />
                <Area type="monotone" dataKey="aqi" name="AQI" stroke="#3B82F6" strokeWidth={2.5} fill="url(#weekAqi)" dot={{ fill: '#3B82F6', r: 4 }} />
              </AreaChart>
            ) : (
              <BarChart data={activeMetrics} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                <XAxis dataKey="short" stroke="#64748B" fontSize={12} tickLine={false} />
                <YAxis stroke="#64748B" fontSize={12} tickLine={false} />
                <Tooltip
                  content={({ active, payload, label }) => {
                    if (!active || !payload?.length) return null;
                    return (
                      <div style={{ background: '#0D1527', border: '1px solid #1E293B', borderRadius: '10px', padding: '10px 14px' }}>
                        <div style={{ color: '#94A3B8', fontSize: '11px', marginBottom: '4px' }}>{label}</div>
                        {payload.map(p => (
                          <div key={p.name} style={{ color: p.color, fontSize: '12px', fontWeight: 700 }}>
                            {p.name}: {p.value} µg/m³
                          </div>
                        ))}
                      </div>
                    );
                  }}
                />
                <Legend />
                <Bar dataKey="pm25" name="PM2.5 (Fine)" fill="#3B82F6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="pm10" name="PM10 (Coarse)" fill="#F59E0B" radius={[4, 4, 0, 0]} />
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      </Card>

      {/* Day by Day Breakdown Table */}
      <Card title="Day-by-Day Historical Log">
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #1E293B', color: '#64748B' }}>
                <th style={{ padding: '12px 14px' }}>DAY</th>
                <th style={{ padding: '12px 14px' }}>AQI</th>
                <th style={{ padding: '12px 14px' }}>STATUS</th>
                <th style={{ padding: '12px 14px' }}>PM2.5</th>
                <th style={{ padding: '12px 14px' }}>PM10</th>
                <th style={{ padding: '12px 14px' }}>PEAK POLLUTION WINDOW</th>
              </tr>
            </thead>
            <tbody>
              {activeMetrics.map(row => {
                const rCat = getAqiCategory(row.aqi);
                return (
                  <tr key={row.day} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                    <td style={{ padding: '12px 14px', fontWeight: 700, color: '#F8FAFC' }}>
                      {row.day}
                    </td>
                    <td style={{ padding: '12px 14px', fontWeight: 800, color: rCat.color }}>
                      {row.aqi}
                    </td>
                    <td style={{ padding: '12px 14px' }}>
                      <span style={{ fontSize: '11px', fontWeight: 700, padding: '2px 8px', borderRadius: '10px', background: rCat.bg, color: rCat.color }}>
                        {row.status}
                      </span>
                    </td>
                    <td style={{ padding: '12px 14px', color: '#CBD5E1' }}>
                      {row.pm25} µg/m³
                    </td>
                    <td style={{ padding: '12px 14px', color: '#CBD5E1' }}>
                      {row.pm10} µg/m³
                    </td>
                    <td style={{ padding: '12px 14px', color: '#94A3B8' }}>
                      {row.peakHour}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
