import React, { useState, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import { usePipeline } from '../context/PipelineContext';
import { useDataSource } from '../data/DataSourceContext';
import {
    AppBar, Toolbar, Typography, Chip,
    Tooltip, Box, Fade, IconButton
} from '@mui/material';
import { Moon, Sun } from 'lucide-react';

const PAGE_TITLES = {
    '/': { title: 'Upload & Process', sub: 'Pipeline' },
    '/dashboard': { title: 'Dashboard', sub: 'Analytics' },
    '/kpi': { title: 'KPI Reports', sub: 'Analytics' },
    '/time-series': { title: 'Time Series', sub: 'Analytics' },
    '/forecast': { title: 'Forecast', sub: 'Analytics' },
    '/distribution': { title: 'Distribution', sub: 'Analytics' },
    '/review': { title: 'Review Queue', sub: 'Compliance' },
    '/chatbot': { title: 'AI Chatbot', sub: 'AI Assistant' },
    '/news': { title: 'Financial News', sub: 'Global Feed' },
    '/retraining': { title: 'Model Retraining', sub: 'MLOps' },
};

/**
 * App shell shared by the live app and the demo.
 * - headerActions: right-hand top bar content (account chip / demo chip)
 * - banner: optional strip rendered above the top bar (demo mode notice)
 */
export default function Layout({ headerActions = null, banner = null }) {
    const location = useLocation();
    const { uploadId } = usePipeline();
    const { stripBase } = useDataSource();
    const meta = PAGE_TITLES[stripBase(location.pathname)] || { title: 'Auditron', sub: '' };

    const [isDark, setIsDark] = useState(() => {
        return localStorage.getItem('app-theme') === 'dark' || document.documentElement.getAttribute('data-theme') === 'dark';
    });

    useEffect(() => {
        document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
        localStorage.setItem('app-theme', isDark ? 'dark' : 'light');
    }, [isDark]);

    const toggleTheme = () => setIsDark(!isDark);

    return (
        <div className="layout">
            <Sidebar />
            <div className="main-content">
                {/* Enhanced top bar with MUI */}
                <AppBar
                    position="sticky"
                    elevation={0}
                    sx={{
                        background: 'var(--bg-secondary)',
                        borderBottom: '1px solid var(--border)',
                        color: 'var(--text-primary)',
                        zIndex: 50,
                    }}
                >
                    {banner}
                    <Toolbar variant="dense" sx={{ minHeight: 52, px: '30px !important', justifyContent: 'space-between' }}>
                        {/* Breadcrumb */}
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8 }}>
                            <Typography
                                variant="caption"
                                sx={{
                                    fontWeight: 700, textTransform: 'uppercase',
                                    letterSpacing: '0.08em', color: 'var(--text-muted)', fontSize: '0.69rem',
                                }}
                            >
                                {meta.sub}
                            </Typography>
                            <Typography sx={{ color: 'var(--border-strong)', fontSize: '0.8rem', lineHeight: 1, mx: 0.3 }}>›</Typography>
                            <Typography
                                variant="subtitle1"
                                sx={{ fontWeight: 650, color: 'var(--text-primary)', fontSize: '0.875rem' }}
                            >
                                {meta.title}
                            </Typography>
                        </Box>

                        {/* Right side */}
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            {uploadId && (
                                <Fade in>
                                    <Tooltip title={`Active Upload: ${uploadId}`} arrow placement="bottom">
                                        <Chip
                                            size="small"
                                            icon={
                                                <Box sx={{
                                                    width: 7, height: 7, borderRadius: '50%',
                                                    background: '#10B981',
                                                    boxShadow: '0 0 6px rgba(16,185,129,0.7)',
                                                    ml: 0.5,
                                                }} />
                                            }
                                            label={`ID: ${uploadId.slice(0, 10)}…`}
                                            sx={{
                                                background: '#F0FDF4',
                                                border: '1px solid #A7F3D0',
                                                color: '#059669',
                                                fontWeight: 600,
                                                fontFamily: 'DM Mono, monospace',
                                                fontSize: '0.7rem',
                                                height: 26,
                                            }}
                                        />
                                    </Tooltip>
                                </Fade>
                            )}

                            {headerActions}

                            <Tooltip title="Toggle Dark Theme" arrow placement="bottom">
                                <IconButton
                                    onClick={toggleTheme}
                                    size="small"
                                    sx={{
                                        ml: 0.5,
                                        backgroundColor: 'var(--bg-card)',
                                        border: '1px solid var(--border)',
                                        transition: 'all 0.2s',
                                        '&:hover': { backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-hover)' }
                                    }}
                                >
                                    {isDark ? <Sun size={18} color="var(--accent-amber)" /> : <Moon size={18} color="var(--text-muted)" />}
                                </IconButton>
                            </Tooltip>
                        </Box>
                    </Toolbar>
                </AppBar>

                <Outlet />
            </div>
        </div>
    );
}
