import React from 'react';
import { Clock, Zap, CheckCircle2, AlertCircle, ArrowUpRight, Activity } from 'lucide-react';

export default function ResponseResolutionTimeChart({
  data,
  isLoading = false,
  error = null
}) {
  if (isLoading) {
    return (
      <div style={cardStyle}>
        <div style={{ color: '#64748B', fontSize: '0.84rem' }}>Calculating first response and mean resolution time metrics...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={cardStyle}>
        <div style={{ color: '#EF4444', fontSize: '0.84rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <AlertCircle size={16} />
          <span>Performance telemetry unavailable: {error.message || 'Service offline'}</span>
        </div>
      </div>
    );
  }

  const avgResponseMin = data?.avgFirstResponseMinutes ?? 0;
  const targetResponseMin = data?.targetFirstResponseMinutes ?? 30;
  const avgResolutionHours = data?.avgResolutionHours ?? 0;
  const targetResolutionHours = data?.targetResolutionHours ?? 8;
  const responseTrend = data?.responseTrend || [];
  const resolutionByPriority = data?.resolutionByPriority || [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* 2 Big Comparison KPI Boxes: Response vs. Resolution */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
        {/* Section 4.9: First Response Time */}
        <div style={statBoxStyle}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#00D6D0' }}>
                <Zap size={16} />
                <span style={{ fontSize: '0.82rem', fontWeight: 700 }}>FIRST RESPONSE TIME (MTTA)</span>
              </div>
              <p style={{ fontSize: '0.72rem', color: '#64748B', margin: '4px 0 0 0' }}>
                Time elapsed until initial technician triage engagement.
              </p>
            </div>
            <span
              style={{
                fontSize: '0.72rem',
                padding: '2px 8px',
                borderRadius: '10px',
                background: avgResponseMin <= targetResponseMin ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                color: avgResponseMin <= targetResponseMin ? '#10B981' : '#EF4444',
                fontWeight: 700
              }}
            >
              Target: {targetResponseMin}m
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', margin: '10px 0' }}>
            <span style={{ fontSize: '2.2rem', fontWeight: 800, color: '#F1F5F9' }}>
              {avgResponseMin.toFixed(1)}
            </span>
            <span style={{ fontSize: '0.9rem', color: '#00D6D0', fontWeight: 700 }}>Minutes</span>
          </div>

          <div style={{ fontSize: '0.72rem', color: '#94A3B8' }}>
            {avgResponseMin <= targetResponseMin
              ? `Operational efficiency: ${(targetResponseMin - avgResponseMin).toFixed(1)}m faster than target`
              : `Warning: ${(avgResponseMin - targetResponseMin).toFixed(1)}m above target threshold`}
          </div>
        </div>

        {/* Section 4.10: Resolution Time */}
        <div style={statBoxStyle}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#10B981' }}>
                <CheckCircle2 size={16} />
                <span style={{ fontSize: '0.82rem', fontWeight: 700 }}>RESOLUTION TIME (MTTR)</span>
              </div>
              <p style={{ fontSize: '0.72rem', color: '#64748B', margin: '4px 0 0 0' }}>
                Total lifecycle duration until verified resolution closure.
              </p>
            </div>
            <span
              style={{
                fontSize: '0.72rem',
                padding: '2px 8px',
                borderRadius: '10px',
                background: avgResolutionHours <= targetResolutionHours ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                color: avgResolutionHours <= targetResolutionHours ? '#10B981' : '#EF4444',
                fontWeight: 700
              }}
            >
              Target: {targetResolutionHours}h
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', margin: '10px 0' }}>
            <span style={{ fontSize: '2.2rem', fontWeight: 800, color: '#F1F5F9' }}>
              {avgResolutionHours.toFixed(1)}
            </span>
            <span style={{ fontSize: '0.9rem', color: '#10B981', fontWeight: 700 }}>Hours</span>
          </div>

          <div style={{ fontSize: '0.72rem', color: '#94A3B8' }}>
            {avgResolutionHours <= targetResolutionHours
              ? `Healthy: ${(targetResolutionHours - avgResolutionHours).toFixed(1)}h ahead of enterprise SLA window`
              : `Caution: ${(avgResolutionHours - targetResolutionHours).toFixed(1)}h exceeding resolution quota`}
          </div>
        </div>
      </div>

      {/* Daily Performance Trend & Priority Resolution Table */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '16px' }}>
        {/* Trend List */}
        <div style={cardStyle}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Activity size={18} color="#00D6D0" />
            <h3 style={{ fontSize: '0.94rem', fontWeight: 700, color: '#F1F5F9', margin: 0 }}>
              Daily Response &amp; Resolution Trends
            </h3>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {responseTrend.map((t, idx) => (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '8px 12px',
                  background: '#0B1423',
                  borderRadius: '6px',
                  border: '1px solid #24364D',
                  fontSize: '0.76rem'
                }}
              >
                <span style={{ fontWeight: 600, color: '#F1F5F9' }}>{t.date}</span>
                <div style={{ display: 'flex', gap: '16px' }}>
                  <div>
                    <span style={{ color: '#64748B' }}>First Response: </span>
                    <strong style={{ color: '#00D6D0' }}>{t.responseTimeMinutes}m</strong>
                  </div>
                  <div>
                    <span style={{ color: '#64748B' }}>Resolution: </span>
                    <strong style={{ color: '#10B981' }}>{t.resolutionTimeHours}h</strong>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Resolution by Priority Breakdown */}
        <div style={cardStyle}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Clock size={18} color="#A78BFA" />
            <h3 style={{ fontSize: '0.94rem', fontWeight: 700, color: '#F1F5F9', margin: 0 }}>
              Resolution Time by Severity / Priority
            </h3>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {resolutionByPriority.map((item) => (
              <div
                key={item.priority}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '10px 12px',
                  background: '#0B1423',
                  borderRadius: '6px',
                  border: '1px solid #24364D',
                  fontSize: '0.78rem'
                }}
              >
                <div>
                  <div style={{ fontWeight: 600, color: '#F1F5F9' }}>{item.priority}</div>
                  <div style={{ fontSize: '0.7rem', color: '#64748B' }}>{item.count} tickets analyzed</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#00D6D0' }}>
                    {item.avgHours}h
                  </div>
                  <div style={{ fontSize: '0.68rem', color: '#64748B' }}>Mean Resolution</div>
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
  padding: '18px 20px',
  display: 'flex',
  flexDirection: 'column'
};
