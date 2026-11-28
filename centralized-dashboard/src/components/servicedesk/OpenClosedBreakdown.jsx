import React from 'react';
import { CheckCircle2, Clock, AlertTriangle, ArrowRight, Layers, ShieldCheck } from 'lucide-react';

export default function OpenClosedBreakdown({
  overviewData,
  priorityData,
  isLoading = false,
  error = null
}) {
  if (isLoading) {
    return (
      <div style={cardStyle}>
        <div style={{ color: '#64748B', fontSize: '0.84rem' }}>Calculating open vs. closed ticket status telemetry...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={cardStyle}>
        <div style={{ color: '#EF4444', fontSize: '0.84rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <AlertTriangle size={16} />
          <span>Status breakdown unavailable: {error.message || 'Service offline'}</span>
        </div>
      </div>
    );
  }

  const openTickets = overviewData?.openTickets ?? 0;
  const closedTickets = overviewData?.closedTickets ?? 0;
  const pendingTickets = overviewData?.pendingTickets ?? 0;
  const escalatedTickets = overviewData?.escalatedTickets ?? 0;
  const total = openTickets + closedTickets + pendingTickets + escalatedTickets || 1;

  const openPct = Math.round((openTickets / total) * 100);
  const closedPct = Math.round((closedTickets / total) * 100);
  const pendingPct = Math.round((pendingTickets / total) * 100);
  const escalatedPct = Math.round((escalatedTickets / total) * 100);

  const priorityDistribution = priorityData?.distribution || [];

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px' }}>
      {/* 1. Open Tickets Analytics Box (Section 4.2) */}
      <div style={cardStyle}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#00D6D0' }}>
              <Clock size={16} />
              <span style={{ fontSize: '0.86rem', fontWeight: 700 }}>Open Backlog Telemetry</span>
            </div>
            <p style={{ fontSize: '0.74rem', color: '#64748B', margin: '4px 0 0 0' }}>
              Backend-defined active and unresolved tickets requiring technician attention.
            </p>
          </div>
          <span
            style={{
              padding: '2px 8px',
              borderRadius: '12px',
              background: 'rgba(0, 214, 208, 0.15)',
              color: '#00D6D0',
              fontSize: '0.74rem',
              fontWeight: 700
            }}
          >
            {openPct}% of Total
          </span>
        </div>

        {/* Big Open Count */}
        <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px' }}>
          <span style={{ fontSize: '2.2rem', fontWeight: 800, color: '#F1F5F9' }}>
            {openTickets}
          </span>
          <span style={{ fontSize: '0.76rem', color: '#94A3B8' }}>Tickets Currently In Progress</span>
        </div>

        {/* Progress Bar */}
        <div style={{ height: '8px', background: '#0B1423', borderRadius: '4px', overflow: 'hidden' }}>
          <div
            style={{
              width: `${Math.min(openPct, 100)}%`,
              height: '100%',
              background: 'linear-gradient(90deg, #00D6D0, #00B4D8)',
              borderRadius: '4px'
            }}
          />
        </div>

        {/* Priority breakdown of open tickets */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <span style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 600 }}>
            Open Backlog by Priority:
          </span>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '6px' }}>
            {priorityDistribution.map((p) => (
              <div
                key={p.priority}
                style={{
                  padding: '6px',
                  background: '#0B1423',
                  borderRadius: '6px',
                  border: '1px solid #24364D',
                  textAlign: 'center'
                }}
              >
                <div style={{ fontSize: '0.66rem', color: '#64748B' }}>{p.priority}</div>
                <div style={{ fontSize: '0.84rem', fontWeight: 700, color: p.color || '#F1F5F9' }}>
                  {p.openCount ?? 0}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 2. Closed Tickets Analytics Box (Section 4.3) */}
      <div style={cardStyle}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#10B981' }}>
              <CheckCircle2 size={16} />
              <span style={{ fontSize: '0.86rem', fontWeight: 700 }}>Closed Ticket Analytics</span>
            </div>
            <p style={{ fontSize: '0.74rem', color: '#64748B', margin: '4px 0 0 0' }}>
              Successfully validated and resolved service requests using backend status definitions.
            </p>
          </div>
          <span
            style={{
              padding: '2px 8px',
              borderRadius: '12px',
              background: 'rgba(16, 185, 129, 0.15)',
              color: '#10B981',
              fontSize: '0.74rem',
              fontWeight: 700
            }}
          >
            {closedPct}% Resolution Rate
          </span>
        </div>

        {/* Big Closed Count */}
        <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px' }}>
          <span style={{ fontSize: '2.2rem', fontWeight: 800, color: '#10B981' }}>
            {closedTickets}
          </span>
          <span style={{ fontSize: '0.76rem', color: '#94A3B8' }}>Successfully Resolved</span>
        </div>

        {/* Progress Bar */}
        <div style={{ height: '8px', background: '#0B1423', borderRadius: '4px', overflow: 'hidden' }}>
          <div
            style={{
              width: `${Math.min(closedPct, 100)}%`,
              height: '100%',
              background: 'linear-gradient(90deg, #10B981, #059669)',
              borderRadius: '4px'
            }}
          />
        </div>

        {/* Closure status telemetry */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', fontSize: '0.74rem' }}>
          <div style={{ padding: '8px 10px', background: '#0B1423', borderRadius: '6px', border: '1px solid #24364D' }}>
            <div style={{ color: '#64748B' }}>Pending Verification</div>
            <div style={{ fontSize: '0.94rem', fontWeight: 700, color: '#F59E0B' }}>{pendingTickets}</div>
          </div>
          <div style={{ padding: '8px 10px', background: '#0B1423', borderRadius: '6px', border: '1px solid #24364D' }}>
            <div style={{ color: '#64748B' }}>Escalated Resolving</div>
            <div style={{ fontSize: '0.94rem', fontWeight: 700, color: '#EF4444' }}>{escalatedTickets}</div>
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
  padding: '18px 20px',
  display: 'flex',
  flexDirection: 'column',
  gap: '14px'
};
