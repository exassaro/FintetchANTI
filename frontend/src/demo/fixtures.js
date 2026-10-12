// Fixture loader for demo mode.
//
// Fixtures are produced by scripts/generate-demo-fixtures.mjs and live in
// ./fixtures/. import.meta.glob keeps the build working even before they
// have been generated; in that case loadFixture() rejects with a helpful
// message and the demo upload panel explains how to generate them.
const jsonFixtures = import.meta.glob('./fixtures/*.json', { import: 'default' });
const rawFixtures = import.meta.glob('./fixtures/*.csv', { query: '?raw', import: 'default' });

export const SAMPLE_CSV_URL = '/demo/auditron-sample-transactions.csv';
export const SAMPLE_CSV_NAME = 'auditron-sample-transactions.csv';

export const MISSING_FIXTURES_MESSAGE =
    'Demo data has not been generated yet. See frontend/src/demo/README.md.';

export const hasFixtures = () => Boolean(jsonFixtures['./fixtures/classification.json']);

const cache = {};

export function loadFixture(name) {
    if (!cache[name]) {
        const loader = jsonFixtures[`./fixtures/${name}.json`];
        cache[name] = loader
            ? loader()
            : Promise.reject(new Error(MISSING_FIXTURES_MESSAGE));
        // Don't cache failures
        cache[name].catch(() => { delete cache[name]; });
    }
    return cache[name];
}

export function loadRawFixture(name) {
    const loader = rawFixtures[`./fixtures/${name}`];
    return loader ? loader() : Promise.reject(new Error(MISSING_FIXTURES_MESSAGE));
}
