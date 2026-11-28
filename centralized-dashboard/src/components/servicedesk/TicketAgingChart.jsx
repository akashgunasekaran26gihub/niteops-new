import React from 'react';
import { Clock, AlertTriangle, ShieldAlert, ArrowUpRight, CheckCircle2 } from 'lucide-react';

export default function TicketAgingChart({
  data,
  isLoading = false,
  error = null
}) {
  if (isLoading) {
    return (
      <div style={containerStyle}>
        <div style={{ color: '#64748B', fontSize: '0.84rem' }}>Aggregating ticket aging and backlog duration metrics...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={containerStyle}>
        <div style={{ color: '#EF4444', fontSize: '0.84rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <AlertTriangle size={16} />
          <span>Aging analytics unavailable: {error.message || 'Service unreachable'}</span>
        </div>
      </div>
    );
  }

  const buckets = data?.buckets || [];
  const averageAgeHours = data?.averageAgeHours ?? 0;
  const oldestTicketDays = data?.oldestTicketDays ?? 0;
  const thresholdDays = data?.agingAlertThresholdDays ?? 14;
  const oldestUnresolved = data?.oldestUnresolvedSample || [];

  const maxBucketCount = Math.max(...buckets.map((b) => b.count || 0), 10);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Top Aging Overview Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
        <div style={statBoxStyle}>
          <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 600 }}>AVERAGE BACKLOG AGE</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#00D6D0', margin: '4px 0' }}>
            {averageAgeHours.toFixed(1)} <span style={{ fontSize: '0.9rem' }}>Hours</span>
          </div>
          <div style={{ fontSize: '0.7rem', color: '#94A3B8' }}>~{(averageAgeHours / 24).toFixed(1)} days active</div>
        </div>

        <div style={statBoxStyle}>
          <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 600 }}>OLDEST OPEN TICKET</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 800, color: oldestTicketDays > thresholdDays ? '#EF4444' : '#F59E0B', margin: '4px 0' }}>
            {oldestTicketDays} <span style={{ fontSize: '0.9rem' }}>Days</span>
          </div>
          <div style={{ fontSize: '0.7rem', color: oldestTicketDays > thresholdDays ? '#EF4444' : '#94A3B8' }}>
            {oldestTicketDays > thresholdDays ? `Exceeds ${thresholdDays}d SLA threshold` : 'Within aging tolerance'}
          </div>
        </div>

        <div style={statBoxStyle}>
          <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 600 }}>AGING BUCKETS MONITORED</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#10B981', margin: '4px 0' }}>
            {buckets.length} <span style={{ fontSize: '0.9rem' }}>Tiers</span>
          </div>
          <div style={{ fontSize: '0.7rem', color: '#94A3B8' }}>Backend duration classification</div>
        </div>
      </div>

      {/* Aging Distribution Horizontal Bar Visualization */}
      <div style={containerStyle}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Clock size={18} color="#00D6D0" />
            <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#F1F5F9', margin: 0 }}>
              Ticket Aging Distribution (Backend Buckets)
            </h3>
          </div>
          <p style={{ fontSize: '0.74rem', color: '#64748B', margin: '4px 0 0 0' }}>
            Distribution of open tickets by resolution duration tier.
          </p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {buckets.map((b, idx) => {
            const barPct = Math.round((b.count / maxBucketCount) * 100);
            const isStale = b.rangeHours && b.rangeHours[0] >= 336; // >14 days
            const barColor = isStale ? '#EF4444' : idx < 2 ? '#00D6D0' : '#F59E0B';

            return (
              <div key={idx} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.78rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ fontWeight: 600, color: '#F1F5F9' }}>{b.label}</span>
                    {isStale && (
                      <span
                        style={{
                          fontSize: '0.64rem',
                          padding: '1px 6px',
                          borderRadius: '8px',
                          background: 'rgba(239, 68, 68, 0.2)',
                          color: '#EF4444',
                          fontWeight: 700
                        }}
                      >
                        CRITICAL AGE
                      </span>
                    )}
                  </div>
                  <div style={{ color: '#94A3B8' }}>
                    <strong style={{ color: barColor }}>{b.count}</strong> tickets ({b.percentage}%)
                  </div>
                </div>

                {/* Bar */}
                <div style={{ height: '10px', background: '#0B1423', borderRadius: '5px', overflow: 'hidden' }}>
                  <div
                    style={{
                      width: `${barPct}%`,
                      height: '100%',
                      background: barColor,
                      borderRadius: '5px',
                      transition: 'width 0.4s ease'
                    }}
                  />
                </div>

                {/* Priority Breakdown Inside Bucket */}
                <div style={{ display: 'flex', gap: '12px', fontSize: '0.68rem', color: '#64748B' }}>
                  {b.criticalCount != null && <span>Critical: <strong style={{ color: '#EF4444' }}>{b.criticalCount}</strong></span>}
                  {b.highCount != null && <span>High: <strong style={{ color: '#F59E0B' }}>{b.highCount}</strong></span>}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Older Unresolved Tickets Table */}
      {oldestUnresolved.length > 0 && (
        <div style={containerStyle}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <AlertTriangle size={17} color="#F59E0B" />
            <h3 style={{ fontSize: '0.94rem', fontWeight: 700, color: '#F1F5F9', margin: 0 }}>
              Older Unresolved Tickets Requiring Expedited Review
            </h3>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.76rem', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #24364D', color: '#64748B' }}>
                  <th style={{ padding: '8px 10px' }}>TICKET ID</th>
                  <th style={{ padding: '8px 10px' }}>TITLE</th>
                  <th style={{ padding: '8px 10px' }}>PRIORITY</th>
                  <th style={{ padding: '8px 10px' }}>CATEGORY</th>
                  <th style={{ padding: '8px 10px' }}>AGE</th>
                  <th style={{ padding: '8px 10px' }}>TECHNICIAN</th>
                </tr>
              </thead>
              <tbody>
                {oldestUnresolved.map((t) => (
                  <tr key={t.id} style={{ borderBottom: '1px solid rgba(36, 54, 77, 0.4)' }}>
                    <td style={{ padding: '9px 10px', color: '#00D6D0', fontFamily: 'monospace', fontWeight: 600 }}>
                      {t.id}
                    </td>
                    <td style={{ padding: '9px 10px', color: '#F1F5F9', fontWeight: 500 }}>
                      {t.title}
                    </td>
                    <td style={{ padding: '9px 10px' }}>
                      <span
                        style={{
                          padding: '2px 8px',
                          borderRadius: '10px',
                          fontSize: '0.68rem',
                          fontWeight: 700,
                          background: t.priority === 'Critical' ? 'rgba(239, 68, 68, 0.2)' : 'rgba(245, 158, 11, 0.2)',
                          color: t.priority === 'Critical' ? '#EF4444' : '#F59E0B'
                        }}
                      >
                        {t.priority}
                      </span>
                    </td>
                    <td style={{ padding: '9px 10px', color: '#94A3B8' }}>{t.category}</td>
                    <td style={{ padding: '9px 10px', color: '#EF4444', fontWeight: 700 }}>
                      {t.ageDays} days
                    </td>
                    <td style={{ padding: '9px 10px', color: '#F1F5F9' }}>
                      {t.assignedTechnician || 'Unassigned'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

const containerStyle = {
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
