// Demo persistence lives in sessionStorage under the "demo:" prefix:
// - it can never collide with the real app's localStorage keys
//   (auth_token, gst_pipeline_session)
// - it survives a refresh / deep link within one visit, but every new
//   tab or visit starts from a clean, un-run demo
// - clearDemoSession() wipes it when the visitor exits the demo
export const DEMO_PREFIX = 'demo:';
export const DEMO_PIPELINE_KEY = `${DEMO_PREFIX}pipeline`;
const DEMO_REVIEW_KEY = `${DEMO_PREFIX}review-decisions`;

export function getDemoDecisions() {
    try {
        const raw = sessionStorage.getItem(DEMO_REVIEW_KEY);
        if (raw) return JSON.parse(raw);
    } catch {
        /* unavailable or corrupted – start fresh */
    }
    return {};
}

export function saveDemoDecision(rowIndex, decision) {
    const next = { ...getDemoDecisions(), [rowIndex]: decision };
    try {
        sessionStorage.setItem(DEMO_REVIEW_KEY, JSON.stringify(next));
    } catch {
        /* best effort – demo still works for this page view */
    }
    return next;
}

export function clearDemoDecisions() {
    try {
        sessionStorage.removeItem(DEMO_REVIEW_KEY);
    } catch {
        /* nothing to clear */
    }
}

const removePrefixed = (store) => {
    try {
        Object.keys(store)
            .filter(k => k.startsWith(DEMO_PREFIX))
            .forEach(k => store.removeItem(k));
    } catch {
        /* storage unavailable – nothing to clear */
    }
};

export function clearDemoSession() {
    removePrefixed(sessionStorage);
}

// Earlier builds of this branch kept demo state in localStorage; nothing reads
// it any more, so just remove any leftovers.
export function clearLegacyDemoStorage() {
    removePrefixed(localStorage);
}
