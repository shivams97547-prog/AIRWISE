import React, { createContext, useContext, useState, useEffect } from 'react';

const CityContext = createContext(null);

export function CityProvider({ children }) {
  const [city, setCityState] = useState(() => localStorage.getItem('airwise_city') || 'Mumbai');

  const setCity = (newCity) => {
    if (!newCity || newCity === city) return;
    setCityState(newCity);
    localStorage.setItem('airwise_city', newCity);
    window.dispatchEvent(new CustomEvent('airwise_city_changed', { detail: newCity }));
  };

  useEffect(() => {
    const handleStorage = (e) => {
      if (e.key === 'airwise_city' && e.newValue) {
        setCityState(e.newValue);
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  return (
    <CityContext.Provider value={{ city, setCity }}>
      {children}
    </CityContext.Provider>
  );
}

export function useCity() {
  const context = useContext(CityContext);
  if (!context) {
    throw new Error('useCity must be used within a CityProvider');
  }
  return context;
}
