import React, { useState } from 'react';
import { X, RotateCcw, AlertTriangle, CheckCircle2, Shield, Loader2, BookOpen, ExternalLink } from 'lucide-react';
import { triggerAuthorizedDeploymentRetry } from '../../services/endpointObservabilityService';

export default function RetryRollbackModal({
  isOpen,
  mode = 'retry', // 'retry' | 'rollback'
  targetItem = null,
  onClose,
  onSuccess,
  role = 'superadmin',
  tenantId = 'NSK-GROUPS-001'
}) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ text: '', isError: false });

  if (!isOpen || !targetItem) return null;

  const isSuperAdmin = role === 'superadmin';

  const handleRetrySubmit = async (e) => {
    e.preventDefault();
    if (!isSuperAdmin) {
      setFeedback({ text: 'Access Denied: Only Super Admin has authorization to trigger deployment retries.', isError: true });
      return;
    }

    setIsSubmitting(true);
    setFeedback({ text: '', isError: false });

    try {
      const res = await triggerAuthorizedDeploymentRetry(targetItem.deploymentId || targetItem.installationId, {
        tenantId,
        role
      });
      setFeedback({ text: `Retry queued successfully for ${targetItem.hostname || targetItem.targetHostname}!`, isError: false });
      setTimeout(() => {
        if (onSuccess) onSuccess();
        onClose();
      }, 1500);
    } catch (err) {
      // In dev sandbox mode or if backend endpoint pending
      setFeedback({
        text: `Backend Endpoint Dependency Pending (Member 3): POST /api/v1/observability/deployments/${targetItem.deploymentId || targetItem.installationId}/retry`,
        isError: true
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose} style={{ zIndex: 120 }}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '540px' }}>
        {/* Modal Header */}
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {mode === 'retry' ? <RotateCcw size={18} color="#00D6D0" /> : <BookOpen size={18} color="#A78BFA" />}
            <h3 className="modal-title" style={{ fontSize: '1rem', color: '#F1F5F9' }}>
              {mode === 'retry' ? 'Authorized Deployment Retry (Section 4.8)' : 'Operational Rollback Runbook (Section 4.9)'}
            </h3>
          </div>
          <button className="btn btn-secondary" style={{ padding: '6px' }} onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        {/* Modal Body */}
        {mode === 'retry' ? (
          <form onSubmit={handleRetrySubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ padding: '12px 14px', background: '#0B1423', borderRadius: '8px', border: '1px solid #24364D', fontSize: '0.78rem' }}>
              <div>Target Host: <strong style={{ color: '#F1F5F9' }}>{targetItem.hostname || targetItem.targetHostname}</strong></div>
              <div>Deployment ID: <code style={{ color: '#00D6D0' }}>{targetItem.deploymentId || targetItem.installationId}</code></div>
              <div>Target Version: <span style={{ color: '#94A3B8' }}>v{targetItem.version || targetItem.attemptedVersion}</span></div>
            </div>

            <div style={{ fontSize: '0.76rem', color: '#94A3B8', lineHeight: 1.5 }}>
              Triggering this action dispatches an authorized retry job to Member 3's deployment scheduler.
              Duplicate submissions are guarded by unique client idempotency tokens.
            </div>

            {feedback.text && (
              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: '6px',
                  fontSize: '0.76rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  background: feedback.isError ? 'rgba(239, 68, 68, 0.15)' : 'rgba(16, 185, 129, 0.15)',
                  color: feedback.isError ? '#EF4444' : '#10B981',
                  border: `1px solid ${feedback.isError ? 'rgba(239, 68, 68, 0.4)' : 'rgba(16, 185, 129, 0.4)'}`
                }}
              >
                {feedback.isError ? <AlertTriangle size={15} /> : <CheckCircle2 size={15} />}
                <span>{feedback.text}</span>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '6px' }}>
              <button type="button" className="btn btn-secondary" onClick={onClose} disabled={isSubmitting}>
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="btn btn-primary"
                style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
              >
                {isSubmitting ? <Loader2 size={14} className="animate-spin" /> : <RotateCcw size={14} />}
                <span>{isSubmitting ? 'Queueing Retry...' : 'Confirm Authorized Retry'}</span>
              </button>
            </div>
          </form>
        ) : (
          /* Mode: Rollback Information */
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', fontSize: '0.78rem' }}>
            <div style={{ padding: '12px 14px', background: '#0B1423', borderRadius: '8px', border: '1px solid #24364D' }}>
              <div style={{ color: '#A78BFA', fontWeight: 700, marginBottom: '4px' }}>
                Operational Ownership Notice
              </div>
              <div style={{ color: '#94A3B8', lineHeight: 1.5 }}>
                In accordance with NiteOps enterprise boundaries, active binary rollbacks and service uninstallation scripts belong to <strong>Member 1 (Fleet Management &amp; Operational Owner)</strong>.
              </div>
            </div>

            <div style={{ fontWeight: 600, color: '#F1F5F9' }}>
              Documented PowerShell Rollback Procedure:
            </div>
            <pre
              style={{
                margin: 0,
                padding: '12px',
                background: '#0B1423',
                borderRadius: '6px',
                border: '1px solid #1E2D40',
                color: '#38BDF8',
                fontSize: '0.72rem',
                fontFamily: 'monospace',
                overflowX: 'auto',
                lineHeight: 1.5
              }}
            >
{`Stop-Service -Name NitechSparkMonitoringAgent -Force
Copy-Item -Path "C:\\Program Files\\PartumSolutions\\MonitoringAgent\\backup\\*" -Destination "C:\\Program Files\\PartumSolutions\\MonitoringAgent\\" -Force
Start-Service -Name NitechSparkMonitoringAgent
(Invoke-RestMethod -Uri "http://localhost:9182/health").status`}
            </pre>

            <div style={{ fontSize: '0.74rem', color: '#64748B' }}>
              Reference: <code style={{ color: '#00D6D0' }}>docs/DEPLOYMENT_AND_ROLLBACK.md</code>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '6px' }}>
              <button type="button" className="btn btn-primary" onClick={onClose}>
                Close
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
