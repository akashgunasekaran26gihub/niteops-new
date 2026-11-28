import React from 'react';
import {
  Filter,
  Calendar,
  Building2,
  FolderKanban,
  AlertCircle,
  Clock,
  UserCheck,
  RotateCcw,
  Tag,
  X
} from 'lucide-react';

export default function ServiceDeskFilterBar({
  filters,
  onChangeFilter,
  onResetFilters,
  filterOptions = {},
  clients = [],
  currentTenantId = '',
  disabled = false
}) {
  const departments = filterOptions.departments || [
    'IT Infrastructure',
    'Network Operations',
    'Information Security / DLP',
    'Endpoint Management',
    'Finance & Compliance',
    'Operations'
  ];

  const categories = filterOptions.categories || [
    'Network & Connectivity',
    'Security & DLP Incidents',
    'OS & Workstation Telemetry',
    'IAM & Access Requests',
    'Software & Tools Deployment',
    'Hardware & Peripheral'
  ];

  const priorities = filterOptions.priorities || ['Critical', 'High', 'Medium', 'Low'];
  const statuses = filterOptions.statuses || ['Open', 'In Progress', 'Pending Vendor', 'Escalated', 'Resolved', 'Closed'];
  const technicians = filterOptions.technicians || [];

  // Count active filters (ignoring defaults like timeRange=30d or tenantId)
  let activeCount = 0;
  if (filters.timeRange && filters.timeRange !== '30d') activeCount++;
  if (filters.startDate || filters.endDate) activeCount++;
  if (filters.department && filters.department !== 'all') activeCount++;
  if (filters.category && filters.category !== 'all') activeCount++;
  if (filters.priority && filters.priority !== 'all') activeCount++;
  if (filters.status && filters.status !== 'all') activeCount++;
  if (filters.technicianId && filters.technicianId !== 'all') activeCount++;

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
      {/* Top Bar: Title & Filter Actions */}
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
            Analytics Multi-Dimensional Filters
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

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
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
              title="Reset all filters to default"
            >
              <RotateCcw size={12} /> Clear Filters
            </button>
          )}

          {/* Quick Date Presets */}
          <div style={{ display: 'flex', background: '#0B1423', padding: '2px', borderRadius: '6px', border: '1px solid #24364D' }}>
            {[
              { id: 'today', label: 'Today' },
              { id: '7d', label: '7D' },
              { id: '30d', label: '30D' },
              { id: '90d', label: '90D' },
              { id: 'custom', label: 'Custom' }
            ].map((preset) => (
              <button
                key={preset.id}
                type="button"
                disabled={disabled}
                onClick={() => onChangeFilter('timeRange', preset.id)}
                style={{
                  padding: '4px 10px',
                  borderRadius: '4px',
                  border: 'none',
                  fontSize: '0.72rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  background: filters.timeRange === preset.id ? 'rgba(0, 214, 208, 0.2)' : 'transparent',
                  color: filters.timeRange === preset.id ? '#00D6D0' : '#64748B'
                }}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Filter Selectors Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: '12px'
        }}
      >
        {/* 1. Tenant Context */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <label style={{ fontSize: '0.7rem', fontWeight: 600, color: '#94A3B8', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Building2 size={12} color="#00D6D0" /> Tenant Scope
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
              outline: 'none',
              cursor: clients.length > 1 ? 'pointer' : 'default'
            }}
          >
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.id})
              </option>
            ))}
          </select>
        </div>

        {/* 2. Department Filter */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <label style={{ fontSize: '0.7rem', fontWeight: 600, color: '#94A3B8', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <FolderKanban size={12} color="#00D6D0" /> Department
          </label>
          <select
            value={filters.department || 'all'}
            onChange={(e) => onChangeFilter('department', e.target.value)}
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
            <option value="all">All Departments</option>
            {departments.map((dept) => (
              <option key={dept} value={dept}>{dept}</option>
            ))}
          </select>
        </div>

        {/* 3. Category Filter */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <label style={{ fontSize: '0.7rem', fontWeight: 600, color: '#94A3B8', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Tag size={12} color="#00D6D0" /> Category
          </label>
          <select
            value={filters.category || 'all'}
            onChange={(e) => onChangeFilter('category', e.target.value)}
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
            <option value="all">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>

        {/* 4. Priority Filter */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <label style={{ fontSize: '0.7rem', fontWeight: 600, color: '#94A3B8', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <AlertCircle size={12} color="#00D6D0" /> Priority
          </label>
          <select
            value={filters.priority || 'all'}
            onChange={(e) => onChangeFilter('priority', e.target.value)}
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
            <option value="all">All Priorities</option>
            {priorities.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </div>

        {/* 5. Status Filter */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <label style={{ fontSize: '0.7rem', fontWeight: 600, color: '#94A3B8', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Clock size={12} color="#00D6D0" /> Status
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
            <option value="all">All Statuses</option>
            {statuses.map((st) => (
              <option key={st} value={st}>{st}</option>
            ))}
          </select>
        </div>

        {/* 6. Technician Filter */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <label style={{ fontSize: '0.7rem', fontWeight: 600, color: '#94A3B8', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <UserCheck size={12} color="#00D6D0" /> Assigned Technician
          </label>
          <select
            value={filters.technicianId || 'all'}
            onChange={(e) => onChangeFilter('technicianId', e.target.value)}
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
            <option value="all">All Technicians</option>
            {technicians.map((tech) => (
              <option key={tech.id} value={tech.id}>
                {tech.name} {tech.department ? `(${tech.department})` : ''}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Custom Date Range Row (Shown when custom is selected) */}
      {filters.timeRange === 'custom' && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            padding: '10px 14px',
            background: '#0B1423',
            borderRadius: '6px',
            border: '1px solid #24364D'
          }}
        >
          <Calendar size={14} color="#00D6D0" />
          <span style={{ fontSize: '0.74rem', color: '#94A3B8', fontWeight: 600 }}>Custom Date Range:</span>
          <input
            type="date"
            value={filters.startDate || ''}
            onChange={(e) => onChangeFilter('startDate', e.target.value)}
            style={{
              padding: '4px 8px',
              background: '#14243A',
              border: '1px solid #24364D',
              borderRadius: '4px',
              color: '#F1F5F9',
              fontSize: '0.74rem'
            }}
          />
          <span style={{ fontSize: '0.74rem', color: '#64748B' }}>to</span>
          <input
            type="date"
            value={filters.endDate || ''}
            onChange={(e) => onChangeFilter('endDate', e.target.value)}
            style={{
              padding: '4px 8px',
              background: '#14243A',
              border: '1px solid #24364D',
              borderRadius: '4px',
              color: '#F1F5F9',
              fontSize: '0.74rem'
            }}
          />
        </div>
      )}

      {/* Active Filter Chips */}
      {activeCount > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', paddingTop: '4px' }}>
          {filters.department && filters.department !== 'all' && (
            <span style={chipStyle} onClick={() => onChangeFilter('department', 'all')}>
              Dept: {filters.department} <X size={11} />
            </span>
          )}
          {filters.category && filters.category !== 'all' && (
            <span style={chipStyle} onClick={() => onChangeFilter('category', 'all')}>
              Category: {filters.category} <X size={11} />
            </span>
          )}
          {filters.priority && filters.priority !== 'all' && (
            <span style={chipStyle} onClick={() => onChangeFilter('priority', 'all')}>
              Priority: {filters.priority} <X size={11} />
            </span>
          )}
          {filters.status && filters.status !== 'all' && (
            <span style={chipStyle} onClick={() => onChangeFilter('status', 'all')}>
              Status: {filters.status} <X size={11} />
            </span>
          )}
          {filters.technicianId && filters.technicianId !== 'all' && (
            <span style={chipStyle} onClick={() => onChangeFilter('technicianId', 'all')}>
              Tech: {technicians.find((t) => t.id === filters.technicianId)?.name || filters.technicianId} <X size={11} />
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
