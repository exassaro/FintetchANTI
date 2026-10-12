import React from 'react';
import { Link } from 'react-router-dom';
import { Chip, Button, Tooltip } from '@mui/material';
import { LogOut } from 'lucide-react';
import { clearDemoSession } from '../demoStorage';

/** Top-bar right side in demo mode (replaces the user chip + sign out). */
export default function DemoActions() {
    return (
        <>
            <Chip
                size="small"
                label="DEMO"
                sx={{
                    height: 24, fontSize: '0.62rem', fontWeight: 800, letterSpacing: '0.08em',
                    background: 'var(--accent-amber-lt)', color: 'var(--text-primary)',
                    border: '1px solid var(--accent-amber-border)',
                }}
            />
            <Tooltip title="Leave the demo and return to sign in" arrow placement="bottom">
                <Button
                    component={Link}
                    to="/"
                    onClick={clearDemoSession}
                    variant="outlined"
                    size="small"
                    startIcon={<LogOut size={13} />}
                    sx={{
                        borderColor: 'var(--border)',
                        color: 'var(--text-muted)',
                        fontWeight: 500,
                        fontSize: '0.75rem',
                        textTransform: 'none',
                        minWidth: 'auto',
                        px: 1.5, py: 0.4,
                        '&:hover': {
                            borderColor: 'var(--accent-green)',
                            color: 'var(--accent-green)',
                            background: 'var(--accent-green-lt)',
                        },
                    }}
                >
                    Exit demo
                </Button>
            </Tooltip>
        </>
    );
}
