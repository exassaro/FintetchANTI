import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    AlertTriangle, CheckCircle, XCircle, Eye, Filter, Loader2, Calendar, Search, Sparkles
} from 'lucide-react';
import { usePipeline } from '../context/PipelineContext';
import MarkdownMessage from '../components/MarkdownMessage';
import { EXPLAIN_PROMPTS } from './chatbotSuggestions';
import {
    Dialog, DialogTitle, DialogContent, DialogContentText, DialogActions,
    Button, Snackbar, Alert, Chip, Tooltip, Fade, Skeleton,
    Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
    Paper, Box, Typography, IconButton, Collapse, LinearProgress,
    Select, MenuItem, TablePagination
} from '@mui/material';
import { useDataSource } from '../data/DataSourceContext';

const fmtINR = (v) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(v ?? 0);

export default function ReviewPage() {
    const { api, to, mode } = useDataSource();
    const isDemo = mode === 'demo';
    const { uploadId } = usePipeline();
    const navigate = useNavigate();

    const [queue, setQueue] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [snackbar, setSnackbar] = useState({ open: false, msg: '', severity: 'success' });
    const [expanded, setExpanded] = useState(null);
    const [enhancedReasons, setEnhancedReasons] = useState({});
    const [loadingReasons, setLoadingReasons] = useState({});

    const [filterType, setFilterType] = useState('');
    const [severityFilter, setSeverityFilter] = useState('');

    const [page, setPage] = useState(0);
    const [rowsPerPage, setRowsPerPage] = useState(10);

    const [pendingDecisions, setPendingDecisions] = useState({});
    const [correctedSlabs, setCorrectedSlabs] = useState({});

    const [isConfirmOpen, setIsConfirmOpen] = useState(false);
    const [batchSubmitting, setBatchSubmitting] = useState(false);

    const showSnackbar = (msg, severity = 'success') => {
        setSnackbar({ open: true, msg, severity });
    };

    const loadQueue = useCallback((forceRefresh = false) => {
        if (!uploadId) { navigate(to('/')); return; }
        if (forceRefresh === true) api.clearReviewQueueCache(uploadId);

        setLoading(true);
        setError(null);
        api.getReviewQueue(uploadId, filterType || null)
            .then(r => {
                setQueue(r.records || r.queue || []);
                setPage(0);
            })
            .catch(e => setError(e.response?.data?.detail || e.message))
            .finally(() => setLoading(false));
    }, [uploadId, filterType]);

    useEffect(() => { loadQueue(); }, [loadQueue]);

    const handleExpand = (rowIndex) => {
        if (expanded === rowIndex) {
            setExpanded(null);
        } else {
            setExpanded(rowIndex);
        }
    };

    const fetchExplanation = (rowIndex, flagType) => {
        if (!enhancedReasons[rowIndex] && !loadingReasons[rowIndex]) {
            setLoadingReasons(prev => ({ ...prev, [rowIndex]: true }));
            const prompt = flagType === 'anomaly'
                ? EXPLAIN_PROMPTS.anomaly
                : EXPLAIN_PROMPTS.low_confidence;

            api.sendChatbotQuery(uploadId, prompt, rowIndex)
                .then(r => {
                    setEnhancedReasons(prev => ({ ...prev, [rowIndex]: r.response }));
                })
                .catch(e => {
                    console.error("Failed to explain item", e);
                    setEnhancedReasons(prev => ({ ...prev, [rowIndex]: "Failed to load explanation." }));
                })
                .finally(() => {
                    setLoadingReasons(prev => ({ ...prev, [rowIndex]: false }));
                });
        }
    };

    const markDecision = (rowIndex, decision) => {
        setPendingDecisions(prev => {
            const next = { ...prev };
            if (next[rowIndex] === decision) delete next[rowIndex];
            else next[rowIndex] = decision;
            return next;
        });
    };

    const confirmSubmit = async () => {
        setBatchSubmitting(true);
        const entries = Object.entries(pendingDecisions);
        let errorCount = 0;

        for (const [rIdx, decision] of entries) {
            try {
                await api.submitReviewDecision(uploadId, {
                    row_index: parseInt(rIdx, 10),
                    decision,
                    rationale: decision === 'CONFIRMED' ? 'Confirmed anomaly' : 'Not an anomaly',
                    corrected_gst_slab: correctedSlabs[rIdx]
                });
            } catch (e) {
                errorCount++;
            }
        }

        setBatchSubmitting(false);
        setIsConfirmOpen(false);

        if (errorCount > 0) {
            showSnackbar(`Submitted, but encountered ${errorCount} errors.`, 'error');
        } else {
            showSnackbar(isDemo
                ? 'Decisions saved to this demo session only. Nothing was submitted.'
                : 'All changes submitted and analytics updated!', 'success');
        }

        setPendingDecisions({});
        setCorrectedSlabs({});
        loadQueue(true); // force cache bust on submit
    };

    const scoreColor = (score) => {
        if (score >= 0.75) return '#F43F5E';
        if (score >= 0.5) return '#F59E0B';
        return '#059669';
    };

    const scoreBg = (score) => {
        if (score >= 0.75) return 'var(--accent-rose-lt)';
        if (score >= 0.5) return 'var(--accent-amber-lt)';
        return 'var(--accent-green-lt)';
    };

    const filteredQueue = queue.filter(r => {
        if (!severityFilter) return true;
        const score = r.anomaly_score ?? 0;
        if (severityFilter === 'high') return score >= 0.75;
        if (severityFilter === 'medium') return score >= 0.5 && score < 0.75;
        if (severityFilter === 'low') return score < 0.5;
        return true;
    });

    const paginatedQueue = rowsPerPage > 0
        ? filteredQueue.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
        : filteredQueue;

    const handleChangePage = (event, newPage) => {
        setPage(newPage);
    };

    const handleChangeRowsPerPage = (event) => {
        setRowsPerPage(parseInt(event.target.value, 10));
        setPage(0);
    };

    return (
        <div>
            {/* MUI Confirm Dialog */}
            <Dialog
                open={isConfirmOpen}
                onClose={() => setIsConfirmOpen(false)}
                maxWidth="xs"
                fullWidth
                TransitionComponent={Fade}
                PaperProps={{ sx: { borderRadius: 3, p: 1 } }}
            >
                <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1, fontWeight: 700, fontSize: '1.1rem' }}>
                    <AlertTriangle size={20} color="#F43F5E" />
                    Confirm Review Changes
                </DialogTitle>
                <DialogContent>
                    <DialogContentText sx={{ fontSize: '0.9rem', lineHeight: 1.6 }}>
                        {isDemo ? (
                            <>
                                Apply your <strong>{Object.keys(pendingDecisions).length}</strong> pending reviews
                                to this demo session? Demo decisions stay in your browser and are never submitted.
                            </>
                        ) : (
                            <>
                                Are you sure you want to permanently submit your{' '}
                                <strong>{Object.keys(pendingDecisions).length}</strong> pending reviews?
                                The underlying analytical dataset and caches will be refreshed.
                            </>
                        )}
                    </DialogContentText>
                    {batchSubmitting && <LinearProgress sx={{ mt: 2 }} />}
                </DialogContent>
                <DialogActions sx={{ px: 3, pb: 2 }}>
                    <Button onClick={() => setIsConfirmOpen(false)} disabled={batchSubmitting} variant="outlined" size="small">
                        Cancel
                    </Button>
                    <Button onClick={confirmSubmit} disabled={batchSubmitting} variant="contained" size="small">
                        {batchSubmitting ? 'Submitting…' : 'Confirm & Submit'}
                    </Button>
                </DialogActions>
            </Dialog>

            {/* MUI Snackbar */}
            <Snackbar
                open={snackbar.open}
                autoHideDuration={4000}
                onClose={() => setSnackbar(p => ({ ...p, open: false }))}
                anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
            >
                <Alert
                    severity={snackbar.severity}
                    variant="standard"
                    onClose={() => setSnackbar(p => ({ ...p, open: false }))}
                    sx={{ fontWeight: 600, boxShadow: 3 }}
                >
                    {snackbar.msg}
                </Alert>
            </Snackbar>

            <div className="page-header">
                <div className="page-header-left">
                    <div className="page-breadcrumb">Review & AI › Review Queue</div>
                    <h1>Review Queue</h1>
                </div>
                <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginTop: 8 }}>
                    <Filter size={15} color="var(--text-muted)" />
                    <Select
                        size="small"
                        value={filterType}
                        onChange={e => { setFilterType(e.target.value); setPage(0); }}
                        displayEmpty
                        sx={{ width: 160, height: 32, fontSize: '0.8rem', fontWeight: 600, backgroundColor: 'var(--bg-card)', color: 'var(--text-primary)', '& fieldset': { borderColor: 'var(--border)' }, '&:hover fieldset': { borderColor: 'var(--border-strong)' }, '&.Mui-focused fieldset': { borderColor: 'var(--accent-green) !important', borderWidth: '1px !important', boxShadow: '0 0 0 3px rgba(5, 150, 105, 0.15)' } }}
                    >
                        <MenuItem value="" sx={{ fontSize: '0.8rem', fontWeight: 500 }}>All Types</MenuItem>
                        <MenuItem value="anomaly" sx={{ fontSize: '0.8rem', fontWeight: 500 }}>Anomaly Flagged</MenuItem>
                        <MenuItem value="low_confidence" sx={{ fontSize: '0.8rem', fontWeight: 500 }}>Low Confidence</MenuItem>
                    </Select>
                    <Select
                        size="small"
                        value={severityFilter}
                        onChange={e => { setSeverityFilter(e.target.value); setPage(0); }}
                        displayEmpty
                        sx={{ width: 140, height: 32, fontSize: '0.8rem', fontWeight: 600, backgroundColor: 'var(--bg-card)', color: 'var(--text-primary)', '& fieldset': { borderColor: 'var(--border)' }, '&:hover fieldset': { borderColor: 'var(--border-strong)' }, '&.Mui-focused fieldset': { borderColor: 'var(--accent-green) !important', borderWidth: '1px !important', boxShadow: '0 0 0 3px rgba(5, 150, 105, 0.15)' } }}
                    >
                        <MenuItem value="" sx={{ fontSize: '0.8rem', fontWeight: 500 }}>All Severities</MenuItem>
                        <MenuItem value="high" sx={{ fontSize: '0.8rem', fontWeight: 500 }}>High Severity</MenuItem>
                        <MenuItem value="medium" sx={{ fontSize: '0.8rem', fontWeight: 500 }}>Medium Severity</MenuItem>
                        <MenuItem value="low" sx={{ fontSize: '0.8rem', fontWeight: 500 }}>Low Severity</MenuItem>
                    </Select>
                    <Button variant="outlined" size="small" onClick={() => loadQueue(true)} sx={{ textTransform: 'none', fontWeight: 600, fontSize: '0.78rem' }}>
                        Refresh
                    </Button>
                    <Tooltip title={Object.keys(pendingDecisions).length === 0 ? 'Mark items first' : `Submit ${Object.keys(pendingDecisions).length} pending reviews`} arrow>
                        <span>
                            <Button
                                variant="contained"
                                size="small"
                                disabled={Object.keys(pendingDecisions).length === 0}
                                onClick={() => setIsConfirmOpen(true)}
                                sx={{ textTransform: 'none', fontWeight: 600, fontSize: '0.78rem' }}
                            >
                                Submit ({Object.keys(pendingDecisions).length})
                            </Button>
                        </span>
                    </Tooltip>
                </div>
            </div>

            <div className="page-body">
                {isDemo && (
                    <Alert severity="info" sx={{ mb: 2 }}>
                        Demo mode: confirm or dismiss flags to see how the review workflow works. Decisions stay
                        in this browser and are never submitted. Saved AI explanations are available for a few rows.
                    </Alert>
                )}
                {error && (
                    <Alert severity="error" sx={{ mb: 2 }}>
                        <AlertTriangle size={16} style={{ display: 'inline', marginRight: 6 }} /> {error}
                    </Alert>
                )}

                {/* KPI Summary */}
                {!loading && queue.length > 0 && (
                    <Fade in>
                        <div className="kpi-grid animate-fade" style={{ gridTemplateColumns: 'repeat(3,1fr)', marginBottom: 20 }}>
                            <div className="kpi-card">
                                <div className="kpi-label">Items in Queue</div>
                                <div className="kpi-value">{filteredQueue.length} {filteredQueue.length < queue.length && <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}> (Filtered)</span>}</div>
                            </div>
                            <div className="kpi-card danger">
                                <div className="kpi-label">High Severity in View</div>
                                <div className="kpi-value" style={{ color: 'var(--accent-rose)' }}>
                                    {filteredQueue.filter(r => (r.anomaly_score ?? 0) >= 0.75).length}
                                </div>
                            </div>
                            <div className="kpi-card amber">
                                <div className="kpi-label">Total View Value</div>
                                <div className="kpi-value" style={{ fontSize: '1.3rem' }}>
                                    {fmtINR(filteredQueue.reduce((s, r) => s + (r.amount ?? 0), 0))}
                                </div>
                            </div>
                        </div>
                    </Fade>
                )}

                {/* Queue Table */}
                {loading ? (
                    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: 450, gap: 2, background: 'var(--bg-card)', borderRadius: 2, border: '1px solid var(--border)' }} className="animate-fade">
                        <div style={{ display: 'flex', position: 'relative', alignItems: 'center', justifyContent: 'center', width: 90, height: 90 }}>
                            <div className="custom-spin-wrapper" style={{ position: 'absolute' }}>
                                <Loader2 size={80} color="var(--accent-blue)" />
                            </div>
                            <div className="custom-ping-wrapper" style={{ position: 'absolute' }}>
                                <Search size={34} color="var(--accent-indigo)" />
                            </div>
                        </div>
                        <Typography variant="h6" sx={{ fontWeight: 800, color: 'var(--text-primary)', mt: 2 }}>Analyzing Transactions...</Typography>
                        <Typography variant="body2" sx={{ color: '#64748B', maxWidth: 350, textAlign: 'center', lineHeight: 1.6 }}>We are deeply cross-referencing your financial data against expected GST slabs and multi-signal fraud models. Hang tight.</Typography>
                    </Box>
                ) : queue.length === 0 ? (
                    <div className="empty-state animate-fade">
                        <div className="empty-state-icon" style={{ background: 'transparent', boxShadow: 'none' }}>
                            <CheckCircle size={48} color="var(--accent-green)" />
                        </div>
                        <h3>Queue is empty</h3>
                        <p>All flagged transactions have been reviewed, or no anomalies were detected.</p>
                    </div>
                ) : filteredQueue.length === 0 ? (
                    <div className="empty-state animate-fade">
                        <div className="empty-state-icon" style={{ background: 'transparent', boxShadow: 'none' }}>
                            <Filter size={48} color="var(--text-muted)" />
                        </div>
                        <h3>No items match your filters</h3>
                        <p>Try adjusting the flag type or severity dropdown settings.</p>
                    </div>
                ) : (
                    <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                        <div className="table-wrap">
                            <table >
                                <thead>
                                    <tr>
                                        <th style={{ width: 70 }}>Score</th>
                                        <th>Transaction</th>
                                        <th style={{ width: 100 }}>Amount</th>
                                        <th style={{ width: 80 }}>GST</th>
                                        <th style={{ width: 120 }}>Flag</th>
                                        <th style={{ width: 100 }}>Status</th>
                                        <th style={{ width: 200, textAlign: 'right' }}>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {paginatedQueue.map((row, idx) => {
                                        const score = row.anomaly_score ?? 0;
                                        const isPending = !!pendingDecisions[row.row_index];

                                        return (
                                            <React.Fragment key={row.row_index ?? idx}>
                                                <tr style={{
                                                    backgroundColor: scoreBg(score),
                                                    borderLeft: isPending
                                                        ? `3px solid ${pendingDecisions[row.row_index] === 'CONFIRMED' ? '#F43F5E' : '#059669'}`
                                                        : '3px solid transparent'
                                                }}>
                                                    <td>
                                                        <span title={`Anomaly score: ${score.toFixed(4)}`} style={{ fontSize: '1.1rem', fontWeight: 800, color: scoreColor(score), cursor: 'help' }}>
                                                            {score.toFixed(2)}
                                                        </span>
                                                    </td>
                                                    <td>
                                                        <div style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: 2 }}>
                                                            {row.description || row.vendor_name || `Transaction #${row.row_index}`}
                                                        </div>
                                                        {row.transaction_date && (
                                                            <div className="text-muted" style={{ fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: 4 }}>
                                                                <Calendar size={11} /> {row.transaction_date?.slice(0, 10)}
                                                            </div>
                                                        )}
                                                    </td>
                                                    <td>
                                                        <span style={{ color: '#3B82F6', fontWeight: 600, fontSize: '0.84rem' }}>
                                                            {fmtINR(row.amount)}
                                                        </span>
                                                    </td>
                                                    <td>
                                                        {row.gst_slab_predicted !== undefined && (
                                                            <span className="chip chip-violet">
                                                                {row.gst_slab_predicted}%
                                                            </span>
                                                        )}
                                                    </td>
                                                    <td>
                                                        {row.flag_type && (
                                                            <span className={row.flag_type === 'anomaly' ? 'chip chip-red' : 'chip chip-amber'}>
                                                                {row.flag_type === 'anomaly' ? 'Anomaly' : 'Low Conf.'}
                                                            </span>
                                                        )}
                                                    </td>
                                                    <td>
                                                        {isPending && (
                                                            <span className={`chip ${pendingDecisions[row.row_index] === 'CONFIRMED' ? 'chip-red' : 'chip-green'}`}>
                                                                {pendingDecisions[row.row_index] === 'CONFIRMED' ? 'Flagging' : 'Clearing'}
                                                            </span>
                                                        )}
                                                    </td>
                                                    <td style={{ textAlign: 'right' }}>
                                                        <div style={{ display: 'flex', gap: 4, justifyContent: 'flex-end', alignItems: 'center' }}>
                                                            {row.flag_type === 'low_confidence' && (
                                                                <Tooltip title="Override GST Slab" arrow placement="top">
                                                                    <Select
                                                                        size="small"
                                                                        value={correctedSlabs[row.row_index] ?? row.gst_slab_predicted ?? ''}
                                                                        onChange={e => setCorrectedSlabs(prev => ({ ...prev, [row.row_index]: Number(e.target.value) }))}
                                                                        sx={{ height: 26, width: 68, fontSize: '0.65rem', fontWeight: 600, backgroundColor: 'var(--bg-card)', color: 'var(--text-primary)', '& fieldset': { borderColor: 'var(--border)' }, '&:hover fieldset': { borderColor: 'var(--border-strong)' }, '&.Mui-focused fieldset': { borderColor: 'var(--accent-green) !important', borderWidth: '1px !important', boxShadow: '0 0 0 3px rgba(5, 150, 105, 0.15)' } }}
                                                                    >
                                                                        <MenuItem value={0} sx={{ fontSize: '0.65rem', fontWeight: 500 }}>0%</MenuItem>
                                                                        <MenuItem value={5} sx={{ fontSize: '0.65rem', fontWeight: 500 }}>5%</MenuItem>
                                                                        <MenuItem value={18} sx={{ fontSize: '0.65rem', fontWeight: 500 }}>18%</MenuItem>
                                                                        <MenuItem value={40} sx={{ fontSize: '0.65rem', fontWeight: 500 }}>40%</MenuItem>
                                                                    </Select>
                                                                </Tooltip>
                                                            )}
                                                            <Tooltip title="Mark as not an anomaly" arrow placement="top">
                                                                <button
                                                                    className={`btn btn-icon ${pendingDecisions[row.row_index] === 'REJECTED' ? 'btn-success' : 'btn-secondary'}`}
                                                                    onClick={() => markDecision(row.row_index, 'REJECTED')}
                                                                >
                                                                    <CheckCircle size={14} />
                                                                </button>
                                                            </Tooltip>
                                                            <Tooltip title="Confirm as anomaly" arrow placement="top">
                                                                <button
                                                                    className={`btn btn-icon ${pendingDecisions[row.row_index] === 'CONFIRMED' ? 'btn-danger' : 'btn-secondary'}`}
                                                                    onClick={() => markDecision(row.row_index, 'CONFIRMED')}
                                                                >
                                                                    <XCircle size={14} />
                                                                </button>
                                                            </Tooltip>
                                                            <Tooltip title="View full details" arrow placement="top">
                                                                <button
                                                                    className="btn btn-icon btn-secondary"
                                                                    style={{ color: expanded === row.row_index ? '#059669' : '' }}
                                                                    onClick={() => handleExpand(row.row_index)}
                                                                >
                                                                    <Eye size={14} />
                                                                </button>
                                                            </Tooltip>
                                                        </div>
                                                    </td>
                                                </tr>

                                                {/* Expanded details row */}
                                                {expanded === row.row_index && (
                                                    <tr style={{ background: 'var(--bg-primary)' }}>
                                                        <td colSpan={7} style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)' }}>
                                                            <div className="card-glass">
                                                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
                                                                    {Object.entries(row)
                                                                        .filter(([k]) => [
                                                                            'transaction_id', 'transaction_date', 'amount', 'currency',
                                                                            'description', 'vendor_name', 'category', 'gst_slab_predicted',
                                                                            'gst_confidence', 'gst_slab_final', 'review_status'
                                                                        ].includes(k))
                                                                        .map(([k, v]) => (
                                                                            <div key={k}>
                                                                                <div style={{ fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: '0.07em', color: '#94A3B8', fontWeight: 700, marginBottom: 2 }}>{k}</div>
                                                                                <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>{typeof v === 'number' ? v.toLocaleString() : String(v ?? '—')}</div>
                                                                            </div>
                                                                        ))}
                                                                </div>
                                                                {row.anomaly_reasons && (
                                                                    <div style={{ marginTop: 16, paddingTop: 16, borderTop: '1px dashed var(--border)' }}>
                                                                        <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#F43F5E', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                                                                            <AlertTriangle size={14} /> Anomaly Reasons (Raw)
                                                                        </div>
                                                                        <ul style={{ margin: 0, paddingLeft: 20, fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                                                                            {(Array.isArray(row.anomaly_reasons) ? row.anomaly_reasons : [row.anomaly_reasons]).map((r, i) => (
                                                                                <li key={i}>{r}</li>
                                                                            ))}
                                                                        </ul>
                                                                    </div>
                                                                )}

                                                                <div style={{ marginTop: 16, paddingTop: 16, borderTop: '1px dashed var(--border)' }}>
                                                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                                                                        <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--accent-indigo)', display: 'flex', alignItems: 'center', gap: 6 }}>
                                                                            <Sparkles size={14} /> AI Enhanced Context
                                                                        </div>
                                                                        {!enhancedReasons[row.row_index] && !loadingReasons[row.row_index] && (
                                                                            <Button
                                                                                variant="outlined"
                                                                                size="small"
                                                                                startIcon={<Sparkles size={14} />}
                                                                                onClick={() => fetchExplanation(row.row_index, row.flag_type)}
                                                                                sx={{ textTransform: 'none', fontWeight: 600, fontSize: '0.7rem', padding: '2px 8px', borderColor: 'var(--accent-indigo)', color: 'var(--accent-indigo)' }}
                                                                            >
                                                                                Explain with AI
                                                                            </Button>
                                                                        )}
                                                                    </div>
                                                                    {loadingReasons[row.row_index] ? (
                                                                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                                                                            <Loader2 size={14} className="spin" /> Generating explanation...
                                                                        </div>
                                                                    ) : enhancedReasons[row.row_index] ? (
                                                                        <div style={{ fontSize: '0.85rem', color: 'var(--text-primary)', lineHeight: 1.5, background: 'var(--bg-primary)', padding: 12, borderRadius: 6, border: '1px solid var(--border)' }}>
                                                                            <MarkdownMessage>{enhancedReasons[row.row_index]}</MarkdownMessage>
                                                                        </div>
                                                                    ) : (
                                                                        <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Click the button above to generate contextual data using the LLM.</div>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                )}
                                            </React.Fragment>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                        <TablePagination
                            rowsPerPageOptions={[5, 10, 25, 50, 100, { label: 'All', value: -1 }]}
                            component="div"
                            count={filteredQueue.length}
                            rowsPerPage={rowsPerPage}
                            page={page}
                            onPageChange={handleChangePage}
                            onRowsPerPageChange={handleChangeRowsPerPage}
                            sx={{
                                borderTop: '1px solid var(--border)',
                                backgroundColor: 'var(--bg-primary)',
                                color: 'var(--text-primary)',
                                '& .MuiTablePagination-selectIcon': { color: 'var(--text-muted)' }
                            }}
                        />
                    </div>
                )}
            </div>
        </div>
    );
} 
