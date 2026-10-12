#!/usr/bin/env node
// Generate demo-mode fixtures from a locally running Auditron backend.
//
// Usage (from frontend/, with `docker compose up` running):
//   AUDITRON_EMAIL=you@example.com AUDITRON_PASSWORD=... node scripts/generate-demo-fixtures.mjs
//
// Optional env:
//   AUDITRON_AUTH_URL            (default http://localhost:8004)
//   AUDITRON_CLASSIFICATION_URL  (default http://localhost:8001)
//   AUDITRON_ANOMALY_URL         (default http://localhost:8002)
//   AUDITRON_ANALYTICS_URL       (default http://localhost:8003)
//   AUDITRON_ALLOW_REMOTE=1      allow non-localhost URLs (uploads real data!)
//
// Requires Node 18+ (global fetch / FormData / Blob). No dependencies.
// Credentials are read from the environment only and never written to disk.
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { SUGGESTIONS, EXPLAIN_PROMPTS } from '../src/pages/chatbotSuggestions.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const FRONTEND = path.resolve(here, '..');
const SAMPLE_CSV = path.join(FRONTEND, 'public/demo/auditron-sample-transactions.csv');
const OUT_DIR = path.join(FRONTEND, 'src/demo/fixtures');

const DEMO_UPLOAD_ID = 'demo-sample';
const TIME_SERIES_METRICS = ['total_expenses', 'net_amount', 'gst_liability', 'itc_eligible_amount', 'txn_count'];
const FORECAST_METRICS = ['total_expenses', 'net_amount', 'gst_liability', 'itc_eligible_amount'];
const TOP_N = [5, 10, 15, 20];
const EXPLAIN_ANOMALIES = 4;
const EXPLAIN_LOW_CONFIDENCE = 2;

// Only the fields the review UI needs are kept from each flagged row
const REVIEW_FIELDS = [
    'row_index', 'transaction_id', 'transaction_date', 'description', 'vendor_name',
    'category', 'amount', 'gst_slab_predicted', 'gst_confidence', 'anomaly_score',
    'anomaly_reasons', 'is_anomaly', 'flag_type',
];
// Drops e.g. access_token, anomaly_file_path, classified_file
const SENSITIVE_KEY = /token|password|secret|(^|_)(path|file)(_|$)/i;

// ── Config ────────────────────────────────────────────────
const env = process.env;
const EMAIL = env.AUDITRON_EMAIL;
const PASSWORD = env.AUDITRON_PASSWORD;
const URLS = {
    auth: env.AUDITRON_AUTH_URL || 'http://localhost:8004',
    classification: env.AUDITRON_CLASSIFICATION_URL || 'http://localhost:8001',
    anomaly: env.AUDITRON_ANOMALY_URL || 'http://localhost:8002',
    analytics: env.AUDITRON_ANALYTICS_URL || 'http://localhost:8003',
};

if (!EMAIL || !PASSWORD) {
    console.error('Set AUDITRON_EMAIL and AUDITRON_PASSWORD in the environment.');
    process.exit(1);
}
const remote = Object.values(URLS).filter(u => !/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/.test(u));
if (remote.length && env.AUDITRON_ALLOW_REMOTE !== '1') {
    console.error(`Refusing to use non-local backend(s): ${remote.join(', ')}\n` +
        'This script uploads data and creates records. Set AUDITRON_ALLOW_REMOTE=1 to override.');
    process.exit(1);
}

// ── HTTP helpers ──────────────────────────────────────────
let token = null;

async function request(method, url, { json, body, params, raw = false } = {}) {
    const u = new URL(url);
    Object.entries(params || {}).forEach(([k, v]) => u.searchParams.set(k, String(v)));
    const headers = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    if (json !== undefined) headers['Content-Type'] = 'application/json';
    const res = await fetch(u, { method, headers, body: json !== undefined ? JSON.stringify(json) : body });
    if (!res.ok) {
        const text = await res.text().catch(() => '');
        throw new Error(`${method} ${u.pathname} → HTTP ${res.status}: ${text.slice(0, 300)}`);
    }
    return raw ? res.text() : res.json();
}
const get = (url, opts) => request('GET', url, opts);
const post = (url, opts) => request('POST', url, opts);

// ── Sanitisation ──────────────────────────────────────────
let realUploadId = null;

function stripSensitive(value) {
    if (Array.isArray(value)) return value.map(stripSensitive);
    if (value && typeof value === 'object') {
        return Object.fromEntries(
            Object.entries(value)
                .filter(([k]) => !SENSITIVE_KEY.test(k))
                .map(([k, v]) => [k, stripSensitive(v)]),
        );
    }
    return value;
}

function replaceUploadId(text) {
    return realUploadId ? text.split(realUploadId).join(DEMO_UPLOAD_ID) : text;
}

const sanitize = (data) => JSON.parse(replaceUploadId(JSON.stringify(stripSensitive(data))));

const pickFields = (row, fields) =>
    Object.fromEntries(fields.filter(f => row[f] !== undefined).map(f => [f, row[f]]));

async function save(name, data) {
    const file = path.join(OUT_DIR, name);
    const content = typeof data === 'string' ? replaceUploadId(data) : `${JSON.stringify(sanitize(data), null, 2)}\n`;
    await writeFile(file, content, 'utf8');
    console.log(`  ✓ ${name}`);
}

const step = (msg) => console.log(`\n▸ ${msg}`);

