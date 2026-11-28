import React from 'react';
import { CheckCircle2, TrendingUp, AlertTriangle, ShieldCheck, Download } from 'lucide-react';

export default function InstallationSuccessView({
  data,
  isLoading = false,
  error = null
}) {
  if (isLoading) {
    return (
      <div style={cardStyle}>
        <div style={{ color: '#64748B', fontSize: '0.84rem' }}>Calculating installation success outcomes and verified history...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={cardStyle}>
        <div style={{ color: '#EF4444', fontSize: '0.84rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <AlertTriangle size={16} />
          <span>Installation success analytics unavailable: {error.message || 'Service offline'}</span>
        </div>
      </div>
    );
  }

  const totalSuccessful = data?.totalSuccessful ?? 0;
  const successRate = data?.overallSuccessRate ?? 0;
  const recentSuccess = data?.recentSuccessRecords || [];
  const successTrend = data?.successTrend || [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* 2 Big Summary Metric Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '14px' }}>
        <div style={statBoxStyle}>
          <div style={{ fontSize: '0.7rem', color: '#64748B', fontWeight: 600 }}>TOTAL SUCCESSFUL INSTALLATIONS</div>
          <div style={{ fontSize: '2rem', fontWeight: 800, color: '#10B981', margin: '4px 0' }}>
            {totalSuccessful}
          </div>
          <div style={{ fontSize: '0.72rem', color: '#94A3B8' }}>Verified service registration</div>
        </div>

        <div style={statBoxStyle}>
          <div style={{ fontSize: '0.7rem', color: '#64748B', fontWeight: 600 }}>OVERALL INSTALLATION SUCCESS RATE</div>
          <div style={{ fontSize: '2rem', fontWeight: 800, color: successRate >= 90 ? '#10B981' : '#F59E0B', margin: '4px 0' }}>
            {successRate}%
          </div>
          <div style={{ fontSize: '0.72rem', color: '#94A3B8' }}>Successful installs / total deployment attempts</div>
        </div>
      </div>

      {/* Verified Success Log Table */}
      <div style={cardStyle}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <CheckCircle2 size={18} color="#10B981" />
            <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#F1F5F9', margin: 0 }}>
              Verified Installation Records &amp; Execution Duration
            </h3>
          </div>
          <p style={{ fontSize: '0.74rem', color: '#64748B', margin: '4px 0 0 0' }}>
            Endpoints where the NiteOps agent binary was verified running with active Prometheus HTTP export.
          </p>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #24364D', color: '#64748B' }}>
                <th style={{ padding: '8px 10px' }}>INSTALLATION ID</th>
                <th style={{ padding: '8px 10px' }}>TARGET HOSTNAME</th>
                <th style={{ padding: '8px 10px' }}>INSTALLED VERSION</th>
                <th style={{ padding: '8px 10px' }}>EXECUTION DURATION</th>
                <th style={{ padding: '8px 10px' }}>VERIFICATION STATE</th>
                <th style={{ padding: '8px 10px' }}>COMPLETED AT UTC</th>
              </tr>
            </thead>
            <tbody>
              {recentSuccess.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ padding: '24px', textAlign: 'center', color: '#64748B' }}>
                    No successful installation records found.
                  </td>
                </tr>
              ) : (
                recentSuccess.map((rec) => (
                  <tr key={rec.installationId} style={{ borderBottom: '1px solid rgba(36, 54, 77, 0.4)' }}>
                    <td style={{ padding: '10px 10px', color: '#00D6D0', fontFamily: 'monospace' }}>
                      {rec.installationId}
                    </td>
                    <td style={{ padding: '10px 10px', fontWeight: 600, color: '#F1F5F9' }}>
                      {rec.hostname}
                    </td>
                    <td style={{ padding: '10px 10px', fontFamily: 'monospace', color: '#94A3B8' }}>
                      v{rec.version}
                    </td>
                    <td style={{ padding: '10px 10px', color: '#F1F5F9' }}>
                      {rec.durationSeconds}s
                    </td>
                    <td style={{ padding: '10px 10px' }}>
                      <span
                        style={{
                          padding: '2px 8px',
                          borderRadius: '10px',
                          fontSize: '0.7rem',
                          fontWeight: 700,
                          background: 'rgba(16, 185, 129, 0.15)',
                          color: '#10B981',
                          border: '1px solid rgba(16, 185, 129, 0.3)'
                        }}
                      >
                        ● Verified Active
                      </span>
                    </td>
                    <td style={{ padding: '10px 10px', color: '#64748B', fontSize: '0.72rem' }}>
                      {rec.installedAtUtc ? new Date(rec.installedAtUtc).toLocaleString() : '—'}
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
