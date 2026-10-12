import React, { useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { DataSourceProvider } from '../data/DataSourceContext';
import { PipelineProvider } from '../context/PipelineContext';
import Layout from '../components/Layout';
import UploadPage from '../pages/UploadPage';
import DashboardPage from '../pages/DashboardPage';
import KPIPage from '../pages/KPIPage';
import TimeSeriesPage from '../pages/TimeSeriesPage';
import ForecastPage from '../pages/ForecastPage';
import DistributionPage from '../pages/DistributionPage';
import ReviewPage from '../pages/ReviewPage';
import ChatbotPage from '../pages/ChatbotPage';
import { demoApi } from './demoDataSource';
import { DEMO_PIPELINE_KEY, clearLegacyDemoStorage } from './demoStorage';
import DemoBanner from './components/DemoBanner';
import DemoActions from './components/DemoActions';
import DemoRetrainingNotice from './components/DemoRetrainingNotice';
import DemoSamplePanel from './components/DemoSamplePanel';

// News (live third-party feed) and retraining are not part of the demo.
const DEMO_FEATURES = { news: false, retraining: false };
// The upload step shows the bundled sample CSV instead of a file dropzone.
const DEMO_SLOTS = { uploadPanel: DemoSamplePanel };

/**
 * Public demo at /demo/*. Reuses the real pages with a fixture-backed data
 * source and a pipeline state stored under a separate "demo:" key.
 * Mounted outside AuthProvider, so it never reads or writes auth state.
 */
export default function DemoApp() {
    useEffect(() => { clearLegacyDemoStorage(); }, []);

    return (
        <DataSourceProvider api={demoApi} mode="demo" basePath="/demo" features={DEMO_FEATURES} slots={DEMO_SLOTS}>
            <PipelineProvider storageKey={DEMO_PIPELINE_KEY} storageType="session">
                <Routes>
                    <Route element={<Layout banner={<DemoBanner />} headerActions={<DemoActions />} />}>
                        <Route index element={<UploadPage />} />
                        <Route path="dashboard" element={<DashboardPage />} />
                        <Route path="kpi" element={<KPIPage />} />
                        <Route path="time-series" element={<TimeSeriesPage />} />
                        <Route path="forecast" element={<ForecastPage />} />
                        <Route path="distribution" element={<DistributionPage />} />
                        <Route path="review" element={<ReviewPage />} />
                        <Route path="chatbot" element={<ChatbotPage />} />
                        <Route path="retraining" element={<DemoRetrainingNotice />} />
                        <Route path="*" element={<Navigate to="/demo" replace />} />
                    </Route>
                </Routes>
            </PipelineProvider>
        </DataSourceProvider>
    );
}
