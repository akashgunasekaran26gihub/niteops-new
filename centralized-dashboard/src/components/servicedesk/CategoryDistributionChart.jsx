import React from 'react';
import { Tag, AlertCircle, FolderKanban } from 'lucide-react';

export default function CategoryDistributionChart({
  data,
  isLoading = false,
  error = null
}) {
  if (isLoading) {
    return (
      <div style={cardStyle}>
        <div style={{ color: '#64748B', fontSize: '0.84rem' }}>Calculating category distribution telemetry...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={cardStyle}>
        <div style={{ color: '#EF4444', fontSize: '0.84rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <AlertCircle size={16} />
          <span>Category analytics unavailable: {error.message || 'Service offline'}</span>
        </div>
      </div>
    );
  }

  const categories = data?.categories || [];
  const maxCount = Math.max(...categories.map((c) => c.count || 0), 10);

  // Palette for dynamic backend categories
  const categoryPalette = ['#00D6D0', '#10B981', '#3B82F6', '#A78BFA', '#F59E0B', '#EC4899', '#64748B'];

  return (
    <div style={cardStyle}>
      {/* Header */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <FolderKanban size={18} color="#00D6D0" />
          <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#F1F5F9', margin: 0 }}>
            Category Distribution Telemetry
          </h3>
        </div>
        <p style={{ fontSize: '0.74rem', color: '#64748B', margin: '4px 0 0 0' }}>
          Real ticket volume distribution across backend-provided service categories.
        </p>
      </div>

      {/* Category List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        {categories.map((cat, idx) => {
          const color = categoryPalette[idx % categoryPalette.length];
          const pct = Math.round((cat.count / maxCount) * 100);

          return (
            <div key={cat.categoryId || idx} style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem' }}>
                <span style={{ fontWeight: 600, color: '#F1F5F9' }}>{cat.categoryName}</span>
                <div style={{ fontSize: '0.76rem', color: '#94A3B8' }}>
                  <strong style={{ color }}>{cat.count}</strong> tickets ({cat.percentage}%)
                  {cat.avgResolutionHours != null && (
                    <span style={{ color: '#64748B', marginLeft: '8px' }}>
                      · Avg: {cat.avgResolutionHours}h
                    </span>
                  )}
                </div>
              </div>

              {/* Bar */}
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
