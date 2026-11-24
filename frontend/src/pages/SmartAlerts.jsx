import React, { useState } from 'react';
import {
  Bell, BellRing, ShieldAlert, CheckCircle2, AlertTriangle, Smartphone, Mail,
  Send, Sliders, Clock, Plus, Trash2, ToggleLeft, ToggleRight, Radio, Volume2
} from 'lucide-react';
import Card from '../components/Card.jsx';

export default function SmartAlerts() {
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
  const [emailAlerts, setEmailAlerts] = useState(savedAlerts.emailAlerts ?? true);
  const [smsAlerts, setSmsAlerts] = useState(savedAlerts.smsAlerts ?? false);
  const [morningBriefing, setMorningBriefing] = useState(savedAlerts.morningBriefing ?? true);
  const [sensitiveGroupMode, setSensitiveGroupMode] = useState(savedAlerts.sensitiveGroupMode ?? true);
  const [testSent, setTestSent] = useState(false);
  const [configSaved, setConfigSaved] = useState(false);

  const handleSaveAlerts = () => {
    const config = {
      aqiThreshold,
      pm25Threshold,
      browserPush,
      emailAlerts,
      smsAlerts,
      morningBriefing,
      sensitiveGroupMode,
    };
    localStorage.setItem('airwise_alerts_config', JSON.stringify(config));
    setConfigSaved(true);
    setTimeout(() => setConfigSaved(false), 2500);
  };

  const [activeAlerts, setActiveAlerts] = useState([
    {
      id: 1,
      type: 'warning',
      title: 'High PM2.5 Inversion Spike',
      locality: 'Chembur Industrial Zone & Eastern Bypass',
      level: '182 AQI (Unhealthy)',
      time: '24 mins ago',
      channel: 'Push + Email',
      active: true,
    },
    {
      id: 2,
      type: 'advisory',
      title: 'Ground-Level Ozone (O₃) Afternoon Build-up',
      locality: 'Central Metro Corridor',
      level: '115 AQI (Sensitive Groups)',
      time: '2 hours ago',
      channel: 'Push Notification',
      active: true,
    },
    {
      id: 3,
      type: 'resolved',
      title: 'Dust Clearance — Air Quality Restored',
      locality: 'Bandra Coastal Sector',
      level: '58 AQI (Moderate)',
      time: '5 hours ago',
      channel: 'Logged',
      active: false,
    },
  ]);

  const sendTestNotification = () => {
    setTestSent(true);
    setTimeout(() => setTestSent(false), 3000);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '1200px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '14px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
            <h1 style={{ fontSize: '24px', fontWeight: 800, color: '#F8FAFC', letterSpacing: '-0.5px' }}>
              Smart Pollution Alerts & Triggers
            </h1>
            <span style={{ fontSize: '11px', fontWeight: 700, padding: '3px 8px', borderRadius: '6px', background: 'rgba(239, 68, 68, 0.15)', color: '#EF4444', border: '1px solid rgba(239, 68, 68, 0.3)' }}>
              LIVE MONITORING
            </span>
          </div>
          <p style={{ color: '#94A3B8', fontSize: '14px', margin: 0 }}>
            Automated environmental threat detection, threshold triggers, and real-time health notifications.
          </p>
        </div>

        <button
          onClick={sendTestNotification}
          style={{
            display: 'flex', alignItems: 'center', gap: '8px',
            background: testSent ? 'rgba(16, 185, 129, 0.2)' : '#162440',
            color: testSent ? '#10B981' : '#F8FAFC',
            border: `1px solid ${testSent ? '#10B981' : '#1E293B'}`,
            borderRadius: '10px', padding: '10px 16px', fontSize: '13px', fontWeight: 600,
            cursor: 'pointer', transition: 'all 0.2s ease',
          }}
        >
          <Volume2 size={16} color={testSent ? '#10B981' : '#3B82F6'} />
          {testSent ? 'Test Alert Dispatched!' : 'Simulate Test Alert'}
        </button>
      </div>

      {/* Active Advisories Banner */}
      <div
        style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px',
          background: 'linear-gradient(135deg, rgba(239, 68, 68, 0.12), rgba(249, 115, 22, 0.08))',
          border: '1px solid rgba(239, 68, 68, 0.3)',
          borderRadius: '14px', padding: '16px 20px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{ width: '42px', height: '42px', borderRadius: '10px', background: 'rgba(239, 68, 68, 0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <ShieldAlert size={22} color="#EF4444" />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '15px', fontWeight: 700, color: '#F8FAFC' }}>
                Active Regional Air Advisory in Effect
              </span>
              <span style={{ fontSize: '10px', fontWeight: 800, padding: '2px 6px', borderRadius: '4px', background: '#EF4444', color: '#FFF' }}>
                HIGH RISK
              </span>
            </div>
            <p style={{ fontSize: '13px', color: '#CBD5E1', margin: '2px 0 0 0' }}>
              Winter stagnation inversion is trapping fine particulates below 300 meters. Sensitive individuals should activate indoor purifiers and avoid evening jogs.
            </p>
          </div>
        </div>

        <div style={{ fontSize: '12px', color: '#94A3B8', fontWeight: 600 }}>
          Issued: Today 06:30 AM · Verified Station Array
        </div>
      </div>

      {/* Main Grid: Alert Settings vs Active Triggers */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '20px' }} className="alerts-layout-grid">
        {/* Left: Custom Threshold Configuration */}
        <Card title="Threshold Automation Rules">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
            {/* AQI Slider */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span style={{ fontSize: '13px', fontWeight: 600, color: '#F8FAFC' }}>
                  AQI Spike Threshold
                </span>
                <span style={{ fontSize: '14px', fontWeight: 800, color: '#38BDF8', background: '#162440', padding: '3px 10px', borderRadius: '6px' }}>
                  {aqiThreshold} AQI
                </span>
              </div>
              <input
                type="range"
                min="50"
                max="250"
                step="5"
                value={aqiThreshold}
                onChange={(e) => setAqiThreshold(Number(e.target.value))}
                style={{ width: '100%', accentColor: '#3B82F6', cursor: 'pointer' }}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#64748B', marginTop: '4px' }}>
                <span>50 (Good)</span>
                <span>100 (Moderate)</span>
                <span>150 (Sensitive)</span>
                <span>200+ (Hazardous)</span>
              </div>
            </div>

            {/* PM2.5 Slider */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span style={{ fontSize: '13px', fontWeight: 600, color: '#F8FAFC' }}>
                  PM2.5 Maximum Concentration Alert
                </span>
                <span style={{ fontSize: '14px', fontWeight: 800, color: '#F59E0B', background: '#162440', padding: '3px 10px', borderRadius: '6px' }}>
                  {pm25Threshold} µg/m³
                </span>
              </div>
              <input
                type="range"
                min="15"
                max="120"
                step="5"
                value={pm25Threshold}
                onChange={(e) => setPm25Threshold(Number(e.target.value))}
                style={{ width: '100%', accentColor: '#F59E0B', cursor: 'pointer' }}
              />
              <span style={{ fontSize: '11px', color: '#64748B', display: 'block', marginTop: '4px' }}>
                WHO standard 24h limit is 15 µg/m³. Alert triggers when exceeded.
              </span>
            </div>

            <div style={{ height: '1px', background: '#1E293B', margin: '4px 0' }} />

            {/* Notification Toggles */}
            <div style={{ fontSize: '11px', fontWeight: 700, color: '#94A3B8', textTransform: 'uppercase' }}>
              Notification Dispatch Channels
            </div>

            {[
              {
                title: 'Browser Push Notifications',
                desc: 'Instant desktop & mobile web push when threshold breaches occur.',
                icon: Smartphone,
                state: browserPush,
                toggle: () => setBrowserPush(!browserPush),
              },
              {
                title: 'Emergency Email Alerts',
                desc: 'Detailed breakdown sent to your registered user profile email.',
                icon: Mail,
                state: emailAlerts,
                toggle: () => setEmailAlerts(!emailAlerts),
              },
              {
                title: 'Daily 07:00 AM Morning Briefing',
                desc: 'Comprehensive morning forecast & recommended outdoor windows.',
                icon: Clock,
                state: morningBriefing,
                toggle: () => setMorningBriefing(!morningBriefing),
              },
              {
                title: 'Vulnerable Groups Safety Mode',
                desc: 'Lowers notification thresholds automatically for children & asthma conditions.',
                icon: ShieldAlert,
                state: sensitiveGroupMode,
                toggle: () => setSensitiveGroupMode(!sensitiveGroupMode),
              },
            ].map((item, idx) => {
              const Icon = item.icon;
              return (
                <div
                  key={idx}
                  onClick={item.toggle}
                  style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    padding: '12px 14px', borderRadius: '10px', background: '#162440',
                    border: '1px solid #1E293B', cursor: 'pointer',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ width: '34px', height: '34px', borderRadius: '8px', background: item.state ? 'rgba(59,130,246,0.15)' : 'rgba(255,255,255,0.04)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Icon size={16} color={item.state ? '#3B82F6' : '#64748B'} />
                    </div>
                    <div>
                      <div style={{ fontSize: '13px', fontWeight: 600, color: '#F8FAFC' }}>
                        {item.title}
                      </div>
                      <div style={{ fontSize: '11px', color: '#94A3B8' }}>{item.desc}</div>
                    </div>
                  </div>

                  <div>
                    {item.state ? (
                      <ToggleRight size={24} color="#3B82F6" />
                    ) : (
                      <ToggleLeft size={24} color="#64748B" />
                    )}
                  </div>
                </div>
              );
            })}

            <button
              onClick={handleSaveAlerts}
              style={{
                marginTop: '10px',
                padding: '10px 16px',
                borderRadius: '8px',
                border: 'none',
                background: configSaved ? 'rgba(16, 185, 129, 0.2)' : 'linear-gradient(135deg, #3B82F6, #22D3EE)',
                color: configSaved ? '#10B981' : '#FFFFFF',
                fontSize: '13px',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                transition: 'all 0.2s ease',
              }}
            >
              <CheckCircle2 size={15} />
              <span>{configSaved ? 'Alert Threshold Rules Saved!' : 'Save Alert Threshold Rules'}</span>
            </button>
          </div>
        </Card>

        {/* Right: Active Alert Stream */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <Card title="Live Alert History & Dispatches">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {activeAlerts.map(alert => (
                <div
                  key={alert.id}
                  style={{
                    padding: '14px',
                    borderRadius: '12px',
                    background: '#162440',
                    border: `1px solid ${alert.active ? 'rgba(239, 68, 68, 0.3)' : '#1E293B'}`,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '6px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span
                        style={{
                          width: '8px', height: '8px', borderRadius: '50%',
                          background: alert.active ? '#EF4444' : '#10B981',
                          boxShadow: alert.active ? '0 0 8px #EF4444' : 'none',
                        }}
                      />
                      <span style={{ fontSize: '13px', fontWeight: 700, color: '#F8FAFC' }}>
                        {alert.title}
                      </span>
                    </div>

                    <span style={{ fontSize: '10px', color: '#64748B' }}>
                      {alert.time}
                    </span>
                  </div>

                  <div style={{ fontSize: '12px', color: '#CBD5E1', marginBottom: '6px' }}>
                    {alert.locality}
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11px' }}>
                    <span style={{ fontWeight: 700, color: alert.active ? '#F87171' : '#34D399' }}>
                      {alert.level}
                    </span>
                    <span style={{ color: '#64748B' }}>{alert.channel}</span>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* Quick Info Box */}
          <Card>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
              <CheckCircle2 size={18} color="#10B981" style={{ flexShrink: 0, marginTop: '2px' }} />
              <div>
                <span style={{ fontSize: '13px', fontWeight: 700, color: '#F8FAFC' }}>
                  24/7 Sensor Watchdog Active
                </span>
                <p style={{ fontSize: '12px', color: '#94A3B8', margin: '4px 0 0 0', lineHeight: 1.5 }}>
                  The backend daemon polls connected OpenAQ regional sensors every 15 minutes. Breaches trigger instant multi-channel push dispatching.
                </p>
              </div>
            </div>
          </Card>
        </div>
      </div>

      <style>{`
        @media (max-width: 960px) {
          .alerts-layout-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
}
