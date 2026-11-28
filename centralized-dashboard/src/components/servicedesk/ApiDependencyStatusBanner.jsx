import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Server,
  Code2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  ShieldAlert,
  Terminal,
  Layers,
  Sparkles
} from 'lucide-react';
import { SERVICE_DESK_API_CONTRACTS } from '../../services/serviceDeskAnalyticsService';

export default function ApiDependencyStatusBanner({
  isLiveApiConnected = false,
  lastError = null,
  activeDimension = 'overview',
  simulationMode = false,
  onToggleSimulationMode,
  apiBaseUrl = '/api/v1/servicedesk'
}) {
  const [isExpanded, setIsExpanded] = useState(false);
  const contract = SERVICE_DESK_API_CONTRACTS[activeDimension] || SERVICE_DESK_API_CONTRACTS.overview;

  return (
    <div
      style={{
        background: simulationMode
          ? 'linear-gradient(135deg, rgba(245, 158, 11, 0.08) 0%, rgba(20, 36, 58, 0.8) 100%)'
          : isLiveApiConnected
          ? 'linear-gradient(135deg, rgba(16, 185, 129, 0.08) 0%, rgba(20, 36, 58, 0.8) 100%)'
          : 'linear-gradient(135deg, rgba(239, 68, 68, 0.08) 0%, rgba(20, 36, 58, 0.8) 100%)',
        border: `1px solid ${
          simulationMode ? 'rgba(245, 158, 11, 0.35)' : isLiveApiConnected ? 'rgba(16, 185, 129, 0.35)' : 'rgba(239, 68, 68, 0.35)'
        }`,
        borderRadius: '10px',
        padding: '14px 18px',
        display: 'flex',
        flexDirection: 'column',
        gap: '10px'
      }}
    >
      {/* Banner Top Row */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {simulationMode ? (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '4px 10px',
                borderRadius: '6px',
                background: 'rgba(245, 158, 11, 0.15)',
                color: '#F59E0B',
                fontSize: '0.74rem',
                fontWeight: 700
              }}
            >
              <Sparkles size={14} /> Developer Contract Verification Sandbox
            </div>
          ) : isLiveApiConnected ? (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '4px 10px',
                borderRadius: '6px',
                background: 'rgba(16, 185, 129, 0.15)',
                color: '#10B981',
                fontSize: '0.74rem',
                fontWeight: 700
              }}
            >
              <CheckCircle2 size={14} /> Live Service Desk API Connected
            </div>
          ) : (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '4px 10px',
                borderRadius: '6px',
                background: 'rgba(239, 68, 68, 0.15)',
                color: '#EF4444',
                fontSize: '0.74rem',
                fontWeight: 700
              }}
            >
              <AlertTriangle size={14} /> Member 3 Backend API Dependency Pending
            </div>
          )}

          <span style={{ fontSize: '0.78rem', color: '#94A3B8' }}>
            {simulationMode
              ? 'Showing simulated data adhering to Member 3 API contract schema for UI verification only.'
              : isLiveApiConnected
              ? `Operational metrics received from ${apiBaseUrl}.`
              : `Endpoint '${contract.path}' unavailable (${lastError?.message || 'Connection refused or HTTP 404'}).`}
          </span>
        </div>

        {/* Right Action Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button
            type="button"
            onClick={onToggleSimulationMode}
            style={{
              padding: '5px 12px',
              borderRadius: '6px',
              border: `1px solid ${simulationMode ? '#F59E0B' : '#00D6D0'}`,
              background: simulationMode ? 'rgba(245, 158, 11, 0.2)' : 'rgba(0, 214, 208, 0.12)',
              color: simulationMode ? '#F59E0B' : '#00D6D0',
              fontSize: '0.74rem',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
            title={
              simulationMode
                ? 'Switch to Live API Mode (strictly queries backend endpoints)'
                : 'Toggle Contract Sandbox to verify all 11 dimension visualizations'
            }
          >
            <Layers size={13} />
            <span>{simulationMode ? 'Exit Contract Sandbox (Go Live)' : 'Simulate Contract Data'}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#94A3B8',
              cursor: 'pointer',
              fontSize: '0.74rem',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              padding: '4px 6px'
            }}
          >
            <span>{isExpanded ? 'Hide Contract' : 'Inspect Member 3 Contract'}</span>
            {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
        </div>
      </div>

      {/* Expandable Member 3 API Specification Box */}
      {isExpanded && (
        <div
          style={{
            marginTop: '8px',
            padding: '14px',
            background: '#0B1423',
            borderRadius: '8px',
            border: '1px solid #24364D',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
            fontSize: '0.76rem'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span
                style={{
                  padding: '2px 6px',
                  borderRadius: '4px',
                  background: '#00D6D0',
                  color: '#080F1C',
                  fontWeight: 800,
                  fontSize: '0.7rem'
                }}
              >
                {contract.method}
              </span>
              <code style={{ color: '#00D6D0', fontFamily: 'monospace', fontWeight: 600 }}>
                {contract.path}
              </code>
            </div>
            <span style={{ color: '#64748B', fontSize: '0.72rem' }}>
              Required Permission: <strong style={{ color: '#A78BFA' }}>{contract.permission}</strong>
            </span>
          </div>

          <div style={{ color: '#94A3B8' }}>
            <strong>Purpose:</strong> {contract.purpose}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '8px' }}>
            <div>
              <span style={{ color: '#64748B' }}>Tenant Scope: </span>
              <span style={{ color: '#F1F5F9' }}>{contract.tenantScope}</span>
            </div>
            <div>
              <span style={{ color: '#64748B' }}>Supported Parameters: </span>
              <code style={{ color: '#00D6D0' }}>{contract.queryParams.join(', ')}</code>
            </div>
          </div>

          <div>
            <div style={{ color: '#64748B', marginBottom: '4px', fontWeight: 600 }}>
              Expected Response Schema:
            </div>
            <pre
              style={{
                margin: 0,
                padding: '10px',
                background: '#080F1C',
                borderRadius: '6px',
                border: '1px solid #1E2D40',
                color: '#38BDF8',
                fontSize: '0.72rem',
                fontFamily: 'monospace',
                overflowX: 'auto'
              }}
            >
              {JSON.stringify(contract.expectedResponse, null, 2)}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
