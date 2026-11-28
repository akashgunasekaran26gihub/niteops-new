import React from 'react';
import { Award, AlertTriangle, CheckCircle2, ShieldCheck, TrendingUp } from 'lucide-react';

export default function SlaComplianceChart({
  data,
  isLoading = false,
  error = null
}) {
  if (isLoading) {
    return (
      <div style={cardStyle}>
        <div style={{ color: '#64748B', fontSize: '0.84rem' }}>Calculating SLA compliance and breach analytics...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={cardStyle}>
        <div style={{ color: '#EF4444', fontSize: '0.84rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <AlertTriangle size={16} />
          <span>SLA metrics unavailable: {error.message || 'Service offline'}</span>
        </div>
      </div>
    );
  }

  const complianceRate = data?.overallComplianceRate ?? 0;
  const compliantTickets = data?.compliantTicketsCount ?? 0;
  const breachedTickets = data?.breachedTicketsCount ?? 0;
  const atRisk = data?.atRiskCount ?? 0;
  const byPriority = data?.byPriority || [];
  const slaTrend = data?.slaTrend || [];

  const isHighCompliance = complianceRate >= 95;
  const complianceColor = isHighCompliance ? '#10B981' : complianceRate >= 90 ? '#F59E0B' : '#EF4444';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Top 3 KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
        <div style={statBoxStyle}>
          <div style={{ fontSize: '0.7rem', color: '#64748B', fontWeight: 600 }}>OVERALL SLA COMPLIANCE</div>
          <div style={{ fontSize: '2rem', fontWeight: 800, color: complianceColor, margin: '4px 0' }}>
            {complianceRate.toFixed(1)}%
          </div>
          <div style={{ fontSize: '0.72rem', color: '#94A3B8' }}>
            Target: 95.0% enterprise baseline
          </div>
        </div>

        <div style={statBoxStyle}>
          <div style={{ fontSize: '0.7rem', color: '#64748B', fontWeight: 600 }}>COMPLIANT TICKETS</div>
          <div style={{ fontSize: '2rem', fontWeight: 800, color: '#10B981', margin: '4px 0' }}>
            {compliantTickets}
          </div>
          <div style={{ fontSize: '0.72rem', color: '#94A3B8' }}>Resolved within SLA target</div>
        </div>

        <div style={statBoxStyle}>
          <div style={{ fontSize: '0.7rem', color: '#64748B', fontWeight: 600 }}>BREACHED TICKETS</div>
          <div style={{ fontSize: '2rem', fontWeight: 800, color: breachedTickets > 0 ? '#EF4444' : '#10B981', margin: '4px 0' }}>
            {breachedTickets}
          </div>
          <div style={{ fontSize: '0.72rem', color: '#EF4444' }}>
            {atRisk > 0 ? `${atRisk} additional tickets at risk (<1h)` : 'No active tickets at risk'}
          </div>
        </div>
      </div>

      {/* SLA by Priority Table & Historical Trend */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '16px' }}>
        {/* Priority SLA breakdown */}
        <div style={cardStyle}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Award size={18} color="#00D6D0" />
              <h3 style={{ fontSize: '0.94rem', fontWeight: 700, color: '#F1F5F9', margin: 0 }}>
                SLA Compliance by Priority Tier
              </h3>
            </div>
            <p style={{ fontSize: '0.74rem', color: '#64748B', margin: '4px 0 0 0' }}>
              Backend-calculated SLA targets and compliance rates by severity.
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {byPriority.map((p) => {
              const pColor =
                p.priority === 'Critical'
                  ? '#EF4444'
                  : p.priority === 'High'
                  ? '#F59E0B'
                  : p.priority === 'Medium'
                  ? '#00D6D0'
                  : '#64748B';

              return (
                <div key={p.priority} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span style={{ fontWeight: 600, color: '#F1F5F9' }}>{p.priority}</span>
                      <span style={{ fontSize: '0.7rem', color: '#64748B' }}>
                        (Target: {p.targetHours}h)
                      </span>
                    </div>
                    <div>
                      <strong style={{ color: p.complianceRate >= 95 ? '#10B981' : '#F59E0B' }}>
                        {p.complianceRate}%
                      </strong>{' '}
                      <span style={{ color: '#64748B' }}>({p.breached} breached / {p.total})</span>
                    </div>
                  </div>

                  <div style={{ height: '6px', background: '#0B1423', borderRadius: '3px', overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${Math.min(p.complianceRate, 100)}%`,
                        height: '100%',
                        background: p.complianceRate >= 95 ? '#10B981' : pColor,
                        borderRadius: '3px'
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Historical SLA Trend */}
        <div style={cardStyle}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <TrendingUp size={18} color="#10B981" />
              <h3 style={{ fontSize: '0.94rem', fontWeight: 700, color: '#F1F5F9', margin: 0 }}>
                Historical SLA Performance Trends
              </h3>
            </div>
            <p style={{ fontSize: '0.74rem', color: '#64748B', margin: '4px 0 0 0' }}>
              Multi-week compliance rate evolution and breach trends.
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {slaTrend.map((t, idx) => (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '10px 12px',
                  background: '#0B1423',
                  borderRadius: '6px',
                  border: '1px solid #24364D'
                }}
              >
                <div>
                  <div style={{ fontSize: '0.8rem', fontWeight: 600, color: '#F1F5F9' }}>{t.date}</div>
                  <div style={{ fontSize: '0.7rem', color: '#64748B' }}>Breaches: {t.breached}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '1rem', fontWeight: 800, color: t.complianceRate >= 95 ? '#10B981' : '#F59E0B' }}>
                    {t.complianceRate}%
                  </div>
                  <div style={{ fontSize: '0.68rem', color: '#64748B' }}>Attainment</div>
                </div>
              </div>
            ))}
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
