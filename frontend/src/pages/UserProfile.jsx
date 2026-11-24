import React, { useState, useEffect } from 'react';
import {
  User, MapPin, Globe, Bell, Shield, CheckCircle2, Sliders, Key,
  HeartPulse, Activity, AlertCircle, RefreshCw, Smartphone, LogIn, Cloud, Database
} from 'lucide-react';
import Card from '../components/Card.jsx';
import { healthApi, authApi } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useCity } from '../context/CityContext.jsx';

function getStatusBadge(status) {
  switch (status) {
    case 'Connected':
      return {
        bg: 'rgba(16, 185, 129, 0.15)',
        color: '#10B981',
        border: 'rgba(16, 185, 129, 0.35)',
        label: 'Connected',
      };
    case 'Degraded':
      return {
        bg: 'rgba(245, 158, 11, 0.15)',
        color: '#F59E0B',
        border: 'rgba(245, 158, 11, 0.35)',
        label: 'Degraded',
      };
    case 'Disconnected':
      return {
        bg: 'rgba(239, 68, 68, 0.15)',
        color: '#EF4444',
        border: 'rgba(239, 68, 68, 0.35)',
        label: 'Disconnected',
      };
    case 'Not Configured':
      return {
        bg: 'rgba(100, 116, 139, 0.15)',
        color: '#94A3B8',
        border: 'rgba(100, 116, 139, 0.25)',
        label: 'Not Configured',
      };
    default:
      return {
        bg: '#162440',
        color: '#64748B',
        border: '#1E293B',
        label: 'Not Tested',
      };
  }
}

