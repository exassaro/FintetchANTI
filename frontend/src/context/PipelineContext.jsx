import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

const PipelineContext = createContext(null);

const STORAGE_KEY = 'gst_pipeline_session';

// 'local' (default, real app) or 'session' (demo: survives refresh, not new visits)
const getStore = (type) => (type === 'session' ? sessionStorage : localStorage);

/**
 * Read the persisted pipeline session from localStorage.
 * Returns an object with uploadId, classificationResult, anomalyResult, pipelineStage.
 */
function loadSession(key = STORAGE_KEY, storageType = 'local') {
    try {
        const raw = getStore(storageType).getItem(key);
        if (raw) return JSON.parse(raw);
    } catch {
        /* corrupted – ignore */
    }
    return null;
}

/**
 * Write the current pipeline state to localStorage.
 */
function saveSession(state, key = STORAGE_KEY, storageType = 'local') {
    try {
        getStore(storageType).setItem(key, JSON.stringify(state));
    } catch {
        /* storage full – best effort */
    }
}

/**
 * Remove the pipeline session from localStorage.
 * Called on signout or new CSV upload.
 */
export function clearPipelineSession(key = STORAGE_KEY, storageType = 'local') {
    try {
        getStore(storageType).removeItem(key);
    } catch {
        /* storage unavailable – nothing to clear */
    }
}

/**
 * `storageKey` / `storageType` let the demo keep its pipeline state under a
 * separate key in sessionStorage so it never touches the real session.
 */
export const PipelineProvider = ({ children, storageKey = STORAGE_KEY, storageType = 'local' }) => {
    const saved = loadSession(storageKey, storageType);

    const [uploadId, setUploadIdRaw] = useState(saved?.uploadId ?? null);
    const [classificationResult, setClassificationResultRaw] = useState(saved?.classificationResult ?? null);
    const [anomalyResult, setAnomalyResultRaw] = useState(saved?.anomalyResult ?? null);
    const [pipelineStage, setPipelineStageRaw] = useState(saved?.pipelineStage ?? 'idle');
    // stages: idle | uploading | classifying | classified | detecting | detected | analytics

    // Wrap every setter so it also persists to localStorage
    const persist = useCallback((patch) => {
        // We read the current values from localStorage to merge correctly,
        // but for simplicity we keep an up-to-date ref via the patch pattern.
        const current = loadSession(storageKey, storageType) || {};
        saveSession({ ...current, ...patch }, storageKey, storageType);
    }, [storageKey, storageType]);

    const setUploadId = useCallback((v) => {
        setUploadIdRaw(v);
        persist({ uploadId: v });
    }, [persist]);

    const setClassificationResult = useCallback((v) => {
        setClassificationResultRaw(v);
        persist({ classificationResult: v });
    }, [persist]);

    const setAnomalyResult = useCallback((v) => {
        setAnomalyResultRaw(v);
        persist({ anomalyResult: v });
    }, [persist]);

    const setPipelineStage = useCallback((v) => {
        setPipelineStageRaw(v);
        persist({ pipelineStage: v });
    }, [persist]);

    const reset = useCallback(() => {
        setUploadIdRaw(null);
        setClassificationResultRaw(null);
        setAnomalyResultRaw(null);
        setPipelineStageRaw('idle');
        clearPipelineSession(storageKey, storageType);
    }, [storageKey, storageType]);

    return (
        <PipelineContext.Provider value={{
            uploadId, setUploadId,
            classificationResult, setClassificationResult,
            anomalyResult, setAnomalyResult,
            pipelineStage, setPipelineStage,
            reset,
        }}>
            {children}
        </PipelineContext.Provider>
    );
};

export const usePipeline = () => {
    const ctx = useContext(PipelineContext);
    if (!ctx) throw new Error('usePipeline must be used inside PipelineProvider');
    return ctx;
};