// ── Main ──────────────────────────────────────────────────
async function main() {
    await mkdir(OUT_DIR, { recursive: true });
    const { analytics: A } = URLS;

    step('Logging in');
    const login = await post(`${URLS.auth}/auth/login`, { json: { email: EMAIL, password: PASSWORD } });
    token = login.access_token;
    if (!token) throw new Error('Login response did not include an access_token');

    step('Uploading sample CSV for classification');
    const csv = await readFile(SAMPLE_CSV);
    const form = new FormData();
    form.append('file', new Blob([csv], { type: 'text/csv' }), path.basename(SAMPLE_CSV));
    const classification = await post(`${URLS.classification}/classify/upload`, { body: form });
    realUploadId = classification.upload_id;
    console.log(`  schema ${classification.schema}, ${classification.rows_processed} rows`);
    await save('classification.json', pickFields(classification, ['upload_id', 'schema', 'rows_processed', 'status']));

    step('Running anomaly detection');
    const anomaly = await post(`${URLS.anomaly}/anomaly/run/${realUploadId}`);
    console.log(`  ${anomaly.anomaly_count} anomalies`);
    await save('anomaly.json', anomaly);

    const id = realUploadId;

    step('Dashboard');
    const [summary, slabs, slabSpend, anomalies, monthly] = await Promise.all([
        get(`${A}/dashboard/${id}/summary`),
        get(`${A}/dashboard/${id}/slabs`),
        get(`${A}/dashboard/${id}/slab-spend`),
        get(`${A}/dashboard/${id}/anomalies`),
        get(`${A}/dashboard/${id}/monthly`),
    ]);
    await save('dashboard.json', { summary, slabs, slabSpend, anomalies, monthly });

    step('KPIs');
    const [financial, compliance] = await Promise.all([
        get(`${A}/kpi/${id}/financial`),
        get(`${A}/kpi/${id}/compliance`),
    ]);
    await save('kpi.json', { financial, compliance });
    await save('kpi-export.csv', await get(`${A}/kpi/${id}/export`, { raw: true }));

    step('Time series');
    const timeSeries = {};
    for (const metric of TIME_SERIES_METRICS) {
        timeSeries[metric] = await get(`${A}/time-series/${id}`, { params: { metric } });
    }
    await save('time-series.json', timeSeries);

    step('Forecast');
    const forecast = {};
    for (const metric of FORECAST_METRICS) {
        for (const exclude of [true, false]) {
            forecast[`${metric}|${exclude}`] = await get(`${A}/forecast/${id}`, {
                params: { metric, exclude_anomalies: exclude },
            });
        }
    }
    await save('forecast.json', forecast);

    step('Distribution');
    const distribution = { vendors: {}, categories: {} };
    for (const n of TOP_N) {
        distribution.vendors[n] = await get(`${A}/distribution/${id}/vendors`, { params: { top_n: n } });
        distribution.categories[n] = await get(`${A}/distribution/${id}/categories`, { params: { top_n: n } });
    }
    await save('distribution.json', distribution);

    // Only the unfiltered queue is saved; the demo derives the anomaly /
    // low_confidence filters from each row's flag_type (same rule as the backend).
    step('Review queue');
    const q = await get(`${A}/review/${id}/queue`);
    const records = (q.records || []).map(r => pickFields(r, REVIEW_FIELDS));
    const reviewQueue = { upload_id: q.upload_id, total_flagged: records.length, records };
    await save('review-queue.json', reviewQueue);

    step('AI explanations for a handful of flagged rows');
    const all = reviewQueue.records;
    const anomalyRows = all.filter(r => r.flag_type === 'anomaly')
        .sort((a, b) => (b.anomaly_score ?? 0) - (a.anomaly_score ?? 0))
        .slice(0, EXPLAIN_ANOMALIES);
    const lowConfRows = all.filter(r => r.flag_type === 'low_confidence')
        .sort((a, b) => (a.gst_confidence ?? 1) - (b.gst_confidence ?? 1))
        .slice(0, EXPLAIN_LOW_CONFIDENCE);
    const explanations = {};
    for (const row of [...anomalyRows, ...lowConfRows]) {
        const prompt = row.flag_type === 'anomaly' ? EXPLAIN_PROMPTS.anomaly : EXPLAIN_PROMPTS.low_confidence;
        const r = await post(`${A}/chatbot/query`, {
            json: { upload_id: id, query: prompt, row_index: row.row_index },
        });
        explanations[row.row_index] = {
            transaction_id: row.transaction_id,
            flag_type: row.flag_type,
            response: r.response,
        };
        console.log(`  row ${row.row_index} (${row.flag_type})`);
    }
    await save('explanations.json', explanations);

    step('Chatbot suggested queries');
    const chatbot = {};
    for (const query of SUGGESTIONS) {
        const r = await post(`${A}/chatbot/query`, { json: { upload_id: id, query } });
        chatbot[query] = { intent: r.intent, response: r.response || r.answer };
        console.log(`  "${query}"`);
    }
    await save('chatbot.json', chatbot);

    await save('meta.json', {
        generated_at: new Date().toISOString(),
        source_csv: path.basename(SAMPLE_CSV),
        schema: classification.schema,
        rows: classification.rows_processed,
    });

    // Final safety net: no real upload id or bearer token may remain on disk
    step('Verifying fixtures');
    for (const f of await readdir(OUT_DIR)) {
        const text = await readFile(path.join(OUT_DIR, f), 'utf8');
        if (text.includes(realUploadId) || text.includes(token)) {
            throw new Error(`Sensitive value found in ${f} — aborting. Delete the fixtures and investigate.`);
        }
    }
    console.log(`\nDone. Fixtures written to ${path.relative(process.cwd(), OUT_DIR) || OUT_DIR}`);
}

main().catch(err => {
    console.error(`\n✗ ${err.message}`);
    process.exit(1);
});
