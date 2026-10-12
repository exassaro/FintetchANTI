import React, { useEffect, useState } from 'react';
import { Download, Play, FileText, AlertTriangle } from 'lucide-react';
import { SAMPLE_CSV_URL, SAMPLE_CSV_NAME, hasFixtures, MISSING_FIXTURES_MESSAGE } from '../fixtures';

const PREVIEW_ROWS = 8;

// Minimal CSV line parser (handles quoted fields with commas / escaped quotes)
function parseLine(line) {
    const out = [];
    let cur = '';
    let quoted = false;
    for (let i = 0; i < line.length; i++) {
        const c = line[i];
        if (quoted) {
            if (c === '"' && line[i + 1] === '"') { cur += '"'; i++; }
            else if (c === '"') quoted = false;
            else cur += c;
        } else if (c === '"') quoted = true;
        else if (c === ',') { out.push(cur); cur = ''; }
        else cur += c;
    }
    out.push(cur);
    return out;
}

const fmtINR = (v) => {
    const n = Number(v);
    return Number.isFinite(n)
        ? new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n)
        : v;
};

/**
 * Demo replacement for the upload dropzone: previews the bundled sample CSV,
 * offers it for download and starts the simulated pipeline.
 */
export default function DemoSamplePanel({ onRun, disabled }) {
    const [csvText, setCsvText] = useState(null);
    const [error, setError] = useState(null);
    const fixturesReady = hasFixtures();

    useEffect(() => {
        let cancelled = false;
        fetch(SAMPLE_CSV_URL)
            .then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.text(); })
            .then(t => { if (!cancelled) setCsvText(t); })
            .catch(e => { if (!cancelled) setError(`Could not load the sample file (${e.message}).`); });
        return () => { cancelled = true; };
    }, []);

    const lines = csvText ? csvText.trim().split(/\r?\n/) : [];
    const header = lines.length ? parseLine(lines[0]) : [];
    const rows = lines.slice(1, PREVIEW_ROWS + 1).map(parseLine);
    const totalRows = Math.max(lines.length - 1, 0);
    const amountIdx = header.indexOf('amount');

    const run = () => {
        if (!csvText) return;
        onRun(new File([csvText], SAMPLE_CSV_NAME, { type: 'text/csv' }));
    };

    return (
        <div className="card animate-fade">
            <div className="card-header" style={{ flexWrap: 'wrap', gap: 12 }}>
                <span className="card-title-lg" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <FileText size={18} color="var(--accent-blue)" /> Sample dataset
                </span>
                <a className="btn btn-secondary btn-sm" href={SAMPLE_CSV_URL} download={SAMPLE_CSV_NAME} style={{ textDecoration: 'none' }}>
                    <Download size={14} /> Download CSV
                </a>
            </div>

            <p style={{ fontSize: '0.84rem', lineHeight: 1.6, marginBottom: 14 }}>
                <strong>{SAMPLE_CSV_NAME}</strong>
                {totalRows > 0 && <> · {totalRows.toLocaleString()} synthetic transactions</>} from a fictional
                Indian SME, with a mix of GST slabs and a few planted anomalies. In the full product you upload your own CSV here.
            </p>

            {error && (
                <div className="alert alert-error" style={{ marginBottom: 14 }}>
                    <AlertTriangle size={16} /> {error}
                </div>
            )}

            {!csvText && !error && (
                <div style={{ display: 'flex', justifyContent: 'center', padding: 24 }}>
                    <div className="spinner" />
                </div>
            )}

            {csvText && (
                <div style={{ overflowX: 'auto', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.76rem' }}>
                        <thead>
                            <tr style={{ background: 'var(--bg-primary)' }}>
                                {header.map(h => (
                                    <th key={h} scope="col" style={{
                                        textAlign: 'left', padding: '8px 10px', whiteSpace: 'nowrap',
                                        fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase',
                                        fontSize: '0.64rem', letterSpacing: '0.06em', borderBottom: '1px solid var(--border)',
                                    }}>{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {rows.map((r, i) => (
                                <tr key={i} style={{ borderBottom: i < rows.length - 1 ? '1px solid var(--border)' : 'none' }}>
                                    {r.map((cell, j) => (
                                        <td key={j} style={{
                                            padding: '7px 10px', whiteSpace: 'nowrap', color: 'var(--text-secondary)',
                                            textAlign: j === amountIdx ? 'right' : 'left',
                                            fontFamily: j === amountIdx ? 'DM Mono, monospace' : 'inherit',
                                        }}>
                                            {j === amountIdx ? fmtINR(cell) : cell}
                                        </td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
            {csvText && (
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: 6 }}>
                    Showing the first {rows.length} of {totalRows.toLocaleString()} rows
                </div>
            )}

            {!fixturesReady && (
                <div className="alert alert-warning" style={{ marginTop: 16 }}>
                    <AlertTriangle size={16} /> {MISSING_FIXTURES_MESSAGE}
                </div>
            )}

            <div style={{ marginTop: 20, display: 'flex', justifyContent: 'center' }}>
                <button
                    className="btn btn-primary btn-lg"
                    onClick={run}
                    disabled={disabled || !csvText || !fixturesReady}
                >
                    <Play size={18} /> Run demo analysis
                </button>
            </div>
        </div>
    );
}
