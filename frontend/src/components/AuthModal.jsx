import React, { useState, useEffect, useRef } from 'react';
import { X, Lock, Mail, User, MapPin, AlertCircle, Loader, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function AuthModal() {
  const { authModalOpen, authMode, closeAuth, login, register, openAuth } = useAuth();
  const [mode, setMode] = useState(authMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [defaultCity, setDefaultCity] = useState('Mumbai');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const modalRef = useRef(null);

  useEffect(() => {
    setMode(authMode);
    setError(null);
    setSuccess(null);
  }, [authMode, authModalOpen]);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && authModalOpen) {
        closeAuth();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [authModalOpen, closeAuth]);

  if (!authModalOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);

    try {
      if (mode === 'login') {
        await login(email, password);
        setSuccess('Logged in successfully!');
      } else {
        if (!name.trim()) {
          throw new Error('Please enter your full name');
        }
        if (password.length < 6) {
          throw new Error('Password must be at least 6 characters');
        }
        await register(name, email, password, defaultCity);
        setSuccess('Account created and logged in!');
      }
    } catch (err) {
      if (err.message?.includes('Database service') || err.message?.includes('offline')) {
        setError('MongoDB Atlas is unconfigured or offline. Configure MONGODB_URI in backend/.env to enable account persistence.');
      } else {
        setError(err.message || 'Authentication request failed');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 100,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(4, 8, 18, 0.75)',
        backdropFilter: 'blur(6px)',
        padding: '16px',
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) closeAuth();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div
        ref={modalRef}
        style={{
          width: '100%',
          maxWidth: '440px',
          background: '#0D1527',
          border: '1px solid #1E293B',
          borderRadius: '16px',
          padding: '28px',
          boxShadow: '0 20px 40px rgba(0, 0, 0, 0.6)',
          position: 'relative',
        }}
      >
        {/* Close button */}
        <button
          onClick={closeAuth}
          style={{
            position: 'absolute',
            top: '18px',
            right: '18px',
            background: 'transparent',
            border: 'none',
            color: '#94A3B8',
            cursor: 'pointer',
            padding: '4px',
            borderRadius: '6px',
          }}
          aria-label="Close dialog"
        >
          <X size={20} />
        </button>

        {/* Title */}
        <div style={{ marginBottom: '20px' }}>
          <h2 id="auth-modal-title" style={{ fontSize: '20px', fontWeight: 800, color: '#F8FAFC', margin: '0 0 6px 0' }}>
            {mode === 'login' ? 'Sign In to AIRWISE' : 'Create an Account'}
          </h2>
          <p style={{ fontSize: '13px', color: '#94A3B8', margin: 0 }}>
            {mode === 'login'
              ? 'Access your saved preferences, custom alerts, and clean commute routes.'
              : 'Join to track personal air exposure and sync health settings.'}
          </p>
        </div>

        {/* Mode Switcher Tabs */}
        <div style={{ display: 'flex', background: '#080D1B', borderRadius: '10px', padding: '4px', marginBottom: '20px', border: '1px solid #1E293B' }}>
          <button
            type="button"
            onClick={() => { setMode('login'); setError(null); }}
            style={{
              flex: 1,
              padding: '8px 12px',
              borderRadius: '8px',
              border: 'none',
              background: mode === 'login' ? '#1E293B' : 'transparent',
              color: mode === 'login' ? '#F8FAFC' : '#94A3B8',
              fontWeight: 700,
              fontSize: '13px',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => { setMode('register'); setError(null); }}
            style={{
              flex: 1,
              padding: '8px 12px',
              borderRadius: '8px',
              border: 'none',
              background: mode === 'register' ? '#1E293B' : 'transparent',
              color: mode === 'register' ? '#F8FAFC' : '#94A3B8',
              fontWeight: 700,
              fontSize: '13px',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            Register
          </button>
        </div>

        {/* Error message */}
        {error && (
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', background: 'rgba(239, 68, 68, 0.15)', border: '1px solid rgba(239, 68, 68, 0.35)', padding: '10px 12px', borderRadius: '8px', color: '#F87171', fontSize: '12px', marginBottom: '16px' }} role="alert">
            <AlertCircle size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
            <span>{error}</span>
          </div>
        )}

        {/* Success message */}
        {success && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(16, 185, 129, 0.15)', border: '1px solid rgba(16, 185, 129, 0.35)', padding: '10px 12px', borderRadius: '8px', color: '#34D399', fontSize: '12px', marginBottom: '16px' }}>
            <CheckCircle2 size={16} style={{ flexShrink: 0 }} />
            <span>{success}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {mode === 'register' && (
            <div>
              <label htmlFor="auth-name" style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: '#94A3B8', textTransform: 'uppercase', marginBottom: '6px' }}>
                Full Name
              </label>
              <div style={{ position: 'relative' }}>
                <User size={15} color="#64748B" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  id="auth-name"
                  type="text"
                  required
                  placeholder="e.g. Shivam Kumar"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  style={{
                    width: '100%',
                    boxSizing: 'border-box',
                    background: '#080D1B',
                    border: '1px solid #1E293B',
                    borderRadius: '8px',
                    padding: '10px 12px 10px 36px',
                    color: '#F8FAFC',
                    fontSize: '13px',
                    outline: 'none',
                  }}
                />
              </div>
            </div>
          )}

          <div>
            <label htmlFor="auth-email" style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: '#94A3B8', textTransform: 'uppercase', marginBottom: '6px' }}>
              Email Address
            </label>
            <div style={{ position: 'relative' }}>
              <Mail size={15} color="#64748B" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
              <input
                id="auth-email"
                type="email"
                required
                placeholder="name@domain.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={{
                  width: '100%',
                  boxSizing: 'border-box',
                  background: '#080D1B',
                  border: '1px solid #1E293B',
                  borderRadius: '8px',
                  padding: '10px 12px 10px 36px',
                  color: '#F8FAFC',
                  fontSize: '13px',
                  outline: 'none',
                }}
              />
            </div>
          </div>

          <div>
            <label htmlFor="auth-password" style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: '#94A3B8', textTransform: 'uppercase', marginBottom: '6px' }}>
              Password
            </label>
            <div style={{ position: 'relative' }}>
              <Lock size={15} color="#64748B" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
              <input
                id="auth-password"
                type="password"
                required
                minLength={6}
                maxLength={128}
                placeholder="At least 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{
                  width: '100%',
                  boxSizing: 'border-box',
                  background: '#080D1B',
                  border: '1px solid #1E293B',
                  borderRadius: '8px',
                  padding: '10px 12px 10px 36px',
                  color: '#F8FAFC',
                  fontSize: '13px',
                  outline: 'none',
                }}
              />
            </div>
          </div>

          {mode === 'register' && (
            <div>
              <label htmlFor="auth-city" style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: '#94A3B8', textTransform: 'uppercase', marginBottom: '6px' }}>
                Primary City
              </label>
              <div style={{ position: 'relative' }}>
                <MapPin size={15} color="#64748B" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
                <select
                  id="auth-city"
                  value={defaultCity}
                  onChange={(e) => setDefaultCity(e.target.value)}
                  style={{
                    width: '100%',
                    boxSizing: 'border-box',
                    background: '#080D1B',
                    border: '1px solid #1E293B',
                    borderRadius: '8px',
                    padding: '10px 12px 10px 36px',
                    color: '#F8FAFC',
                    fontSize: '13px',
                    outline: 'none',
                  }}
                >
                  <option value="Mumbai">Mumbai</option>
                  <option value="Delhi">Delhi</option>
                  <option value="London">London</option>
                  <option value="New York">New York</option>
                  <option value="Tokyo">Tokyo</option>
                </select>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              marginTop: '8px',
              padding: '12px',
              borderRadius: '8px',
              border: 'none',
              background: 'linear-gradient(135deg, #3B82F6, #22D3EE)',
              color: '#FFFFFF',
              fontWeight: 700,
              fontSize: '14px',
              cursor: loading ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              boxShadow: '0 4px 14px rgba(59, 130, 246, 0.4)',
              opacity: loading ? 0.7 : 1,
            }}
          >
            {loading ? <Loader size={16} className="animate-spin" /> : null}
            <span>{mode === 'login' ? 'Sign In' : 'Create Account'}</span>
          </button>
        </form>

        {/* Footer switch */}
        <div style={{ marginTop: '18px', textAlign: 'center', fontSize: '12px', color: '#94A3B8' }}>
          {mode === 'login' ? (
            <span>
              Don't have an account?{' '}
              <button
                type="button"
                onClick={() => { setMode('register'); setError(null); }}
                style={{ background: 'none', border: 'none', color: '#38BDF8', fontWeight: 700, cursor: 'pointer', padding: 0 }}
              >
                Sign up
              </button>
            </span>
          ) : (
            <span>
              Already registered?{' '}
              <button
                type="button"
                onClick={() => { setMode('login'); setError(null); }}
                style={{ background: 'none', border: 'none', color: '#38BDF8', fontWeight: 700, cursor: 'pointer', padding: 0 }}
              >
                Sign in
              </button>
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
