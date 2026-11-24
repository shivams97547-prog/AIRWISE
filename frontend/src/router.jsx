import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import Dashboard from './pages/Dashboard.jsx';
import AirQualityExplorer from './pages/AirQualityExplorer.jsx';
import PollutionHeatmap from './pages/PollutionHeatmap.jsx';
import CleanerRoutes from './pages/CleanerRoutes.jsx';
import MyCleanAirDay from './pages/MyCleanAirDay.jsx';
import AIAirAssistant from './pages/AIAirAssistant.jsx';
import SmartAlerts from './pages/SmartAlerts.jsx';
import GreenHabitChallenge from './pages/GreenHabitChallenge.jsx';
import IndoorAirGuide from './pages/IndoorAirGuide.jsx';
import SustainableSwaps from './pages/SustainableSwaps.jsx';
import WeeklyReports from './pages/WeeklyReports.jsx';
import UserProfile from './pages/UserProfile.jsx';

export default function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="explorer" element={<AirQualityExplorer />} />
          <Route path="heatmap" element={<PollutionHeatmap />} />
          <Route path="routes" element={<CleanerRoutes />} />
          <Route path="clean-day" element={<MyCleanAirDay />} />
          <Route path="assistant" element={<AIAirAssistant />} />
          <Route path="alerts" element={<SmartAlerts />} />
          <Route path="habits" element={<GreenHabitChallenge />} />
          <Route path="indoor-guide" element={<IndoorAirGuide />} />
          <Route path="sustainable" element={<SustainableSwaps />} />
          <Route path="weekly-report" element={<WeeklyReports />} />
          <Route path="profile" element={<UserProfile />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
