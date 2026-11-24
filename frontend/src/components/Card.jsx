import React from 'react';

export default function Card({
  children,
  title,
  subtitle,
  action,
  className = '',
  style = {},
  glow = false,
  noPadding = false,
}) {
  return (
    <div
      className={`air-card ${glow ? 'air-card-glow' : ''} ${className}`}
      style={{
        background: '#111B30',
        border: '1px solid #1E293B',
        borderRadius: '16px',
        padding: noPadding ? '0' : '20px',
        position: 'relative',
        overflow: 'hidden',
        ...style,
      }}
    >
      {(title || action) && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: noPadding ? '0' : '16px' }}>
          <div>
            {title && (
              <h2 style={{ fontSize: '12px', fontWeight: 700, letterSpacing: '1.2px', color: '#94A3B8', textTransform: 'uppercase', margin: 0 }}>
                {title}
              </h2>
            )}
            {subtitle && (
              <p style={{ fontSize: '13px', color: '#64748B', margin: '2px 0 0 0' }}>{subtitle}</p>
            )}
          </div>
          {action && <div>{action}</div>}
        </div>
      )}
      {children}
    </div>
  );
}
