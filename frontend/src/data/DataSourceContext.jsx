import React, { createContext, useContext, useMemo } from 'react';

/**
 * Data-source seam shared by all pages.
 *
 * Pages never import from ../api directly. Instead they call
 * `useDataSource()` and use:
 *   - api:  object with the same function names as src/api/*.js
 *   - mode: 'live' | 'demo'
 *   - to(path): prefixes an app path with the route base ('' or '/demo')
 *   - features: which optional sections are available in this mode
 *   - slots: optional mode-specific components (e.g. the demo upload panel)
 *
 * The live app passes `liveApi` (src/data/liveDataSource.js); the demo
 * passes a fixture-backed implementation (src/demo/demoDataSource.js).
 * This file must stay free of axios / ../api imports.
 */
const DataSourceContext = createContext(null);

const DEFAULT_FEATURES = { news: true, retraining: true };

export const DataSourceProvider = ({ api, mode = 'live', basePath = '', features, slots, children }) => {
    const value = useMemo(() => ({
        api,
        mode,
        basePath,
        features: { ...DEFAULT_FEATURES, ...features },
        slots: slots || {},
        to: (path) => {
            if (!basePath) return path;
            return path === '/' ? basePath : `${basePath}${path}`;
        },
        // Strip the base so pages/layout can look up route metadata
        stripBase: (pathname) => {
            if (!basePath || !pathname.startsWith(basePath)) return pathname;
            return pathname.slice(basePath.length) || '/';
        },
    }), [api, mode, basePath, features, slots]);

    return <DataSourceContext.Provider value={value}>{children}</DataSourceContext.Provider>;
};

export const useDataSource = () => {
    const ctx = useContext(DataSourceContext);
    if (!ctx) throw new Error('useDataSource must be used inside DataSourceProvider');
    return ctx;
};
