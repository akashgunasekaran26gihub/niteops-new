import React, { useState } from 'react';
import { BarChart3, TrendingUp, Calendar, Layers, AlertCircle } from 'lucide-react';

export default function TicketVolumeChart({
  data,
  isLoading = false,
  error = null,
  timeRange = '30d'
}) {
  const [hoveredPoint, setHoveredPoint] = useState(null);

  if (isLoading) {
    return (
      <div className="chart-loading-container" style={containerStyle}>
        <div style={{ color: '#64748B', fontSize: '0.86rem' }}>Loading ticket volume time-series telemetry...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={containerStyle}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#EF4444', fontSize: '0.86rem' }}>
          <AlertCircle size={18} />
          <span>Ticket volume metrics unavailable: {error.message || 'Service unreachable'}</span>
        </div>
      </div>
    );
  }

  const timeSeries = data?.timeSeries || [];
  const totalIncoming = data?.totalIncoming ?? 0;
  const totalResolved = data?.totalResolved ?? 0;
  const netChange = data?.netChange ?? 0;

  if (timeSeries.length === 0) {
    return (
      <div style={containerStyle}>
        <div style={{ color: '#64748B', fontSize: '0.86rem', textAlign: 'center', padding: '40px 0' }}>
          No ticket volume records available for the selected filters.
        </div>
      </div>
    );
  }

  // Calculate SVG chart geometry
  const width = 640;
  const height = 240;
  const padding = { top: 20, right: 30, bottom: 40, left: 45 };
  const chartW = width - padding.left - padding.right;
  const chartH = height - padding.top - padding.bottom;

  const maxVal = Math.max(
    ...timeSeries.map((d) => Math.max(d.created || 0, d.resolved || 0, (d.openBacklog || 0) / 4)),
    10
  );

  const getX = (idx) => padding.left + (idx / (timeSeries.length - 1 || 1)) * chartW;
  const getY = (val) => padding.top + chartH - (val / maxVal) * chartH;

  const createdPoints = timeSeries.map((d, i) => `${getX(i)},${getY(d.created || 0)}`).join(' ');
  const resolvedPoints = timeSeries.map((d, i) => `${getX(i)},${getY(d.resolved || 0)}`).join(' ');

  const areaCreatedPath = `M ${getX(0)},${padding.top + chartH} L ${createdPoints} L ${getX(
    timeSeries.length - 1
  )},${padding.top + chartH} Z`;

  return (
    <div style={containerStyle}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <BarChart3 size={18} color="#00D6D0" />
            <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#F1F5F9', margin: 0 }}>
              Ticket Volume &amp; Ingestion Trends
            </h3>
          </div>
          <p style={{ fontSize: '0.74rem', color: '#64748B', margin: '4px 0 0 0' }}>
            Daily distribution of incoming new tickets vs. completed ticket resolutions.
          </p>
        </div>

        {/* Legend */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', fontSize: '0.74rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ width: '10px', height: '10px', borderRadius: '2px', background: '#00D6D0' }} />
            <span style={{ color: '#94A3B8' }}>Incoming Volume ({totalIncoming})</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ width: '10px', height: '10px', borderRadius: '2px', background: '#10B981' }} />
            <span style={{ color: '#94A3B8' }}>Resolved Volume ({totalResolved})</span>
          </div>
        </div>
      </div>

      {/* SVG Chart */}
      <div style={{ position: 'relative', width: '100%', overflowX: 'auto' }}>
        <svg
          viewBox={`0 0 ${width} ${height}`}
          style={{ width: '100%', height: 'auto', maxHeight: '280px', display: 'block' }}
        >
          <defs>
            <linearGradient id="createdGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#00D6D0" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#00D6D0" stopOpacity="0.0" />
            </linearGradient>
            <linearGradient id="resolvedGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#10B981" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#10B981" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Grid lines */}
          {[0, 0.25, 0.5, 0.75, 1].map((pct, i) => {
            const y = padding.top + chartH * pct;
            const val = Math.round(maxVal * (1 - pct));
            return (
              <g key={i}>
                <line
                  x1={padding.left}
                  y1={y}
                  x2={padding.left + chartW}
                  y2={y}
                  stroke="#24364D"
                  strokeDasharray="3 3"
                  strokeWidth="1"
                />
                <text
                  x={padding.left - 8}
                  y={y + 4}
                  fill="#64748B"
                  fontSize="10"
                  textAnchor="end"
                  fontFamily="monospace"
                >
                  {val}
                </text>
              </g>
            );
          })}

          {/* Fill Areas */}
          <path d={areaCreatedPath} fill="url(#createdGrad)" />

          {/* Trend Lines */}
          <polyline fill="none" stroke="#00D6D0" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" points={createdPoints} />
          <polyline fill="none" stroke="#10B981" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" points={resolvedPoints} />

          {/* Interactive Data Points */}
          {timeSeries.map((d, idx) => {
            const cx = getX(idx);
            const cyCreated = getY(d.created || 0);
            const cyResolved = getY(d.resolved || 0);
            const isHovered = hoveredPoint === idx;

            return (
              <g
                key={idx}
                onMouseEnter={() => setHoveredPoint(idx)}
                onMouseLeave={() => setHoveredPoint(null)}
                style={{ cursor: 'pointer' }}
              >
                {/* Vertical hover guide */}
                {isHovered && (
                  <line
                    x1={cx}
                    y1={padding.top}
                    x2={cx}
                    y2={padding.top + chartH}
                    stroke="#00D6D0"
                    strokeWidth="1"
                    strokeDasharray="2 2"
                  />
                )}

                <circle
                  cx={cx}
                  cy={cyCreated}
                  r={isHovered ? 5 : 3}
                  fill="#00D6D0"
                  stroke="#080F1C"
                  strokeWidth="2"
                />
                <circle
                  cx={cx}
                  cy={cyResolved}
                  r={isHovered ? 5 : 3}
                  fill="#10B981"
                  stroke="#080F1C"
                  strokeWidth="2"
                />

                {/* X-Axis date label (every 3-5 points to prevent crowding) */}
                {(idx % Math.ceil(timeSeries.length / 7) === 0 || idx === timeSeries.length - 1) && (
                  <text
                    x={cx}
                    y={padding.top + chartH + 18}
                    fill="#64748B"
                    fontSize="9"
                    textAnchor="middle"
                    fontFamily="monospace"
                  >
                    {d.date ? d.date.slice(5) : `P${idx + 1}`}
                  </text>
                )}
              </g>
            );
          })}
        </svg>

        {/* Floating Tooltip */}
        {hoveredPoint != null && timeSeries[hoveredPoint] && (
          <div
            style={{
              position: 'absolute',
              top: '12px',
              right: '24px',
              background: '#0B1423',
              border: '1px solid #00D6D0',
              borderRadius: '8px',
              padding: '8px 12px',
              boxShadow: '0 8px 20px rgba(0,0,0,0.6)',
              fontSize: '0.74rem',
              color: '#F1F5F9',
              zIndex: 10,
              pointerEvents: 'none'
            }}
          >
            <div style={{ color: '#00D6D0', fontWeight: 700, marginBottom: '4px' }}>
              {timeSeries[hoveredPoint].date || `Period ${hoveredPoint + 1}`}
            </div>
            <div>Incoming: <strong style={{ color: '#00D6D0' }}>{timeSeries[hoveredPoint].created}</strong></div>
            <div>Resolved: <strong style={{ color: '#10B981' }}>{timeSeries[hoveredPoint].resolved}</strong></div>
            {timeSeries[hoveredPoint].openBacklog != null && (
              <div>Backlog: <strong style={{ color: '#F59E0B' }}>{timeSeries[hoveredPoint].openBacklog}</strong></div>
            )}
          </div>
        )}
      </div>

      {/* Summary Footer */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: '12px',
          paddingTop: '12px',
          borderTop: '1px solid #24364D',
          fontSize: '0.74rem'
        }}
      >
        <div>
          <span style={{ color: '#64748B' }}>Total Ingested: </span>
          <strong style={{ color: '#F1F5F9' }}>{totalIncoming}</strong>
        </div>
        <div>
          <span style={{ color: '#64748B' }}>Total Resolved: </span>
          <strong style={{ color: '#10B981' }}>{totalResolved}</strong>
        </div>
        <div>
          <span style={{ color: '#64748B' }}>Net Backlog Delta: </span>
          <strong style={{ color: netChange >= 0 ? '#F59E0B' : '#10B981' }}>
            {netChange > 0 ? `+${netChange}` : netChange}
          </strong>
        </div>
      </div>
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
