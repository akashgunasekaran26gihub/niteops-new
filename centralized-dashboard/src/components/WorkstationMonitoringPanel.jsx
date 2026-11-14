import React, { useState, useEffect } from 'react';
import {
  Activity,
  Laptop,
  Clock,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  BarChart3,
  ExternalLink,
  Server,
  Network,
  Wifi,
  Download,
  Terminal,
  Cpu,
  Layers,
  ShieldAlert
} from 'lucide-react';
import { probeEndpointAgent } from '../services/telemetryService';

const DEFAULT_ENDPOINTS = [
  { id: 'win10-vm', label: 'Win10 Client VM (DESKTOP-8MOUI7R)', url: 'http://10.30.125.123:9182' },
  { id: 'win7-vm', label: 'Win7 Client VM', url: 'http://10.252.1.110:9182' },
  { id: 'win11-host', label: 'Win11 Physical Host', url: 'http://10.252.1.221:9182' },
  { id: 'local-agent', label: 'Localhost Agent', url: 'http://127.0.0.1:9182' }
];

export default function WorkstationMonitoringPanel({ onNavigateToDlp, onNavigateToAdmin }) {
  const [endpoints] = useState(() => {
    try {
      const saved = localStorage.getItem('nsk_endpoints_v2');
      return saved ? JSON.parse(saved) : DEFAULT_ENDPOINTS;
    } catch {
      return DEFAULT_ENDPOINTS;
    }
  });

  const [selectedEndpointId, setSelectedEndpointId] = useState(() => {
    return endpoints[0]?.id || 'win10-vm';
  });

  const [telemetry, setTelemetry] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [autoPoll, setAutoPoll] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  const currentEndpoint = endpoints.find((e) => e.id === selectedEndpointId) || endpoints[0];

  const fetchTelemetry = async () => {
    if (!currentEndpoint) return;
    setIsLoading(true);
    setErrorMsg('');
    const res = await probeEndpointAgent(currentEndpoint.url);
    if (res.online && res.data) {
      setTelemetry(res.data);
      setLastUpdated(new Date().toLocaleTimeString());
      setErrorMsg('');
    } else {
      setErrorMsg(res.error || 'Agent unreachable');
    }
    setIsLoading(false);
  };

  useEffect(() => {
    fetchTelemetry();
  }, [selectedEndpointId]);

  useEffect(() => {
    if (!autoPoll) return;
    const interval = setInterval(fetchTelemetry, 5000);
    return () => clearInterval(interval);
  }, [autoPoll, selectedEndpointId]);

  const core = telemetry?.core;
  const isUltraViewerRunning = core?.ultraViewerRunning ?? false;
  const isSessionActive = core?.sessionActive ?? false;
  const idleSeconds = Math.round(core?.idleSeconds ?? 0);
  const isIdleAlertFiring = core?.idleAlertFiring ?? false;
  const hostName = telemetry?.host || currentEndpoint?.label || 'DESKTOP-8MOUI7R';

  const formatIdleTime = (secs) => {
    if (secs < 60) return `${secs}s`;
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    if (m < 60) return `${m}m ${s}s`;
    const h = Math.floor(m / 60);
    const remM = m % 60;
    return `${h}h ${remM}m`;
  };

  // Idle progress relative to standard 300s (5 min) threshold
  const thresholdSeconds = 300;
  const idleProgressPercent = Math.min(100, Math.round((idleSeconds / thresholdSeconds) * 100));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Top Controls & Endpoint Switcher */}
      <div className="glass-panel">
        <div className="section-header" style={{ marginBottom: '14px', flexWrap: 'wrap', gap: '10px' }}>
          <div>
            <h2 className="section-title">
              <Activity size={20} color="#10b981" /> Workstation & Idle Monitoring Dashboard
            </h2>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
              Real-time UltraViewer session telemetry, Win32 idle tracking, and Prometheus scrape metrics
            </div>
          </div>

          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
            <button
              type="button"
              className={`btn ${autoPoll ? 'btn-success' : 'btn-secondary'}`}
              onClick={() => setAutoPoll((v) => !v)}
            >
              <Wifi size={14} /> {autoPoll ? 'Auto-Poll: ON (5s)' : 'Auto-Poll: OFF'}
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={fetchTelemetry}
              disabled={isLoading}
            >
              <RefreshCw size={14} className={isLoading ? 'spinning' : ''} />
              {isLoading ? 'Polling...' : 'Poll Live Agent'}
            </button>
          </div>
        </div>

        {/* Endpoint Selector Bar */}
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap', background: 'rgba(255,255,255,0.03)', padding: '12px 16px', borderRadius: '8px' }}>
          <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
            Select Monitored Workstation:
          </span>
          <select
            className="form-input text-mono"
            style={{ flex: '1 1 300px', background: '#0a1628', color: '#f8fafc', border: '1px solid rgba(255,255,255,0.18)' }}
            value={selectedEndpointId}
            onChange={(e) => setSelectedEndpointId(e.target.value)}
          >
            {endpoints.map((ep) => (
              <option key={ep.id} value={ep.id}>
                💻 {ep.label} ({ep.url})
              </option>
            ))}
          </select>
          {lastUpdated && (
            <span className="text-mono" style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
              Last Scrape: {lastUpdated}
            </span>
          )}
        </div>

        {errorMsg && (
          <div className="info-box" style={{ marginTop: '12px', borderColor: '#f59e0b', color: '#fbbf24' }}>
            <AlertTriangle size={15} style={{ verticalAlign: 'middle', marginRight: '6px' }} />
            {errorMsg} &mdash; Make sure agent is running on <code>{currentEndpoint?.url}</code>.
          </div>
        )}
      </div>

      {/* Observability Stack Quick Launch Bar (Grafana & Prometheus Hub) */}
      <div
        className="glass-panel"
        style={{
          borderLeft: '4px solid #10b981',
          background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.08) 0%, rgba(10, 22, 40, 0.4) 100%)',
          padding: '16px 20px'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <div style={{ fontWeight: 700, color: '#10b981', fontSize: '0.98rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <BarChart3 size={18} /> Integrated Observability Stack (Grafana & Prometheus)
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
              Deep-link directly to your independent Prometheus scraper and pre-provisioned UltraViewer Grafana dashboards.
            </div>
          </div>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-primary"
              style={{ background: '#10b981', borderColor: '#10b981' }}
              onClick={() => window.open('http://10.252.1.189:3000/d/partum_ultraviewer_monitor', '_blank', 'noopener,noreferrer')}
            >
              <BarChart3 size={15} /> Open in Grafana <ExternalLink size={13} />
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => window.open('http://10.252.1.189:9090/targets', '_blank', 'noopener,noreferrer')}
            >
              <Server size={14} /> Prometheus Targets (:9090) <ExternalLink size={13} />
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => window.open(`${currentEndpoint.url}/metrics`, '_blank', 'noopener,noreferrer')}
            >
              <Terminal size={14} /> Agent /metrics (:9182) <ExternalLink size={13} />
            </button>
          </div>
        </div>
      </div>

      {/* Grafana-Style Live Visual Metric Panels */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))', gap: '18px' }}>
        {/* Panel 1: UltraViewer Session State */}
        <div
          className="glass-panel"
          style={{
            borderTop: isSessionActive ? '4px solid #10b981' : isUltraViewerRunning ? '4px solid #f59e0b' : '4px solid #64748b',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            minHeight: '190px'
          }}
        >
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <span className="kpi-title" style={{ fontSize: '0.85rem' }}>UltraViewer Session State</span>
              <Laptop size={18} color={isSessionActive ? '#10b981' : isUltraViewerRunning ? '#f59e0b' : '#64748b'} />
            </div>
            <div style={{ margin: '14px 0 8px 0' }}>
              {isSessionActive ? (
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '6px 14px', borderRadius: '20px', background: 'rgba(16, 185, 129, 0.15)', border: '1px solid #10b981', color: '#34d399', fontWeight: 800, fontSize: '1.05rem' }}>
                  <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#10b981', display: 'inline-block' }}></span>
                  CONNECTED (IN SESSION)
                </div>
              ) : isUltraViewerRunning ? (
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '6px 14px', borderRadius: '20px', background: 'rgba(245, 158, 11, 0.15)', border: '1px solid #f59e0b', color: '#fbbf24', fontWeight: 800, fontSize: '1.05rem' }}>
                  <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#f59e0b', display: 'inline-block' }}></span>
                  RUNNING (WAITING / IDLE)
                </div>
              ) : (
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '6px 14px', borderRadius: '20px', background: 'rgba(100, 116, 139, 0.15)', border: '1px solid #64748b', color: '#94a3b8', fontWeight: 700, fontSize: '0.98rem' }}>
                  DISCONNECTED
                </div>
              )}
            </div>
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '10px' }}>
            Process: <code className="text-mono" style={{ color: '#00f5d4' }}>UltraViewer_Desktop.exe</code> · Partner Window Scan: Active
          </div>
        </div>

        {/* Panel 2: User Idle Duration Sensor */}
        <div
          className="glass-panel"
          style={{
            borderTop: isIdleAlertFiring ? '4px solid #ef4444' : idleSeconds > thresholdSeconds ? '4px solid #f59e0b' : '4px solid #3b82f6',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            minHeight: '190px'
          }}
        >
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <span className="kpi-title" style={{ fontSize: '0.85rem' }}>Win32 User Idle Time</span>
              <Clock size={18} color="#3b82f6" />
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px', margin: '8px 0 6px 0' }}>
              <div style={{ fontSize: '2.1rem', fontWeight: 800, color: isIdleAlertFiring ? '#ef4444' : idleSeconds > thresholdSeconds ? '#fbbf24' : '#60a5fa', letterSpacing: '-0.02em' }}>
                {idleSeconds}s
              </div>
              <div style={{ fontSize: '0.92rem', color: 'var(--text-secondary)' }}>
                ({formatIdleTime(idleSeconds)})
              </div>
            </div>

            {/* Threshold Progress Bar */}
            <div style={{ width: '100%', height: '8px', background: 'rgba(255,255,255,0.08)', borderRadius: '4px', overflow: 'hidden', margin: '8px 0' }}>
              <div
                style={{
                  width: `${idleProgressPercent}%`,
                  height: '100%',
                  background: isIdleAlertFiring ? '#ef4444' : idleSeconds > thresholdSeconds ? '#f59e0b' : '#3b82f6',
                  transition: 'width 0.4s ease'
                }}
              />
            </div>
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '10px' }}>
            Threshold: <span className="text-mono">{thresholdSeconds}s (5 min)</span> · Sensor: <span className="text-mono">GetLastInputInfo</span> Win32
          </div>
        </div>

        {/* Panel 3: Remote Idle Alert Status */}
        <div
          className="glass-panel"
          style={{
            borderTop: isIdleAlertFiring ? '4px solid #ef4444' : '4px solid #10b981',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            minHeight: '190px'
          }}
        >
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <span className="kpi-title" style={{ fontSize: '0.85rem' }}>Remote Session Idle Alert</span>
              <AlertTriangle size={18} color={isIdleAlertFiring ? '#ef4444' : '#10b981'} />
            </div>
            <div style={{ margin: '14px 0 8px 0' }}>
              {isIdleAlertFiring ? (
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '6px 14px', borderRadius: '20px', background: 'rgba(239, 68, 68, 0.15)', border: '1px solid #ef4444', color: '#f87171', fontWeight: 800, fontSize: '0.98rem' }}>
                  <ShieldAlert size={16} /> ALERT FIRING (Idle in Remote Session)
                </div>
              ) : (
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '6px 14px', borderRadius: '20px', background: 'rgba(16, 185, 129, 0.12)', border: '1px solid #10b981', color: '#34d399', fontWeight: 700, fontSize: '0.95rem' }}>
                  <CheckCircle2 size={16} /> NORMAL (Within Parameters)
                </div>
              )}
            </div>
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '10px' }}>
            Condition: Session Connected AND Idle &gt; {thresholdSeconds}s
          </div>
        </div>
      </div>

      {/* Live Scraped Prometheus Metrics Explorer */}
      <div className="glass-panel">
        <div className="section-header" style={{ marginBottom: '12px' }}>
          <h2 className="section-title">
            <Terminal size={18} color="#00f5d4" /> Live PromQL Telemetry Stream ({hostName})
          </h2>
          <span className="badge badge-info">Scrape Port :9182</span>
        </div>

        <div className="license-output text-mono" style={{ maxHeight: '220px', fontSize: '0.82rem', padding: '14px' }}>
{`# HELP nitechspark_idle_duration_seconds Number of seconds user has been idle
# TYPE nitechspark_idle_duration_seconds gauge
nitechspark_idle_duration_seconds{host="${hostName}"} ${idleSeconds}

# HELP nitechspark_ultraviewer_running Whether UltraViewer process is active
# TYPE nitechspark_ultraviewer_running gauge
nitechspark_ultraviewer_running{host="${hostName}"} ${isUltraViewerRunning ? '1' : '0'}

# HELP nitechspark_ultraviewer_session_active Whether UltraViewer has an active remote session
# TYPE nitechspark_ultraviewer_session_active gauge
nitechspark_ultraviewer_session_active{host="${hostName}"} ${isSessionActive ? '1' : '0'}

# HELP nitechspark_idle_alert_firing Alert firing when idle exceeds threshold during session
# TYPE nitechspark_idle_alert_firing gauge
nitechspark_idle_alert_firing{host="${hostName}"} ${isIdleAlertFiring ? '1' : '0'}

# HELP nitechspark_monitor_agent_up Agent service heartbeat
# TYPE nitechspark_monitor_agent_up gauge
nitechspark_monitor_agent_up{host="${hostName}",version="2.0.0"} 1`}
        </div>
      </div>

      {/* Fast Navigation to Other Suites */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
        <div
          className="glass-panel"
          style={{
            cursor: 'pointer',
            border: '1px solid rgba(0, 245, 212, 0.25)',
            transition: 'all 0.2s ease',
            padding: '18px'
          }}
          onClick={onNavigateToDlp}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontWeight: 700, color: '#00f5d4', fontSize: '1.02rem', marginBottom: '4px' }}>
                Go to DLP Security Suite →
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                Configure per-endpoint web blocking, clipboard & file lockdown, and audit incidents.
              </div>
            </div>
            <div className="btn btn-secondary" style={{ padding: '8px 12px' }}>Open DLP</div>
          </div>
        </div>

        <div
          className="glass-panel"
          style={{
            cursor: 'pointer',
            border: '1px solid rgba(167, 139, 250, 0.25)',
            transition: 'all 0.2s ease',
            padding: '18px'
          }}
          onClick={onNavigateToAdmin}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontWeight: 700, color: '#a78bfa', fontSize: '1.02rem', marginBottom: '4px' }}>
                Go to Admin Console →
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                Manage clients, sign RSA-4096 licenses, configure users/RBAC, and download installers.
              </div>
            </div>
            <div className="btn btn-secondary" style={{ padding: '8px 12px' }}>Open Admin</div>
          </div>
        </div>
      </div>
    </div>
  );
}
