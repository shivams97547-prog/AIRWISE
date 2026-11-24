import React, { useState } from 'react';
import {
  Wind, Thermometer, Droplets, Shield, AlertTriangle, CheckCircle2, TreePine,
  Calculator, Sparkles, Home, Flame, Zap, ArrowRight
} from 'lucide-react';
import Card from '../components/Card.jsx';

const ROOM_PROTOCOLS = [
  {
    id: 'living',
    name: 'Living Room',
    icon: Home,
    color: '#3B82F6',
    threat: 'Moderate (Upholstery VOCs & street ingress)',
    tips: [
      'Open windows between 05:30 – 07:30 AM when road traffic exhaust is lowest.',
      'Place a True HEPA purifier in the central seating zone away from walls (min 30cm clearance).',
      'Vacuum sofas and wool rugs with a sealed HEPA-vacuum twice weekly to trap micro-dust.',
      'Avoid paraffin wax candles and synthetic aerosol air fresheners which release benzene.',
    ],
  },
  {
    id: 'bedroom',
    name: 'Master Bedroom',
    icon: Wind,
    color: '#10B981',
    threat: 'Low-to-Moderate (Dust mites & CO₂ accumulation)',
    tips: [
      'Keep bedroom doors slightly ajar to prevent night-time CO₂ spikes above 1,000 ppm.',
      'Wash bed linen in 60°C water weekly to eliminate microscopic dust mite allergens.',
      'Place bedroom air purifier on silent sleep mode (night CADR > 120 m³/h).',
      'Keep humidity between 40–50% to prevent fungal and mould spore proliferation.',
    ],
  },
  {
    id: 'kitchen',
    name: 'Kitchen & Dining',
    icon: Flame,
    color: '#EF4444',
    threat: 'High (Cooking oil pyrolysis, PM2.5 & NO₂ fumes)',
    tips: [
      'Always switch on the kitchen exhaust hood 2 minutes BEFORE frying or boiling food.',
      'High-heat oil frying can spike localized PM2.5 past 400 µg/m³; seal kitchen doors.',
      'Consider switching from gas flame cooking to induction cooktops to eliminate NO₂ and CO.',
      'Regularly degrease kitchen chimney mesh filters to maintain airflow velocity.',
    ],
  },
  {
    id: 'office',
    name: 'Home Office',
    icon: Zap,
    color: '#22D3EE',
    threat: 'Low (Printer ozone & VOC off-gassing)',
    tips: [
      'Maintain continuous fresh air circulation to preserve cognitive focus and prevent fatigue.',
      'Keep laser printers at least 2 meters away from your primary desk workspace.',
      'Add indoor plants like Snake Plant or Spider Plant for continuous daytime oxygenation.',
      'Position desk away from street-facing window sills on heavy traffic roads.',
    ],
  },
];

const NASA_PLANTS = [
  { name: 'Snake Plant (Sansevieria)', filter: 'Benzene, Formaldehyde, NO₂', rate: '94% VOC Removal', light: 'Low to Bright', petSafe: false, color: '#10B981' },
  { name: 'Spider Plant (Chlorophytum)', filter: 'Carbon Monoxide, Xylene', rate: '88% VOC Removal', light: 'Indirect Sunlight', petSafe: true, color: '#3B82F6' },
  { name: 'Peace Lily (Spathiphyllum)', filter: 'Trichloroethylene, Mould Spores', rate: '92% VOC Removal', light: 'Low Light / Shade', petSafe: false, color: '#22D3EE' },
  { name: 'Areca Palm (Dypsis lutescens)', filter: 'Toluene, Acetone, Heavy Dust', rate: '90% VOC Removal', light: 'Bright Filtered', petSafe: true, color: '#F59E0B' },
];

