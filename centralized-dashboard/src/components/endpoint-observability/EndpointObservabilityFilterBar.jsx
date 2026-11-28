import React from 'react';
import {
  Filter,
  Search,
  Building2,
  Activity,
  Layers,
  RotateCcw,
  X,
  Laptop,
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';

export default function EndpointObservabilityFilterBar({
  filters,
  onChangeFilter,
  onResetFilters,
  clients = [],
  currentTenantId = '',
  availableVersions = ['2.1.0-net462', '2.0.0', '1.8.4'],
  disabled = false
}) {
  let activeCount = 0;
  if (filters.search) activeCount++;
  if (filters.status && filters.status !== 'all') activeCount++;
  if (filters.healthStatus && filters.healthStatus !== 'all') activeCount++;
  if (filters.version && filters.version !== 'all') activeCount++;
  if (filters.deploymentStatus && filters.deploymentStatus !== 'all') activeCount++;

  return (
    <div
      style={{
        background: '#14243A',
        border: '1px solid #24364D',
        borderRadius: '10px',
        padding: '16px 20px',
        display: 'flex',
        flexDirection: 'column',
        gap: '14px'
      }}
    >
      {/* Top Header: Title & Actions */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '10px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Filter size={16} color="#00D6D0" />
          <span style={{ fontSize: '0.86rem', fontWeight: 700, color: '#F1F5F9' }}>
            Endpoint &amp; Deployment Filter Controls
          </span>
          {activeCount > 0 && (
            <span
              style={{
                fontSize: '0.68rem',
                padding: '2px 8px',
                borderRadius: '12px',
                background: 'rgba(0, 214, 208, 0.15)',
                color: '#00D6D0',
                border: '1px solid rgba(0, 214, 208, 0.3)',
                fontWeight: 700
              }}
            >
              {activeCount} Active
            </span>
          )}
        </div>

        {activeCount > 0 && (
          <button
            type="button"
            onClick={onResetFilters}
            disabled={disabled}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
              padding: '5px 10px',
              background: 'rgba(239, 68, 68, 0.1)',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              borderRadius: '6px',
              color: '#EF4444',
              fontSize: '0.74rem',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            <RotateCcw size={12} /> Clear Filters
          </button>
        )}
      </div>

      {/* Filter Inputs Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: '12px'
        }}
      >
        {/* 1. Global Search */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <label style={{ fontSize: '0.7rem', fontWeight: 600, color: '#94A3B8', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Search size={12} color="#00D6D0" /> Search Host / IP / ID
          </label>
          <div style={{ position: 'relative' }}>
            <input
              type="text"
              placeholder="e.g. DESKTOP, 10.252..."
              value={filters.search || ''}
              onChange={(e) => onChangeFilter('search', e.target.value)}
              disabled={disabled}
              style={{
                width: '100%',
                padding: '6px 26px 6px 8px',
                background: '#0B1423',
                border: '1px solid #24364D',
                borderRadius: '6px',
                color: '#F1F5F9',
                fontSize: '0.76rem',
                outline: 'none'
              }}
            />
            {filters.search && (
              <button
                type="button"
                onClick={() => onChangeFilter('search', '')}
                style={{
                  position: 'absolute',
                  right: '6px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'transparent',
                  border: 'none',
                  color: '#64748B',
                  cursor: 'pointer'
                }}
              >
                <X size={12} />
              </button>
            )}
          </div>
        </div>

        {/* 2. Tenant Context */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <label style={{ fontSize: '0.7rem', fontWeight: 600, color: '#94A3B8', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Building2 size={12} color="#00D6D0" /> Organization Tenant
          </label>
          <select
            value={filters.tenantId || currentTenantId || ''}
            onChange={(e) => onChangeFilter('tenantId', e.target.value)}
            disabled={disabled || clients.length <= 1}
            style={{
              padding: '6px 8px',
              background: '#0B1423',
              border: '1px solid #24364D',
              borderRadius: '6px',
              color: '#F1F5F9',
              fontSize: '0.76rem',
              outline: 'none'
            }}
          >
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.id})
              </option>
            ))}
          </select>
        </div>

        {/* 3. Endpoint Availability Status Filter */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <label style={{ fontSize: '0.7rem', fontWeight: 600, color: '#94A3B8', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Laptop size={12} color="#00D6D0" /> Availability
          </label>
          <select
            value={filters.status || 'all'}
            onChange={(e) => onChangeFilter('status', e.target.value)}
            disabled={disabled}
            style={{
              padding: '6px 8px',
              background: '#0B1423',
              border: '1px solid #24364D',
              borderRadius: '6px',
              color: '#F1F5F9',
              fontSize: '0.76rem',
              outline: 'none'
            }}
          >
            <option value="all">All States</option>
            <option value="available">Available (Online)</option>
            <option value="unavailable">Unavailable (Offline)</option>
            <option value="degraded">Degraded (High Latency)</option>
            <option value="unknown">Unknown</option>
          </select>
        </div>

        {/* 4. Agent Health Status Filter */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <label style={{ fontSize: '0.7rem', fontWeight: 600, color: '#94A3B8', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Activity size={12} color="#00D6D0" /> Agent Health
          </label>
          <select
            value={filters.healthStatus || 'all'}
            onChange={(e) => onChangeFilter('healthStatus', e.target.value)}
            disabled={disabled}
            style={{
              padding: '6px 8px',
              background: '#0B1423',
              border: '1px solid #24364D',
              borderRadius: '6px',
              color: '#F1F5F9',
              fontSize: '0.76rem',
              outline: 'none'
            }}
          >
            <option value="all">All Health Tiers</option>
            <option value="healthy">Healthy</option>
            <option value="warning">Warning (Idle / Packet Loss)</option>
            <option value="critical">Critical</option>
            <option value="offline">Offline</option>
          </select>
        </div>

        {/* 5. Agent Version Filter */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <label style={{ fontSize: '0.7rem', fontWeight: 600, color: '#94A3B8', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Layers size={12} color="#00D6D0" /> Agent Version
          </label>
          <select
            value={filters.version || 'all'}
            onChange={(e) => onChangeFilter('version', e.target.value)}
            disabled={disabled}
            style={{
              padding: '6px 8px',
              background: '#0B1423',
              border: '1px solid #24364D',
              borderRadius: '6px',
              color: '#F1F5F9',
              fontSize: '0.76rem',
              outline: 'none'
            }}
          >
            <option value="all">All Versions</option>
            {availableVersions.map((v) => (
              <option key={v} value={v}>{v}</option>
            ))}
          </select>
        </div>

        {/* 6. Deployment Status Filter */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <label style={{ fontSize: '0.7rem', fontWeight: 600, color: '#94A3B8', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <CheckCircle2 size={12} color="#00D6D0" /> Deployment Status
          </label>
          <select
            value={filters.deploymentStatus || 'all'}
            onChange={(e) => onChangeFilter('deploymentStatus', e.target.value)}
            disabled={disabled}
            style={{
              padding: '6px 8px',
              background: '#0B1423',
              border: '1px solid #24364D',
              borderRadius: '6px',
              color: '#F1F5F9',
              fontSize: '0.76rem',
              outline: 'none'
            }}
          >
            <option value="all">All Deployments</option>
            <option value="successful">Successful</option>
            <option value="failed">Failed</option>
            <option value="in_progress">In Progress</option>
            <option value="pending">Pending</option>
          </select>
        </div>
      </div>

      {/* Active Filter Chips */}
      {activeCount > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', paddingTop: '4px' }}>
          {filters.search && (
            <span style={chipStyle} onClick={() => onChangeFilter('search', '')}>
              Search: "{filters.search}" <X size={11} />
            </span>
          )}
          {filters.status && filters.status !== 'all' && (
            <span style={chipStyle} onClick={() => onChangeFilter('status', 'all')}>
              State: {filters.status} <X size={11} />
            </span>
          )}
          {filters.healthStatus && filters.healthStatus !== 'all' && (
            <span style={chipStyle} onClick={() => onChangeFilter('healthStatus', 'all')}>
              Health: {filters.healthStatus} <X size={11} />
            </span>
          )}
          {filters.version && filters.version !== 'all' && (
            <span style={chipStyle} onClick={() => onChangeFilter('version', 'all')}>
              Version: {filters.version} <X size={11} />
            </span>
          )}
          {filters.deploymentStatus && filters.deploymentStatus !== 'all' && (
            <span style={chipStyle} onClick={() => onChangeFilter('deploymentStatus', 'all')}>
              Deployment: {filters.deploymentStatus} <X size={11} />
            </span>
          )}
        </div>
      )}
    </div>
  );
}

const chipStyle = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '4px',
  padding: '3px 8px',
  borderRadius: '12px',
  background: 'rgba(0, 214, 208, 0.08)',
  border: '1px solid rgba(0, 214, 208, 0.2)',
  color: '#00D6D0',
  fontSize: '0.7rem',
  cursor: 'pointer'
};
