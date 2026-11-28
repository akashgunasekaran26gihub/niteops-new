import React from 'react';
import { Activity, ShieldCheck, AlertTriangle, CheckCircle2, Laptop, Clock, Cpu } from 'lucide-react';

export default function AgentHealthView({
  data,
  isLoading = false,
  error = null
}) {
  if (isLoading) {
    return (
      <div style={cardStyle}>
        <div style={{ color: '#64748B', fontSize: '0.84rem' }}>Gathering agent health snapshots and telemetry counters...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={cardStyle}>
        <div style={{ color: '#EF4444', fontSize: '0.84rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <AlertTriangle size={16} />
          <span>Agent health metrics unavailable: {error.message || 'Service offline'}</span>
        </div>
      </div>
    );
  }

  const agents = data?.agents || [];
  const summary = data?.healthSummary || {
    healthy: agents.filter((a) => a.healthStatus === 'healthy').length,
    warning: agents.filter((a) => a.healthStatus === 'warning').length,
    critical: agents.filter((a) => a.healthStatus === 'critical').length,
    offline: agents.filter((a) => a.healthStatus === 'offline').length
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px' }}>
        <div style={statBoxStyle}>
          <div style={{ fontSize: '0.7rem', color: '#64748B', fontWeight: 600 }}>HEALTHY AGENTS</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#10B981', margin: '4px 0' }}>
            {summary.healthy}
          </div>
          <div style={{ fontSize: '0.72rem', color: '#94A3B8' }}>Normal operational state</div>
        </div>

        <div style={statBoxStyle}>
          <div style={{ fontSize: '0.7rem', color: '#64748B', fontWeight: 600 }}>WARNING AGENTS</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#F59E0B', margin: '4px 0' }}>
            {summary.warning}
          </div>
          <div style={{ fontSize: '0.72rem', color: '#94A3B8' }}>Idle firing or packet loss</div>
        </div>

        <div style={statBoxStyle}>
          <div style={{ fontSize: '0.7rem', color: '#64748B', fontWeight: 600 }}>CRITICAL AGENTS</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: summary.critical > 0 ? '#EF4444' : '#10B981', margin: '4px 0' }}>
            {summary.critical}
          </div>
          <div style={{ fontSize: '0.72rem', color: '#94A3B8' }}>Policy violations or errors</div>
        </div>

        <div style={statBoxStyle}>
          <div style={{ fontSize: '0.7rem', color: '#64748B', fontWeight: 600 }}>OFFLINE AGENTS</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: summary.offline > 0 ? '#EF4444' : '#10B981', margin: '4px 0' }}>
            {summary.offline}
          </div>
          <div style={{ fontSize: '0.72rem', color: '#94A3B8' }}>Unreachable socket</div>
        </div>
      </div>

      {/* Agents Health Table */}
      <div style={cardStyle}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Activity size={18} color="#00D6D0" />
            <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#F1F5F9', margin: 0 }}>
              Agent Operational Health &amp; Subsystem Telemetry
            </h3>
          </div>
          <p style={{ fontSize: '0.74rem', color: '#64748B', margin: '4px 0 0 0' }}>
            Live status of Win32 Idle sensor, UltraViewer session detection, DLP Guard, and NetPulse probes.
          </p>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #24364D', color: '#64748B' }}>
                <th style={{ padding: '8px 10px' }}>AGENT / HOSTNAME</th>
                <th style={{ padding: '8px 10px' }}>VERSION</th>
                <th style={{ padding: '8px 10px' }}>HEALTH STATUS</th>
                <th style={{ padding: '8px 10px' }}>REMOTE SESSION</th>
                <th style={{ padding: '8px 10px' }}>IDLE TRACKER</th>
                <th style={{ padding: '8px 10px' }}>DLP / NETPULSE</th>
                <th style={{ padding: '8px 10px' }}>DIAGNOSTICS / ERROR</th>
              </tr>
            </thead>
            <tbody>
              {agents.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ padding: '24px', textAlign: 'center', color: '#64748B' }}>
                    No agent health records found.
                  </td>
                </tr>
              ) : (
                agents.map((agt) => {
                  const isHealthy = agt.healthStatus === 'healthy';
                  const isWarning = agt.healthStatus === 'warning';
                  const isCritical = agt.healthStatus === 'critical';
                  const statusColor = isHealthy ? '#10B981' : isWarning ? '#F59E0B' : isCritical ? '#EF4444' : '#64748B';

                  return (
                    <tr key={agt.agentId} style={{ borderBottom: '1px solid rgba(36, 54, 77, 0.4)' }}>
                      <td style={{ padding: '10px 10px' }}>
                        <div style={{ fontWeight: 600, color: '#F1F5F9' }}>{agt.hostname}</div>
                        <div style={{ fontSize: '0.68rem', color: '#00D6D0', fontFamily: 'monospace' }}>
                          {agt.agentId} · {agt.endpointId}
                        </div>
                      </td>
                      <td style={{ padding: '10px 10px', fontFamily: 'monospace', color: '#94A3B8' }}>
                        {agt.version || '—'}
                      </td>
                      <td style={{ padding: '10px 10px' }}>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            padding: '3px 8px',
                            borderRadius: '12px',
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            background: `${statusColor}20`,
                            color: statusColor,
                            border: `1px solid ${statusColor}40`
                          }}
                        >
                          <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: statusColor }} />
                          {agt.healthStatus.toUpperCase()}
                        </span>
                      </td>
                      <td style={{ padding: '10px 10px' }}>
                        {agt.sessionActive ? (
                          <span style={{ color: '#00D6D0', fontWeight: 600 }}>Active Remote</span>
                        ) : agt.ultraViewerRunning ? (
                          <span style={{ color: '#F59E0B' }}>Standby (UV)</span>
                        ) : (
                          <span style={{ color: '#64748B' }}>None</span>
                        )}
                      </td>
                      <td style={{ padding: '10px 10px' }}>
                        <div style={{ color: agt.idleAlertFiring ? '#EF4444' : '#F1F5F9' }}>
                          {agt.idleSeconds != null ? `${agt.idleSeconds}s` : '0s'}
                          {agt.idleAlertFiring && (
                            <span style={{ marginLeft: '4px', fontSize: '0.68rem', color: '#EF4444', fontWeight: 700 }}>
                              [ALERT]
                            </span>
                          )}
                        </div>
                      </td>
                      <td style={{ padding: '10px 10px' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', fontSize: '0.72rem' }}>
                          <span style={{ color: agt.dlpGuardActive ? '#10B981' : '#64748B' }}>
                            DLP: {agt.dlpGuardActive ? 'Enforcing' : 'Disabled'}
                          </span>
                          {agt.netPulseLossPercent != null && (
                            <span style={{ color: agt.netPulseLossPercent > 5 ? '#F59E0B' : '#94A3B8' }}>
                              Net Loss: {agt.netPulseLossPercent}%
                            </span>
                          )}
                        </div>
                      </td>
                      <td style={{ padding: '10px 10px', color: agt.lastError ? '#EF4444' : '#64748B', fontSize: '0.72rem' }}>
                        {agt.lastError || 'Nominal operation'}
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
