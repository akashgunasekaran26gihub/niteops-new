import React, { useState } from 'react';
import { Laptop, Activity, AlertTriangle, CheckCircle2, XCircle, Clock, ShieldAlert } from 'lucide-react';

export default function EndpointAvailabilityView({
  data,
  isLoading = false,
  error = null
}) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  if (isLoading) {
    return (
      <div style={cardStyle}>
        <div style={{ color: '#64748B', fontSize: '0.84rem' }}>Probing endpoint availability status...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={cardStyle}>
        <div style={{ color: '#EF4444', fontSize: '0.84rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <AlertTriangle size={16} />
          <span>Endpoint availability unavailable: {error.message || 'Service offline'}</span>
        </div>
      </div>
    );
  }

  const endpoints = data?.endpoints || [];
  const total = endpoints.length || 1;
  const availableCount = data?.totalAvailable ?? endpoints.filter((e) => e.status === 'available').length;
  const unavailableCount = data?.totalUnavailable ?? endpoints.filter((e) => e.status === 'unavailable').length;
  const degradedCount = data?.totalDegraded ?? endpoints.filter((e) => e.status === 'degraded').length;
  const unknownCount = endpoints.filter((e) => e.status === 'unknown' || !e.status).length;
  const availabilityRate = data?.availabilityRate != null ? data.availabilityRate : Math.round((availableCount / total) * 100);
  const historyTrend = data?.historyTrend || [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* 4 Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px' }}>
        <div style={statBoxStyle}>
          <div style={{ fontSize: '0.7rem', color: '#64748B', fontWeight: 600 }}>OVERALL AVAILABILITY RATE</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: availabilityRate >= 95 ? '#10B981' : '#F59E0B', margin: '4px 0' }}>
            {availabilityRate}%
          </div>
          <div style={{ fontSize: '0.72rem', color: '#94A3B8' }}>Uptime across authorized fleet</div>
        </div>

        <div style={statBoxStyle}>
          <div style={{ fontSize: '0.7rem', color: '#64748B', fontWeight: 600 }}>AVAILABLE (ONLINE)</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#10B981', margin: '4px 0' }}>
            {availableCount}
          </div>
          <div style={{ fontSize: '0.72rem', color: '#94A3B8' }}>Active sockets listening</div>
        </div>

        <div style={statBoxStyle}>
          <div style={{ fontSize: '0.7rem', color: '#64748B', fontWeight: 600 }}>UNAVAILABLE (OFFLINE)</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: unavailableCount > 0 ? '#EF4444' : '#10B981', margin: '4px 0' }}>
            {unavailableCount}
          </div>
          <div style={{ fontSize: '0.72rem', color: unavailableCount > 0 ? '#EF4444' : '#94A3B8' }}>
            {unavailableCount > 0 ? 'Requires reachability diagnosis' : 'Zero offline endpoints'}
          </div>
        </div>

        <div style={statBoxStyle}>
          <div style={{ fontSize: '0.7rem', color: '#64748B', fontWeight: 600 }}>DEGRADED / LATENCY</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: degradedCount > 0 ? '#F59E0B' : '#10B981', margin: '4px 0' }}>
            {degradedCount}
          </div>
          <div style={{ fontSize: '0.72rem', color: '#94A3B8' }}>High response time or jitter</div>
        </div>
      </div>

      {/* Endpoint Availability Table */}
      <div style={cardStyle}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Laptop size={18} color="#00D6D0" />
              <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#F1F5F9', margin: 0 }}>
                Endpoint Availability Telemetry
              </h3>
            </div>
            <p style={{ fontSize: '0.74rem', color: '#64748B', margin: '4px 0 0 0' }}>
              Backend-authorized endpoint reachability, socket response times, and uptime ratings.
            </p>
          </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #24364D', color: '#64748B' }}>
                <th style={{ padding: '8px 10px' }}>ENDPOINT / HOSTNAME</th>
                <th style={{ padding: '8px 10px' }}>IP ADDRESS</th>
                <th style={{ padding: '8px 10px' }}>AVAILABILITY STATUS</th>
                <th style={{ padding: '8px 10px' }}>UPTIME</th>
                <th style={{ padding: '8px 10px' }}>LATENCY (RTT)</th>
                <th style={{ padding: '8px 10px' }}>OS PLATFORM</th>
                <th style={{ padding: '8px 10px' }}>LAST KNOWN SEEN</th>
              </tr>
            </thead>
            <tbody>
              {endpoints.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ padding: '24px', textAlign: 'center', color: '#64748B' }}>
                    No endpoint availability records match the current filter criteria.
                  </td>
                </tr>
              ) : (
                endpoints.map((ep) => {
                  const isAvailable = ep.status === 'available';
                  const isUnavailable = ep.status === 'unavailable';
                  const isDegraded = ep.status === 'degraded';
                  const statusColor = isAvailable ? '#10B981' : isDegraded ? '#F59E0B' : isUnavailable ? '#EF4444' : '#64748B';

                  return (
                    <tr key={ep.id} style={{ borderBottom: '1px solid rgba(36, 54, 77, 0.4)' }}>
                      <td style={{ padding: '10px 10px' }}>
                        <div style={{ fontWeight: 600, color: '#F1F5F9' }}>{ep.hostname}</div>
                        <div style={{ fontSize: '0.68rem', color: '#00D6D0', fontFamily: 'monospace' }}>{ep.id}</div>
                      </td>
                      <td style={{ padding: '10px 10px', color: '#94A3B8', fontFamily: 'monospace' }}>
                        {ep.ip || '—'}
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
                            background: isAvailable
                              ? 'rgba(16, 185, 129, 0.15)'
                              : isDegraded
                              ? 'rgba(245, 158, 11, 0.15)'
                              : isUnavailable
                              ? 'rgba(239, 68, 68, 0.15)'
                              : 'rgba(100, 116, 139, 0.15)',
                            color: statusColor,
                            border: `1px solid ${statusColor}40`
                          }}
                        >
                          <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: statusColor }} />
                          {ep.status ? ep.status.toUpperCase() : 'UNKNOWN'}
                        </span>
                      </td>
                      <td style={{ padding: '10px 10px', fontWeight: 600, color: '#F1F5F9' }}>
                        {ep.uptimePercent != null ? `${ep.uptimePercent}%` : '—'}
                      </td>
                      <td style={{ padding: '10px 10px', color: ep.responseTimeMs > 200 ? '#F59E0B' : '#00D6D0', fontFamily: 'monospace' }}>
                        {ep.responseTimeMs != null ? `${ep.responseTimeMs}ms` : '—'}
                      </td>
                      <td style={{ padding: '10px 10px', color: '#94A3B8' }}>
                        {ep.operatingSystem || 'Windows'}
                      </td>
                      <td style={{ padding: '10px 10px', color: '#64748B', fontSize: '0.72rem' }}>
                        {ep.lastKnownAvailability ? new Date(ep.lastKnownAvailability).toLocaleTimeString() : 'Unknown'}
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
