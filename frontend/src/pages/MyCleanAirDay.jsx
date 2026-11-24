import React, { useState } from 'react';
import {
  CheckSquare, Square, Sun, Moon, Bike, Coffee, AlertTriangle, Wind,
  HeartPulse
} from 'lucide-react';
import Card from '../components/Card.jsx';

const DAILY_TASKS = [
  { id: 1, time: '06:00 AM', label: 'Morning walk / Jog (Lowest outdoor particulate window)', icon: Sun, color: '#10B981', category: 'Outdoor' },
  { id: 2, time: '08:00 AM', label: 'Set indoor HEPA purifier to auto-sensing mode', icon: Wind, color: '#3B82F6', category: 'Indoor' },
  { id: 3, time: '12:30 PM', label: 'Eat lunch indoors — avoid roadside dining in heavy traffic corridors', icon: Coffee, color: '#F59E0B', category: 'Health' },
  { id: 4, time: '05:00 PM', label: 'Evening commute: Wear N95 respirator if riding two-wheeler or cycling', icon: Bike, color: '#8B5CF6', category: 'Commute' },
  { id: 5, time: '06:30 PM', label: 'Seal all exterior windows during peak evening thermal inversion', icon: Moon, color: '#EF4444', category: 'Home' },
  { id: 6, time: '08:30 PM', label: 'Herbal ginger-turmeric tea (natural airway anti-inflammatory)', icon: HeartPulse, color: '#22D3EE', category: 'Wellness' },
];

