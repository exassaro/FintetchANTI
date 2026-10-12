import React from 'react';
import { Chip, Button, Avatar, Tooltip, Box } from '@mui/material';
import { LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

/** Top-bar user chip + sign out button for the authenticated app. */
export default function AccountActions() {
    const { user, logout } = useAuth();

    return (
        <>
            {user && (
                <Tooltip title={`${user.username}${user.is_admin ? ' (Administrator)' : ''}`} arrow placement="bottom">
                    <Chip
                        size="small"
                        avatar={
                            <Avatar sx={{
                                width: 22, height: 22,
                                background: 'linear-gradient(135deg, #059669, #10B981)',
                                fontSize: '0.65rem',
                                fontWeight: 700,
                            }}>
                                {user.username?.charAt(0).toUpperCase()}
                            </Avatar>
                        }
                        label={
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                {user.username}
                                {user.is_admin && (
                                    <Chip
                                        label="ADMIN"
                                        size="small"
                                        sx={{
                                            height: 16, fontSize: '0.55rem',
                                            fontWeight: 800,
                                            background: '#EEF2FF', color: '#6366F1',
                                            '& .MuiChip-label': { px: 0.6 },
                                        }}
                                    />
                                )}
                            </Box>
                        }
                        sx={{
                            background: 'var(--bg-primary)',
                            border: '1px solid var(--border)',
                            color: 'var(--text-secondary)',
                            fontWeight: 500,
                            fontSize: '0.78rem',
                            height: 30,
                        }}
                    />
                </Tooltip>
            )}

            <Tooltip title="Sign out of your account" arrow placement="bottom">
                <Button
                    variant="outlined"
                    size="small"
                    onClick={logout}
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
                            borderColor: 'var(--accent-rose)',
                            color: 'var(--accent-rose)',
                            background: 'var(--accent-rose-lt)',
                        },
                    }}
                >
                    Sign Out
                </Button>
            </Tooltip>
        </>
    );
}
