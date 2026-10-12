// Fixture-backed implementation of the API surface used by the pages.
//
// ISOLATION: this module (and everything under src/demo/) must never import
// axios or ../api/*. Every function resolves from bundled JSON fixtures and
// demo-only sessionStorage keys. Nothing here performs a network request
// except same-origin dynamic imports of the fixture chunks.
import { loadFixture, loadRawFixture, MISSING_FIXTURES_MESSAGE } from './fixtures';
import { getDemoDecisions, saveDemoDecision, clearDemoDecisions } from './demoStorage';
import { SUGGESTIONS } from '../pages/chatbotSuggestions';

const wait = (ms) => new Promise(resolve => setTimeout(resolve, ms));

const LIVE_ONLY = 'This feature is available with an Auditron account.';
const CHAT_FALLBACK =
    "In the demo I can only answer the **suggested queries** on the right using saved results.\n\n" +
    'The live AI assistant, which answers free-text questions about your own data, ' +
    'is available with an Auditron account. Use **Request access** in the banner above to ask for one.';

// ── Pipeline ───────────────────────────────────────────────
// Simulates upload progress, then returns the saved classification result.
const uploadCSV = async (_file, onUploadProgress) => {
    const result = await loadFixture('classification');
    clearDemoDecisions(); // a fresh demo run starts with an empty review log
    for (let pct = 10; pct <= 100; pct += 10) {
        await wait(110);
        onUploadProgress?.({ loaded: pct, total: 100 });
    }
    await wait(700); // "classifying"
    return result;
};

const runAnomalyDetection = async () => {
    const result = await loadFixture('anomaly');
    await wait(1400);
    return result;
};

// ── Dashboard / KPI ────────────────────────────────────────
const fromDashboard = (key) => async () => (await loadFixture('dashboard'))[key];
const fromKpi = (key) => async () => (await loadFixture('kpi'))[key];

const exportSummaryCSV = async () => {
    const csv = await loadRawFixture('kpi-export.csv');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'auditron-demo-summary.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
};

// ── Time series / forecast / distribution ─────────────────
const pick = (obj, key, what) => {
    if (obj?.[key] === undefined) throw new Error(`No saved demo data for ${what}.`);
    return obj[key];
};

const getTimeSeries = async (_id, metric = 'total_expenses') =>
    pick(await loadFixture('time-series'), metric, `metric "${metric}"`);

const getForecast = async (_id, metric = 'total_expenses', excludeAnomalies = true) =>
    pick(await loadFixture('forecast'), `${metric}|${excludeAnomalies}`, `forecast "${metric}"`);

const getVendorDistribution = async (_id, topN = 10) =>
    pick((await loadFixture('distribution')).vendors, topN, `top ${topN} vendors`);

const getCategoryDistribution = async (_id, topN = 10) =>
    pick((await loadFixture('distribution')).categories, topN, `top ${topN} categories`);

// ── Review (local-only decisions) ─────────────────────────
// filter_type mirrors the backend: 'anomaly' → is_anomaly rows,
// 'low_confidence' → the rest (encoded per row as flag_type).
const getReviewQueue = async (_id, filterType = null) => {
    const base = await loadFixture('review-queue');
    const decided = getDemoDecisions();
    const records = (base.records || []).filter(r =>
        decided[r.row_index] === undefined && (!filterType || r.flag_type === filterType));
    return { ...base, records, total_flagged: records.length };
};

const clearReviewQueueCache = () => { };

const submitReviewDecision = async (_id, payload) => {
    await wait(120);
    saveDemoDecision(payload.row_index, payload.decision);
    return { status: 'saved_locally', row_index: payload.row_index, decision: payload.decision };
};

// ── AI assistant (saved answers only) ─────────────────────
const sendChatbotQuery = async (_id, query, rowIndex = null) => {
    await wait(600);

    if (rowIndex !== null) {
        const explanations = await loadFixture('explanations');
        const saved = explanations[rowIndex];
        if (saved) return { intent: 'explain_row', response: saved.response };
        const available = Object.values(explanations)
            .map(e => e.transaction_id)
            .filter(Boolean)
            .join(', ');
        return {
            intent: 'explain_row',
            response:
                'Saved AI explanations are only available for a few rows in the demo' +
                (available ? ` (transactions ${available}).` : '.') +
                ' With an account, every flagged row can be explained live.',
        };
    }

    const answers = await loadFixture('chatbot');
    if (SUGGESTIONS.includes(query) && answers[query]) return answers[query];
    return { intent: 'demo_fallback', response: CHAT_FALLBACK };
};

// ── Live-only features ────────────────────────────────────
const liveOnly = async () => { throw new Error(LIVE_ONLY); };

export const demoApi = {
    uploadCSV,
    getClassificationStatus: async () => loadFixture('classification'),
    runAnomalyDetection,
    getAnomalyHealth: async () => ({ status: 'demo' }),

    getDashboardSummary: fromDashboard('summary'),
    getSlabDistribution: fromDashboard('slabs'),
    getSlabWiseSpend: fromDashboard('slabSpend'),
    getAnomalyStatistics: fromDashboard('anomalies'),
    getMonthlyTrends: fromDashboard('monthly'),

    getFinancialKPIs: fromKpi('financial'),
    getComplianceKPIs: fromKpi('compliance'),
    exportSummaryCSV: () => { exportSummaryCSV().catch(() => alert(MISSING_FIXTURES_MESSAGE)); },

    getForecast,
    getTimeSeries,
    getVendorDistribution,
    getCategoryDistribution,

    getReviewQueue,
    clearReviewQueueCache,
    submitReviewDecision,
    sendChatbotQuery,

    getFinancialNews: liveOnly,
    triggerRetraining: liveOnly,
    getRetrainingJobStatus: liveOnly,
    getRetrainingJobs: liveOnly,
    getRetrainingHealth: liveOnly,
};
