import React from 'react';
import { TrendingUp, TrendingDown, Minus, AlertCircle, Loader2 } from 'lucide-react';

export default function MetricCard({
  title,
  value,
  subtext,
  delta,
  deltaLabel = 'vs previous period',
  deltaPositiveIsGood = true,
  icon: Icon,
  accentColor = '#00D6D0',
  isLoading = false,
  error = null,
  onClick,
  tooltip
}) {
  const isPositive = delta > 0;
  const isNegative = delta < 0;
  const isZero = delta === 0 || delta == null;

  // Good or bad delta color
  let deltaColor = '#94A3B8';
  if (!isZero) {
    if (deltaPositiveIsGood) {
      deltaColor = isPositive ? '#10B981' : '#EF4444';
    } else {
      deltaColor = isPositive ? '#EF4444' : '#10B981';
    }
  }

  return (
    <div
      onClick={onClick}
      title={tooltip}
      style={{
        background: '#14243A',
        border: '1px solid #24364D',
        borderRadius: '10px',
        padding: '18px 20px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: '12px',
        cursor: onClick ? 'pointer' : 'default',
        position: 'relative',
        overflow: 'hidden',
        transition: 'all 0.18s ease'
      }}
      onMouseEnter={(e) => {
        if (onClick) {
          e.currentTarget.style.borderColor = accentColor;
          e.currentTarget.style.background = '#182C46';
        }
      }}
      onMouseLeave={(e) => {
        if (onClick) {
          e.currentTarget.style.borderColor = '#24364D';
          e.currentTarget.style.background = '#14243A';
        }
      }}
    >
      {/* Top Accent Line */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: '2px',
          background: accentColor,
          opacity: 0.8
        }}
      />

      {/* Header: Title and Icon */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
        <span style={{ fontSize: '0.78rem', fontWeight: 600, color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
          {title}
        </span>
        {Icon && (
          <div
            style={{
              padding: '6px',
              borderRadius: '6px',
              background: 'rgba(255, 255, 255, 0.04)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: accentColor
            }}
          >
            <Icon size={16} />
          </div>
        )}
      </div>

      {/* Center: Value or Loading State */}
      <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
        {isLoading ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#64748B', fontSize: '1.1rem' }}>
            <Loader2 size={18} className="animate-spin" />
            <span style={{ fontSize: '0.9rem' }}>Fetching...</span>
          </div>
        ) : error ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#EF4444', fontSize: '0.84rem' }}>
            <AlertCircle size={16} />
            <span>Unavailable</span>
          </div>
        ) : (
          <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#F1F5F9', letterSpacing: '-0.02em', lineHeight: 1 }}>
            {value != null ? value : '—'}
          </div>
        )}
      </div>

      {/* Footer: Subtext or Delta Indicator */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.72rem', color: '#64748B' }}>
        <span>{subtext || ''}</span>
        {delta != null && !isLoading && !error && (
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '3px',
              fontWeight: 700,
              color: deltaColor
            }}
          >
            {isPositive && <TrendingUp size={12} />}
            {isNegative && <TrendingDown size={12} />}
            {isZero && <Minus size={12} />}
            <span>
              {isPositive ? `+${delta}%` : `${delta}%`} {deltaLabel}
            </span>
          </span>
        )}
      </div>
    </div>
  );
}