export default function MyCleanAirDay() {
  const [done, setDone] = useState(new Set([1, 2]));

  const toggleTask = (id) => {
    setDone(prev => {
      const s = new Set(prev);
      s.has(id) ? s.delete(id) : s.add(id);
      return s;
    });
  };

  const pct = Math.round((done.size / DAILY_TASKS.length) * 100);
  const cleanScore = 70 + Math.round((done.size / DAILY_TASKS.length) * 25);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '22px', maxWidth: '1100px', margin: '0 auto' }}>
      {/* Header */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
          <h1 style={{ fontSize: '24px', fontWeight: 900, color: '#F8FAFC', letterSpacing: '-0.5px', margin: 0 }}>
            My Clean Air Day Planner
          </h1>
          <span style={{ fontSize: '11px', fontWeight: 700, padding: '3px 8px', borderRadius: '6px', background: 'rgba(16, 185, 129, 0.15)', color: '#10B981', border: '1px solid rgba(16, 185, 129, 0.3)' }}>
            CHRONO-SCHEDULE
          </span>
          <span style={{ fontSize: '10px', fontWeight: 700, padding: '2px 8px', borderRadius: '4px', background: '#1E293B', color: '#94A3B8' }}>
            DEMO DATA
          </span>
        </div>
        <p style={{ color: '#94A3B8', fontSize: '14px', margin: 0 }}>
          Synchronize your daily routines with real atmospheric dispersion windows to minimize lung inhalation.
        </p>
      </div>

      {/* Progress & Clean Air Score Header */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' }}>
        <Card style={{ background: '#111B30' }}>
          <span style={{ fontSize: '11px', fontWeight: 700, color: '#94A3B8', textTransform: 'uppercase' }}>
            Clean Air Protection Score
          </span>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', margin: '8px 0 4px 0' }}>
            <span style={{ fontSize: '38px', fontWeight: 900, color: '#10B981', lineHeight: 1 }}>
              {cleanScore}
            </span>
            <span style={{ fontSize: '14px', color: '#64748B', fontWeight: 700 }}>/ 100</span>
          </div>
          <span style={{ fontSize: '12px', color: '#38BDF8', fontWeight: 600 }}>
            High pulmonary defense protocol active
          </span>
        </Card>

        <Card style={{ background: '#111B30' }}>
          <span style={{ fontSize: '11px', fontWeight: 700, color: '#94A3B8', textTransform: 'uppercase' }}>
            Daily Protection Routine
          </span>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', margin: '8px 0 4px 0' }}>
            <span style={{ fontSize: '38px', fontWeight: 900, color: '#F8FAFC', lineHeight: 1 }}>
              {done.size} / {DAILY_TASKS.length}
            </span>
            <span style={{ fontSize: '14px', color: '#10B981', fontWeight: 700 }}>({pct}%)</span>
          </div>
          {/* Progress bar */}
          <div style={{ width: '100%', height: '6px', background: '#162440', borderRadius: '3px', overflow: 'hidden', marginTop: '6px' }}>
            <div style={{ width: `${pct}%`, height: '100%', background: 'linear-gradient(to right, #3B82F6, #10B981)', borderRadius: '3px', transition: 'width 0.3s ease' }} />
          </div>
        </Card>

        <Card style={{ background: '#111B30' }}>
          <span style={{ fontSize: '11px', fontWeight: 700, color: '#94A3B8', textTransform: 'uppercase' }}>
            Inhalation Reduction
          </span>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', margin: '8px 0 4px 0' }}>
            <span style={{ fontSize: '38px', fontWeight: 900, color: '#22D3EE', lineHeight: 1 }}>
              ~42%
            </span>
            <span style={{ fontSize: '13px', color: '#64748B', fontWeight: 600 }}>PM2.5 Cut</span>
          </div>
          <span style={{ fontSize: '12px', color: '#94A3B8' }}>
            Compared to unshielded daily routine
          </span>
        </Card>
      </div>

      {/* Main Schedule List */}
      <Card title="Today's Timed Air Quality Protocol">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {DAILY_TASKS.map(task => {
            const Icon = task.icon;
            const isCompleted = done.has(task.id);
            return (
            <button
                key={task.id}
                type="button"
                onClick={() => toggleTask(task.id)}
                aria-pressed={isCompleted}
                aria-label={`${task.label} — ${isCompleted ? 'Completed' : 'Mark as done'}`}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '14px 16px',
                  borderRadius: '12px',
                  background: isCompleted ? 'rgba(16, 185, 129, 0.08)' : '#162440',
                  border: `1px solid ${isCompleted ? 'rgba(16, 185, 129, 0.3)' : '#1E293B'}`,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                  width: '100%',
                  textAlign: 'left',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  {isCompleted ? (
                    <CheckSquare size={20} color="#10B981" />
                  ) : (
                    <Square size={20} color="#64748B" />
                  )}

                  <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: `${task.color}22`, border: `1px solid ${task.color}44`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Icon size={18} color={task.color} />
                  </div>

                  <div>
                    <div style={{ fontSize: '14px', fontWeight: 700, color: isCompleted ? '#94A3B8' : '#F8FAFC', textDecoration: isCompleted ? 'line-through' : 'none' }}>
                      {task.label}
                    </div>
                    <div style={{ fontSize: '12px', color: '#64748B', display: 'flex', alignItems: 'center', gap: '8px', marginTop: '2px' }}>
                      <span style={{ color: '#38BDF8', fontWeight: 600 }}>{task.time}</span>
                      <span>·</span>
                      <span>{task.category}</span>
                    </div>
                  </div>
                </div>

                <span style={{ fontSize: '11px', fontWeight: 700, color: isCompleted ? '#10B981' : '#64748B', background: isCompleted ? 'rgba(16, 185, 129, 0.15)' : '#0F172A', padding: '3px 8px', borderRadius: '6px' }}>
                  {isCompleted ? 'Done ✓' : 'Mark Done'}
                </span>
              </button>
            );
          })}
        </div>
      </Card>

      {/* Hourly Outdoor Windows Guide */}
      <Card title="Optimal Outdoor Exposure Windows">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
          {[
            { window: 'Morning Window (05:30 – 08:30 AM)', status: 'Safe Outdoor Zone', desc: 'Solar heating begins air mixing; traffic is light.', color: '#10B981' },
            { window: 'Afternoon Window (12:00 – 04:00 PM)', status: 'Moderate Ozone Caution', desc: 'UV promotes secondary ozone formation. Stay shaded.', color: '#F59E0B' },
            { window: 'Evening Window (06:00 – 09:30 PM)', status: 'Severe Particulate Peak', desc: 'Ground inversion traps tailpipe fumes. Stay indoors.', color: '#EF4444' },
          ].map((w, idx) => (
            <div key={idx} style={{ padding: '16px', borderRadius: '12px', background: `${w.color}10`, border: `1px solid ${w.color}33` }}>
              <div style={{ fontSize: '12px', fontWeight: 800, color: w.color, marginBottom: '4px' }}>
                {w.status}
              </div>
              <div style={{ fontSize: '13px', fontWeight: 700, color: '#F8FAFC', marginBottom: '4px' }}>
                {w.window}
              </div>
              <div style={{ fontSize: '12px', color: '#94A3B8', lineHeight: 1.4 }}>
                {w.desc}
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
