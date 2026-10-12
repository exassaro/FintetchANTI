import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { PipelineProvider } from './context/PipelineContext';
import { DataSourceProvider } from './data/DataSourceContext';
import { liveApi } from './data/liveDataSource';
import Layout from './components/Layout';
import AccountActions from './components/AccountActions';
import LoginPage from './pages/LoginPage';
import UploadPage from './pages/UploadPage';
import DashboardPage from './pages/DashboardPage';
import KPIPage from './pages/KPIPage';
import TimeSeriesPage from './pages/TimeSeriesPage';
import ForecastPage from './pages/ForecastPage';
import DistributionPage from './pages/DistributionPage';
import ReviewPage from './pages/ReviewPage';
import ChatbotPage from './pages/ChatbotPage';
import NewsPage from './pages/NewsPage';
import RetrainingPage from './pages/RetrainingPage';

// Public demo: lazy-loaded so its fixtures stay out of the main bundle, and
// mounted outside AuthProvider so it never calls the auth service.
const DemoApp = lazy(() => import('./demo/DemoApp'));

const Loading = ({ label }) => (
    <div className="loading-overlay">
        <div className="spinner spinner-lg" />
        <p>{label}</p>
    </div>
);

function ProtectedRoutes() {
  const { isAuthenticated, loading } = useAuth();

  if (loading) return (
    <div className="loading-overlay">
      <div className="spinner spinner-lg" />
      <p>Authenticating…</p>
    </div>
  );

  if (!isAuthenticated) return <LoginPage />;

  return (
    <DataSourceProvider api={liveApi} mode="live">
    <PipelineProvider>
      <Routes>
        <Route element={<Layout headerActions={<AccountActions />} />}>
          <Route path="/" element={<UploadPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/kpi" element={<KPIPage />} />
          <Route path="/time-series" element={<TimeSeriesPage />} />
          <Route path="/forecast" element={<ForecastPage />} />
          <Route path="/distribution" element={<DistributionPage />} />
          <Route path="/review" element={<ReviewPage />} />
          <Route path="/chatbot" element={<ChatbotPage />} />
          <Route path="/news" element={<NewsPage />} />
          <Route path="/retraining" element={<RetrainingPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </PipelineProvider>
    </DataSourceProvider>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/demo/*"
          element={
            <Suspense fallback={<Loading label="Loading demo…" />}>
              <DemoApp />
            </Suspense>
          }
        />
        <Route
          path="/*"
          element={
            <AuthProvider>
              <ProtectedRoutes />
            </AuthProvider>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}
