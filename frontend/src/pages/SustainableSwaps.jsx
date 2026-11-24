import React, { useState } from 'react';
import {
  Bike, Zap, ShoppingBag, TreePine, CheckCircle2, Circle, Sparkles,
  TrendingDown, ArrowRight, ShieldCheck, HeartPulse
} from 'lucide-react';
import Card from '../components/Card.jsx';

const SWAP_CATEGORIES = [
  {
    category: 'Clean Commuting',
    icon: Bike,
    color: '#3B82F6',
    items: [
      { id: 's1', from: 'Single-occupant petrol car (< 3 km)', to: 'Walking or electric bicycle', co2Saved: 2.1, pm25Saved: 32, note: 'Saves 2.1 kg CO₂ per trip & eliminates tailpipe emissions' },
      { id: 's2', from: 'Rush-hour arterial highway driving', to: 'Dedicated metro / electric rail commute', co2Saved: 3.8, pm25Saved: 48, note: 'Reduces commute exposure by 40% & eliminates idling emissions' },
      { id: 's3', from: 'Daily individual online deliveries', to: 'Consolidated weekly batch delivery', co2Saved: 1.4, pm25Saved: 18, note: 'Cuts local neighborhood courier delivery van loops' },
    ],
  },
  {
    category: 'Home Clean Energy',
    icon: Zap,
    color: '#F59E0B',
    items: [
      { id: 's4', from: 'Open-flame LPG gas burner without hood', to: 'Induction cooktop with HEPA exhaust', co2Saved: 1.8, pm25Saved: 42, note: 'Eliminates household indoor NO₂ and CO combustion products' },
      { id: 's5', from: 'Standard halogen bulbs & standby power', to: 'Smart energy strips & LED bulbs', co2Saved: 0.9, pm25Saved: 8, note: 'Reduces grid electricity demand from thermal coal plants' },
      { id: 's6', from: 'Winter wood or biomass burning', to: 'Electric radiant heat or reverse AC', co2Saved: 4.5, pm25Saved: 95, note: 'Eliminates highest regional contributor of toxic winter smog' },
    ],
  },
  {
    category: 'Low-Emission Living',
    icon: TreePine,
    color: '#10B981',
    items: [
      { id: 's7', from: 'Synthetic aerosol room fresheners', to: 'NASA bio-plants (Snake & Spider Plants)', co2Saved: 0.4, pm25Saved: 15, note: 'Zero synthetic VOC off-gassing and natural air filtration' },
      { id: 's8', from: 'Petroleum-based chemical floor cleaners', to: 'Citrus & enzyme bio-cleaners', co2Saved: 0.6, pm25Saved: 22, note: 'Prevents toxic indoor vapor accumulation for pets & toddlers' },
      { id: 's9', from: 'Petrol engine leaf blowers & lawn mowers', to: 'Electric battery tools or hand rakes', co2Saved: 2.4, pm25Saved: 65, note: 'Cuts high-density two-stroke unburned hydrocarbon fumes' },
    ],
  },
];