export default function IndoorAirGuide() {
  const [activeRoom, setActiveRoom] = useState(ROOM_PROTOCOLS[0]);
  const [roomArea, setRoomArea] = useState(250); // sq ft

  // CADR sizing calculation: Rule of thumb CADR (cfm) = Room Area (sq ft) * 2 / 3
  const cadrCfm = Math.round(roomArea * (2 / 3));
  const cadrM3h = Math.round(cadrCfm * 1.7);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '22px', maxWidth: '1200px', margin: '0 auto' }}>
      {/* Header */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
          <h1 style={{ fontSize: '24px', fontWeight: 900, color: '#F8FAFC', letterSpacing: '-0.5px', margin: 0 }}>
            Indoor Air Quality & Purification Guide
          </h1>
          <span style={{ fontSize: '11px', fontWeight: 700, padding: '3px 8px', borderRadius: '6px', background: 'rgba(34, 211, 238, 0.15)', color: '#22D3EE', border: '1px solid rgba(34, 211, 238, 0.3)' }}>
            EVIDENCE BASED
          </span>
        </div>
        <p style={{ color: '#94A3B8', fontSize: '14px', margin: 0 }}>
          Indoor air is frequently 2x–5x more polluted than outdoor air. Explore proven ventilation protocols and purifier sizing.
        </p>
      </div>

      {/* Advisory Banner */}
      <div style={{ padding: '14px 18px', borderRadius: '12px', background: 'rgba(245, 158, 11, 0.08)', border: '1px solid rgba(245, 158, 11, 0.25)', display: 'flex', alignItems: 'center', gap: '12px' }}>
        <AlertTriangle size={18} color="#F59E0B" style={{ flexShrink: 0 }} />
        <span style={{ fontSize: '13px', color: '#CBD5E1', lineHeight: 1.5 }}>
          <strong style={{ color: '#F59E0B' }}>Indoor AQI Notice:</strong> While AIRWISE measures outdoor telemetry via OpenAQ, indoor air is heavily governed by kitchen cooking, aerosol fragrances, and building ventilation.
        </span>
      </div>

      {/* Interactive Room-by-Room Guide */}
      <Card title="Room-Specific Ventilation & Purification Protocols">
        {/* Room Tab Selector */}
        <div style={{ display: 'flex', gap: '10px', marginBottom: '18px', overflowX: 'auto', paddingBottom: '4px' }}>
          {ROOM_PROTOCOLS.map(room => {
            const Icon = room.icon;
            const isSelected = activeRoom.id === room.id;
            return (
              <button
                key={room.id}
                onClick={() => setActiveRoom(room)}
                style={{
                  display: 'flex', alignItems: 'center', gap: '8px',
                  background: isSelected ? '#1E293B' : '#162440',
                  border: `1px solid ${isSelected ? '#3B82F6' : '#1E293B'}`,
                  borderRadius: '10px', padding: '10px 16px',
                  color: isSelected ? '#F8FAFC' : '#94A3B8',
                  fontSize: '13px', fontWeight: 700, cursor: 'pointer',
                  transition: 'all 0.15s ease',
                  whiteSpace: 'nowrap',
                }}
              >
                <Icon size={16} color={isSelected ? '#38BDF8' : '#64748B'} />
                <span>{room.name}</span>
              </button>
            );
          })}
        </div>

        {/* Selected Room Details */}
        <div style={{ background: '#162440', border: '1px solid #1E293B', borderRadius: '14px', padding: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '8px' }}>
            <h3 style={{ fontSize: '17px', fontWeight: 800, color: '#F8FAFC', margin: 0 }}>
              {activeRoom.name} Protocols
            </h3>
            <span style={{ fontSize: '11px', fontWeight: 700, padding: '3px 10px', borderRadius: '12px', background: 'rgba(239,68,68,0.12)', color: '#F87171', border: '1px solid rgba(239,68,68,0.3)' }}>
              Pollution Threat: {activeRoom.threat}
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '12px' }}>
            {activeRoom.tips.map((tip, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', background: '#0D1527', padding: '12px 14px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.04)' }}>
                <CheckCircle2 size={16} color="#10B981" style={{ flexShrink: 0, marginTop: '2px' }} />
                <span style={{ fontSize: '13px', color: '#CBD5E1', lineHeight: 1.5 }}>{tip}</span>
              </div>
            ))}
          </div>
        </div>
      </Card>

      {/* Sizing Calculator & NASA Plants Row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.3fr', gap: '20px' }} className="indoor-bottom-grid">
        {/* CADR Air Purifier Sizing Calculator */}
        <Card title="HEPA Purifier Sizing Calculator">
          <p style={{ fontSize: '13px', color: '#94A3B8', margin: '0 0 16px 0' }}>
            Calculate the exact Clean Air Delivery Rate (CADR) required for 5 air changes per hour (ACH).
          </p>

          <div style={{ marginBottom: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', fontWeight: 600, color: '#F8FAFC', marginBottom: '6px' }}>
              <span>Room Floor Area</span>
              <span style={{ color: '#38BDF8', fontWeight: 800 }}>{roomArea} sq. ft.</span>
            </div>
            <input
              type="range"
              min="100"
              max="800"
              step="25"
              value={roomArea}
              onChange={e => setRoomArea(Number(e.target.value))}
              style={{ width: '100%', accentColor: '#3B82F6', cursor: 'pointer' }}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: '#64748B', marginTop: '4px' }}>
              <span>100 sq ft (Studio/Cabin)</span>
              <span>400 sq ft (Large Master)</span>
              <span>800 sq ft (Open Hall)</span>
            </div>
          </div>

          <div style={{ background: '#162440', padding: '16px', borderRadius: '12px', border: '1px solid #1E293B', display: 'flex', justifyContent: 'space-around', textAlign: 'center' }}>
            <div>
              <span style={{ fontSize: '11px', color: '#94A3B8', fontWeight: 600 }}>REQUIRED CADR</span>
              <div style={{ fontSize: '28px', fontWeight: 900, color: '#38BDF8', margin: '4px 0' }}>
                {cadrCfm} <span style={{ fontSize: '12px', color: '#CBD5E1' }}>CFM</span>
              </div>
              <span style={{ fontSize: '10px', color: '#64748B' }}>Smoke & PM2.5 rating</span>
            </div>

            <div style={{ width: '1px', background: '#1E293B' }} />

            <div>
              <span style={{ fontSize: '11px', color: '#94A3B8', fontWeight: 600 }}>METRIC RATING</span>
              <div style={{ fontSize: '28px', fontWeight: 900, color: '#10B981', margin: '4px 0' }}>
                {cadrM3h} <span style={{ fontSize: '12px', color: '#CBD5E1' }}>m³/h</span>
              </div>
              <span style={{ fontSize: '10px', color: '#64748B' }}>5 ACH Full Turnover</span>
            </div>
          </div>

          <span style={{ fontSize: '11px', color: '#64748B', display: 'block', marginTop: '10px' }}>
            * Always look for certified True HEPA H13 (99.97% capture at 0.3 µm) with activated carbon.
          </span>
        </Card>

        {/* NASA Clean Air Study Plants */}
        <Card title="NASA-Approved Air Purifying Flora">
          <p style={{ fontSize: '13px', color: '#94A3B8', margin: '0 0 14px 0' }}>
            Natural biological bio-filtration for indoor VOCs (Volatile Organic Compounds):
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            {NASA_PLANTS.map((plant, idx) => (
              <div key={idx} style={{ background: '#162440', border: '1px solid #1E293B', padding: '12px', borderRadius: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                  <TreePine size={16} color={plant.color} />
                  <span style={{ fontSize: '13px', fontWeight: 700, color: '#F8FAFC' }}>{plant.name.split('(')[0]}</span>
                </div>
                <div style={{ fontSize: '11px', color: '#38BDF8', fontWeight: 600 }}>
                  Targets: {plant.filter}
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '8px', fontSize: '10px' }}>
                  <span style={{ color: '#10B981', fontWeight: 700 }}>{plant.rate}</span>
                  <span style={{ color: plant.petSafe ? '#38BDF8' : '#EF4444' }}>
                    {plant.petSafe ? '🐾 Pet-Safe' : '⚠️ Pet Alert'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <style>{`
        @media (max-width: 960px) {
          .indoor-bottom-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
}
