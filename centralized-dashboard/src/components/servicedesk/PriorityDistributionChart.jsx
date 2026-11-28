import React, { useState } from 'react';
import { AlertCircle, PieChart, ShieldAlert } from 'lucide-react';

export default function PriorityDistributionChart({
  data,
  isLoading = false,
  error = null
}) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  if (isLoading) {
    return (
      <div style={cardStyle}>
        <div style={{ color: '#64748B', fontSize: '0.84rem' }}>Calculating priority distribution metrics...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={cardStyle}>
        <div style={{ color: '#EF4444', fontSize: '0.84rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <AlertCircle size={16} />
          <span>Priority analytics unavailable: {error.message || 'Service offline'}</span>
        </div>
      </div>
    );
  }

  const distribution = data?.distribution || [];
  const totalTickets = distribution.reduce((acc, curr) => acc + (curr.count || 0), 0) || 1;

  // Build SVG Donut Arc calculations
  let currentAngle = 0;
  const radius = 60;
  const cx = 80;
  const cy = 80;

  const arcs = distribution.map((item, idx) => {
    const fraction = (item.count || 0) / totalTickets;
    const angle = fraction * 360;
    const startAngle = currentAngle;
    const endAngle = currentAngle + angle;
    currentAngle += angle;

    const startRad = (startAngle - 90) * (Math.PI / 180);
    const endRad = (endAngle - 90) * (Math.PI / 180);

    const x1 = cx + radius * Math.cos(startRad);
    const y1 = cy + radius * Math.sin(startRad);
    const x2 = cx + radius * Math.cos(endRad);
    const y2 = cy + radius * Math.sin(endRad);

    const largeArc = angle > 180 ? 1 : 0;
    const pathData = `M ${cx} ${cy} L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2} Z`;

    const color =
      item.color ||
      (item.priority === 'Critical'
        ? '#EF4444'
        : item.priority === 'High'
        ? '#F59E0B'
        : item.priority === 'Medium'
        ? '#00D6D0'
        : '#64748B');

    return {
      ...item,
      pathData,
      color,
      fraction,
      percentage: item.percentage != null ? item.percentage : Math.round(fraction * 100)
    };
  });

  return (
    <div style={cardStyle}>
      {/* Header */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <ShieldAlert size={18} color="#00D6D0" />
          <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#F1F5F9', margin: 0 }}>
            Priority Distribution Telemetry
          </h3>
        </div>
        <p style={{ fontSize: '0.74rem', color: '#64748B', margin: '4px 0 0 0' }}>
          Accurate counts and percentage breakdown by backend priority classification.
        </p>
      </div>

      {/* Donut and Legend Layout */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-around', flexWrap: 'wrap', gap: '20px' }}>
        {/* SVG Donut */}
        <div style={{ position: 'relative', width: '160px', height: '160px' }}>
          <svg viewBox="0 0 160 160" width="160" height="160">
            {arcs.map((arc, i) => (
              <path
                key={i}
                d={arc.pathData}
                fill={arc.color}
                opacity={hoveredIdx === null || hoveredIdx === i ? 1 : 0.4}
                style={{ cursor: 'pointer', transition: 'opacity 0.2s' }}
                onMouseEnter={() => setHoveredIdx(i)}
                onMouseLeave={() => setHoveredIdx(null)}
              />
            ))}
            {/* Donut Hole */}
            <circle cx={cx} cy={cy} r="38" fill="#14243A" />
            <text x={cx} y={cy - 4} fill="#64748B" fontSize="9" textAnchor="middle">
              TOTAL
            </text>
            <text x={cx} y={cy + 14} fill="#F1F5F9" fontSize="14" fontWeight="800" textAnchor="middle">
              {totalTickets}
            </text>
          </svg>
        </div>

        {/* Legend & Breakdown List */}
        <div style={{ flex: 1, minWidth: '180px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {arcs.map((arc, idx) => (
            <div
              key={arc.priority}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '6px 10px',
                borderRadius: '6px',
                background: hoveredIdx === idx ? 'rgba(255, 255, 255, 0.04)' : 'transparent',
                cursor: 'pointer'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: arc.color }} />
                <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#F1F5F9' }}>
                  {arc.priority}
                </span>
              </div>
              <div style={{ fontSize: '0.78rem' }}>
                <strong style={{ color: arc.color }}>{arc.count}</strong>{' '}
                <span style={{ color: '#64748B' }}>({arc.percentage}%)</span>
              </div>
            </div>
          ))}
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
