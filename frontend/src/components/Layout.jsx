import React, { useState, useEffect } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, MapPin, Layers, Navigation, Sun, Bot, Bell, Award,
  Wind, Leaf, BarChart2, User, Menu, X, Search, RefreshCw, Shield,
  ChevronDown, ExternalLink, Sparkles, Activity, LogIn, LogOut
} from 'lucide-react';
import { healthApi } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useCity } from '../context/CityContext.jsx';
import AuthModal from './AuthModal.jsx';

const navSections = [
  {
    title: 'CORE INTELLIGENCE',
    items: [
      { to: '/',              label: 'Dashboard',             icon: LayoutDashboard, badge: 'LIVE' },
      { to: '/explorer',     label: 'Air Quality Explorer',   icon: MapPin },
      { to: '/heatmap',      label: 'Pollution Heatmap',      icon: Layers,          badge: 'RADAR' },
      { to: '/routes',       label: 'Cleaner Routes',         icon: Navigation },
    ],
  },
  {
    title: 'HEALTH & ACTION',
    items: [
      { to: '/clean-day',    label: 'My Clean Air Day',       icon: Sun },
      { to: '/assistant',    label: 'AI Air Assistant',       icon: Bot,             badge: 'AI' },
      { to: '/alerts',       label: 'Smart Pollution Alerts', icon: Bell,            badge: '2' },
      { to: '/habits',       label: 'Green Habit Challenge',  icon: Award },
    ],
  },
  {
    title: 'GUIDES & REPORTS',
    items: [
      { to: '/indoor-guide', label: 'Indoor Air Guide',       icon: Wind },
      { to: '/sustainable',  label: 'Sustainable Swaps',      icon: Leaf },
      { to: '/weekly-report',label: 'Weekly Reports',         icon: BarChart2 },
      { to: '/profile',      label: 'Profile & Settings',     icon: User },
    ],
  },
];

