import React from 'react';
import { AlertTriangle, ShieldAlert, RotateCcw, XCircle } from 'lucide-react';

export default function InstallationFailureView({
  data,
  isLoading = false,
  error = null,
  onOpenRetryModal
}) {
  if (isLoading) {
    return (
      <div style={cardStyle}>
        <div style={{ color: '#64748B', fontSize: '0.84rem' }}>Gathering installation failure telemetry and error diagnostics...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={cardStyle}>
        <div style={{ color: '#EF4444', fontSize: '0.84rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <AlertTriangle size={16} />
          <span>Failure analytics unavailable: {error.message || 'Service offline'}</span>
        </div>
      </div>
    );
  }

  const totalFailed = data?.totalFailed ?? 0;
  const failureRate = data?.failureRatePercent ?? 0;
  const recentFailures = data?.recentFailureRecords || [];
  const failuresByCategory = data?.failuresByCategory || [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* 2 Big Summary Metric Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '14px' }}>
        <div style={statBoxStyle}>
          <div style={{ fontSize: '0.7rem', color: '#64748B', fontWeight: 600 }}>TOTAL FAILED INSTALLATIONS</div>
          <div style={{ fontSize: '2rem', fontWeight: 800, color: totalFailed > 0 ? '#EF4444' : '#10B981', margin: '4px 0' }}>
            {totalFailed}
          </div>
          <div style={{ fontSize: '0.72rem', color: totalFailed > 0 ? '#EF4444' : '#94A3B8' }}>
            {totalFailed > 0 ? 'Action required to remediate' : 'Zero deployment failures'}
          </div>
        </div>

        <div style={statBoxStyle}>
          <div style={{ fontSize: '0.7rem', color: '#64748B', fontWeight: 600 }}>OVERALL FAILURE RATE</div>
          <div style={{ fontSize: '2rem', fontWeight: 800, color: failureRate > 10 ? '#EF4444' : '#F59E0B', margin: '4px 0' }}>
            {failureRate}%
          </div>
          <div style={{ fontSize: '0.72rem', color: '#94A3B8' }}>Failed deployments / total initiated</div>
        </div>
      </div>

      {/* Root Cause Category Distribution */}
      {failuresByCategory.length > 0 && (
        <div style={cardStyle}>
          <div>
            <h3 style={{ fontSize: '0.94rem', fontWeight: 700, color: '#F1F5F9', margin: 0 }}>
              Installation Failure Root Causes
            </h3>
            <p style={{ fontSize: '0.74rem', color: '#64748B', margin: '4px 0 0 0' }}>
              Breakdown of installation failures classified by backend diagnostic telemetry.
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '10px' }}>
            {failuresByCategory.map((cat) => (
              <div
                key={cat.category}
                style={{
                  padding: '12px 14px',
                  background: '#0B1423',
                  borderRadius: '8px',
                  border: '1px solid #24364D'
                }}
              >
                <div style={{ fontSize: '0.74rem', color: '#94A3B8', fontWeight: 600 }}>{cat.category}</div>
                <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#EF4444', margin: '4px 0' }}>
                  {cat.count} <span style={{ fontSize: '0.74rem', color: '#64748B' }}>({cat.percentage}%)</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Failure Diagnostic Table */}
      <div style={cardStyle}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <AlertTriangle size={18} color="#EF4444" />
            <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#F1F5F9', margin: 0 }}>
              Failed Installation Records &amp; Diagnostic Logs
            </h3>
          </div>
          <p style={{ fontSize: '0.74rem', color: '#64748B', margin: '4px 0 0 0' }}>
            Detailed error messages, error codes, and authorized retry actions for failed endpoints.
          </p>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #24364D', color: '#64748B' }}>
                <th style={{ padding: '8px 10px' }}>INSTALLATION ID</th>
                <th style={{ padding: '8px 10px' }}>TARGET HOSTNAME</th>
                <th style={{ padding: '8px 10px' }}>VERSION</th>
                <th style={{ padding: '8px 10px' }}>ERROR CODE</th>
                <th style={{ padding: '8px 10px' }}>ROOT CAUSE</th>
                <th style={{ padding: '8px 10px' }}>ERROR DETAILS</th>
                <th style={{ padding: '8px 10px', textAlign: 'right' }}>REMEDIATION</th>
              </tr>
            </thead>
            <tbody>
              {recentFailures.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ padding: '24px', textAlign: 'center', color: '#64748B' }}>
                    No failed installation records. All endpoints healthy.
                  </td>
                </tr>
              ) : (
                recentFailures.map((fail) => (
                  <tr key={fail.installationId} style={{ borderBottom: '1px solid rgba(36, 54, 77, 0.4)' }}>
                    <td style={{ padding: '10px 10px', color: '#00D6D0', fontFamily: 'monospace' }}>
                      {fail.installationId}
                    </td>
                    <td style={{ padding: '10px 10px', fontWeight: 600, color: '#F1F5F9' }}>
                      {fail.hostname}
                    </td>
                    <td style={{ padding: '10px 10px', fontFamily: 'monospace', color: '#94A3B8' }}>
                      v{fail.attemptedVersion}
                    </td>
                    <td style={{ padding: '10px 10px' }}>
                      <span style={{ color: '#EF4444', fontFamily: 'monospace', fontWeight: 700, fontSize: '0.72rem' }}>
                        {fail.errorCode}
                      </span>
                    </td>
                    <td style={{ padding: '10px 10px', color: '#F59E0B', fontWeight: 600 }}>
                      {fail.rootCauseCategory}
                    </td>
                    <td style={{ padding: '10px 10px', color: '#94A3B8', fontSize: '0.72rem', maxWidth: '260px' }}>
                      {fail.errorMessage}
                    </td>
                    <td style={{ padding: '10px 10px', textAlign: 'right' }}>
                      {onOpenRetryModal && (
                        <button
                          type="button"
                          onClick={() => onOpenRetryModal(fail)}
                          style={{
                            padding: '4px 10px',
                            background: 'rgba(239, 68, 68, 0.15)',
                            border: '1px solid rgba(239, 68, 68, 0.4)',
                            borderRadius: '4px',
                            color: '#EF4444',
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px'
                          }}
                        >
                          <RotateCcw size={11} /> Retry Job
                        </button>
                      )}
                    </td>
                  </tr>
                ))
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
