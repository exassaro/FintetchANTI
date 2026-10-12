// Live data source: the real backend API modules, bundled into one object
// so pages can receive them through DataSourceContext.
// Only the authenticated app (App.jsx → ProtectedRoutes) imports this file.
import * as classification from '../api/classification';
import * as anomaly from '../api/anomaly';
import * as analytics from '../api/analytics';
import * as retraining from '../api/retraining';

export const liveApi = {
    ...classification,
    ...anomaly,
    ...analytics,
    ...retraining,
};
