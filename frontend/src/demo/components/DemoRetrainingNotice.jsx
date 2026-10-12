import React from 'react';
import { RotateCcw, Lock } from 'lucide-react';
import ContactAdminPopover from '../../components/ContactAdminPopover';

/** Shown at /demo/retraining instead of the real retraining page. */
export default function DemoRetrainingNotice() {
    return (
        <div>
            <div className="page-header">
                <div className="page-header-left">
                    <div className="page-breadcrumb">MLOps</div>
                    <h1>Model Retraining</h1>
                </div>
            </div>
            <div className="page-body">
                <div className="card animate-fade" style={{ maxWidth: 620, textAlign: 'center', padding: '40px 32px', margin: '0 auto' }}>
                    <div style={{
                        width: 56, height: 56, borderRadius: '50%', margin: '0 auto 16px',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        background: 'var(--bg-primary)', border: '1px solid var(--border)',
                    }}>
                        <RotateCcw size={24} color="var(--text-muted)" />
                    </div>
                    <h3 style={{ marginBottom: 10, display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                        <Lock size={16} /> Not available in the demo
                    </h3>
                    <p style={{ fontSize: '0.86rem', lineHeight: 1.65, marginBottom: 18 }}>
                        In the full product, confirmed review decisions feed back into the GST classifiers and
                        administrators can retrain and promote models from this page. The demo runs entirely on
                        saved sample data, so it never touches the production models.
                    </p>
                    <ContactAdminPopover className="btn btn-primary">Request access</ContactAdminPopover>
                </div>
            </div>
        </div>
    );
}
