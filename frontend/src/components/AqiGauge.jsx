import React, { useId } from 'react';

export function getAqiCategory(aqi) {
  if (aqi == null || aqi === undefined) {
    return {
      label: 'Unknown',
      color: '#64748B',
      gradient: ['#64748B', '#475569'],
      bg: 'rgba(100, 116, 139, 0.15)',
      border: 'rgba(100, 116, 139, 0.3)',
      desc: 'No real-time AQI measurement reported yet.',
    };
  }
  if (aqi <= 50) {
    return {
      label: 'Good',
      color: '#10B981',
      gradient: ['#10B981', '#34D399'],
      bg: 'rgba(16, 185, 129, 0.15)',
      border: 'rgba(16, 185, 129, 0.35)',
      desc: 'Air quality is satisfactory and poses little or no risk.',
    };
  }
  if (aqi <= 100) {
    return {
      label: 'Moderate',
      color: '#F59E0B',
      gradient: ['#F59E0B', '#FBBF24'],
      bg: 'rgba(245, 158, 11, 0.15)',
      border: 'rgba(245, 158, 11, 0.35)',
      desc: 'Air quality is acceptable for most people.',
    };
  }
  if (aqi <= 150) {
    return {
      label: 'Unhealthy for Sensitive',
      color: '#F97316',
      gradient: ['#F97316', '#FB923C'],
      bg: 'rgba(249, 115, 22, 0.15)',
      border: 'rgba(249, 115, 22, 0.35)',
      desc: 'Sensitive individuals may experience minor symptoms.',
    };
  }
  if (aqi <= 200) {
    return {
      label: 'Unhealthy',
      color: '#EF4444',
      gradient: ['#EF4444', '#F87171'],
      bg: 'rgba(239, 68, 68, 0.15)',
      border: 'rgba(239, 68, 68, 0.35)',
      desc: 'Everyone may begin to experience health effects.',
    };
  }
  if (aqi <= 300) {
    return {
      label: 'Very Unhealthy',
      color: '#8B5CF6',
      gradient: ['#8B5CF6', '#A78BFA'],
      bg: 'rgba(139, 92, 246, 0.15)',
      border: 'rgba(139, 92, 246, 0.35)',
      desc: 'Health alert: increased likelihood of adverse effects for all.',
    };
  }
  return {
    label: 'Hazardous',
    color: '#E11D48',
    gradient: ['#E11D48', '#FDA4AF'],
    bg: 'rgba(225, 29, 72, 0.15)',
    border: 'rgba(225, 29, 72, 0.35)',
    desc: 'Emergency conditions: the entire population is affected.',
  };
}

export default function AqiGauge({ aqi = 0, size = 180, strokeWidth = 14, standard = 'AQI' }) {
  const cat = getAqiCategory(aqi);
  // Full statutory scale is 0 to 500 (US-EPA & Indian CPCB)
  const normalizedAqi = Math.max(0, Math.min(500, aqi || 0));
  
  // 260 degrees arc
  const radius = (size - strokeWidth * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const arcLength = circumference * 0.72; // ~260 degrees
  const progress = (normalizedAqi / 500) * arcLength;
  const strokeDashoffset = arcLength - progress;

  const rawId = useId();
  const safeId = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const gradientId = `aqi-grad-${safeId}`;
  const filterId = `glow-${safeId}`;

  return (
    <div style={{ position: 'relative', width: size, height: size, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <svg width={size} height={size} style={{ transform: 'rotate(140deg)' }}>
        <defs>
          <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#22D3EE" />
            <stop offset="50%" stopColor="#3B82F6" />
            <stop offset="100%" stopColor={cat.color} />
          </linearGradient>
          <filter id={filterId} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        {/* Background track */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="#162440"
          strokeWidth={strokeWidth}
          fill="none"
          strokeDasharray={`${arcLength} ${circumference}`}
          strokeLinecap="round"
        />

        {/* Progress bar */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={`url(#${gradientId})`}
          strokeWidth={strokeWidth}
          fill="none"
          strokeDasharray={`${arcLength} ${circumference}`}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          filter={`url(#${filterId})`}
          style={{ transition: 'stroke-dashoffset 1s cubic-bezier(0.4, 0, 0.2, 1)' }}
        />
      </svg>

      {/* Center text content */}
      <div
        style={{
          position: 'absolute',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          marginTop: '6px',
        }}
      >
        <span style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '1px', color: '#94A3B8', textTransform: 'uppercase' }}>
          {standard}
        </span>
        <span
          style={{
            fontSize: size > 160 ? '42px' : '32px',
            fontWeight: 900,
            lineHeight: 1.1,
            color: '#F8FAFC',
            letterSpacing: '-1px',
            textShadow: '0 0 20px rgba(59, 130, 246, 0.3)',
          }}
        >
          {aqi ?? '—'}
        </span>
        <span
          style={{
            fontSize: '11px',
            fontWeight: 700,
            padding: '2px 8px',
            borderRadius: '9999px',
            background: cat.bg,
            color: cat.color,
            border: `1px solid ${cat.border}`,
            marginTop: '4px',
            maxWidth: '120px',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {cat.label}
        </span>
      </div>
    </div>
  );
}
