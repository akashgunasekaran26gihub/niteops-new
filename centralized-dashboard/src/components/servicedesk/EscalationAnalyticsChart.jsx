import React from 'react';
import { ShieldAlert, AlertTriangle, CheckCircle2, TrendingUp, Layers } from 'lucide-react';

export default function EscalationAnalyticsChart({
  data,
  isLoading = false,
  error = null
}) {
  if (isLoading) {
    return (
      <div style={cardStyle}>
        <div style={{ color: '#64748B', fontSize: '0.84rem' }}>Aggregating escalation analytics and escalation trends...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={cardStyle}>
        <div style={{ color: '#EF4444', fontSize: '0.84rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <AlertTriangle size={16} />
          <span>Escalation metrics unavailable: {error.message || 'Service offline'}</span>
        </div>
      </div>
    );
  }

  const totalEscalated = data?.totalEscalated ?? 0;
  const escalationRate = data?.escalationRatePercent ?? 0;
  const resolvedAfterEscalation = data?.resolvedAfterEscalation ?? 0;
  const currentlyEscalated = data?.currentlyEscalated ?? 0;
  const byReason = data?.byReason || [];
  const byPriority = data?.byPriority || [];
  const escalationTrend = data?.escalationTrend || [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* 4 Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
        <div style={statBoxStyle}>
          <div style={{ fontSize: '0.7rem', color: '#64748B', fontWeight: 600 }}>TOTAL ESCALATED TICKETS</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: totalEscalated > 0 ? '#EF4444' : '#10B981', margin: '4px 0' }}>
            {totalEscalated}
          </div>
          <div style={{ fontSize: '0.72rem', color: '#94A3B8' }}>Escalation rate: {escalationRate}% of volume</div>
        </div>

        <div style={statBoxStyle}>
          <div style={{ fontSize: '0.7rem', color: '#64748B', fontWeight: 600 }}>CURRENTLY ESCALATED</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: currentlyEscalated > 0 ? '#F59E0B' : '#10B981', margin: '4px 0' }}>
            {currentlyEscalated}
          </div>
          <div style={{ fontSize: '0.72rem', color: '#94A3B8' }}>Active elevated queue</div>
        </div>

        <div style={statBoxStyle}>
          <div style={{ fontSize: '0.7rem', color: '#64748B', fontWeight: 600 }}>RESOLVED POST-ESCALATION</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#10B981', margin: '4px 0' }}>
            {resolvedAfterEscalation}
          </div>
          <div style={{ fontSize: '0.72rem', color: '#94A3B8' }}>Closed after tier elevation</div>
        </div>
      </div>

      {/* Escalation Reasons Breakdown & Trend */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '16px' }}>
        {/* Reasons Table */}
        <div style={cardStyle}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <ShieldAlert size={18} color="#EF4444" />
              <h3 style={{ fontSize: '0.94rem', fontWeight: 700, color: '#F1F5F9', margin: 0 }}>
                Escalation Distribution by Trigger Reason
              </h3>
            </div>
            <p style={{ fontSize: '0.74rem', color: '#64748B', margin: '4px 0 0 0' }}>
              Operational bottlenecks and vendor dependencies driving tier elevations.
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {byReason.map((r, i) => (
              <div
                key={i}
                style={{
                  padding: '10px 12px',
                  background: '#0B1423',
                  borderRadius: '6px',
                  border: '1px solid #24364D',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontSize: '0.78rem'
                }}
              >
                <div style={{ color: '#F1F5F9', fontWeight: 500 }}>{r.reason}</div>
                <div style={{ textAlign: 'right' }}>
                  <strong style={{ color: '#EF4444' }}>{r.count}</strong>{' '}
                  <span style={{ color: '#64748B' }}>({r.percentage}%)</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Escalations by Priority & Trend */}
        <div style={cardStyle}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <TrendingUp size={18} color="#F59E0B" />
              <h3 style={{ fontSize: '0.94rem', fontWeight: 700, color: '#F1F5F9', margin: 0 }}>
                Historical Escalation Trends
              </h3>
            </div>
            <p style={{ fontSize: '0.74rem', color: '#64748B', margin: '4px 0 0 0' }}>
              Periodic trend in total escalated cases across recent intervals.
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {escalationTrend.map((t, idx) => (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '8px 12px',
                  background: '#0B1423',
                  borderRadius: '6px',
                  border: '1px solid #24364D',
                  fontSize: '0.76rem'
                }}
              >
                <span style={{ color: '#F1F5F9', fontWeight: 600 }}>{t.date}</span>
                <span style={{ color: '#EF4444', fontWeight: 700 }}>{t.count} escalations</span>
              </div>
            ))}
          </div>

          <div style={{ borderTop: '1px solid #24364D', paddingTop: '10px' }}>
            <span style={{ fontSize: '0.7rem', color: '#64748B', fontWeight: 600 }}>
              Escalated Cases by Priority:
            </span>
            <div style={{ display: 'flex', gap: '10px', marginTop: '6px' }}>
              {byPriority.map((p) => (
                <div
                  key={p.priority}
                  style={{
                    flex: 1,
                    padding: '6px',
                    background: '#0B1423',
                    borderRadius: '6px',
                    border: '1px solid #24364D',
                    textAlign: 'center',
                    fontSize: '0.7rem'
                  }}
                >
                  <div style={{ color: '#64748B' }}>{p.priority}</div>
                  <div style={{ color: '#F1F5F9', fontWeight: 700, fontSize: '0.85rem' }}>{p.count}</div>
                </div>
              ))}
            </div>
          </div>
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
