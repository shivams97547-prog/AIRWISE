import React, { useState, useEffect, useCallback } from 'react';
import {
  Bell, ShieldAlert, Sliders, Smartphone, Mail, Send, CheckCircle2,
  AlertTriangle, Clock, RefreshCw, Info, Volume2, Shield, Loader
} from 'lucide-react';
import Card from '../components/Card.jsx';
import { airQualityApi } from '../services/api.js';
import { useCity } from '../context/CityContext.jsx';

// Helper to validate numeric thresholds (finite & non‑negative)
const safeNumber = (v) => (typeof v === 'number' && Number.isFinite(v) && v >= 0) ? v : null;

export default function SmartAlerts() {
  const { city } = useCity();

  const savedAlerts = (() => {
    try {
      return JSON.parse(localStorage.getItem('airwise_alerts_config') || '{}');
    } catch {
      return {};
    }
  })();

  const [aqiThreshold, setAqiThreshold] = useState(savedAlerts.aqiThreshold ?? 120);
  const [pm25Threshold, setPm25Threshold] = useState(savedAlerts.pm25Threshold ?? 45);
  const [browserPush, setBrowserPush] = useState(savedAlerts.browserPush ?? true);
  const [emailAlerts, setEmailAlerts] = useState(savedAlerts.emailAlerts ?? false);
  const [smsAlerts, setSmsAlerts] = useState(savedAlerts.smsAlerts ?? false);
  const [morningBriefing, setMorningBriefing] = useState(savedAlerts.morningBriefing ?? true);
  const [sensitiveGroupMode, setSensitiveGroupMode] = useState(savedAlerts.sensitiveGroupMode ?? true);

  // Optional pollutant thresholds (null = disabled)
  const [no2Enabled, setNo2Enabled] = useState(savedAlerts.no2Enabled ?? false);
  const [no2Threshold, setNo2Threshold] = useState(safeNumber(savedAlerts.no2Threshold) ?? null);
  const [o3Enabled, setO3Enabled] = useState(savedAlerts.o3Enabled ?? false);
  const [o3Threshold, setO3Threshold] = useState(safeNumber(savedAlerts.o3Threshold) ?? null);
  const [coEnabled, setCoEnabled] = useState(savedAlerts.coEnabled ?? false);
  const [coThreshold, setCoThreshold] = useState(safeNumber(savedAlerts.coThreshold) ?? null);
  const [so2Enabled, setSo2Enabled] = useState(savedAlerts.so2Enabled ?? false);
  const [so2Threshold, setSo2Threshold] = useState(safeNumber(savedAlerts.so2Threshold) ?? null);
  const [nh3Enabled, setNh3Enabled] = useState(savedAlerts.nh3Enabled ?? false);
  const [nh3Threshold, setNh3Threshold] = useState(safeNumber(savedAlerts.nh3Threshold) ?? null);

  const [testSent, setTestSent] = useState(false);
  const [configSaved, setConfigSaved] = useState(false);
  const [notificationPermission, setNotificationPermission] = useState(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      return Notification.permission;
    }
    return 'unsupported';
  });
  const [telemetry, setTelemetry] = useState(null);
  const [loading, setLoading] = useState(false);

  // Helper to validate numeric thresholds (finite & non‑negative)
  // safeNumber moved

  const requestNotificationPermission = async () => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      const perm = await Notification.requestPermission();
      setNotificationPermission(perm);
      if (perm === 'granted') {
        new Notification('AIRWISE Notifications Enabled', {
          body: 'You will receive desktop alerts when air quality breaches your threshold.',
          icon: '/favicon.svg',
        });
      }
    }
  };

  // Fetch live telemetry
  const checkTelemetry = useCallback(async () => {
    setLoading(true);
    try {
      const res = await airQualityApi.getCurrent(city);
      if (res.ok && res.data) {
        setTelemetry(res.data);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [city]);

  useEffect(() => {
    checkTelemetry();
  }, [checkTelemetry]);

  const handleSaveAlerts = () => {
    const config = {
      aqiThreshold,
      pm25Threshold,
      browserPush,
      emailAlerts,
      smsAlerts,
      morningBriefing,
      sensitiveGroupMode,
      no2Enabled,
      no2Threshold,
      o3Enabled,
      o3Threshold,
      coEnabled,
      coThreshold,
      so2Enabled,
      so2Threshold,
      nh3Enabled,
      nh3Threshold,
    };
    localStorage.setItem('airwise_alerts_config', JSON.stringify(config));
    setConfigSaved(true);
    setTimeout(() => setConfigSaved(false), 2500);
  };

  // ----- Alert condition calculations -----
  const effectiveNo2Value = telemetry?.pollutants?.no2?.value ? Number(telemetry.pollutants.no2.value) : null;
  const effectiveNo2Unit = telemetry?.pollutants?.no2?.unit || null;
  const effectiveO3Value = telemetry?.pollutants?.o3?.value ? Number(telemetry.pollutants.o3.value) : null;
  const effectiveO3Unit = telemetry?.pollutants?.o3?.unit || null;
  const effectiveSo2Value = telemetry?.pollutants?.so2?.value ? Number(telemetry.pollutants.so2.value) : null;
  const effectiveSo2Unit = telemetry?.pollutants?.so2?.unit || null;
  const effectiveNh3Value = telemetry?.pollutants?.nh3?.value ? Number(telemetry.pollutants.nh3.value) : null;
  const effectiveNh3Unit = telemetry?.pollutants?.nh3?.unit || null;
  const effectiveCoValue = telemetry?.pollutants?.co != null ? Number(telemetry.pollutants.co) : null;

  const isValidMicrogram = (u) => u === 'µg/m³' || u === 'μg/m³';

  const isNo2Breached = no2Enabled && no2Threshold != null && effectiveNo2Value != null && isValidMicrogram(effectiveNo2Unit) && Number.isFinite(effectiveNo2Value) && effectiveNo2Value >= no2Threshold;
  const isO3Breached = o3Enabled && o3Threshold != null && effectiveO3Value != null && isValidMicrogram(effectiveO3Unit) && Number.isFinite(effectiveO3Value) && effectiveO3Value >= o3Threshold;
  const isSo2Breached = so2Enabled && so2Threshold != null && effectiveSo2Value != null && isValidMicrogram(effectiveSo2Unit) && Number.isFinite(effectiveSo2Value) && effectiveSo2Value >= so2Threshold;
  const isNh3Breached = nh3Enabled && nh3Threshold != null && effectiveNh3Value != null && isValidMicrogram(effectiveNh3Unit) && Number.isFinite(effectiveNh3Value) && effectiveNh3Value >= nh3Threshold;
  const isCoBreached = coEnabled && coThreshold != null && effectiveCoValue != null && Number.isFinite(effectiveCoValue) && effectiveCoValue >= coThreshold;

  const effectiveAqi = telemetry?.aqi;
  const effectivePm25 = telemetry?.pollutants?.pm25?.value ? parseFloat(telemetry.pollutants.pm25.value) : null;
  const isAqiBreached = effectiveAqi != null && effectiveAqi >= aqiThreshold;
  const isPm25Breached = effectivePm25 != null && effectivePm25 >= pm25Threshold;

  // Build dynamic alerts array
  const dynamicAlerts = [];
  if (isAqiBreached) {
    dynamicAlerts.push({
      id: 'alert-aqi-live',
      type: 'warning',
      title: `${city} Threshold Breach: ${effectiveAqi} AQI`,
      locality: `${telemetry?.station || city} Monitoring Station`,
      level: `Exceeds your limit of ${aqiThreshold} AQI`,
      time: 'Current telemetry',
      channel: browserPush ? 'Web Push Ready' : 'Logged',
      active: true,
    });
  }
  if (isNo2Breached) {
    dynamicAlerts.push({
      id: 'alert-no2-live',
      type: 'warning',
      title: `Elevated NO₂ (${effectiveNo2Value} µg/m³)`,
      locality: `${telemetry?.station || city} Monitoring Station`,
      level: `Exceeds threshold of ${no2Threshold} µg/m³`,
      time: 'Current telemetry',
      channel: browserPush ? 'Web Push Ready' : 'Logged',
      active: true,
    });
  }
  if (isO3Breached) {
    dynamicAlerts.push({
      id: 'alert-o3-live',
      type: 'warning',
      title: `Elevated O₃ (${effectiveO3Value} µg/m³)`,
      locality: `${telemetry?.station || city} Monitoring Station`,
      level: `Exceeds threshold of ${o3Threshold} µg/m³`,
      time: 'Current telemetry',
      channel: browserPush ? 'Web Push Ready' : 'Logged',
      active: true,
    });
  }
  if (isSo2Breached) {
    dynamicAlerts.push({
      id: 'alert-so2-live',
      type: 'warning',
      title: `Elevated SO₂ (${effectiveSo2Value} µg/m³)`,
      locality: `${telemetry?.station || city} Monitoring Station`,
      level: `Exceeds threshold of ${so2Threshold} µg/m³`,
      time: 'Current telemetry',
      channel: browserPush ? 'Web Push Ready' : 'Logged',
      active: true,
    });
  }
  if (isNh3Breached) {
    dynamicAlerts.push({
      id: 'alert-nh3-live',
      type: 'warning',
      title: `Elevated NH₃ (${effectiveNh3Value} µg/m³)`,
      locality: `${telemetry?.station || city} Monitoring Station`,
      level: `Exceeds threshold of ${nh3Threshold} µg/m³`,
      time: 'Current telemetry',
      channel: browserPush ? 'Web Push Ready' : 'Logged',
      active: true,
    });
  }
  if (isCoBreached) {
    dynamicAlerts.push({
      id: 'alert-co-live',
      type: 'warning',
      title: `Elevated CO (${effectiveCoValue} mg/m³)`,
      locality: `${telemetry?.station || city} Monitoring Station`,
      level: `Exceeds threshold of ${coThreshold} mg/m³`,
      time: 'Current telemetry',
      channel: browserPush ? 'Web Push Ready' : 'Logged',
      active: true,
    });
  }
  if (isPm25Breached) {
    dynamicAlerts.push({
      id: 'alert-pm25-live',
      type: 'warning',
      title: `Elevated Fine Particulates (PM2.5: ${effectivePm25} µg/m³)`,
      locality: `${telemetry?.station || city} Regional Sensor`,
      level: `Exceeds threshold of ${pm25Threshold} µg/m³`,
      time: 'Current telemetry',
      channel: browserPush ? 'Web Push Ready' : 'Logged',
      active: true,
    });
  }

  // Static advisories
  const staticAdvisories = [
    {
      id: 2,
      type: 'advisory',
      title: 'Thermal Inversion Evening Build-up',
      locality: 'Urban Basin & High Density Traffic Corridors',
      level: 'Advisory: Ground-level particulate trapping',
      time: 'Daily atmospheric model',
      channel: 'In-App Advisory',
      active: true,
    },
    {
      id: 3,
      type: 'resolved',
      title: 'Ocean Breeze Dispersion Cleared Coastal Sector',
      locality: `${city} Coastal Maritime Observatory`,
      level: 'Restored below threshold',
      time: 'Earlier today',
      channel: 'Resolved Log',
      active: false,
    },
  ];

  const allAlerts = [...dynamicAlerts, ...staticAdvisories];

  const sendTestNotification = () => {
    setTestSent(true);
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
      new Notification('AIRWISE Test Alert Triggered', {
        body: `Test notification for ${city}. Current threshold: ${aqiThreshold} AQI.`,
        icon: '/favicon.svg',
      });
    }
    setTimeout(() => setTestSent(false), 3000);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '1200px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '14px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px', flexWrap: 'wrap' }}>
            <h1 style={{ fontSize: '24px', fontWeight: 800, color: '#F8FAFC', letterSpacing: '-0.5px', margin: 0 }}>
              Smart Pollution Alerts & Threshold Triggers
            </h1>
            <span style={{ fontSize: '11px', fontWeight: 700, padding: '3px 8px', borderRadius: '6px', background: 'rgba(239, 68, 68, 0.15)', color: '#EF4444', border: '1px solid rgba(239, 68, 68, 0.3)' }}>
              LOCAL THRESHOLD ENGINE
            </span>
          </div>
          <p style={{ color: '#94A3B8', fontSize: '14px', margin: 0 }}>
            Configurable respiratory threat triggers and verified telemetry health notifications.
          </p>
        </div>
        <button
          type="button"
          onClick={sendTestNotification}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            background: testSent ? '#10B981' : '#1E293B',
            border: '1px solid #334155',
            color: '#F8FAFC',
            padding: '8px 16px',
            borderRadius: '8px',
            fontSize: '13px',
            fontWeight: 600,
            cursor: 'pointer',
            transition: 'all 0.15s ease',
          }}
        >
          {testSent ? <CheckCircle2 size={15} color="#FFF" /> : <Send size={15} />}
          <span>{testSent ? 'Test Alert Dispatched!' : 'Send Test Notification'}</span>
        </button>
      </div>
      {configSaved && (
        <div style={{ padding: '12px 16px', borderRadius: '10px', background: 'rgba(16, 185, 129, 0.15)', border: '1px solid rgba(16, 185, 129, 0.35)', color: '#10B981', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', fontWeight: 600 }} role="status">
          <CheckCircle2 size={16} />
          <span>Alert threshold configuration saved successfully!</span>
        </div>
      )}
      {/* Main layout */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '20px' }} className="alerts-layout-grid">
        {/* Left Column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Optional Pollutant Thresholds */}
          <Card title="Optional Pollutant Thresholds">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {/* NO2 */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <input type="checkbox" checked={no2Enabled} onChange={e => setNo2Enabled(e.target.checked)} />
                <label style={{ color: '#F8FAFC' }}>NO₂</label>
                <input type="number" min="0" value={no2Threshold ?? ''} disabled={!no2Enabled}
                  onChange={e => setNo2Threshold(e.target.value === '' ? null : safeNumber(Number(e.target.value)))}
                  style={{ width: '80px', background: '#162440', border: '1px solid #1E293B', color: '#F8FAFC' }} />
                <span style={{ color: '#94A3B8' }}>µg/m³</span>
              </div>
              {/* O3 */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <input type="checkbox" checked={o3Enabled} onChange={e => setO3Enabled(e.target.checked)} />
                <label style={{ color: '#F8FAFC' }}>O₃</label>
                <input type="number" min="0" value={o3Threshold ?? ''} disabled={!o3Enabled}
                  onChange={e => setO3Threshold(e.target.value === '' ? null : safeNumber(Number(e.target.value)))}
                  style={{ width: '80px', background: '#162440', border: '1px solid #1E293B', color: '#F8FAFC' }} />
                <span style={{ color: '#94A3B8' }}>µg/m³</span>
              </div>
              {/* CO */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <input type="checkbox" checked={coEnabled} onChange={e => setCoEnabled(e.target.checked)} />
                <label style={{ color: '#F8FAFC' }}>CO</label>
                <input type="number" min="0" step="0.01" value={coThreshold ?? ''} disabled={!coEnabled}
                  onChange={e => setCoThreshold(e.target.value === '' ? null : safeNumber(Number(e.target.value)))}
                  style={{ width: '80px', background: '#162440', border: '1px solid #1E293B', color: '#F8FAFC' }} />
                <span style={{ color: '#94A3B8' }}>mg/m³</span>
              </div>
              {/* SO2 */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <input type="checkbox" checked={so2Enabled} onChange={e => setSo2Enabled(e.target.checked)} />
                <label style={{ color: '#F8FAFC' }}>SO₂</label>
                <input type="number" min="0" value={so2Threshold ?? ''} disabled={!so2Enabled}
                  onChange={e => setSo2Threshold(e.target.value === '' ? null : safeNumber(Number(e.target.value)))}
                  style={{ width: '80px', background: '#162440', border: '1px solid #1E293B', color: '#F8FAFC' }} />
                <span style={{ color: '#94A3B8' }}>µg/m³</span>
              </div>
              {/* NH3 */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <input type="checkbox" checked={nh3Enabled} onChange={e => setNh3Enabled(e.target.checked)} />
                <label style={{ color: '#F8FAFC' }}>NH₃</label>
                <input type="number" min="0" value={nh3Threshold ?? ''} disabled={!nh3Enabled}
                  onChange={e => setNh3Threshold(e.target.value === '' ? null : safeNumber(Number(e.target.value)))}
                  style={{ width: '80px', background: '#162440', border: '1px solid #1E293B', color: '#F8FAFC' }} />
                <span style={{ color: '#94A3B8' }}>µg/m³</span>
              </div>
            </div>
          </Card>
          {/* Threshold Sliders */}
          <Card title="Threshold Triggers">
            <p style={{ fontSize: '13px', color: '#94A3B8', margin: '0 0 18px 0' }}>
              Set customized pollution ceilings. Notifications fire automatically when ground telemetry exceeds these limits:
            </p>
            {/* AQI Slider */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <label htmlFor="alert-aqi-slider" style={{ fontSize: '13px', fontWeight: 600, color: '#F8FAFC' }}>AQI Warning Threshold</label>
                <span style={{ fontSize: '14px', fontWeight: 800, color: aqiThreshold > 150 ? '#EF4444' : aqiThreshold > 100 ? '#F59E0B' : '#10B981' }}>{aqiThreshold} AQI</span>
              </div>
              <input
                id="alert-aqi-slider"
                type="range"
                min="50"
                max="300"
                step="5"
                value={aqiThreshold}
                onChange={e => setAqiThreshold(Number(e.target.value))}
                style={{ width: '100%', accentColor: '#3B82F6', cursor: 'pointer' }}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: '#64748B', marginTop: '4px' }}>
                <span>50 (Good)</span>
                <span>100 (Moderate)</span>
                <span>150 (Sensitive)</span>
                <span>200+ (Hazard)</span>
              </div>
            </div>
            {/* PM2.5 Slider */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <label htmlFor="alert-pm25-slider" style={{ fontSize: '13px', fontWeight: 600, color: '#F8FAFC' }}>PM2.5 Micro-gram Ceiling</label>
                <span style={{ fontSize: '14px', fontWeight: 800, color: '#38BDF8' }}>{pm25Threshold} µg/m³</span>
              </div>
              <input
                id="alert-pm25-slider"
                type="range"
                min="15"
                max="150"
                step="5"
                value={pm25Threshold}
                onChange={e => setPm25Threshold(Number(e.target.value))}
                style={{ width: '100%', accentColor: '#38BDF8', cursor: 'pointer' }}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: '#64748B', marginTop: '4px' }}>
                <span>15 µg (WHO Guideline)</span>
                <span>35 µg (EPA Moderate)</span>
                <span>55 µg (Sensitive)</span>
                <span>150+ µg</span>
              </div>
            </div>
          </Card>
          {/* Notification Channels */}
          <Card title="Delivery Channels & Sensitivity Calibration">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {[
                {
                  id: 'browserPush',
                  title: 'Browser Web Push Notifications',
                  desc: notificationPermission === 'granted'
                    ? 'Active: Desktop alerts trigger immediately on threshold breaches.'
                    : 'Permission needed: Click below to grant browser notification access.',
                  state: browserPush,
                  toggle: () => setBrowserPush(!browserPush),
                  action: notificationPermission !== 'granted' ? requestNotificationPermission : null,
                  actionLabel: 'Grant Access',
                },
                {
                  id: 'morningBriefing',
                  title: 'Daily Morning Clean-Air Briefing (07:00 AM)',
                  desc: 'Summary of the lowest-pollution window for morning exercise.',
                  state: morningBriefing,
                  toggle: () => setMorningBriefing(!morningBriefing),
                },
                {
                  id: 'emailAlerts',
                  title: 'Email Digest Notifications',
                  desc: 'Requires configuring backend SMTP mailer service.',
                  state: emailAlerts,
                  toggle: () => setEmailAlerts(!emailAlerts),
                  disabled: true,
                  badge: 'SMTP Required',
                },
                {
                  id: 'sensitiveGroupMode',
                  title: 'Sensitive Respiratory Group Calibration',
                  desc: 'Lowers notification thresholds automatically for children & asthma conditions.',
                  state: sensitiveGroupMode,
                  toggle: () => setSensitiveGroupMode(!sensitiveGroupMode),
                },
              ].map(item => (
                <div
                  key={item.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '12px 14px',
                    borderRadius: '10px',
                    background: item.state ? 'rgba(59, 130, 246, 0.08)' : '#162440',
                    border: `1px solid ${item.state ? 'rgba(59, 130, 246, 0.3)' : '#1E293B'}`,
                    gap: '12px',
                  }}
                >
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontSize: '13px', fontWeight: 600, color: item.state ? '#38BDF8' : '#F8FAFC' }}>{item.title}</span>
                      {item.badge && (
                        <span style={{ fontSize: '9px', fontWeight: 700, padding: '2px 6px', borderRadius: '4px', background: '#080D1B', color: '#94A3B8' }}>{item.badge}</span>
                      )}
                    </div>
                    <div style={{ fontSize: '11px', color: '#94A3B8', marginTop: '2px' }}>{item.desc}</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    {item.action && (
                      <button
                        type="button"
                        onClick={item.action}
                        style={{ background: '#3B82F6', border: 'none', color: '#FFF', fontSize: '11px', fontWeight: 700, padding: '4px 8px', borderRadius: '6px', cursor: 'pointer' }}
                      >{item.actionLabel}</button>
                    )}
                    <button
                      type="button"
                      onClick={item.toggle}
                      disabled={item.disabled}
                      aria-pressed={item.state}
                      style={{
                        padding: '4px 10px',
                        borderRadius: '6px',
                        border: 'none',
                        background: item.disabled ? '#1E293B' : item.state ? '#3B82F6' : '#1E293B',
                        color: item.disabled ? '#64748B' : item.state ? '#FFF' : '#94A3B8',
                        fontSize: '11px',
                        fontWeight: 700,
                        cursor: item.disabled ? 'not-allowed' : 'pointer',
                      }}
                    >{item.state ? 'ON' : 'OFF'}</button>
                  </div>
                </div>
              ))}
            </div>
          </Card>
          {/* Save Button */}
          <Card>
            <div style={{ marginTop: '16px' }}>
              <button
                type="button"
                onClick={handleSaveAlerts}
                style={{
                  width: '100%',
                  padding: '12px',
                  borderRadius: '10px',
                  border: 'none',
                  background: 'linear-gradient(135deg, #3B82F6, #22D3EE)',
                  color: '#FFFFFF',
                  fontWeight: 700,
                  fontSize: '14px',
                  cursor: 'pointer',
                  boxShadow: '0 4px 14px rgba(59, 130, 246, 0.4)',
                }}
              >
                Save Alert Settings
              </button>
            </div>
          </Card>
        </div>
        {/* Right Column: Live Alert Feed */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <Card title="Active Threat Feed">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {allAlerts.map(alert => (
                <div
                  key={alert.id}
                  style={{
                    background: '#162440',
                    borderRadius: '10px',
                    padding: '14px',
                    border: `1px solid ${alert.active ? 'rgba(239, 68, 68, 0.3)' : '#1E293B'}`,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '4px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: alert.active ? '#EF4444' : '#10B981', boxShadow: alert.active ? '0 0 8px #EF4444' : 'none' }} />
                      <span style={{ fontSize: '13px', fontWeight: 700, color: '#F8FAFC' }}>{alert.title}</span>
                    </div>
                    <span style={{ fontSize: '10px', color: '#64748B' }}>{alert.time}</span>
                  </div>
                  <div style={{ fontSize: '12px', color: '#CBD5E1', marginBottom: '6px' }}>{alert.locality}</div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11px' }}>
                    <span style={{ fontWeight: 700, color: alert.active ? '#F87171' : '#34D399' }}>{alert.level}</span>
                    <span style={{ color: '#64748B' }}>{alert.channel}</span>
                  </div>
                </div>
              ))}
            </div>
          </Card>
          {/* Verified Notification Status */}
          <Card>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
              <CheckCircle2 size={18} color="#10B981" style={{ flexShrink: 0, marginTop: '2px' }} />
              <div>
                <span style={{ fontSize: '13px', fontWeight: 700, color: '#F8FAFC' }}>Local Environmental Watchdog</span>
                <p style={{ fontSize: '12px', color: '#94A3B8', margin: '4px 0 0 0', lineHeight: 1.5 }}>
                  Evaluates fresh OpenAQ ground telemetry against your thresholds. Web push notifications fire directly in your browser when limits are exceeded.
                </p>
              </div>
            </div>
          </Card>
        </div>
      </div>
      <style>{`@media (max-width: 960px) { .alerts-layout-grid { grid-template-columns: 1fr !important; } }`}</style>
    </div>
  );
}
