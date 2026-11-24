import React, { useState } from 'react';
import {
  Award, Flame, Trophy, CheckCircle2, Circle, Sparkles, Bike, Wind, TreePine,
  Zap, Share2, ArrowUpRight, TrendingUp, ShieldCheck, HeartPulse
} from 'lucide-react';
import Card from '../components/Card.jsx';

const INITIAL_CHALLENGES = [
  {
    id: 'c1',
    title: 'Zero-Emission Commute',
    desc: 'Walk, cycle or take electrified public transit for your commute instead of a personal vehicle.',
    points: 250,
    progress: 3,
    target: 4,
    unit: 'days',
    icon: Bike,
    color: '#3B82F6',
    completed: false,
  },
  {
    id: 'c2',
    title: 'HEPA Purifier Smart Automation',
    desc: 'Keep air purifier on smart sensor mode and seal windows during evening particulate peaks (18:00 - 21:00).',
    points: 150,
    progress: 7,
    target: 7,
    unit: 'days',
    icon: Wind,
    color: '#10B981',
    completed: true,
  },
  {
    id: 'c3',
    title: 'Natural VOC Absorbers',
    desc: 'Place or maintain at least 3 NASA-approved air-filtering plants (Snake Plant, Spider Plant, Peace Lily).',
    points: 180,
    progress: 2,
    target: 3,
    unit: 'plants',
    icon: TreePine,
    color: '#22D3EE',
    completed: false,
  },
  {
    id: 'c4',
    title: 'No-Idle Engine Habit',
    desc: 'Switch off vehicle ignition at red lights lasting over 30 seconds to cut localized toxic fumes.',
    points: 120,
    progress: 5,
    target: 5,
    unit: 'trips',
    icon: Zap,
    color: '#F59E0B',
    completed: true,
  },
];

const BADGES = [
  { id: 'b1', name: 'Oxygen Pioneer', desc: 'Maintained 7-day clean air streak', tier: 'Gold', icon: Trophy, color: '#F59E0B', unlocked: true },
  { id: 'b2', name: 'Bikeway Master', desc: 'Over 50 km cycled in clean corridors', tier: 'Silver', icon: Bike, color: '#3B82F6', unlocked: true },
  { id: 'b3', name: 'Filter Guardian', desc: 'Zero indoor exposure breach for 1 month', tier: 'Silver', icon: ShieldCheck, color: '#10B981', unlocked: true },
  { id: 'b4', name: 'Eco Ambassador', desc: 'Inspired 5 community cleaner route swaps', tier: 'Bronze', icon: TreePine, color: '#8B5CF6', unlocked: false },
];

