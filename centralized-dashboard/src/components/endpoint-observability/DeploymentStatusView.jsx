import React from 'react';
import { CheckCircle2, AlertTriangle, Clock, RefreshCw, Layers, ShieldAlert, ArrowUpRight } from 'lucide-react';

export default function DeploymentStatusView({
  data,
  isLoading = false,
  error = null,
  onOpenRetryModal,
  onOpenRollbackModal
}) {
  if (isLoading) {
    return (
      <div style={cardStyle}>
        <div style={{ color: '#64748B', fontSize: '0.84rem' }}>Fetching active and historical deployment campaign states...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={cardStyle}>
        <div style={{ color: '#EF4444', fontSize: '0.84rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <AlertTriangle size={16} />
          <span>Deployment telemetry unavailable: {error.message || 'Service offline'}</span>
        </div>
      </div>
    );
  }

  const deployments = data?.deployments || [];
  const inProgressCount = data?.inProgressCount ?? deployments.filter((d) => d.status === 'in_progress').length;
  const pendingCount = data?.pendingCount ?? deployments.filter((d) => d.status === 'pending').length;
  const successfulCount = deployments.filter((d) => d.status === 'successful').length;
  const failedCount = deployments.filter((d) => d.status === 'failed').length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* 4 Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px' }}>
        <div style={statBoxStyle}>
          <div style={{ fontSize: '0.7rem', color: '#64748B', fontWeight: 600 }}>TOTAL DEPLOYMENTS</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#00D6D0', margin: '4px 0' }}>
            {deployments.length}
          </div>
          <div style={{ fontSize: '0.72rem', color: '#94A3B8' }}>Distribution jobs logged</div>
        </div>

        <div style={statBoxStyle}>
          <div style={{ fontSize: '0.7rem', color: '#64748B', fontWeight: 600 }}>IN PROGRESS</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: inProgressCount > 0 ? '#00D6D0' : '#64748B', margin: '4px 0' }}>
            {inProgressCount}
          </div>
          <div style={{ fontSize: '0.72rem', color: '#94A3B8' }}>Active package transfers</div>
        </div>

        <div style={statBoxStyle}>
          <div style={{ fontSize: '0.7rem', color: '#64748B', fontWeight: 600 }}>SUCCESSFUL</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#10B981', margin: '4px 0' }}>
            {successfulCount}
          </div>
          <div style={{ fontSize: '0.72rem', color: '#94A3B8' }}>Verified service starts</div>
        </div>

        <div style={statBoxStyle}>
          <div style={{ fontSize: '0.7rem', color: '#64748B', fontWeight: 600 }}>FAILED OUTCOMES</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: failedCount > 0 ? '#EF4444' : '#10B981', margin: '4px 0' }}>
            {failedCount}
          </div>
          <div style={{ fontSize: '0.72rem', color: failedCount > 0 ? '#EF4444' : '#94A3B8' }}>
            {failedCount > 0 ? 'Retry / Diagnosis needed' : 'Zero failures'}
          </div>
        </div>
      </div>

      {/* Deployment Status Table */}
      <div style={cardStyle}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Layers size={18} color="#00D6D0" />
            <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#F1F5F9', margin: 0 }}>
              Deployment Campaigns &amp; Delivery Progress
            </h3>
          </div>
          <p style={{ fontSize: '0.74rem', color: '#64748B', margin: '4px 0 0 0' }}>
            Delivery tracking for installer bundles, versions, execution progress, and authorized operational actions.
          </p>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #24364D', color: '#64748B' }}>
                <th style={{ padding: '8px 10px' }}>DEPLOYMENT ID</th>
                <th style={{ padding: '8px 10px' }}>PACKAGE &amp; VERSION</th>
                <th style={{ padding: '8px 10px' }}>TARGET ENDPOINT</th>
                <th style={{ padding: '8px 10px' }}>STATUS</th>
                <th style={{ padding: '8px 10px' }}>PROGRESS</th>
                <th style={{ padding: '8px 10px' }}>OUTCOME / ERROR</th>
                <th style={{ padding: '8px 10px', textAlign: 'right' }}>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {deployments.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ padding: '24px', textAlign: 'center', color: '#64748B' }}>
                    No deployment records found.
                  </td>
                </tr>
              ) : (
                deployments.map((dep) => {
                  const isSuccess = dep.status === 'successful';
                  const isFailed = dep.status === 'failed';
                  const isInProgress = dep.status === 'in_progress';
                  const isPending = dep.status === 'pending';
                  const statusColor = isSuccess ? '#10B981' : isFailed ? '#EF4444' : isInProgress ? '#00D6D0' : '#F59E0B';

                  return (
                    <tr key={dep.deploymentId} style={{ borderBottom: '1px solid rgba(36, 54, 77, 0.4)' }}>
                      <td style={{ padding: '10px 10px', color: '#00D6D0', fontFamily: 'monospace', fontWeight: 600 }}>
                        {dep.deploymentId}
                      </td>
                      <td style={{ padding: '10px 10px' }}>
                        <div style={{ color: '#F1F5F9', fontWeight: 500 }}>{dep.packageName}</div>
                        <div style={{ fontSize: '0.68rem', color: '#94A3B8', fontFamily: 'monospace' }}>v{dep.version}</div>
                      </td>
                      <td style={{ padding: '10px 10px' }}>
                        <div style={{ color: '#F1F5F9', fontWeight: 600 }}>{dep.targetHostname}</div>
                        <div style={{ fontSize: '0.68rem', color: '#64748B', fontFamily: 'monospace' }}>{dep.targetEndpointId}</div>
                      </td>
                      <td style={{ padding: '10px 10px' }}>
                        <span
                          style={{
                            padding: '3px 8px',
                            borderRadius: '10px',
                            fontSize: '0.7rem',
                            fontWeight: 700,
                            background: `${statusColor}20`,
                            color: statusColor,
                            border: `1px solid ${statusColor}40`
                          }}
                        >
                          {dep.status ? dep.status.replace('_', ' ').toUpperCase() : 'UNKNOWN'}
                        </span>
                      </td>
                      <td style={{ padding: '10px 10px', minWidth: '110px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <div style={{ flex: 1, height: '6px', background: '#0B1423', borderRadius: '3px', overflow: 'hidden' }}>
                            <div
                              style={{
                                width: `${dep.progressPercent || 0}%`,
                                height: '100%',
                                background: statusColor,
                                borderRadius: '3px'
                              }}
                            />
                          </div>
                          <span style={{ fontSize: '0.7rem', color: '#94A3B8', width: '32px' }}>
                            {dep.progressPercent || 0}%
                          </span>
                        </div>
                      </td>
                      <td style={{ padding: '10px 10px', fontSize: '0.72rem', maxWidth: '240px' }}>
                        {dep.outcomeMessage ? (
                          <div style={{ color: isFailed ? '#EF4444' : '#94A3B8' }}>{dep.outcomeMessage}</div>
                        ) : (
                          <span style={{ color: '#64748B' }}>Awaiting execution</span>
                        )}
                        {dep.errorCode && (
                          <span style={{ color: '#EF4444', fontFamily: 'monospace', fontWeight: 600 }}>
                            [{dep.errorCode}]
                          </span>
                        )}
                      </td>
                      <td style={{ padding: '10px 10px', textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: '6px' }}>
                          {isFailed && onOpenRetryModal && (
                            <button
                              type="button"
                              onClick={() => onOpenRetryModal(dep)}
                              style={{
                                padding: '4px 8px',
                                background: 'rgba(239, 68, 68, 0.15)',
                                border: '1px solid rgba(239, 68, 68, 0.4)',
                                borderRadius: '4px',
                                color: '#EF4444',
                                fontSize: '0.7rem',
                                fontWeight: 700,
                                cursor: 'pointer'
                              }}
                              title="Authorized Deployment Retry (Section 4.8)"
                            >
                              Retry
                            </button>
                          )}
                          {onOpenRollbackModal && (
                            <button
                              type="button"
                              onClick={() => onOpenRollbackModal(dep)}
                              style={{
                                padding: '4px 8px',
                                background: '#101D30',
                                border: '1px solid #24364D',
                                borderRadius: '4px',
                                color: '#94A3B8',
                                fontSize: '0.7rem',
                                cursor: 'pointer'
                              }}
                              title="Inspect Rollback Runbook (Section 4.9)"
                            >
                              Rollback Info
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

const cardStyle = {
  background: '#14243A',
  border: '1px solid #24364D',
  borderRadius: '10px',
  padding: '20px',
  display: 'flex',
  flexDirection: 'column',
  gap: '16px'
};

const statBoxStyle = {
  background: '#14243A',
  border: '1px solid #24364D',
  borderRadius: '10px',
  padding: '16px',
  display: 'flex',
  flexDirection: 'column'
};
