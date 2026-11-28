import React from 'react';
import { Clock, AlertTriangle, CheckCircle2, Radio, Server } from 'lucide-react';

export default function LastSeenView({
  data,
  isLoading = false,
  error = null
}) {
  if (isLoading) {
    return (
      <div style={cardStyle}>
        <div style={{ color: '#64748B', fontSize: '0.84rem' }}>Calculating heartbeat age and last-seen telemetry...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={cardStyle}>
        <div style={{ color: '#EF4444', fontSize: '0.84rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <AlertTriangle size={16} />
          <span>Last-seen heartbeats unavailable: {error.message || 'Service offline'}</span>
        </div>
      </div>
    );
  }

  const records = data?.records || [];
  const staleCount = data?.staleCount ?? records.filter((r) => r.isStale).length;
  const activeCount = data?.activeHeartbeatsCount ?? records.filter((r) => !r.isStale).length;
  const thresholdSec = data?.staleThresholdSeconds ?? 90;

  const formatAge = (secs) => {
    if (secs == null || isNaN(secs)) return 'Unknown';
    if (secs < 60) return `${Math.round(secs)}s ago`;
    if (secs < 3600) return `${Math.floor(secs / 60)}m ago`;
    if (secs < 86400) return `${Math.floor(secs / 3600)}h ago`;
    return `${Math.floor(secs / 86400)}d ago (Stale)`;
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* 3 Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
        <div style={statBoxStyle}>
          <div style={{ fontSize: '0.7rem', color: '#64748B', fontWeight: 600 }}>ACTIVE HEARTBEAT TARGETS</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#10B981', margin: '4px 0' }}>
            {activeCount}
          </div>
          <div style={{ fontSize: '0.72rem', color: '#94A3B8' }}>Heartbeats received &lt; {thresholdSec}s</div>
        </div>

        <div style={statBoxStyle}>
          <div style={{ fontSize: '0.7rem', color: '#64748B', fontWeight: 600 }}>STALE / MISSED HEARTBEATS</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: staleCount > 0 ? '#EF4444' : '#10B981', margin: '4px 0' }}>
            {staleCount}
          </div>
          <div style={{ fontSize: '0.72rem', color: staleCount > 0 ? '#EF4444' : '#94A3B8' }}>
            {staleCount > 0 ? 'Agent ping overdue' : 'All agents checking in'}
          </div>
        </div>

        <div style={statBoxStyle}>
          <div style={{ fontSize: '0.7rem', color: '#64748B', fontWeight: 600 }}>DISCOVERY THRESHOLD</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#00D6D0', margin: '4px 0' }}>
            {thresholdSec}s
          </div>
          <div style={{ fontSize: '0.72rem', color: '#94A3B8' }}>Prometheus HTTP_SD scrape window</div>
        </div>
      </div>

      {/* Heartbeat Records Table */}
      <div style={cardStyle}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Radio size={18} color="#00D6D0" />
            <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#F1F5F9', margin: 0 }}>
              Last-Seen Heartbeat Telemetry &amp; Age Tracking
            </h3>
          </div>
          <p style={{ fontSize: '0.74rem', color: '#64748B', margin: '4px 0 0 0' }}>
            Real-time ping intervals registered through LAN Discovery Hub (:8088/api/register).
          </p>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #24364D', color: '#64748B' }}>
                <th style={{ padding: '8px 10px' }}>HOSTNAME / ENDPOINT</th>
                <th style={{ padding: '8px 10px' }}>IP ADDRESS</th>
                <th style={{ padding: '8px 10px' }}>JOB NAME</th>
                <th style={{ padding: '8px 10px' }}>HEARTBEAT AGE</th>
                <th style={{ padding: '8px 10px' }}>STATE</th>
                <th style={{ padding: '8px 10px' }}>LAST SEEN UTC</th>
                <th style={{ padding: '8px 10px' }}>INTERVAL</th>
              </tr>
            </thead>
            <tbody>
              {records.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ padding: '24px', textAlign: 'center', color: '#64748B' }}>
                    No heartbeat records available.
                  </td>
                </tr>
              ) : (
                records.map((r, i) => {
                  const isStale = r.isStale || (r.ageSeconds != null && r.ageSeconds > thresholdSec);
                  const stateColor = isStale ? '#EF4444' : '#10B981';

                  return (
                    <tr key={i} style={{ borderBottom: '1px solid rgba(36, 54, 77, 0.4)' }}>
                      <td style={{ padding: '10px 10px' }}>
                        <div style={{ fontWeight: 600, color: '#F1F5F9' }}>{r.hostname}</div>
                        <div style={{ fontSize: '0.68rem', color: '#00D6D0', fontFamily: 'monospace' }}>{r.endpointId}</div>
                      </td>
                      <td style={{ padding: '10px 10px', fontFamily: 'monospace', color: '#94A3B8' }}>
                        {r.ip || '—'}
                      </td>
                      <td style={{ padding: '10px 10px', color: '#38BDF8', fontFamily: 'monospace', fontSize: '0.72rem' }}>
                        {r.agentJob || 'sparklock_windows_endpoint'}
                      </td>
                      <td style={{ padding: '10px 10px', fontWeight: 700, color: isStale ? '#EF4444' : '#F1F5F9' }}>
                        {formatAge(r.ageSeconds)}
                      </td>
                      <td style={{ padding: '10px 10px' }}>
                        <span
                          style={{
                            padding: '2px 8px',
                            borderRadius: '10px',
                            fontSize: '0.7rem',
                            fontWeight: 700,
                            background: isStale ? 'rgba(239, 68, 68, 0.15)' : 'rgba(16, 185, 129, 0.15)',
                            color: stateColor,
                            border: `1px solid ${stateColor}40`
                          }}
                        >
                          {isStale ? 'STALE' : 'ACTIVE'}
                        </span>
                      </td>
                      <td style={{ padding: '10px 10px', color: '#94A3B8', fontSize: '0.72rem', fontFamily: 'monospace' }}>
                        {r.lastSeenUtc ? new Date(r.lastSeenUtc).toLocaleString() : 'Null / Stale'}
                      </td>
                      <td style={{ padding: '10px 10px', color: '#64748B', fontSize: '0.72rem' }}>
                        {r.heartbeatIntervalSeconds ? `${r.heartbeatIntervalSeconds}s` : '60s'}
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
