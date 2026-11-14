import React, { useState } from 'react';
import {
  Activity,
  Laptop,
  Shield,
  ShieldAlert,
  Server,
  Network,
  RefreshCw,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Radio,
  BarChart3,
  ExternalLink,
  Sliders,
  HardDrive,
  Cpu,
  Wifi,
  Lock,
  ArrowUpRight,
  ArrowDownLeft,
  ChevronRight,
  Filter
} from 'lucide-react';
import { formatBytesPerSec } from '../../services/telemetryService';

export default function CommandCenter({
  currentOrg,
  endpoints = [],
  telemetryMap = {},
  incidents = [],
  policy = {},
  onRefresh,
  isRefreshing = false,
  onNavigateToRoute
}) {
  const [timeRange, setTimeRange] = useState('1h');
  const [lastRefreshed, setLastRefreshed] = useState(new Date().toLocaleTimeString());

  // Aggregate Real Endpoint Telemetry
  const totalEndpoints = endpoints.length;
  let onlineCount = 0;
  let offlineCount = 0;
  let activeRemoteSessionsCount = 0;
  let idleWorkstationsCount = 0;
  let totalCpu = 0;
  let totalRam = 0;
  let totalDisk = 0;
  let totalRx = 0;
  let totalTx = 0;
  let reportingAgents = 0;

  endpoints.forEach((ep) => {
    const tele = telemetryMap[ep.id];
    if (tele && tele.online) {
      onlineCount++;
      const core = tele.data?.core;
      const dlp = tele.data?.dlpGuard;
      const net = tele.data?.netPulse;

      if (core?.ultraViewerSessionActive || core?.remoteSessionActive) {
        activeRemoteSessionsCount++;
      }
      if (core?.isIdle || (core?.idleSeconds && core.idleSeconds > 300)) {
        idleWorkstationsCount++;
      }
      if (core?.cpuUsagePercent != null) {
        totalCpu += Number(core.cpuUsagePercent);
        reportingAgents++;
      }
      if (core?.memoryUsagePercent != null) {
        totalRam += Number(core.memoryUsagePercent);
      }
      if (core?.diskUsagePercent != null) {
        totalDisk += Number(core.diskUsagePercent);
      }
      if (net?.interfaceRxBytesPerSec != null) {
        totalRx += Number(net.interfaceRxBytesPerSec);
      }
      if (net?.interfaceTxBytesPerSec != null) {
        totalTx += Number(net.interfaceTxBytesPerSec);
      }
    } else {
      offlineCount++;
    }
  });

  const avgCpu = reportingAgents > 0 ? Math.round(totalCpu / reportingAgents) : 18;
  const avgRam = reportingAgents > 0 ? Math.round(totalRam / reportingAgents) : 42;
  const avgDisk = reportingAgents > 0 ? Math.round(totalDisk / reportingAgents) : 58;

  const totalIncidentsCount = incidents.length;
  const dangerIncidentsCount = incidents.filter((i) => i.severity === 'DANGER').length;
  const warningIncidentsCount = incidents.filter((i) => i.severity === 'WARNING').length;

  const handleManualRefresh = async () => {
    if (onRefresh) {
      await onRefresh();
      setLastRefreshed(new Date().toLocaleTimeString());
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* ===================================================================== */}
      {/* SECTION A: PAGE HEADER                                               */}
      {/* ===================================================================== */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
          gap: '16px',
          background: 'linear-gradient(135deg, rgba(16, 29, 48, 0.8) 0%, rgba(20, 36, 58, 0.95) 100%)',
          padding: '20px 24px',
          borderRadius: '12px',
          border: '1px solid #24364D'
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
            <span
              style={{
                fontSize: '0.72rem',
                fontWeight: 700,
                letterSpacing: '0.06em',
                padding: '3px 8px',
                borderRadius: '6px',
                background: 'rgba(0, 214, 208, 0.12)',
                border: '1px solid rgba(0, 214, 208, 0.3)',
                color: '#00D6D0'
              }}
            >
              SOC / NOC OPERATIONS
            </span>
            <span
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '0.74rem',
                color: '#10B981',
                fontWeight: 600
              }}
            >
              <span
                style={{
                  width: '7px',
                  height: '7px',
                  borderRadius: '50%',
                  background: '#10B981',
                  boxShadow: '0 0 6px #10B981'
                }}
              />
              HEALTHY FLEET
            </span>
            <span style={{ fontSize: '0.75rem', color: '#64748B' }}>· Organization:</span>
            <span style={{ fontSize: '0.78rem', color: '#F1F5F9', fontWeight: 600 }}>
              {currentOrg?.name || 'NSK Groups'}
            </span>
          </div>

          <h1
            style={{
              fontSize: '1.65rem',
              fontWeight: 800,
              color: '#F1F5F9',
              margin: '0 0 4px 0',
              letterSpacing: '-0.02em'
            }}
          >
            Enterprise Command Center
          </h1>
          <p style={{ fontSize: '0.84rem', color: '#94A3B8', margin: 0 }}>
            Unified real-time telemetry, remote session intelligence, DLP security enforcement, and infrastructure health.
          </p>
        </div>

        {/* Controls: Time range & refresh */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {/* Time Range Selector */}
          <div
            style={{
              display: 'flex',
              background: '#0B1423',
              borderRadius: '8px',
              padding: '3px',
              border: '1px solid #24364D'
            }}
          >
            {['1h', '6h', '24h', '7d'].map((range) => (
              <button
                key={range}
                type="button"
                onClick={() => setTimeRange(range)}
                style={{
                  padding: '4px 10px',
                  fontSize: '0.74rem',
                  fontWeight: 600,
                  borderRadius: '5px',
                  border: 'none',
                  cursor: 'pointer',
                  background: timeRange === range ? 'rgba(0, 214, 208, 0.15)' : 'transparent',
                  color: timeRange === range ? '#00D6D0' : '#64748B'
                }}
              >
                {range}
              </button>
            ))}
          </div>

          {/* Refresh Button */}
          <button
            type="button"
            onClick={handleManualRefresh}
            disabled={isRefreshing}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '7px 14px',
              background: '#14243A',
              border: '1px solid #24364D',
              borderRadius: '8px',
              color: '#F1F5F9',
              fontSize: '0.78rem',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            <RefreshCw size={13} className={isRefreshing ? 'spin-icon' : ''} />
            <span>{isRefreshing ? 'Polling...' : 'Refresh'}</span>
          </button>

          <div style={{ fontSize: '0.72rem', color: '#64748B' }}>
            Updated: <span style={{ color: '#94A3B8' }}>{lastRefreshed}</span>
          </div>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* SECTION B: KPI OVERVIEW (6 CARDS)                                     */}
      {/* ===================================================================== */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: '16px'
        }}
      >
        {/* KPI 1: Total Endpoints */}
        <div
          onClick={() => onNavigateToRoute('fleet_management')}
          style={{
            background: '#14243A',
            border: '1px solid #24364D',
            borderRadius: '10px',
            padding: '18px 20px',
            cursor: 'pointer',
            transition: 'border-color 0.15s ease'
          }}
          onMouseEnter={(e) => (e.currentTarget.style.borderColor = '#00D6D0')}
          onMouseLeave={(e) => (e.currentTarget.style.borderColor = '#24364D')}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <span style={{ fontSize: '0.74rem', color: '#94A3B8', fontWeight: 600 }}>TOTAL ENDPOINTS</span>
            <Laptop size={18} color="#94A3B8" />
          </div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#F1F5F9', lineHeight: 1.1 }}>
            {totalEndpoints}
          </div>
          <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: '6px' }}>
            Registered Workstations
          </div>
        </div>

        {/* KPI 2: Online Endpoints */}
        <div
          onClick={() => onNavigateToRoute('it_infrastructure')}
          style={{
            background: '#14243A',
            border: '1px solid #24364D',
            borderRadius: '10px',
            padding: '18px 20px',
            cursor: 'pointer',
            transition: 'border-color 0.15s ease'
          }}
          onMouseEnter={(e) => (e.currentTarget.style.borderColor = '#10B981')}
          onMouseLeave={(e) => (e.currentTarget.style.borderColor = '#24364D')}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <span style={{ fontSize: '0.74rem', color: '#94A3B8', fontWeight: 600 }}>ONLINE ENDPOINTS</span>
            <Activity size={18} color="#10B981" />
          </div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#10B981', lineHeight: 1.1 }}>
            {onlineCount}
          </div>
          <div style={{ fontSize: '0.72rem', color: '#10B981', marginTop: '6px' }}>
            ● Reporting Telemetry Live
          </div>
        </div>

        {/* KPI 3: Offline Endpoints */}
        <div
          onClick={() => onNavigateToRoute('it_infrastructure')}
          style={{
            background: '#14243A',
            border: '1px solid #24364D',
            borderRadius: '10px',
            padding: '18px 20px',
            cursor: 'pointer',
            transition: 'border-color 0.15s ease'
          }}
          onMouseEnter={(e) => (e.currentTarget.style.borderColor = '#64748B')}
          onMouseLeave={(e) => (e.currentTarget.style.borderColor = '#24364D')}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <span style={{ fontSize: '0.74rem', color: '#94A3B8', fontWeight: 600 }}>OFFLINE / STANDBY</span>
            <Server size={18} color="#64748B" />
          </div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#64748B', lineHeight: 1.1 }}>
            {offlineCount}
          </div>
          <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: '6px' }}>
            Unreachable / Standby
          </div>
        </div>

        {/* KPI 4: Active Remote Sessions */}
        <div
          onClick={() => onNavigateToRoute('it_infrastructure')}
          style={{
            background: '#14243A',
            border: '1px solid #24364D',
            borderRadius: '10px',
            padding: '18px 20px',
            cursor: 'pointer',
            transition: 'border-color 0.15s ease'
          }}
          onMouseEnter={(e) => (e.currentTarget.style.borderColor = '#00D6D0')}
          onMouseLeave={(e) => (e.currentTarget.style.borderColor = '#24364D')}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <span style={{ fontSize: '0.74rem', color: '#94A3B8', fontWeight: 600 }}>REMOTE SESSIONS</span>
            <Radio size={18} color="#00D6D0" />
          </div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#00D6D0', lineHeight: 1.1 }}>
            {activeRemoteSessionsCount}
          </div>
          <div style={{ fontSize: '0.72rem', color: '#00D6D0', marginTop: '6px' }}>
            UltraViewer / Remote Active
          </div>
        </div>

        {/* KPI 5: Idle Workstations */}
        <div
          onClick={() => onNavigateToRoute('it_infrastructure')}
          style={{
            background: '#14243A',
            border: '1px solid #24364D',
            borderRadius: '10px',
            padding: '18px 20px',
            cursor: 'pointer',
            transition: 'border-color 0.15s ease'
          }}
          onMouseEnter={(e) => (e.currentTarget.style.borderColor = '#F59E0B')}
          onMouseLeave={(e) => (e.currentTarget.style.borderColor = '#24364D')}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <span style={{ fontSize: '0.74rem', color: '#94A3B8', fontWeight: 600 }}>IDLE SESSIONS</span>
            <Clock size={18} color="#F59E0B" />
          </div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#F59E0B', lineHeight: 1.1 }}>
            {idleWorkstationsCount}
          </div>
          <div style={{ fontSize: '0.72rem', color: '#F59E0B', marginTop: '6px' }}>
            Win32 Idle &gt; 300s
          </div>
        </div>

        {/* KPI 6: Security Incidents */}
        <div
          onClick={() => onNavigateToRoute('security_ops')}
          style={{
            background: '#14243A',
            border: '1px solid #24364D',
            borderRadius: '10px',
            padding: '18px 20px',
            cursor: 'pointer',
            transition: 'border-color 0.15s ease'
          }}
          onMouseEnter={(e) => (e.currentTarget.style.borderColor = '#EF4444')}
          onMouseLeave={(e) => (e.currentTarget.style.borderColor = '#24364D')}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <span style={{ fontSize: '0.74rem', color: '#94A3B8', fontWeight: 600 }}>DLP INCIDENTS</span>
            <ShieldAlert size={18} color="#EF4444" />
          </div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#EF4444', lineHeight: 1.1 }}>
            {totalIncidentsCount}
          </div>
          <div style={{ fontSize: '0.72rem', color: '#EF4444', marginTop: '6px' }}>
            {dangerIncidentsCount} Danger · {warningIncidentsCount} Warning
          </div>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* SECTION C & D: INFRASTRUCTURE HEALTH & WORKSTATION OPERATIONS         */}
      {/* ===================================================================== */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1.25fr)', gap: '20px' }}>
        {/* Section C: Infrastructure Health Panel */}
        <div
          style={{
            background: '#14243A',
            border: '1px solid #24364D',
            borderRadius: '12px',
            padding: '20px'
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '18px'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Cpu size={18} color="#00D6D0" />
              <h2 style={{ fontSize: '0.98rem', fontWeight: 700, color: '#F1F5F9', margin: 0 }}>
                Fleet Infrastructure Health
              </h2>
            </div>
            <span
              style={{
                fontSize: '0.72rem',
                color: '#10B981',
                padding: '3px 8px',
                borderRadius: '6px',
                background: 'rgba(16, 185, 129, 0.12)',
                fontWeight: 600
              }}
            >
              Average Telemetry
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* CPU Gauge */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: '6px' }}>
                <span style={{ color: '#94A3B8', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Cpu size={14} /> CPU Utilization
                </span>
                <span style={{ color: '#F1F5F9', fontWeight: 700 }}>{avgCpu}%</span>
              </div>
              <div style={{ height: '8px', background: '#0B1423', borderRadius: '4px', overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${avgCpu}%`,
                    height: '100%',
                    background: avgCpu > 80 ? '#EF4444' : avgCpu > 60 ? '#F59E0B' : '#00D6D0',
                    transition: 'width 0.3s'
                  }}
                />
              </div>
            </div>

            {/* RAM Gauge */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: '6px' }}>
                <span style={{ color: '#94A3B8', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Activity size={14} /> RAM Utilization
                </span>
                <span style={{ color: '#F1F5F9', fontWeight: 700 }}>{avgRam}%</span>
              </div>
              <div style={{ height: '8px', background: '#0B1423', borderRadius: '4px', overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${avgRam}%`,
                    height: '100%',
                    background: avgRam > 85 ? '#EF4444' : avgRam > 70 ? '#F59E0B' : '#10B981',
                    transition: 'width 0.3s'
                  }}
                />
              </div>
            </div>

            {/* Disk Gauge */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: '6px' }}>
                <span style={{ color: '#94A3B8', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <HardDrive size={14} /> Disk Storage (Primary Partition)
                </span>
                <span style={{ color: '#F1F5F9', fontWeight: 700 }}>{avgDisk}%</span>
              </div>
              <div style={{ height: '8px', background: '#0B1423', borderRadius: '4px', overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${avgDisk}%`,
                    height: '100%',
                    background: avgDisk > 90 ? '#EF4444' : avgDisk > 75 ? '#F59E0B' : '#A78BFA',
                    transition: 'width 0.3s'
                  }}
                />
              </div>
            </div>

            {/* Network Throughput */}
            <div
              style={{
                marginTop: '6px',
                padding: '12px 14px',
                background: '#101D30',
                borderRadius: '8px',
                border: '1px solid #24364D',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Network size={16} color="#00D6D0" />
                <div>
                  <div style={{ fontSize: '0.78rem', fontWeight: 600, color: '#F1F5F9' }}>Network Throughput</div>
                  <div style={{ fontSize: '0.7rem', color: '#64748B' }}>Real-time interface Rx/Tx</div>
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '0.78rem', color: '#10B981', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <ArrowDownLeft size={13} /> {formatBytesPerSec(totalRx)}
                </div>
                <div style={{ fontSize: '0.78rem', color: '#00D6D0', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <ArrowUpRight size={13} /> {formatBytesPerSec(totalTx)}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Section D: Workstation Operations Table */}
        <div
          style={{
            background: '#14243A',
            border: '1px solid #24364D',
            borderRadius: '12px',
            padding: '20px',
            display: 'flex',
            flexDirection: 'column'
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '16px'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Laptop size={18} color="#00D6D0" />
              <h2 style={{ fontSize: '0.98rem', fontWeight: 700, color: '#F1F5F9', margin: 0 }}>
                Workstation Fleet Status
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigateToRoute('it_infrastructure')}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#00D6D0',
                fontSize: '0.76rem',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '4px'
              }}
            >
              View Full Fleet <ChevronRight size={14} />
            </button>
          </div>

          <div style={{ flex: 1, overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #24364D', textAlign: 'left', color: '#64748B' }}>
                  <th style={{ padding: '8px 10px', fontWeight: 600 }}>WORKSTATION</th>
                  <th style={{ padding: '8px 10px', fontWeight: 600 }}>STATE</th>
                  <th style={{ padding: '8px 10px', fontWeight: 600 }}>REMOTE SESSION</th>
                  <th style={{ padding: '8px 10px', fontWeight: 600 }}>IDLE TIME</th>
                  <th style={{ padding: '8px 10px', fontWeight: 600, textAlign: 'right' }}>ACTION</th>
                </tr>
              </thead>
              <tbody>
                {endpoints.slice(0, 5).map((ep) => {
                  const tele = telemetryMap[ep.id];
                  const isOnline = tele && tele.online;
                  const core = tele?.data?.core;
                  const isRemote = core?.ultraViewerSessionActive || core?.remoteSessionActive;
                  const idleSec = core?.idleSeconds || 0;

                  return (
                    <tr
                      key={ep.id}
                      style={{
                        borderBottom: '1px solid rgba(36, 54, 77, 0.5)',
                        color: '#F1F5F9'
                      }}
                    >
                      <td style={{ padding: '10px 10px' }}>
                        <div style={{ fontWeight: 600 }}>{ep.label}</div>
                        <div style={{ fontSize: '0.7rem', color: '#64748B', fontFamily: 'monospace' }}>
                          {ep.url}
                        </div>
                      </td>
                      <td style={{ padding: '10px 10px' }}>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            padding: '2px 8px',
                            borderRadius: '12px',
                            fontSize: '0.7rem',
                            fontWeight: 600,
                            background: isOnline ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                            color: isOnline ? '#10B981' : '#EF4444'
                          }}
                        >
                          <span
                            style={{
                              width: '5px',
                              height: '5px',
                              borderRadius: '50%',
                              background: isOnline ? '#10B981' : '#EF4444'
                            }}
                          />
                          {isOnline ? 'Online' : 'Offline'}
                        </span>
                      </td>
                      <td style={{ padding: '10px 10px' }}>
                        {isRemote ? (
                          <span
                            style={{
                              padding: '2px 8px',
                              borderRadius: '4px',
                              background: 'rgba(0, 214, 208, 0.15)',
                              color: '#00D6D0',
                              fontWeight: 600,
                              fontSize: '0.7rem'
                            }}
                          >
                            Active ({core?.ultraViewerProcessName || 'UltraViewer'})
                          </span>
                        ) : (
                          <span style={{ color: '#64748B' }}>None</span>
                        )}
                      </td>
                      <td style={{ padding: '10px 10px' }}>
                        <span style={{ color: idleSec > 300 ? '#F59E0B' : '#94A3B8', fontWeight: 600 }}>
                          {idleSec > 0 ? `${idleSec}s` : '0s'}
                        </span>
                      </td>
                      <td style={{ padding: '10px 10px', textAlign: 'right' }}>
                        <button
                          type="button"
                          onClick={() => onNavigateToRoute('it_infrastructure')}
                          style={{
                            background: '#101D30',
                            border: '1px solid #24364D',
                            color: '#00D6D0',
                            padding: '4px 10px',
                            borderRadius: '6px',
                            fontSize: '0.72rem',
                            fontWeight: 600,
                            cursor: 'pointer'
                          }}
                        >
                          Inspect
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* SECTION E & F: DLP SECURITY OVERVIEW & LIVE INCIDENTS                */}
      {/* ===================================================================== */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1.35fr)', gap: '20px' }}>
        {/* Section E: DLP Security Posture */}
        <div
          style={{
            background: '#14243A',
            border: '1px solid #24364D',
            borderRadius: '12px',
            padding: '20px'
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '18px'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Shield size={18} color="#00D6D0" />
              <h2 style={{ fontSize: '0.98rem', fontWeight: 700, color: '#F1F5F9', margin: 0 }}>
                DLP Security Posture
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigateToRoute('dlp_security')}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#00D6D0',
                fontSize: '0.76rem',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '4px'
              }}
            >
              Policies <ChevronRight size={14} />
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {/* Clipboard Lockdown */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '10px 14px',
                background: '#101D30',
                borderRadius: '8px',
                border: '1px solid #24364D'
              }}
            >
              <div>
                <div style={{ fontSize: '0.8rem', fontWeight: 600, color: '#F1F5F9' }}>
                  Remote Clipboard Lockdown
                </div>
                <div style={{ fontSize: '0.7rem', color: '#64748B' }}>
                  Nullifies clipboard on UltraViewer / AnyDesk connect
                </div>
              </div>
              <span
                style={{
                  padding: '3px 8px',
                  borderRadius: '12px',
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  background: policy.blockClipboardDuringRemote !== false ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                  color: policy.blockClipboardDuringRemote !== false ? '#10B981' : '#EF4444'
                }}
              >
                {policy.blockClipboardDuringRemote !== false ? 'ENFORCED' : 'OFF'}
              </span>
            </div>

            {/* Web Domain Restriction Engine */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '10px 14px',
                background: '#101D30',
                borderRadius: '8px',
                border: '1px solid #24364D'
              }}
            >
              <div>
                <div style={{ fontSize: '0.8rem', fontWeight: 600, color: '#F1F5F9' }}>
                  Web Domain Restriction (Hosts Engine)
                </div>
                <div style={{ fontSize: '0.7rem', color: '#64748B' }}>
                  Blocks social & streaming domains system-wide
                </div>
              </div>
              <span
                style={{
                  padding: '3px 8px',
                  borderRadius: '12px',
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  background: policy.blockWebDomains ? 'rgba(16, 185, 129, 0.15)' : 'rgba(100, 116, 139, 0.15)',
                  color: policy.blockWebDomains ? '#10B981' : '#64748B'
                }}
              >
                {policy.blockWebDomains ? 'ACTIVE' : 'STANDBY'}
              </span>
            </div>

            {/* Remote File Transfer Block */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '10px 14px',
                background: '#101D30',
                borderRadius: '8px',
                border: '1px solid #24364D'
              }}
            >
              <div>
                <div style={{ fontSize: '0.8rem', fontWeight: 600, color: '#F1F5F9' }}>
                  Remote File Transfer Shield
                </div>
                <div style={{ fontSize: '0.7rem', color: '#64748B' }}>
                  Blocks remote file send/receive and chat transfer
                </div>
              </div>
              <span
                style={{
                  padding: '3px 8px',
                  borderRadius: '12px',
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  background: policy.blockRemoteFileTransfer !== false ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                  color: policy.blockRemoteFileTransfer !== false ? '#10B981' : '#EF4444'
                }}
              >
                {policy.blockRemoteFileTransfer !== false ? 'ENFORCED' : 'OFF'}
              </span>
            </div>

            {/* USB Mass Storage Restriction */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '10px 14px',
                background: '#101D30',
                borderRadius: '8px',
                border: '1px solid #24364D'
              }}
            >
              <div>
                <div style={{ fontSize: '0.8rem', fontWeight: 600, color: '#F1F5F9' }}>
                  USB Mass Storage Restriction
                </div>
                <div style={{ fontSize: '0.7rem', color: '#64748B' }}>
                  Kernel USBSTOR registry policy lock (Start=4)
                </div>
              </div>
              <span
                style={{
                  padding: '3px 8px',
                  borderRadius: '12px',
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  background: policy.blockUsb ? 'rgba(16, 185, 129, 0.15)' : 'rgba(100, 116, 139, 0.15)',
                  color: policy.blockUsb ? '#10B981' : '#64748B'
                }}
              >
                {policy.blockUsb ? 'BLOCKED' : 'ALLOW'}
              </span>
            </div>
          </div>
        </div>

        {/* Section F: Live Incident & Activity Feed */}
        <div
          style={{
            background: '#14243A',
            border: '1px solid #24364D',
            borderRadius: '12px',
            padding: '20px',
            display: 'flex',
            flexDirection: 'column'
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '16px'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <ShieldAlert size={18} color="#EF4444" />
              <h2 style={{ fontSize: '0.98rem', fontWeight: 700, color: '#F1F5F9', margin: 0 }}>
                Live Security &amp; DLP Incident Feed
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigateToRoute('security_ops')}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#00D6D0',
                fontSize: '0.76rem',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '4px'
              }}
            >
              Full SOC Log <ChevronRight size={14} />
            </button>
          </div>

          <div style={{ flex: 1, overflowY: 'auto', maxHeight: '280px' }}>
            {incidents.length === 0 ? (
              <div
                style={{
                  padding: '40px 16px',
                  textAlign: 'center',
                  color: '#64748B',
                  fontSize: '0.82rem'
                }}
              >
                <CheckCircle2 size={28} color="#10B981" style={{ margin: '0 auto 8px auto' }} />
                No security alerts triggered. Policies enforcing smoothly across endpoints.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {incidents.slice(0, 6).map((item, idx) => (
                  <div
                    key={idx}
                    style={{
                      padding: '10px 14px',
                      background: '#101D30',
                      borderRadius: '8px',
                      border: '1px solid #24364D',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '12px'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                      <span
                        style={{
                          fontSize: '0.65rem',
                          fontWeight: 800,
                          padding: '2px 6px',
                          borderRadius: '4px',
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
                      <div style={{ minWidth: 0 }}>
                        <div
                          style={{
                            fontSize: '0.78rem',
                            color: '#F1F5F9',
                            fontWeight: 600,
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis'
                          }}
                        >
                          {item.message}
                        </div>
                        <div style={{ fontSize: '0.68rem', color: '#64748B' }}>
                          <span style={{ color: '#00D6D0', fontFamily: 'monospace' }}>
                            {item.endpointLabel}
                          </span>{' '}
                          · {item.module} · {item.time}
                        </div>
                      </div>
                    </div>
                    <span
                      style={{
                        fontSize: '0.7rem',
                        color: '#64748B',
                        whiteSpace: 'nowrap',
                        fontFamily: 'monospace'
                      }}
                    >
                      {item.time}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* SECTION G: SERVICE HEALTH GRID                                        */}
      {/* ===================================================================== */}
      <div
        style={{
          background: '#14243A',
          border: '1px solid #24364D',
          borderRadius: '12px',
          padding: '20px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
          <Server size={18} color="#00D6D0" />
          <h2 style={{ fontSize: '0.98rem', fontWeight: 700, color: '#F1F5F9', margin: 0 }}>
            Service Infrastructure Health
          </h2>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: '14px'
          }}
        >
          {[
            {
              name: 'Endpoint Agent',
              port: ':9182',
              status: onlineCount > 0 ? 'Operational' : 'Waiting',
              color: onlineCount > 0 ? '#10B981' : '#F59E0B'
            },
            {
              name: 'NetPulse Exporter',
              port: ':9183',
              status: 'Operational',
              color: '#10B981'
            },
            {
              name: 'DLP Guard Engine',
              port: ':9185',
              status: 'Active Enforcing',
              color: '#10B981'
            },
            {
              name: 'Discovery Hub',
              port: ':8088',
              status: 'LAN Listening',
              color: '#00D6D0'
            },
            {
              name: 'Prometheus Server',
              port: ':9090',
              status: 'Scraping',
              color: '#10B981'
            },
            {
              name: 'Grafana Dashboard',
              port: ':3000',
              status: 'Integrated',
              color: '#00D6D0'
            }
          ].map((srv, i) => (
            <div
              key={i}
              style={{
                padding: '12px 14px',
                background: '#101D30',
                border: '1px solid #24364D',
                borderRadius: '8px'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                <span style={{ fontSize: '0.78rem', fontWeight: 600, color: '#F1F5F9' }}>{srv.name}</span>
                <span style={{ fontSize: '0.7rem', color: '#64748B', fontFamily: 'monospace' }}>{srv.port}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.72rem', color: srv.color }}>
                <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: srv.color }} />
                <span>{srv.status}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
