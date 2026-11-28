import React from 'react';
import { Activity, Radio, AlertTriangle, CheckCircle2, ShieldAlert, ExternalLink, Terminal } from 'lucide-react';

export default function ExporterHealthView({
  data,
  isLoading = false,
  error = null
}) {
  if (isLoading) {
    return (
      <div style={cardStyle}>
        <div style={{ color: '#64748B', fontSize: '0.84rem' }}>Polling Prometheus exporter endpoint scrape targets...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={cardStyle}>
        <div style={{ color: '#EF4444', fontSize: '0.84rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <AlertTriangle size={16} />
          <span>Exporter health metrics unavailable: {error.message || 'Service offline'}</span>
        </div>
      </div>
    );
  }

  const exporters = data?.exporters || [];
  const total = data?.totalExporters ?? exporters.length;
  const healthyCount = data?.healthyCount ?? exporters.filter((e) => e.status === 'healthy').length;
  const offlineCount = data?.offlineCount ?? exporters.filter((e) => e.status === 'offline').length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* 3 Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
        <div style={statBoxStyle}>
          <div style={{ fontSize: '0.7rem', color: '#64748B', fontWeight: 600 }}>ROSTERED PROMETHEUS EXPORTERS</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#00D6D0', margin: '4px 0' }}>
            {total}
          </div>
          <div style={{ fontSize: '0.72rem', color: '#94A3B8' }}>HTTP scrape endpoints</div>
        </div>

        <div style={statBoxStyle}>
          <div style={{ fontSize: '0.7rem', color: '#64748B', fontWeight: 600 }}>HEALTHY / SCRAPING</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#10B981', margin: '4px 0' }}>
            {healthyCount}
          </div>
          <div style={{ fontSize: '0.72rem', color: '#94A3B8' }}>HTTP 200 /metrics responses</div>
        </div>

        <div style={statBoxStyle}>
          <div style={{ fontSize: '0.7rem', color: '#64748B', fontWeight: 600 }}>OFFLINE / FAILED SCRAPES</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: offlineCount > 0 ? '#EF4444' : '#10B981', margin: '4px 0' }}>
            {offlineCount}
          </div>
          <div style={{ fontSize: '0.72rem', color: offlineCount > 0 ? '#EF4444' : '#94A3B8' }}>
            {offlineCount > 0 ? 'Port unreachable or blocked' : 'All exporter targets up'}
          </div>
        </div>
      </div>

      {/* Exporters Table */}
      <div style={cardStyle}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Activity size={18} color="#00D6D0" />
            <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#F1F5F9', margin: 0 }}>
              Exporter Subsystem Scrape Health
            </h3>
          </div>
          <p style={{ fontSize: '0.74rem', color: '#64748B', margin: '4px 0 0 0' }}>
            Active HTTP metrics endpoints (:9182 Core, :9183 NetPulse, :9185 DLP Guard) monitored by Prometheus.
          </p>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #24364D', color: '#64748B' }}>
                <th style={{ padding: '8px 10px' }}>EXPORTER NAME</th>
                <th style={{ padding: '8px 10px' }}>ASSOCIATED HOST</th>
                <th style={{ padding: '8px 10px' }}>PORT / PATH</th>
                <th style={{ padding: '8px 10px' }}>HEALTH STATUS</th>
                <th style={{ padding: '8px 10px' }}>SCRAPE DURATION</th>
                <th style={{ padding: '8px 10px' }}>METRICS COUNT</th>
                <th style={{ padding: '8px 10px' }}>LAST SCRAPED UTC</th>
              </tr>
            </thead>
            <tbody>
              {exporters.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ padding: '24px', textAlign: 'center', color: '#64748B' }}>
                    No exporter health telemetry available.
                  </td>
                </tr>
              ) : (
                exporters.map((exp) => {
                  const isHealthy = exp.status === 'healthy';
                  const isOffline = exp.status === 'offline';
                  const statusColor = isHealthy ? '#10B981' : isOffline ? '#EF4444' : '#F59E0B';

                  return (
                    <tr key={exp.id} style={{ borderBottom: '1px solid rgba(36, 54, 77, 0.4)' }}>
                      <td style={{ padding: '10px 10px' }}>
                        <div style={{ fontWeight: 600, color: '#F1F5F9' }}>{exp.name}</div>
                        <div style={{ fontSize: '0.68rem', color: '#00D6D0', fontFamily: 'monospace' }}>{exp.id}</div>
                      </td>
                      <td style={{ padding: '10px 10px', color: '#F1F5F9' }}>
                        {exp.hostname}
                      </td>
                      <td style={{ padding: '10px 10px', fontFamily: 'monospace', color: '#38BDF8' }}>
                        :{exp.port}{exp.path}
                      </td>
                      <td style={{ padding: '10px 10px' }}>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            padding: '3px 8px',
                            borderRadius: '12px',
                            fontSize: '0.7rem',
                            fontWeight: 700,
                            background: `${statusColor}20`,
                            color: statusColor,
                            border: `1px solid ${statusColor}40`
                          }}
                        >
                          <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: statusColor }} />
                          {exp.status.toUpperCase()}
                        </span>
                      </td>
                      <td style={{ padding: '10px 10px', color: exp.scrapeDurationMs > 50 ? '#F59E0B' : '#F1F5F9', fontFamily: 'monospace' }}>
                        {exp.scrapeDurationMs != null ? `${exp.scrapeDurationMs}ms` : '—'}
                      </td>
                      <td style={{ padding: '10px 10px', fontWeight: 600, color: '#00D6D0' }}>
                        {exp.metricsCount || 0}
                      </td>
                      <td style={{ padding: '10px 10px', color: '#64748B', fontSize: '0.72rem' }}>
                        {exp.lastScrapeUtc ? new Date(exp.lastScrapeUtc).toLocaleTimeString() : 'Never'}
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
