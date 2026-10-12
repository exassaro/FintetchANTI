import React from 'react';
import { Link } from 'react-router-dom';
import { FlaskConical } from 'lucide-react';
import ContactAdminPopover from '../../components/ContactAdminPopover';
import { clearDemoSession } from '../demoStorage';

/** Persistent strip shown above the top bar on every demo page. */
export default function DemoBanner() {
    return (
        <div className="demo-banner" role="status">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <FlaskConical size={14} color="var(--accent-amber)" aria-hidden="true" />
                Demo mode · sample data · nothing is saved
            </span>
            <span className="demo-banner-sep" aria-hidden="true">|</span>
            <span style={{ display: 'inline-flex', gap: 14 }}>
                <Link to="/" onClick={clearDemoSession}>Exit demo</Link>
                <ContactAdminPopover placement="bottom">Request access</ContactAdminPopover>
            </span>
        </div>
    );
}