export default function SustainableSwaps() {
  const [adopted, setAdopted] = useState(new Set(['s1', 's4', 's7']));

  const toggleAdopt = (id) => {
    setAdopted(prev => {
      const s = new Set(prev);
      s.has(id) ? s.delete(id) : s.add(id);
      return s;
    });
  };

  // Calculate cumulative environmental impact
  let totalCo2 = 0;
  let totalPm25 = 0;
  SWAP_CATEGORIES.forEach(cat => {
    cat.items.forEach(item => {
      if (adopted.has(item.id)) {
        totalCo2 += item.co2Saved * 4; // monthly estimate (4x)
        totalPm25 += item.pm25Saved * 4;
      }
    });
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '22px', maxWidth: '1200px', margin: '0 auto' }}>
      {/* Header */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
          <h1 style={{ fontSize: '24px', fontWeight: 900, color: '#F8FAFC', letterSpacing: '-0.5px', margin: 0 }}>
            Sustainable Swaps & Emission Mitigation
          </h1>
          <span style={{ fontSize: '11px', fontWeight: 700, padding: '3px 8px', borderRadius: '6px', background: 'rgba(16, 185, 129, 0.15)', color: '#10B981', border: '1px solid rgba(16, 185, 129, 0.3)' }}>
            IMPACT CALCULATOR
          </span>
        </div>
        <p style={{ color: '#94A3B8', fontSize: '14px', margin: 0 }}>
          High-leverage micro-habits that directly reduce urban atmospheric pollutants and fine particulate emissions.
        </p>
      </div>

      {/* Impact Counter Bar */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' }}>
        <Card style={{ background: '#111B30' }}>
          <span style={{ fontSize: '11px', fontWeight: 700, color: '#94A3B8', textTransform: 'uppercase' }}>
            Swaps Adopted
          </span>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', margin: '6px 0 2px 0' }}>
            <span style={{ fontSize: '36px', fontWeight: 900, color: '#F8FAFC', lineHeight: 1 }}>
              {adopted.size} / 9
            </span>
            <span style={{ fontSize: '13px', color: '#10B981', fontWeight: 700 }}>
              ({Math.round((adopted.size / 9) * 100)}%)
            </span>
          </div>
          <span style={{ fontSize: '11px', color: '#64748B' }}>Keep toggling to increase your reduction score</span>
        </Card>

        <Card style={{ background: '#111B30' }}>
          <span style={{ fontSize: '11px', fontWeight: 700, color: '#94A3B8', textTransform: 'uppercase' }}>
            Monthly CO₂ Mitigated
          </span>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', margin: '6px 0 2px 0' }}>
            <span style={{ fontSize: '36px', fontWeight: 900, color: '#10B981', lineHeight: 1 }}>
              {totalCo2.toFixed(1)}
            </span>
            <span style={{ fontSize: '14px', color: '#CBD5E1', fontWeight: 700 }}>KG / MO</span>
          </div>
          <span style={{ fontSize: '11px', color: '#10B981', fontWeight: 600 }}>
            Equivalent to {(totalCo2 / 12).toFixed(1)} tree absorption months
          </span>
        </Card>

        <Card style={{ background: '#111B30' }}>
          <span style={{ fontSize: '11px', fontWeight: 700, color: '#94A3B8', textTransform: 'uppercase' }}>
            Particulate PM2.5 Prevented
          </span>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', margin: '6px 0 2px 0' }}>
            <span style={{ fontSize: '36px', fontWeight: 900, color: '#38BDF8', lineHeight: 1 }}>
              {totalPm25}
            </span>
            <span style={{ fontSize: '14px', color: '#CBD5E1', fontWeight: 700 }}>µg / MO</span>
          </div>
          <span style={{ fontSize: '11px', color: '#38BDF8', fontWeight: 600 }}>
            Direct ambient air quality contribution
          </span>
        </Card>
      </div>

      {/* Categories & Swaps List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        {SWAP_CATEGORIES.map(cat => {
          const Icon = cat.icon;
          return (
            <Card key={cat.category} title={cat.category}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {cat.items.map(item => {
                  const isAdopted = adopted.has(item.id);
                  return (
                    <div
                      key={item.id}
                      onClick={() => toggleAdopt(item.id)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '16px',
                        borderRadius: '12px',
                        background: isAdopted ? 'rgba(16, 185, 129, 0.08)' : '#162440',
                        border: `1px solid ${isAdopted ? 'rgba(16, 185, 129, 0.35)' : '#1E293B'}`,
                        cursor: 'pointer',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                        {isAdopted ? (
                          <CheckCircle2 size={22} color="#10B981" style={{ flexShrink: 0 }} />
                        ) : (
                          <Circle size={22} color="#64748B" style={{ flexShrink: 0 }} />
                        )}

                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                            <span style={{ fontSize: '14px', color: '#94A3B8', textDecoration: isAdopted ? 'line-through' : 'none' }}>
                              {item.from}
                            </span>
                            <ArrowRight size={14} color="#3B82F6" />
                            <span style={{ fontSize: '14px', fontWeight: 700, color: '#F8FAFC' }}>
                              {item.to}
                            </span>
                          </div>
                          <div style={{ fontSize: '12px', color: '#64748B', marginTop: '4px' }}>
                            {item.note}
                          </div>
                        </div>
                      </div>

                      <div style={{ textAlign: 'right', flexShrink: 0, paddingLeft: '14px' }}>
                        <span
                          style={{
                            fontSize: '11px',
                            fontWeight: 700,
                            padding: '3px 8px',
                            borderRadius: '6px',
                            background: isAdopted ? 'rgba(16, 185, 129, 0.2)' : 'rgba(59, 130, 246, 0.15)',
                            color: isAdopted ? '#10B981' : '#38BDF8',
                          }}
                        >
                          {isAdopted ? 'Adopted ✓' : 'Adopt Swap'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
