import React, { useState } from 'react';
import { Popover, Snackbar, Alert, IconButton, Tooltip } from '@mui/material';
import { Mail, Copy, Check, ExternalLink } from 'lucide-react';
import { ADMIN_CONTACT_EMAIL, accessRequestMailto, accessRequestGmail } from '../config/contact';

async function copyText(text) {
    if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        return;
    }
    // Fallback for non-secure contexts / older browsers
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    if (!ok) throw new Error('copy failed');
}

/**
 * Trigger button that opens a popover with the admin email (mailto link),
 * a copy-to-clipboard button and a Gmail web-compose fallback.
 * - children:  trigger content (defaults to "Contact your administrator")
 * - className: trigger styling ('link-button' inline link, or e.g. 'btn btn-primary')
 * - placement: 'top' opens above the trigger, 'bottom' below it
 */
export default function ContactAdminPopover({
    children = 'Contact your administrator',
    className = 'link-button',
    placement = 'top',
}) {
    const [anchorEl, setAnchorEl] = useState(null);
    const [copied, setCopied] = useState(false);
    const [snack, setSnack] = useState({ open: false, msg: '', severity: 'success' });
    const open = Boolean(anchorEl);

    const handleCopy = async () => {
        try {
            await copyText(ADMIN_CONTACT_EMAIL);
            setCopied(true);
            setSnack({ open: true, msg: 'Email copied to clipboard', severity: 'success' });
            setTimeout(() => setCopied(false), 2000);
        } catch {
            setSnack({ open: true, msg: 'Could not copy — please copy the address manually', severity: 'error' });
        }
    };

    return (
        <>
            <button
                type="button"
                onClick={e => setAnchorEl(e.currentTarget)}
                aria-haspopup="dialog"
                aria-expanded={open}
                aria-controls={open ? 'contact-admin-popover' : undefined}
                className={className}
            >
                {children}
            </button>

            <Popover
                id="contact-admin-popover"
                open={open}
                anchorEl={anchorEl}
                onClose={() => setAnchorEl(null)}
                anchorOrigin={{ vertical: placement === 'top' ? 'top' : 'bottom', horizontal: 'center' }}
                transformOrigin={{ vertical: placement === 'top' ? 'bottom' : 'top', horizontal: 'center' }}
                slotProps={{
                    paper: {
                        role: 'dialog',
                        'aria-label': 'Administrator contact',
                        sx: {
                            ...(placement === 'top' ? { mb: 1 } : { mt: 1 }),
                            p: 2,
                            width: 300,
                            maxWidth: 'calc(100vw - 32px)',
                            borderRadius: 'var(--radius-lg)',
                            background: 'var(--bg-card)',
                            border: '1px solid var(--border)',
                            boxShadow: 'var(--shadow-lg)',
                            color: 'var(--text-primary)',
                        },
                    },
                }}
            >
                <div style={{
                    fontSize: '0.68rem', fontWeight: 700, textTransform: 'uppercase',
                    letterSpacing: '0.08em', color: 'var(--text-muted)', marginBottom: 6,
                }}>
                    Request access
                </div>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: 12 }}>
                    Auditron is invite-only. Email the administrator to request an account.
                </p>
                <div style={{
                    display: 'flex', alignItems: 'center', gap: 8,
                    padding: '8px 10px',
                    background: 'var(--bg-primary)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius-md)',
                }}>
                    <Mail size={15} color="var(--accent-green)" style={{ flexShrink: 0 }} aria-hidden="true" />
                    <a
                        href={accessRequestMailto()}
                        style={{
                            flex: 1, minWidth: 0, fontSize: '0.82rem', fontWeight: 600,
                            color: 'var(--accent-green)', textDecoration: 'none',
                            overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                        }}
                    >
                        {ADMIN_CONTACT_EMAIL}
                    </a>
                    <Tooltip title={copied ? 'Copied!' : 'Copy email'} arrow>
                        <IconButton
                            size="small"
                            onClick={handleCopy}
                            aria-label="Copy administrator email"
                            sx={{ color: copied ? 'var(--accent-green)' : 'var(--text-muted)' }}
                        >
                            {copied ? <Check size={15} /> : <Copy size={15} />}
                        </IconButton>
                    </Tooltip>
                </div>
                <a
                    href={accessRequestGmail()}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                        display: 'inline-flex', alignItems: 'center', gap: 5, marginTop: 10,
                        fontSize: '0.74rem', fontWeight: 600, color: 'var(--text-muted)',
                    }}
                >
                    <ExternalLink size={12} aria-hidden="true" /> Open in Gmail instead
                </a>
            </Popover>

            <Snackbar
                open={snack.open}
                autoHideDuration={2500}
                onClose={() => setSnack(s => ({ ...s, open: false }))}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
            >
                <Alert
                    severity={snack.severity}
                    onClose={() => setSnack(s => ({ ...s, open: false }))}
                    sx={{ fontWeight: 600, boxShadow: 3 }}
                >
                    {snack.msg}
                </Alert>
            </Snackbar>
        </>
    );
}