export default function GreenHabitChallenge() {
  const [challenges, setChallenges] = useState(INITIAL_CHALLENGES);
  const [streakDays, setStreakDays] = useState(7);
  const [totalPoints, setTotalPoints] = useState(1480);

  const toggleChallenge = (id) => {
    setChallenges(prev => prev.map(c => {
      if (c.id === id) {
        const nextComp = !c.completed;
        const nextProgress = nextComp ? c.target : Math.max(0, c.target - 1);
        if (nextComp) setTotalPoints(p => p + c.points);
        else setTotalPoints(p => p - c.points);
        return { ...c, completed: nextComp, progress: nextProgress };
      }
      return c;
    }));
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '1200px', margin: '0 auto' }}>
      {/* Header banner */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '14px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
            <h1 style={{ fontSize: '24px', fontWeight: 800, color: '#F8FAFC', letterSpacing: '-0.5px' }}>
              Green Habit Challenge & Rewards
            </h1>
            <span style={{ fontSize: '11px', fontWeight: 700, padding: '3px 8px', borderRadius: '6px', background: 'rgba(59, 130, 246, 0.15)', color: '#38BDF8', border: '1px solid rgba(59, 130, 246, 0.3)' }}>
              SEASON 4
            </span>
          </div>
          <p style={{ color: '#94A3B8', fontSize: '14px', margin: 0 }}>
            Gamified micro-habits that cut your toxic inhalation while lowering citywide emissions.
          </p>
        </div>

        {/* Current Tier Badge */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', background: '#111B30', border: '1px solid #1E293B', padding: '8px 16px', borderRadius: '12px' }}>
          <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: 'linear-gradient(135deg, #F59E0B, #D97706)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Trophy size={20} color="#FFF" />
          </div>
          <div>
            <div style={{ fontSize: '11px', color: '#94A3B8', fontWeight: 600 }}>RANKING TIER</div>
            <div style={{ fontSize: '14px', fontWeight: 800, color: '#F59E0B' }}>
              Clean Air Champion · Tier 3
            </div>
          </div>
        </div>
      </div>

      {/* Top Stats Overview Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
        <Card style={{ background: '#111B30' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '12px', fontWeight: 700, color: '#94A3B8', textTransform: 'uppercase' }}>
              AirWise Points
            </span>
            <Sparkles size={16} color="#38BDF8" />
          </div>
          <div style={{ fontSize: '32px', fontWeight: 900, color: '#F8FAFC', margin: '8px 0 2px 0' }}>
            {totalPoints.toLocaleString()} <span style={{ fontSize: '14px', color: '#38BDF8', fontWeight: 700 }}>PTS</span>
          </div>
          <span style={{ fontSize: '11px', color: '#10B981', fontWeight: 600 }}>
            +280 points earned this week
          </span>
        </Card>

        <Card style={{ background: '#111B30' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '12px', fontWeight: 700, color: '#94A3B8', textTransform: 'uppercase' }}>
              Active Streak
            </span>
            <Flame size={16} color="#F59E0B" />
          </div>
          <div style={{ fontSize: '32px', fontWeight: 900, color: '#F59E0B', margin: '8px 0 2px 0' }}>
            {streakDays} <span style={{ fontSize: '14px', color: '#94A3B8', fontWeight: 700 }}>DAYS</span>
          </div>
          <span style={{ fontSize: '11px', color: '#F59E0B', fontWeight: 600 }}>
            Personal best streak record 🔥
          </span>
        </Card>

        <Card style={{ background: '#111B30' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '12px', fontWeight: 700, color: '#94A3B8', textTransform: 'uppercase' }}>
              CO₂ Avoidance
            </span>
            <TreePine size={16} color="#10B981" />
          </div>
          <div style={{ fontSize: '32px', fontWeight: 900, color: '#10B981', margin: '8px 0 2px 0' }}>
            38.4 <span style={{ fontSize: '14px', color: '#CBD5E1', fontWeight: 700 }}>KG</span>
          </div>
          <span style={{ fontSize: '11px', color: '#94A3B8' }}>
            Equivalent to 1.8 mature trees
          </span>
        </Card>

        <Card style={{ background: '#111B30' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '12px', fontWeight: 700, color: '#94A3B8', textTransform: 'uppercase' }}>
              PM2.5 Inhalation Saved
            </span>
            <HeartPulse size={16} color="#22D3EE" />
          </div>
          <div style={{ fontSize: '32px', fontWeight: 900, color: '#22D3EE', margin: '8px 0 2px 0' }}>
            540 <span style={{ fontSize: '14px', color: '#CBD5E1', fontWeight: 700 }}>µg</span>
          </div>
          <span style={{ fontSize: '11px', color: '#10B981', fontWeight: 600 }}>
            Significant pulmonary protection
          </span>
        </Card>
      </div>

      {/* Main Grid: Active Quests vs Badges */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: '20px' }} className="habits-layout-grid">
        {/* Active Weekly Quests */}
        <Card title="Active Weekly Clean Air Quests">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {challenges.map(c => {
              const Icon = c.icon;
              const pct = Math.round((c.progress / c.target) * 100);
              return (
                <div
                  key={c.id}
                  style={{
                    padding: '16px',
                    borderRadius: '12px',
                    background: c.completed ? 'rgba(16, 185, 129, 0.08)' : '#162440',
                    border: `1px solid ${c.completed ? 'rgba(16, 185, 129, 0.3)' : '#1E293B'}`,
                    transition: 'all 0.2s ease',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', marginBottom: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: `${c.color}22`, border: `1px solid ${c.color}44`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Icon size={20} color={c.color} />
                      </div>
                      <div>
                        <div style={{ fontSize: '14px', fontWeight: 700, color: '#F8FAFC' }}>
                          {c.title}
                        </div>
                        <div style={{ fontSize: '12px', color: '#94A3B8', marginTop: '2px' }}>
                          {c.desc}
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={() => toggleChallenge(c.id)}
                      style={{
                        background: c.completed ? '#10B981' : '#1E293B',
                        color: '#FFF',
                        border: 'none',
                        borderRadius: '8px',
                        padding: '6px 12px',
                        fontSize: '12px',
                        fontWeight: 700,
                        cursor: 'pointer',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {c.completed ? 'Completed ✓' : `+${c.points} PTS`}
                    </button>
                  </div>

                  {/* Progress bar */}
                  <div style={{ marginTop: '12px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#64748B', marginBottom: '4px' }}>
                      <span>Progress: {c.progress} / {c.target} {c.unit}</span>
                      <span style={{ color: c.completed ? '#10B981' : '#38BDF8', fontWeight: 700 }}>{pct}%</span>
                    </div>
                    <div style={{ width: '100%', height: '6px', background: '#0B1222', borderRadius: '3px', overflow: 'hidden' }}>
                      <div style={{ width: `${pct}%`, height: '100%', background: c.completed ? '#10B981' : c.color, borderRadius: '3px', transition: 'width 0.3s ease' }} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Milestone Badges & Trophy Cabinet */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <Card title="Milestone Badges Unlocked">
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              {BADGES.map(b => {
                const Icon = b.icon;
                return (
                  <div
                    key={b.id}
                    style={{
                      padding: '14px',
                      borderRadius: '12px',
                      background: b.unlocked ? '#162440' : 'rgba(22, 36, 64, 0.4)',
                      border: `1px solid ${b.unlocked ? '#1E293B' : 'rgba(255,255,255,0.04)'}`,
                      opacity: b.unlocked ? 1 : 0.5,
                      textAlign: 'center',
                    }}
                  >
                    <div style={{ width: '42px', height: '42px', borderRadius: '12px', background: `${b.color}22`, border: `1px solid ${b.color}44`, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 10px auto' }}>
                      <Icon size={22} color={b.unlocked ? b.color : '#64748B'} />
                    </div>
                    <div style={{ fontSize: '13px', fontWeight: 700, color: b.unlocked ? '#F8FAFC' : '#94A3B8' }}>
                      {b.name}
                    </div>
                    <div style={{ fontSize: '10px', color: '#64748B', marginTop: '4px' }}>
                      {b.desc}
                    </div>
                    <span style={{ display: 'inline-block', fontSize: '9px', fontWeight: 800, padding: '2px 6px', borderRadius: '4px', background: b.unlocked ? 'rgba(59,130,246,0.15)' : 'rgba(255,255,255,0.05)', color: b.unlocked ? '#38BDF8' : '#64748B', marginTop: '8px' }}>
                      {b.unlocked ? b.tier : 'Locked'}
                    </span>
                  </div>
                );
              })}
            </div>
          </Card>

          {/* Social / Clean Air Pledge Box */}
          <Card>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
              <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: 'rgba(34, 211, 238, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Share2 size={18} color="#22D3EE" />
              </div>
              <div>
                <div style={{ fontSize: '14px', fontWeight: 700, color: '#F8FAFC' }}>
                  Inspire Clean Air in Your City
                </div>
                <div style={{ fontSize: '11px', color: '#94A3B8' }}>
                  Share your 7-day clean air streak with colleagues & friends.
                </div>
              </div>
            </div>

            <button
              style={{
                width: '100%',
                background: 'linear-gradient(135deg, #3B82F6, #22D3EE)',
                color: '#FFF',
                border: 'none',
                borderRadius: '8px',
                padding: '9px 14px',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                marginTop: '10px',
              }}
            >
              Share Clean Commute Badge <ArrowUpRight size={14} />
            </button>
          </Card>
        </div>
      </div>

      <style>{`
        @media (max-width: 960px) {
          .habits-layout-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
}