export default function Layout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { city: currentCity, setCity } = useCity();
  const { user, isAuthenticated, logout, openAuth } = useAuth();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [systemHealth, setSystemHealth] = useState(null);
  const location = useLocation();
  const navigate = useNavigate();

  // Close mobile sidebar on route change
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  // Check backend health quietly
  useEffect(() => {
    healthApi.check()
      .then(res => setSystemHealth(res))
      .catch(() => setSystemHealth({ ok: false }));
  }, []);

  const handleCityChange = (e) => {
    setCity(e.target.value);
  };

  const handleGlobalRefresh = () => {
    setIsRefreshing(true);
    window.dispatchEvent(new CustomEvent('airwise_refresh'));
    setTimeout(() => setIsRefreshing(false), 900);
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#080D1B', color: '#F8FAFC' }}>
      {/* ── DESKTOP FIXED SIDEBAR ── */}
      <aside
        className="hidden-mobile"
        style={{
          width: '260px',
          minHeight: '100vh',
          background: '#0D1527',
          borderRight: '1px solid #1E293B',
          display: 'flex',
          flexDirection: 'column',
          position: 'fixed',
          top: 0,
          left: 0,
          bottom: 0,
          zIndex: 50,
          userSelect: 'none',
        }}
      >
        {/* Brand Header */}
        <div style={{ padding: '22px 20px 18px', borderBottom: '1px solid #1E293B' }}>
          <NavLink to="/" style={{ display: 'flex', alignItems: 'center', gap: '12px', textDecoration: 'none' }}>
            <div
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '12px',
                background: 'linear-gradient(135deg, #3B82F6, #22D3EE)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 0 20px rgba(59, 130, 246, 0.4)',
                flexShrink: 0,
              }}
            >
              <Activity size={22} color="#FFFFFF" />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ fontWeight: 900, fontSize: '19px', color: '#FFFFFF', letterSpacing: '-0.5px' }}>
                  AIRWISE
                </span>
                <span style={{ fontSize: '9px', fontWeight: 800, padding: '1px 5px', borderRadius: '4px', background: 'rgba(34, 211, 238, 0.15)', color: '#22D3EE', border: '1px solid rgba(34, 211, 238, 0.3)' }}>
                  PRO
                </span>
              </div>
              <div style={{ fontSize: '10px', color: '#64748B', letterSpacing: '0.8px', fontWeight: 600, textTransform: 'uppercase' }}>
                Air Intelligence SaaS
              </div>
            </div>
          </NavLink>
        </div>

        {/* Navigation Categories */}
        <nav style={{ flex: 1, padding: '16px 12px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '18px' }}>
          {navSections.map(section => (
            <div key={section.title}>
              <div style={{ fontSize: '10px', fontWeight: 700, letterSpacing: '1.2px', color: '#475569', textTransform: 'uppercase', padding: '0 12px 6px' }}>
                {section.title}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                {section.items.map(({ to, label, icon: Icon, badge }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={to === '/'}
                    className={({ isActive }) => `air-nav-link ${isActive ? 'active' : ''}`}
                    style={({ isActive }) => ({
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '9px 12px',
                      borderRadius: '10px',
                      fontSize: '13px',
                      fontWeight: isActive ? 600 : 500,
                      color: isActive ? '#FFFFFF' : '#94A3B8',
                      background: isActive
                        ? 'linear-gradient(135deg, rgba(59, 130, 246, 0.9), rgba(37, 99, 235, 0.95))'
                        : 'transparent',
                      textDecoration: 'none',
                      transition: 'all 0.18s ease',
                      boxShadow: isActive ? '0 4px 14px rgba(59, 130, 246, 0.35)' : 'none',
                    })}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <Icon size={17} style={{ flexShrink: 0 }} />
                      <span>{label}</span>
                    </div>

                    {badge && (
                      <span
                        style={{
                          fontSize: '9px',
                          fontWeight: 800,
                          padding: '1px 6px',
                          borderRadius: '10px',
                          background: badge === 'LIVE' ? 'rgba(16, 185, 129, 0.2)' : badge === 'AI' ? 'rgba(34, 211, 238, 0.2)' : badge === '2' ? 'rgba(239, 68, 68, 0.2)' : 'rgba(255, 255, 255, 0.1)',
                          color: badge === 'LIVE' ? '#34D399' : badge === 'AI' ? '#22D3EE' : badge === '2' ? '#F87171' : '#CBD5E1',
                          border: `1px solid ${badge === 'LIVE' ? 'rgba(16,185,129,0.3)' : badge === 'AI' ? 'rgba(34,211,238,0.3)' : 'rgba(255,255,255,0.08)'}`,
                        }}
                      >
                        {badge}
                      </span>
                    )}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>

        {/* Sidebar Footer: System Status */}
        <div style={{ padding: '14px 16px', borderTop: '1px solid #1E293B', background: '#09101F' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span
                style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  background: systemHealth?.ok ? '#10B981' : '#F59E0B',
                  boxShadow: `0 0 8px ${systemHealth?.ok ? '#10B981' : '#F59E0B'}`,
                }}
              />
              <span style={{ fontSize: '11px', fontWeight: 600, color: '#CBD5E1' }}>
                {systemHealth?.ok ? 'Sensors Connected' : 'Local Dev Engine'}
              </span>
            </div>
            <span style={{ fontSize: '10px', color: '#64748B' }}>v2.4</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '10px', color: '#64748B' }}>
            <span>OpenAQ · Weather · Gemini</span>
            <span style={{ color: '#38BDF8' }}>Secure</span>
          </div>
        </div>
      </aside>

      {/* ── MOBILE OVERLAY DRAWER ── */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(0, 0, 0, 0.75)', backdropFilter: 'blur(4px)', zIndex: 60 }}
        />
      )}
      <aside
        className="show-mobile"
        style={{
          width: '280px',
          minHeight: '100vh',
          background: '#0D1527',
          borderRight: '1px solid #1E293B',
          display: 'flex',
          flexDirection: 'column',
          position: 'fixed',
          top: 0,
          left: 0,
          bottom: 0,
          zIndex: 70,
          transform: mobileOpen ? 'translateX(0)' : 'translateX(-100%)',
          transition: 'transform 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        <div style={{ padding: '20px', borderBottom: '1px solid #1E293B', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: 'linear-gradient(135deg, #3B82F6, #22D3EE)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Activity size={20} color="#FFF" />
            </div>
            <div>
              <span style={{ fontWeight: 800, fontSize: '18px', color: '#FFFFFF' }}>AIRWISE</span>
              <div style={{ fontSize: '9px', color: '#64748B' }}>AIR QUALITY SAAS</div>
            </div>
          </div>
          <button
            onClick={() => setMobileOpen(false)}
            style={{ background: 'none', border: 'none', color: '#94A3B8', cursor: 'pointer', padding: '4px' }}
          >
            <X size={20} />
          </button>
        </div>

        <nav style={{ flex: 1, padding: '16px 12px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {navSections.map(section => (
            <div key={section.title}>
              <div style={{ fontSize: '10px', fontWeight: 700, letterSpacing: '1.2px', color: '#475569', textTransform: 'uppercase', padding: '0 12px 6px' }}>
                {section.title}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                {section.items.map(({ to, label, icon: Icon, badge }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={to === '/'}
                    onClick={() => setMobileOpen(false)}
                    style={({ isActive }) => ({
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '10px 14px',
                      borderRadius: '10px',
                      fontSize: '14px',
                      fontWeight: isActive ? 600 : 500,
                      color: isActive ? '#FFFFFF' : '#94A3B8',
                      background: isActive ? '#3B82F6' : 'transparent',
                      textDecoration: 'none',
                    })}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <Icon size={18} />
                      <span>{label}</span>
                    </div>
                    {badge && (
                      <span style={{ fontSize: '10px', padding: '1px 6px', borderRadius: '10px', background: 'rgba(255,255,255,0.15)', color: '#FFF' }}>
                        {badge}
                      </span>
                    )}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>
      </aside>

      {/* ── MAIN CONTENT WRAPPER ── */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }} className="main-content-layout">
        {/* ── TOP NAVIGATION BAR ── */}
        <header
          style={{
            height: '68px',
            background: 'rgba(13, 21, 39, 0.85)',
            backdropFilter: 'blur(12px)',
            borderBottom: '1px solid #1E293B',
            padding: '0 24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            position: 'sticky',
            top: 0,
            zIndex: 40,
          }}
        >
          {/* Left: Mobile hamburger + Global Search */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <button
              onClick={() => setMobileOpen(true)}
              className="show-mobile-btn"
              style={{ background: 'none', border: 'none', color: '#94A3B8', cursor: 'pointer', display: 'none', padding: '4px' }}
            >
              <Menu size={22} />
            </button>

            {/* Quick search input */}
            <div
              onClick={() => navigate('/explorer')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                background: '#111B30',
                border: '1px solid #1E293B',
                borderRadius: '10px',
                padding: '8px 14px',
                width: '260px',
                cursor: 'pointer',
                color: '#64748B',
                fontSize: '13px',
              }}
              className="search-input-pill"
            >
              <Search size={15} color="#64748B" />
              <span>Search stations, cities...</span>
              <span style={{ marginLeft: 'auto', fontSize: '10px', background: '#162440', padding: '2px 5px', borderRadius: '4px', border: '1px solid #1E293B' }}>
                ⌘K
              </span>
            </div>
          </div>

          {/* Right: Location Switcher + Live Badge + Notifications + User Avatar */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            {/* Live Data Badge */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                background: 'rgba(16, 185, 129, 0.1)',
                border: '1px solid rgba(16, 185, 129, 0.25)',
                padding: '4px 10px',
                borderRadius: '20px',
                fontSize: '11px',
                fontWeight: 700,
                color: '#10B981',
              }}
              className="hidden-mobile"
            >
              <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#10B981', boxShadow: '0 0 6px #10B981' }} />
              <span>LIVE TELEMETRY</span>
            </div>

            {/* City Selector */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                background: '#111B30',
                border: '1px solid #1E293B',
                borderRadius: '10px',
                padding: '6px 12px',
              }}
            >
              <MapPin size={14} color="#3B82F6" />
              <select
                value={currentCity}
                onChange={handleCityChange}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#F8FAFC',
                  fontSize: '13px',
                  fontWeight: 600,
                  outline: 'none',
                  cursor: 'pointer',
                }}
              >
                <option value="Mumbai" style={{ background: '#111B30' }}>Mumbai, IN</option>
                <option value="Delhi" style={{ background: '#111B30' }}>Delhi, IN</option>
                <option value="London" style={{ background: '#111B30' }}>London, UK</option>
                <option value="New York" style={{ background: '#111B30' }}>New York, US</option>
                <option value="Tokyo" style={{ background: '#111B30' }}>Tokyo, JP</option>
                <option value="Bengaluru" style={{ background: '#111B30' }}>Bengaluru, IN</option>
                <option value="Kolkata" style={{ background: '#111B30' }}>Kolkata, IN</option>
              </select>
            </div>

            {/* Global Refresh Button */}
            <button
              onClick={handleGlobalRefresh}
              title="Refresh telemetry data"
              style={{
                background: '#111B30',
                border: '1px solid #1E293B',
                borderRadius: '10px',
                width: '36px',
                height: '36px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#94A3B8',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              <RefreshCw size={15} style={{ animation: isRefreshing ? 'spin 0.8s linear infinite' : 'none' }} />
            </button>

            {/* Notifications Bell */}
            <NavLink
              to="/alerts"
              title="View active alerts"
              style={{
                background: '#111B30',
                border: '1px solid #1E293B',
                borderRadius: '10px',
                width: '36px',
                height: '36px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#94A3B8',
                position: 'relative',
                textDecoration: 'none',
              }}
            >
              <Bell size={16} />
              <span
                style={{
                  position: 'absolute',
                  top: '6px',
                  right: '6px',
                  width: '7px',
                  height: '7px',
                  borderRadius: '50%',
                  background: '#EF4444',
                  boxShadow: '0 0 6px #EF4444',
                }}
              />
            </NavLink>

            {/* User Profile / Auth Button */}
            {isAuthenticated ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <NavLink
                  to="/profile"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    textDecoration: 'none',
                    background: '#111B30',
                    border: '1px solid #1E293B',
                    borderRadius: '10px',
                    padding: '4px 10px 4px 6px',
                  }}
                  title="View user profile"
                >
                  <div
                    style={{
                      width: '28px',
                      height: '28px',
                      borderRadius: '8px',
                      background: 'linear-gradient(135deg, #3B82F6, #22D3EE)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '12px',
                      fontWeight: 700,
                      color: '#FFFFFF',
                    }}
                  >
                    {user?.name ? user.name.slice(0, 2).toUpperCase() : 'AW'}
                  </div>
                  <span style={{ fontSize: '12px', fontWeight: 600, color: '#CBD5E1' }} className="hidden-mobile">
                    {user?.name ? user.name.split(' ')[0] : 'Profile'}
                  </span>
                </NavLink>

                <button
                  onClick={logout}
                  title="Sign out"
                  style={{
                    background: '#111B30',
                    border: '1px solid #1E293B',
                    borderRadius: '10px',
                    width: '36px',
                    height: '36px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#94A3B8',
                    cursor: 'pointer',
                  }}
                  aria-label="Sign out"
                >
                  <LogOut size={15} />
                </button>
              </div>
            ) : (
              <button
                onClick={() => openAuth('login')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  background: 'linear-gradient(135deg, #3B82F6, #22D3EE)',
                  border: 'none',
                  borderRadius: '10px',
                  padding: '7px 14px',
                  color: '#FFFFFF',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  boxShadow: '0 2px 10px rgba(59, 130, 246, 0.3)',
                }}
              >
                <LogIn size={14} />
                <span>Sign In</span>
              </button>
            )}
          </div>
        </header>

        {/* ── MAIN DASHBOARD VIEWPORT ── */}
        <main style={{ flex: 1, padding: '24px', maxWidth: '1600px', width: '100%', boxSizing: 'border-box', margin: '0 auto' }}>
          <Outlet />
        </main>
      </div>

      {/* Authentication Modal */}
      <AuthModal />

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        .air-nav-link:hover:not(.active) {
          background: #162440 !important;
          color: #F8FAFC !important;
        }

        @media (min-width: 900px) {
          .hidden-mobile { display: flex !important; }
          .show-mobile { display: none !important; }
          .show-mobile-btn { display: none !important; }
          .main-content-layout { margin-left: 260px !important; }
        }

        @media (max-width: 899px) {
          .hidden-mobile { display: none !important; }
          .show-mobile { display: flex !important; }
          .show-mobile-btn { display: flex !important; }
          .main-content-layout { margin-left: 0 !important; }
          .search-input-pill { width: 180px !important; }
        }
      `}</style>
    </div>
  );
}
