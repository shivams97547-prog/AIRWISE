import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authApi } from '../services/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('airwise_token'));
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('airwise_user_profile') || 'null');
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState('login'); // 'login' | 'register'

  // Sync profile from backend if token exists
  const refreshUser = useCallback(async () => {
    const savedToken = localStorage.getItem('airwise_token');
    if (!savedToken) {
      setLoading(false);
      return;
    }
    try {
      const res = await authApi.getProfile();
      if (res.ok && res.user) {
        setUser(res.user);
        localStorage.setItem('airwise_user_profile', JSON.stringify(res.user));
      }
    } catch (err) {
      // If token expired or invalid, clear session cleanly
      if (err.status === 401 || err.code === 'INVALID_TOKEN' || err.code === 'TOKEN_EXPIRED') {
        localStorage.removeItem('airwise_token');
        setToken(null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (email, password) => {
    const res = await authApi.login(email, password);
    if (res.token) {
      localStorage.setItem('airwise_token', res.token);
      localStorage.setItem('airwise_user_profile', JSON.stringify(res.user));
      setToken(res.token);
      setUser(res.user);
      setAuthModalOpen(false);
    }
    return res;
  };

  const register = async (name, email, password, defaultCity) => {
    const res = await authApi.register(name, email, password, defaultCity);
    if (res.token) {
      localStorage.setItem('airwise_token', res.token);
      localStorage.setItem('airwise_user_profile', JSON.stringify(res.user));
      setToken(res.token);
      setUser(res.user);
      setAuthModalOpen(false);
    }
    return res;
  };

  const logout = () => {
    localStorage.removeItem('airwise_token');
    setToken(null);
    setUser(null);
  };

  const openAuth = (mode = 'login') => {
    setAuthMode(mode);
    setAuthModalOpen(true);
  };

  const closeAuth = () => {
    setAuthModalOpen(false);
  };

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        isAuthenticated: Boolean(token),
        loading,
        authModalOpen,
        authMode,
        login,
        register,
        logout,
        openAuth,
        closeAuth,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