export default function UserProfile() {
  const { user, isAuthenticated, openAuth } = useAuth();
  const { city: defaultCity, setCity: setDefaultCity } = useCity();

  const savedProfile = (() => {
    try {
      return JSON.parse(localStorage.getItem('airwise_user_profile') || '{}');
    } catch {
      return {};
    }
  })();

  const [name, setName] = useState(() => user?.name || savedProfile.name || 'Shivam Kumar');
  const [email, setEmail] = useState(() => user?.email || savedProfile.email || 'shivam@airwise.app');
  const [unitSystem, setUnitSystem] = useState(() => user?.environmentalProfile?.unitSystem || savedProfile.unitSystem || 'metric');
  const [aqiStandard, setAqiStandard] = useState(() => user?.environmentalProfile?.aqiStandard || savedProfile.aqiStandard || 'in_cpcb');

  // Health risk toggles
  const [hasAsthma, setHasAsthma] = useState(() => user?.environmentalProfile?.hasAsthma ?? savedProfile.hasAsthma ?? false);
  const [hasAllergies, setHasAllergies] = useState(() => user?.environmentalProfile?.hasAllergies ?? savedProfile.hasAllergies ?? true);
  const [hasChildren, setHasChildren] = useState(() => user?.environmentalProfile?.hasChildren ?? savedProfile.hasChildren ?? false);
  const [hasSeniors, setHasSeniors] = useState(() => user?.environmentalProfile?.hasSeniors ?? savedProfile.hasSeniors ?? false);

  const [saved, setSaved] = useState(false);
  const [cloudSynced, setCloudSynced] = useState(false);
  const [testingApis, setTestingApis] = useState(false);
  const [diagnostics, setDiagnostics] = useState(null);
  const [diagnosticsError, setDiagnosticsError] = useState(null);
  const [lastChecked, setLastChecked] = useState(null);

  useEffect(() => {
    if (user) {
      if (user.name) setName(user.name);
      if (user.email) setEmail(user.email);
      if (user.defaultCity) setDefaultCity(user.defaultCity);
      if (user.environmentalProfile) {
        if (user.environmentalProfile.hasAsthma != null) setHasAsthma(user.environmentalProfile.hasAsthma);
        if (user.environmentalProfile.hasAllergies != null) setHasAllergies(user.environmentalProfile.hasAllergies);
        if (user.environmentalProfile.hasChildren != null) setHasChildren(user.environmentalProfile.hasChildren);
        if (user.environmentalProfile.hasSeniors != null) setHasSeniors(user.environmentalProfile.hasSeniors);
        if (user.environmentalProfile.unitSystem) setUnitSystem(user.environmentalProfile.unitSystem);
        if (user.environmentalProfile.aqiStandard) setAqiStandard(user.environmentalProfile.aqiStandard);
      }
    }
  }, [user, setDefaultCity]);

  useEffect(() => {
    healthApi.check()
      .then(res => {
        setDiagnostics(res);
        setDiagnosticsError(null);
        setLastChecked(new Date().toLocaleTimeString());
      })
      .catch(err => {
        setDiagnosticsError(err.message || 'Cannot reach the AIRWISE backend. Is it running on port 5001?');
      });
  }, []);

  const handleRunDiagnostics = async () => {
    setTestingApis(true);
    setDiagnosticsError(null);
    try {
      const res = await healthApi.check();
      setDiagnostics(res);
      setLastChecked(new Date().toLocaleTimeString());
    } catch (e) {
      setDiagnosticsError(e.message || 'Cannot reach the AIRWISE backend. Please ensure the backend is running on port 5001.');
    } finally {
      setTestingApis(false);
    }
  };

  const handleResetPreferences = () => {
    setHasAsthma(false);
    setHasAllergies(false);
    setHasChildren(false);
    setHasSeniors(false);
    const profile = {
      name,
      email,
      defaultCity,
      unitSystem,
      aqiStandard,
      hasAsthma: false,
      hasAllergies: false,
      hasChildren: false,
      hasSeniors: false,
    };
    localStorage.setItem('airwise_user_profile', JSON.stringify(profile));
    if (localStorage.getItem('airwise_token')) {
      authApi.resetSensitivityPreferences().catch(() => {});
    }
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const handleSave = async () => {
    const profile = {
      name,
      email,
      defaultCity,
      unitSystem,
      aqiStandard,
      hasAsthma,
      hasAllergies,
      hasChildren,
      hasSeniors,
    };
    localStorage.setItem('airwise_user_profile', JSON.stringify(profile));
    setDefaultCity(defaultCity);

    setSaved(true);
    setCloudSynced(false);

    if (isAuthenticated) {
      try {
        await authApi.updateProfile({
          name,
          defaultCity,
          environmentalProfile: {
            hasAsthma,
            hasAllergies,
            hasChildren,
            hasSeniors,
            unitSystem,
            aqiStandard,
          },
        });
        setCloudSynced(true);
      } catch {
        // Fallback gracefully if database offline
      }
    }
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '22px', maxWidth: '1000px', margin: '0 auto' }}>
      {/* Header */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
          <h1 style={{ fontSize: '24px', fontWeight: 900, color: '#F8FAFC', letterSpacing: '-0.5px', margin: 0 }}>
            Profile & Environmental Health Settings
          </h1>
          <span style={{ fontSize: '11px', fontWeight: 700, padding: '3px 8px', borderRadius: '6px', background: 'rgba(59, 130, 246, 0.15)', color: '#38BDF8', border: '1px solid rgba(59, 130, 246, 0.3)' }}>
            USER PREFERENCES
          </span>
        </div>
        <p style={{ color: '#94A3B8', fontSize: '14px', margin: 0 }}>
          Customize your exposure thresholds, personal respiratory sensitivity profiles, and verified API credentials.
        </p>
      </div>

      {/* Account Status Banner */}
      <Card>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: '42px',
                height: '42px',
                borderRadius: '10px',
                background: isAuthenticated ? 'rgba(16, 185, 129, 0.15)' : 'rgba(59, 130, 246, 0.15)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: isAuthenticated ? '#10B981' : '#3B82F6',
              }}
            >
              {isAuthenticated ? <Database size={20} /> : <User size={20} />}
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '15px', fontWeight: 700, color: '#F8FAFC' }}>
                  {isAuthenticated ? `Cloud Profile (${user?.email || email})` : 'Local Profile (Guest Mode)'}
                </span>
                <span
                  style={{
                    fontSize: '10px',
                    fontWeight: 700,
                    padding: '2px 8px',
                    borderRadius: '20px',
                    background: isAuthenticated ? 'rgba(16, 185, 129, 0.15)' : '#162440',
                    color: isAuthenticated ? '#10B981' : '#94A3B8',
                    border: `1px solid ${isAuthenticated ? 'rgba(16, 185, 129, 0.3)' : '#1E293B'}`,
                  }}
                >
                  {isAuthenticated ? 'MongoDB Connected' : 'Stored in Browser'}
                </span>
              </div>
              <p style={{ fontSize: '12px', color: '#94A3B8', margin: '2px 0 0 0' }}>
                {isAuthenticated
                  ? 'Your profile preferences are synchronized with your MongoDB cloud database.'
                  : 'Preferences are saved locally in your browser. Sign in to synchronize across devices.'}
              </p>
            </div>
          </div>

          {!isAuthenticated && (
            <button
              onClick={() => openAuth('login')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                background: 'linear-gradient(135deg, #3B82F6, #22D3EE)',
                border: 'none',
                borderRadius: '8px',
                padding: '9px 16px',
                color: '#FFF',
                fontSize: '13px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <LogIn size={15} />
              <span>Sign In / Register</span>
            </button>
          )}
        </div>
      </Card>

      {saved && (
        <div style={{ padding: '12px 16px', borderRadius: '10px', background: 'rgba(16, 185, 129, 0.15)', border: '1px solid rgba(16, 185, 129, 0.35)', color: '#10B981', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', fontWeight: 600 }}>
          <CheckCircle2 size={16} />
          <span>Profile preferences saved! {cloudSynced ? 'Synchronized to MongoDB cloud.' : ''}</span>
        </div>
      )}

      {/* Main Grid: Profile Settings vs API Health */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '20px' }} className="profile-layout-grid">
        {/* Left Column: Personal info & Health */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Personal Info */}
          <Card title="Personal Information">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label htmlFor="profile-fullname" style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: '#94A3B8', textTransform: 'uppercase', marginBottom: '6px' }}>
                  Full Name
                </label>
                <input
                  id="profile-fullname"
                  type="text"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  style={{
                    width: '100%', boxSizing: 'border-box',
                    background: '#162440', border: '1px solid #1E293B',
                    borderRadius: '10px', padding: '10px 14px',
                    color: '#F8FAFC', fontSize: '13px', outline: 'none',
                  }}
                />
              </div>

              <div>
                <label htmlFor="profile-email" style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: '#94A3B8', textTransform: 'uppercase', marginBottom: '6px' }}>
                  Email Address
                </label>
                <input
                  id="profile-email"
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  style={{
                    width: '100%', boxSizing: 'border-box',
                    background: '#162440', border: '1px solid #1E293B',
                    borderRadius: '10px', padding: '10px 14px',
                    color: '#F8FAFC', fontSize: '13px', outline: 'none',
                  }}
                />
              </div>

              <div>
                <label htmlFor="profile-city" style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: '#94A3B8', textTransform: 'uppercase', marginBottom: '6px' }}>
                  Default Monitoring City
                </label>
                <select
                  id="profile-city"
                  value={defaultCity}
                  onChange={e => setDefaultCity(e.target.value)}
                  style={{
                    width: '100%', boxSizing: 'border-box',
                    background: '#162440', border: '1px solid #1E293B',
                    borderRadius: '10px', padding: '10px 14px',
                    color: '#F8FAFC', fontSize: '13px', outline: 'none',
                    cursor: 'pointer',
                  }}
                >
                  <option value="Mumbai">Mumbai, India</option>
                  <option value="Delhi">Delhi NCR, India</option>
                  <option value="London">London, United Kingdom</option>
                  <option value="New York">New York, United States</option>
                  <option value="Tokyo">Tokyo, Japan</option>
                  <option value="Bengaluru">Bengaluru, India</option>
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label htmlFor="profile-units" style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: '#94A3B8', textTransform: 'uppercase', marginBottom: '6px' }}>
                    Unit System
                  </label>
                  <select
                    id="profile-units"
                    value={unitSystem}
                    onChange={e => setUnitSystem(e.target.value)}
                    style={{
                      width: '100%', boxSizing: 'border-box',
                      background: '#162440', border: '1px solid #1E293B',
                      borderRadius: '10px', padding: '10px 14px',
                      color: '#F8FAFC', fontSize: '13px', outline: 'none',
                      cursor: 'pointer',
                    }}
                  >
                    <option value="metric">Metric (°C, km/h)</option>
                    <option value="imperial">Imperial (°F, mph)</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="profile-aqistd" style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: '#94A3B8', textTransform: 'uppercase', marginBottom: '6px' }}>
                    AQI Standard
                  </label>
                  <select
                    id="profile-aqistd"
                    value={aqiStandard}
                    onChange={e => setAqiStandard(e.target.value)}
                    style={{
                      width: '100%', boxSizing: 'border-box',
                      background: '#162440', border: '1px solid #1E293B',
                      borderRadius: '10px', padding: '10px 14px',
                      color: '#F8FAFC', fontSize: '13px', outline: 'none',
                      cursor: 'pointer',
                    }}
                  >
                    <option value="in_cpcb">Indian CPCB NAQI</option>
                    <option value="usepa">US EPA AQI</option>
                    <option value="eu_aqi">European Union CAQI</option>
                    <option value="uk_daqi">UK DAQI</option>
                  </select>
                </div>
              </div>
            </div>
          </Card>

          {/* Respiratory Health Sensitivity Profile */}
          <Card title="Respiratory & Vulnerability Profile">
            <p style={{ fontSize: '13px', color: '#94A3B8', margin: '0 0 14px 0' }}>
              Tailors Gemini AI health recommendations and lowers threshold alerts automatically:
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {[
                { id: 'asthma', title: 'Asthma / Bronchial Hyperresponsiveness', desc: 'Alerts trigger at 90 AQI instead of standard 150 AQI.', state: hasAsthma, toggle: () => setHasAsthma(!hasAsthma) },
                { id: 'allergies', title: 'Seasonal Pollen & Dust Allergies', desc: 'Highlights coarse PM10 spikes and tree pollen indices.', state: hasAllergies, toggle: () => setHasAllergies(!hasAllergies) },
                { id: 'children', title: 'Children under 12 in Household', desc: 'Recommends school play & outdoor sports mitigation.', state: hasChildren, toggle: () => setHasChildren(!hasChildren) },
                { id: 'seniors', title: 'Senior Citizens (65+) in Household', desc: 'Elevates cardio-pulmonary stagnation warnings.', state: hasSeniors, toggle: () => setHasSeniors(!hasSeniors) },
              ].map((item, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={item.toggle}
                  aria-pressed={item.state}
                  style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    padding: '12px 14px', borderRadius: '10px',
                    background: item.state ? 'rgba(59, 130, 246, 0.1)' : '#162440',
                    border: `1px solid ${item.state ? 'rgba(59, 130, 246, 0.35)' : '#1E293B'}`,
                    cursor: 'pointer', transition: 'all 0.15s ease',
                    textAlign: 'left',
                    width: '100%',
                  }}
                >
                  <div>
                    <div style={{ fontSize: '13px', fontWeight: 700, color: item.state ? '#38BDF8' : '#F8FAFC' }}>
                      {item.title}
                    </div>
                    <div style={{ fontSize: '11px', color: '#94A3B8' }}>{item.desc}</div>
                  </div>

                  <span style={{ fontSize: '11px', fontWeight: 800, padding: '2px 8px', borderRadius: '4px', background: item.state ? '#3B82F6' : '#1E293B', color: '#FFF' }}>
                    {item.state ? 'ACTIVE' : 'OFF'}
                  </span>
                </button>
              ))}
            </div>

            <div style={{ marginTop: '14px', padding: '10px 12px', borderRadius: '8px', background: 'rgba(59, 130, 246, 0.08)', border: '1px solid rgba(59, 130, 246, 0.2)', fontSize: '11px', color: '#94A3B8', lineHeight: 1.5 }}>
              <strong style={{ color: '#38BDF8' }}>Privacy & Clinical Disclaimer:</strong> These self-reported settings are strictly optional environmental sensitivity preferences used only to calibrate local threshold alerts. They do not constitute a medical diagnosis, clinical record, or health outcome guarantee.
            </div>
          </Card>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button
              onClick={handleSave}
              style={{
                flex: 1, minWidth: '160px',
                padding: '12px 20px',
                borderRadius: '10px',
                border: 'none',
                background: 'linear-gradient(135deg, #3B82F6, #22D3EE)',
                color: '#FFFFFF',
                fontSize: '14px',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
              }}
            >
              Save Preferences
            </button>

            <button
              onClick={handleResetPreferences}
              style={{
                padding: '12px 18px',
                borderRadius: '10px',
                border: '1px solid #1E293B',
                background: '#162440',
                color: '#94A3B8',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Reset Sensitivity
            </button>
          </div>
        </div>

        {/* Right Column: API Health & Telemetry Credentials */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <Card title="Backend API Telemetry Status">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
              <p style={{ fontSize: '13px', color: '#94A3B8', margin: 0 }}>
                Live connectivity verification via <code style={{ background: '#162440', padding: '2px 6px', borderRadius: '4px', color: '#38BDF8' }}>GET /api/health</code>:
              </p>
              {lastChecked && (
                <span style={{ fontSize: '11px', color: '#64748B' }}>
                  Checked: {lastChecked}
                </span>
              )}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '16px' }}>
              {[
                {
                  key: 'openaq',
                  name: 'OpenAQ v3 API',
                  desc: 'Real-time ground station measurements',
                  doc: 'https://explore.openaq.org',
                  data: diagnostics?.services?.openaq,
                },
                {
                  key: 'openweather',
                  name: 'OpenWeatherMap API',
                  desc: 'Current temperature, wind, humidity',
                  doc: 'https://openweathermap.org',
                  data: diagnostics?.services?.openweather,
                },
                {
                  key: 'gemini',
                  name: diagnostics?.services?.gemini?.name || 'Google Gemini AI',
                  desc: 'AI health recommendations & assistant',
                  doc: 'https://aistudio.google.com',
                  data: diagnostics?.services?.gemini,
                },
                {
                  key: 'mongodb',
                  name: 'MongoDB Atlas',
                  desc: 'Historical telemetry logs & user auth',
                  doc: 'https://cloud.mongodb.com',
                  data: diagnostics?.services?.mongodb,
                },
              ].map(service => {
                const status = service.data?.status || (diagnosticsError ? 'Disconnected' : 'Not Tested');
                const badge = getStatusBadge(status);

                return (
                  <div
                    key={service.name}
                    style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                      padding: '12px 14px', borderRadius: '10px', background: '#162440',
                      border: '1px solid #1E293B', gap: '10px',
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '13px', fontWeight: 700, color: '#F8FAFC' }}>
                        {service.name}
                      </div>
                      <div style={{ fontSize: '11px', color: '#94A3B8', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {service.data?.message || service.desc}
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                      {service.data?.latencyMs != null && (
                        <span style={{ fontSize: '10px', color: '#64748B', fontWeight: 600 }}>
                          {service.data.latencyMs}ms
                        </span>
                      )}
                      <span
                        style={{
                          fontSize: '11px', fontWeight: 700, padding: '3px 8px', borderRadius: '6px',
                          background: badge.bg,
                          color: badge.color,
                          border: `1px solid ${badge.border}`,
                        }}
                      >
                        {badge.label}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            <button
              onClick={handleRunDiagnostics}
              disabled={testingApis}
              style={{
                width: '100%',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                background: '#162440', border: '1px solid #1E293B',
                color: '#CBD5E1', borderRadius: '8px', padding: '10px',
                fontSize: '13px', fontWeight: 600, cursor: testingApis ? 'not-allowed' : 'pointer',
              }}
            >
              <RefreshCw size={14} style={{ animation: testingApis ? 'spin 1s linear infinite' : 'none' }} />
              {testingApis ? 'Executing Diagnostic Pings...' : 'Run Diagnostics Ping'}
            </button>

            {/* Error banner if backend unreachable */}
            {diagnosticsError && (
              <div style={{ marginTop: '14px', padding: '12px 14px', borderRadius: '10px', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.3)', color: '#EF4444', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <AlertCircle size={16} style={{ flexShrink: 0 }} />
                <span>{diagnosticsError}</span>
              </div>
            )}

            {/* Diagnostic Details Summary */}
            {diagnostics && !diagnosticsError && (
              <div style={{ marginTop: '14px', padding: '12px 14px', background: '#0D1527', borderRadius: '10px', border: '1px solid #1E293B', fontSize: '12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <span style={{ fontWeight: 800, color: '#38BDF8' }}>
                    Server Diagnostics Summary
                  </span>
                  <span style={{ fontSize: '11px', color: '#94A3B8' }}>
                    Status: <strong style={{ color: '#F8FAFC' }}>{diagnostics.status || 'Active'}</strong>
                  </span>
                </div>
                <div style={{ color: '#64748B', fontSize: '11px', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                  <span>Environment: <strong style={{ color: '#94A3B8' }}>{diagnostics.environment || 'development'}</strong></span>
                  <span>Uptime: <strong style={{ color: '#94A3B8' }}>{diagnostics.uptimeSeconds || 0}s</strong></span>
                  <span>Total Duration: <strong style={{ color: '#94A3B8' }}>{diagnostics.durationMs || 0}ms</strong></span>
                </div>
              </div>
            )}
          </Card>
        </div>
      </div>

      <style>{`
        @media (max-width: 900px) {
          .profile-layout-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
}
