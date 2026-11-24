import React, { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { CityProvider } from './context/CityContext.jsx';
import Layout from './components/Layout.jsx';

// Lazy-loaded routes for performance & bundle splitting (Phase 5)
const Dashboard = lazy(() => import('./pages/Dashboard.jsx'));
const AirQualityExplorer = lazy(() => import('./pages/AirQualityExplorer.jsx'));
const PollutionHeatmap = lazy(() => import('./pages/PollutionHeatmap.jsx'));
const CleanerRoutes = lazy(() => import('./pages/CleanerRoutes.jsx'));
const MyCleanAirDay = lazy(() => import('./pages/MyCleanAirDay.jsx'));
const AIAirAssistant = lazy(() => import('./pages/AIAirAssistant.jsx'));
const SmartAlerts = lazy(() => import('./pages/SmartAlerts.jsx'));
const GreenHabitChallenge = lazy(() => import('./pages/GreenHabitChallenge.jsx'));
const IndoorAirGuide = lazy(() => import('./pages/IndoorAirGuide.jsx'));
const SustainableSwaps = lazy(() => import('./pages/SustainableSwaps.jsx'));
const WeeklyReports = lazy(() => import('./pages/WeeklyReports.jsx'));
const UserProfile = lazy(() => import('./pages/UserProfile.jsx'));

function PageLoader() {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '60vh',
        gap: '12px',
        color: '#94A3B8',
        fontSize: '13px',
      }}
      role="status"
      aria-live="polite"
    >
      <div
        style={{
          width: '32px',
          height: '32px',
          border: '3px solid #1E293B',
          borderTopColor: '#3B82F6',
          borderRadius: '50%',
          animation: 'spin 0.8s linear infinite',
        }}
      />
      <span>Loading module...</span>
      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}

export default function AppRouter() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <CityProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<Layout />}>
                <Route
                  index
                  element={
                    <Suspense fallback={<PageLoader />}>
                      <Dashboard />
                    </Suspense>
                  }
                />
                <Route
                  path="explorer"
                  element={
                    <Suspense fallback={<PageLoader />}>
                      <AirQualityExplorer />
                    </Suspense>
                  }
                />
                <Route
                  path="heatmap"
                  element={
                    <Suspense fallback={<PageLoader />}>
                      <PollutionHeatmap />
                    </Suspense>
                  }
                />
                <Route
                  path="routes"
                  element={
                    <Suspense fallback={<PageLoader />}>
                      <CleanerRoutes />
                    </Suspense>
                  }
                />
                <Route
                  path="clean-day"
                  element={
                    <Suspense fallback={<PageLoader />}>
                      <MyCleanAirDay />
                    </Suspense>
                  }
                />
                <Route
                  path="assistant"
                  element={
                    <Suspense fallback={<PageLoader />}>
                      <AIAirAssistant />
                    </Suspense>
                  }
                />
                <Route
                  path="alerts"
                  element={
                    <Suspense fallback={<PageLoader />}>
                      <SmartAlerts />
                    </Suspense>
                  }
                />
                <Route
                  path="habits"
                  element={
                    <Suspense fallback={<PageLoader />}>
                      <GreenHabitChallenge />
                    </Suspense>
                  }
                />
                <Route
                  path="indoor-guide"
                  element={
                    <Suspense fallback={<PageLoader />}>
                      <IndoorAirGuide />
                    </Suspense>
                  }
                />
                <Route
                  path="sustainable"
                  element={
                    <Suspense fallback={<PageLoader />}>
                      <SustainableSwaps />
                    </Suspense>
                  }
                />
                <Route
                  path="weekly-report"
                  element={
                    <Suspense fallback={<PageLoader />}>
                      <WeeklyReports />
                    </Suspense>
                  }
                />
                <Route
                  path="profile"
                  element={
                    <Suspense fallback={<PageLoader />}>
                      <UserProfile />
                    </Suspense>
                  }
                />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </CityProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
