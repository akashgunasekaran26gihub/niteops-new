import React from 'react';
import { Layers, AlertTriangle, CheckCircle2, ArrowUpCircle } from 'lucide-react';

export default function AgentVersionsView({
  data,
  isLoading = false,
  error = null
}) {
  if (isLoading) {
    return (
      <div style={cardStyle}>
        <div style={{ color: '#64748B', fontSize: '0.84rem' }}>Analyzing agent version distribution across fleet...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={cardStyle}>
        <div style={{ color: '#EF4444', fontSize: '0.84rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <AlertTriangle size={16} />
          <span>Agent version distribution unavailable: {error.message || 'Service offline'}</span>
        </div>
      </div>
    );
  }

  const latestVersion = data?.currentLatestVersion || '2.1.0-net462';
  const distribution = data?.distribution || [];
  const endpointsByVersion = data?.endpointsByVersion || [];

  const maxCount = Math.max(...distribution.map((d) => d.count || 0), 1);
  const versionColors = ['#00D6D0', '#F59E0B', '#EF4444', '#A78BFA', '#10B981'];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Top Version Indicator Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
        <div style={statBoxStyle}>
          <div style={{ fontSize: '0.7rem', color: '#64748B', fontWeight: 600 }}>CURRENT LATEST RELEASE</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#00D6D0', margin: '4px 0', fontFamily: 'monospace' }}>
            {latestVersion}
          </div>
          <div style={{ fontSize: '0.72rem', color: '#10B981' }}>Verified enterprise build</div>
        </div>

        <div style={statBoxStyle}>
          <div style={{ fontSize: '0.7rem', color: '#64748B', fontWeight: 600 }}>ACTIVE VERSIONS IN FLEET</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#F1F5F9', margin: '4px 0' }}>
            {distribution.length} <span style={{ fontSize: '0.9rem' }}>Variants</span>
          </div>
          <div style={{ fontSize: '0.72rem', color: '#94A3B8' }}>Version drift tracking</div>
        </div>

        <div style={statBoxStyle}>
          <div style={{ fontSize: '0.7rem', color: '#64748B', fontWeight: 600 }}>OUTDATED AGENTS</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 800, color: distribution.some((d) => d.isOutdated) ? '#F59E0B' : '#10B981', margin: '4px 0' }}>
            {distribution.filter((d) => d.isOutdated).reduce((acc, curr) => acc + curr.count, 0)}
          </div>
          <div style={{ fontSize: '0.72rem', color: '#94A3B8' }}>Upgrade recommended</div>
        </div>
      </div>

      {/* Version Distribution Breakdown */}
      <div style={cardStyle}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Layers size={18} color="#00D6D0" />
            <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#F1F5F9', margin: 0 }}>
              Agent Version Fleet Distribution
            </h3>
          </div>
          <p style={{ fontSize: '0.74rem', color: '#64748B', margin: '4px 0 0 0' }}>
            Comparative distribution of agent versions running on registered endpoints.
          </p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {distribution.map((dist, idx) => {
            const color = versionColors[idx % versionColors.length];
            const pct = Math.round((dist.count / maxCount) * 100);

            return (
              <div key={dist.version} style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontWeight: 700, fontFamily: 'monospace', color: '#F1F5F9' }}>
                      {dist.version}
                    </span>
                    {dist.version === latestVersion ? (
                      <span
                        style={{
                          fontSize: '0.64rem',
                          padding: '1px 6px',
                          borderRadius: '8px',
                          background: 'rgba(16, 185, 129, 0.2)',
                          color: '#10B981',
                          fontWeight: 700
                        }}
                      >
                        LATEST
                      </span>
                    ) : dist.isOutdated ? (
                      <span
                        style={{
                          fontSize: '0.64rem',
                          padding: '1px 6px',
                          borderRadius: '8px',
                          background: 'rgba(245, 158, 11, 0.2)',
                          color: '#F59E0B',
                          fontWeight: 700
                        }}
                      >
                        OUTDATED
                      </span>
                    ) : null}
                  </div>
                  <div style={{ fontSize: '0.76rem', color: '#94A3B8' }}>
                    <strong style={{ color }}>{dist.count}</strong> endpoints ({dist.percentage}%)
                  </div>
                </div>

                <div style={{ height: '8px', background: '#0B1423', borderRadius: '4px', overflow: 'hidden' }}>
                  <div
                    style={{
                      width: `${pct}%`,
                      height: '100%',
                      background: color,
                      borderRadius: '4px',
                      transition: 'width 0.4s ease'
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Endpoints by Version Table */}
      {endpointsByVersion.length > 0 && (
        <div style={cardStyle}>
          <div>
            <h3 style={{ fontSize: '0.94rem', fontWeight: 700, color: '#F1F5F9', margin: 0 }}>
              Endpoints by Assigned Agent Version
            </h3>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #24364D', color: '#64748B' }}>
                  <th style={{ padding: '8px 10px' }}>HOSTNAME</th>
                  <th style={{ padding: '8px 10px' }}>ENDPOINT ID</th>
                  <th style={{ padding: '8px 10px' }}>RUNNING VERSION</th>
                  <th style={{ padding: '8px 10px' }}>COMPLIANCE</th>
                  <th style={{ padding: '8px 10px' }}>LAST UPDATED UTC</th>
                </tr>
              </thead>
              <tbody>
                {endpointsByVersion.map((ep) => (
                  <tr key={ep.endpointId} style={{ borderBottom: '1px solid rgba(36, 54, 77, 0.4)' }}>
                    <td style={{ padding: '10px 10px', color: '#F1F5F9', fontWeight: 600 }}>{ep.hostname}</td>
                    <td style={{ padding: '10px 10px', color: '#00D6D0', fontFamily: 'monospace' }}>{ep.endpointId}</td>
                    <td style={{ padding: '10px 10px', color: '#94A3B8', fontFamily: 'monospace' }}>{ep.version}</td>
                    <td style={{ padding: '10px 10px' }}>
                      <span
                        style={{
                          padding: '2px 8px',
                          borderRadius: '10px',
                          fontSize: '0.7rem',
                          fontWeight: 700,
                          background: ep.isLatest ? 'rgba(16, 185, 129, 0.15)' : 'rgba(245, 158, 11, 0.15)',
                          color: ep.isLatest ? '#10B981' : '#F59E0B'
                        }}
                      >
                        {ep.isLatest ? 'Compliant' : 'Upgrade Needed'}
                      </span>
                    </td>
                    <td style={{ padding: '10px 10px', color: '#64748B', fontSize: '0.72rem' }}>
                      {ep.lastUpdatedUtc ? new Date(ep.lastUpdatedUtc).toLocaleDateString() : '—'}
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
