import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import { BarrierProvider } from './context/BarrierContext';

import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { RealtimeToast } from './components/RealtimeToast';

import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { DashboardPage } from './pages/DashboardPage';
import { MapPage } from './pages/MapPage';
import { ReportBarrierPage } from './pages/ReportBarrierPage';
import { CommunityBarriersPage } from './pages/CommunityBarriersPage';
import { JourneyPlannerPage } from './pages/JourneyPlannerPage';
import { JourneyHistoryPage } from './pages/JourneyHistoryPage';
import { DeepMemoryPage } from './pages/DeepMemoryPage';
import { AiAssistantPage } from './pages/AiAssistantPage';
import { UserProfilePage } from './pages/UserProfilePage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <AuthProvider>
        <SocketProvider>
          <BarrierProvider>
            <div className="min-h-screen flex flex-col bg-background text-charcoal">
              {/* Global Realtime Sync Toast Notifications */}
              <RealtimeToast />

              {/* Navigation Bar */}
              <Navbar />

              {/* Main App Content Viewport */}
              <main className="flex-1">
                <Routes>
                  <Route path="/" element={<LandingPage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                  <Route path="/dashboard" element={<DashboardPage />} />
                  <Route path="/map" element={<MapPage />} />
                  <Route path="/report" element={<ReportBarrierPage />} />
                  <Route path="/community" element={<CommunityBarriersPage />} />
                  <Route path="/planner" element={<JourneyPlannerPage />} />
                  <Route path="/history" element={<JourneyHistoryPage />} />
                  <Route path="/deep-memory" element={<DeepMemoryPage />} />
                  <Route path="/ai-assistant" element={<AiAssistantPage />} />
                  <Route path="/profile" element={<UserProfilePage />} />
                  <Route path="/admin" element={<AdminDashboardPage />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </main>

              {/* Footer */}
              <Footer />
            </div>
          </BarrierProvider>
        </SocketProvider>
      </AuthProvider>
    </BrowserRouter>
  );
};

export default App;

