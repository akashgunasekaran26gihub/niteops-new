import React, { useState } from 'react';
import {
  ShieldAlert,
  Filter,
  Download,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Search,
  RefreshCw,
  FileText
} from 'lucide-react';

export default function SecurityOperationsModule({
  incidents = [],
  onClearIncidents
}) {
  const [severityFilter, setSeverityFilter] = useState('ALL');
  const [moduleFilter, setModuleFilter] = useState('ALL');
  const [searchFilter, setSearchFilter] = useState('');

  const filtered = incidents.filter((inc) => {
    if (severityFilter !== 'ALL' && inc.severity !== severityFilter) return false;
    if (moduleFilter !== 'ALL' && inc.module !== moduleFilter) return false;
    if (searchFilter) {
      const q = searchFilter.toLowerCase();
      const matchMsg = inc.message?.toLowerCase().includes(q);
      const matchEp = inc.endpointLabel?.toLowerCase().includes(q);
      const matchMod = inc.module?.toLowerCase().includes(q);
      if (!matchMsg && !matchEp && !matchMod) return false;
    }
    return true;
  });

  const exportToJson = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(incidents, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `niteops-security-incidents-${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '14px',
          background: '#14243A',
          padding: '18px 24px',
          borderRadius: '12px',
          border: '1px solid #24364D'
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
            <ShieldAlert size={20} color="#EF4444" />
            <h1 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#F1F5F9', margin: 0 }}>
              Security Operations Center (SOC) Incident Feed
            </h1>
          </div>
          <p style={{ fontSize: '0.82rem', color: '#94A3B8', margin: 0 }}>
            Unified real-time audit feed of clipboard lockdowns, USB storage blocks, unauthorized domain requests, and network anomalies.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            type="button"
            onClick={exportToJson}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 14px',
              background: '#101D30',
              border: '1px solid #24364D',
              borderRadius: '8px',
              color: '#F1F5F9',
              fontSize: '0.78rem',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            <Download size={14} /> Export Audit Feed
          </button>

          <button
            type="button"
            onClick={onClearIncidents}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 14px',
              background: 'rgba(239, 68, 68, 0.1)',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              borderRadius: '8px',
              color: '#EF4444',
              fontSize: '0.78rem',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            <Trash2 size={14} /> Clear Log
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          background: '#14243A',
          padding: '12px 18px',
          borderRadius: '10px',
          border: '1px solid #24364D'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          {/* Severity Tabs */}
          <div style={{ display: 'flex', background: '#0B1423', borderRadius: '8px', padding: '3px', border: '1px solid #24364D' }}>
            {['ALL', 'DANGER', 'WARNING', 'INFO'].map((sev) => (
              <button
                key={sev}
                type="button"
                onClick={() => setSeverityFilter(sev)}
                style={{
                  padding: '5px 12px',
                  borderRadius: '6px',
                  border: 'none',
                  fontSize: '0.74rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  background: severityFilter === sev ? 'rgba(0, 214, 208, 0.15)' : 'transparent',
                  color: severityFilter === sev ? '#00D6D0' : '#64748B'
                }}
              >
                {sev}
              </button>
            ))}
          </div>

          {/* Module Filter */}
          <select
            value={moduleFilter}
            onChange={(e) => setModuleFilter(e.target.value)}
            style={{
              padding: '6px 12px',
              background: '#0B1423',
              border: '1px solid #24364D',
              borderRadius: '8px',
              color: '#F1F5F9',
              fontSize: '0.76rem',
              fontWeight: 600
            }}
          >
            <option value="ALL">All Modules</option>
            <option value="DLP Guard">DLP Guard</option>
            <option value="NetPulse">NetPulse</option>
            <option value="Core">Core Monitor</option>
          </select>
        </div>

        {/* Search Input */}
        <div style={{ position: 'relative', width: '260px' }}>
          <Search size={14} color="#64748B" style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)' }} />
          <input
            type="text"
            placeholder="Search incident text..."
            value={searchFilter}
            onChange={(e) => setSearchFilter(e.target.value)}
            style={{
              width: '100%',
              padding: '6px 12px 6px 30px',
              background: '#0B1423',
              border: '1px solid #24364D',
              borderRadius: '8px',
              color: '#F1F5F9',
              fontSize: '0.78rem',
              outline: 'none'
            }}
          />
        </div>
      </div>

      {/* Incident Table */}
      <div
        style={{
          background: '#14243A',
          border: '1px solid #24364D',
          borderRadius: '12px',
          overflow: 'hidden'
        }}
      >
        <div style={{ padding: '14px 20px', borderBottom: '1px solid #24364D', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#F1F5F9' }}>
            Audited Security Events
          </div>
          <span
            style={{
              fontSize: '0.72rem',
              padding: '3px 10px',
              borderRadius: '12px',
              background: 'rgba(0, 214, 208, 0.12)',
              color: '#00D6D0',
              fontWeight: 700
            }}
          >
            {filtered.length} Event(s)
          </span>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem' }}>
            <thead>
              <tr style={{ background: '#101D30', textAlign: 'left', color: '#64748B', borderBottom: '1px solid #24364D' }}>
                <th style={{ padding: '10px 14px', fontWeight: 600 }}>TIME</th>
                <th style={{ padding: '10px 14px', fontWeight: 600 }}>ENDPOINT</th>
                <th style={{ padding: '10px 14px', fontWeight: 600 }}>MODULE</th>
                <th style={{ padding: '10px 14px', fontWeight: 600 }}>POLICY EVENT</th>
                <th style={{ padding: '10px 14px', fontWeight: 600, textAlign: 'right' }}>SEVERITY</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ padding: '40px 16px', textAlign: 'center', color: '#64748B' }}>
                    <CheckCircle2 size={28} color="#10B981" style={{ margin: '0 auto 8px auto' }} />
                    No security events match the current filter criteria.
                  </td>
                </tr>
              ) : (
                filtered.map((item, idx) => (
                  <tr
                    key={idx}
                    style={{
                      borderBottom: '1px solid rgba(36, 54, 77, 0.5)',
                      color: '#F1F5F9'
                    }}
                  >
                    <td style={{ padding: '12px 14px', color: '#94A3B8', fontFamily: 'monospace' }}>
                      {item.time}
                    </td>
                    <td style={{ padding: '12px 14px', fontWeight: 700, color: '#00D6D0' }}>
                      {item.endpointLabel}
                    </td>
                    <td style={{ padding: '12px 14px', color: '#94A3B8' }}>
                      {item.module}
                    </td>
                    <td style={{ padding: '12px 14px', fontWeight: 500 }}>
                      {item.message}
                    </td>
                    <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                      <span
                        style={{
                          display: 'inline-block',
                          padding: '3px 8px',
                          borderRadius: '4px',
                          fontSize: '0.7rem',
                          fontWeight: 800,
                          background:
                            item.severity === 'DANGER'
                              ? 'rgba(239, 68, 68, 0.2)'
                              : item.severity === 'WARNING'
                              ? 'rgba(245, 158, 11, 0.2)'
                              : 'rgba(0, 214, 208, 0.2)',
                          color:
                            item.severity === 'DANGER'
                              ? '#EF4444'
                              : item.severity === 'WARNING'
                              ? '#F59E0B'
                              : '#00D6D0'
                        }}
                      >
                        {item.severity}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
