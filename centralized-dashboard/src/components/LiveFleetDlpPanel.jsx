import React, { useState, useEffect } from 'react';
import {
  Radio,
  RefreshCw,
  Plus,
  Trash2,
  Shield,
  Network,
  Laptop,
  AlertTriangle,
  CheckCircle2,
  Download,
  Copy,
  Check,
  Sliders,
  Wifi,
  Globe,
  Target
} from 'lucide-react';
import {
  probeEndpointAgent,
  probeDiscoveryHub,
  pushPolicyToAgent,
  pushUpdateToAgent,
  formatBytesPerSec,
  buildAgentPolicyConfig
} from '../services/telemetryService';

const DEFAULT_ENDPOINTS = [
  { id: 'win10-vm', label: 'Win10 Client VM (DESKTOP-8MOUI7R)', url: 'http://10.30.125.123:9182', clientId: 'NSK-GROUPS-001' },
  { id: 'win7-vm', label: 'Win7 Client VM', url: 'http://10.252.1.110:9182', clientId: 'NSK-GROUPS-001' },
  { id: 'win11-host', label: 'Win11 Physical', url: 'http://10.252.1.221:9182', clientId: 'NSK-GROUPS-001' },
  { id: 'local-agent', label: 'Localhost Agent', url: 'http://127.0.0.1:9182', clientId: 'NSK-GROUPS-001' }
];

const DEFAULT_POLICY = {
  dlpEnabled: true,
  blockClipboardDuringRemote: true,
  blockRemoteFileTransfer: true,
  blockWebDomains: false,
  blockedWebDomains: 'facebook.com, instagram.com, tiktok.com, reddit.com, twitter.com, x.com',
  enforceWallpaper: false,
  wallpaperPath: 'C:\\ProgramData\\NiteOps\\corporate_wallpaper.jpg',
  blockUsb: false,
  monitorScreenCapture: true,
  enforceProcessBlacklist: false,
  blacklistedProcesses: 'filezilla, tor',
  netPulseEnabled: true,
  pingTargets: '8.8.8.8'
};

export default function LiveFleetDlpPanel({
  isReadOnly = false,
  scopedClient = null,
  endpoints: propEndpoints,
  setEndpoints: propSetEndpoints,
  policy: propPolicy,
  setPolicy: propSetPolicy,
  telemetryMap: propTelemetryMap,
  setTelemetryMap: propSetTelemetryMap,
  incidents: propIncidents,
  setIncidents: propSetIncidents
}) {
  const [internalEndpoints, setInternalEndpoints] = useState(() => {
    try {
      const saved = localStorage.getItem('nsk_endpoints_v2');
      return saved ? JSON.parse(saved) : DEFAULT_ENDPOINTS;
    } catch {
      return DEFAULT_ENDPOINTS;
    }
  });
  const endpoints = propEndpoints || internalEndpoints;
  const setEndpoints = propSetEndpoints || setInternalEndpoints;

  const [internalPolicy, setInternalPolicy] = useState(() => {
    try {
      const saved = localStorage.getItem('nsk_dlp_policy_v2');
      return saved ? JSON.parse(saved) : DEFAULT_POLICY;
    } catch {
      return DEFAULT_POLICY;
    }
  });
  const policy = propPolicy || internalPolicy;
  const setPolicy = propSetPolicy || setInternalPolicy;

  const [internalTelemetryMap, setInternalTelemetryMap] = useState({});
  const telemetryMap = propTelemetryMap || internalTelemetryMap;
  const setTelemetryMap = propSetTelemetryMap || setInternalTelemetryMap;

  const [internalIncidents, setInternalIncidents] = useState([]);
  const incidents = propIncidents || internalIncidents;
  const setIncidents = propSetIncidents || setInternalIncidents;
  const [isPolling, setIsPolling] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [newLabel, setNewLabel] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [hubStatusMsg, setHubStatusMsg] = useState('');
  const [copiedPolicy, setCopiedPolicy] = useState(false);
  const [isPushingPolicy, setIsPushingPolicy] = useState(false);
  const [pushResultMsg, setPushResultMsg] = useState('');
  const [selectedTarget, setSelectedTarget] = useState('all');
  const [updatePkgUrl, setUpdatePkgUrl] = useState(() => `${window.location.origin}/NiteOps-Agent-Installer.zip`);
  const [updateVersion, setUpdateVersion] = useState('2.0.1');
  const [isPushingUpdate, setIsPushingUpdate] = useState(false);
  const [updateResultMsg, setUpdateResultMsg] = useState('');

  useEffect(() => {
    localStorage.setItem('nsk_endpoints_v2', JSON.stringify(endpoints));
  }, [endpoints]);

  useEffect(() => {
    localStorage.setItem('nsk_dlp_policy_v2', JSON.stringify(policy));
  }, [policy]);

  const visibleEndpoints = scopedClient
    ? endpoints.filter((ep) => !ep.clientId || ep.clientId === scopedClient.id)
    : endpoints;

  const pollAllEndpoints = async () => {
    setIsPolling(true);
    const results = await Promise.all(
      visibleEndpoints.map(async (ep) => {
        const res = await probeEndpointAgent(ep.url);
        return { ep, res };
      })
    );

    const nextMap = {};
    const newEvents = [];

    for (const { ep, res } of results) {
      nextMap[ep.id] = res;
      if (res.online && res.data) {
        const d = res.data;
        const host = d.host || ep.label;
        if (d.core?.idleAlertFiring) {
          newEvents.push({
            id: `${ep.id}-idle-${Date.now()}`,
            time: new Date().toLocaleTimeString(),
            host,
            module: 'Core',
            event: `Idle threshold exceeded during active remote session (${Math.round(d.core.idleSeconds)}s)`,
            severity: 'warning'
          });
        }
        if (d.dlpGuard?.screenCaptureDetected) {
          newEvents.push({
            id: `${ep.id}-cap-${Date.now()}`,
            time: new Date().toLocaleTimeString(),
            host,
            module: 'DLP Guard',
            event: d.dlpGuard.lastPolicyEvent || 'Screen capture tool detected',
            severity: 'danger'
          });
        }
        if (d.dlpGuard?.processViolationsTotal > 0) {
          newEvents.push({
            id: `${ep.id}-proc-${Date.now()}`,
            time: new Date().toLocaleTimeString(),
            host,
            module: 'DLP Guard',
            event: d.dlpGuard.lastPolicyEvent || `Terminated blacklisted process (Violations: ${d.dlpGuard.processViolationsTotal})`,
            severity: 'danger'
          });
        }
        if (d.dlpGuard?.fileTransferBlockActive) {
          newEvents.push({
            id: `${ep.id}-xfer-${Date.now()}`,
            time: new Date().toLocaleTimeString(),
            host,
            module: 'DLP Guard',
            event: d.dlpGuard.lastPolicyEvent || 'Blocked remote file transfer window',
            severity: 'warning'
          });
        }
        if (d.dlpGuard?.clipboardLockdownActive) {
          newEvents.push({
            id: `${ep.id}-clip-${Date.now()}`,
            time: new Date().toLocaleTimeString(),
            host,
            module: 'DLP Guard',
            event: `Clipboard lockdown enforcing (${d.dlpGuard.activeRemoteApp}) · Clears: ${d.dlpGuard.clipboardClearedTotal}`,
            severity: 'info'
          });
        }
        if (d.dlpGuard?.webDomainsBlocked) {
          newEvents.push({
            id: `${ep.id}-web-${Date.now()}`,
            time: new Date().toLocaleTimeString(),
            host,
            module: 'Web DLP',
            event: `Web Domain Shield active (${d.dlpGuard.blockedWebDomainsCount || 0} domains blocked via hosts)`,
            severity: 'info'
          });
        }
        if (d.netPulse?.packetLossPercent > 0) {
          newEvents.push({
            id: `${ep.id}-net-${Date.now()}`,
            time: new Date().toLocaleTimeString(),
            host,
            module: 'NetPulse',
            event: `Packet loss detected: ${d.netPulse.packetLossPercent}%`,
            severity: 'warning'
          });
        }
      }
    }

    setTelemetryMap((prev) => ({ ...prev, ...nextMap }));
    if (newEvents.length > 0) {
      setIncidents((prev) => {
        const merged = [...prev];
        for (const ev of newEvents) {
          const idx = merged.findIndex(
            (m) => m.host === ev.host && m.module === ev.module && m.event === ev.event
          );
          if (idx >= 0) {
            const existing = merged[idx];
            merged.splice(idx, 1);
            merged.unshift({
              ...existing,
              time: ev.time,
              count: (existing.count || 1) + 1
            });
          } else {
            merged.unshift({ ...ev, count: 1 });
          }
        }
        return merged.slice(0, 30);
      });
    }
    setIsPolling(false);
  };

  useEffect(() => {
    if (!autoRefresh) return;
    pollAllEndpoints();
    const id = setInterval(pollAllEndpoints, 5000);
    return () => clearInterval(id);
  }, [autoRefresh, visibleEndpoints.length]);

  const handleSyncHub = async () => {
    const ip = scopedClient?.serverIp || '10.252.1.189';
    const port = scopedClient?.discoveryPort || 8088;
    setHubStatusMsg(`Syncing Discovery Hub at ${ip}:${port}...`);
    const res = await probeDiscoveryHub(ip, port);
    if (!res.online) {
      setHubStatusMsg(res.error);
      return;
    }

    const hosts = Array.isArray(res.data?.hosts) ? res.data.hosts : [];
    if (hosts.length === 0) {
      setHubStatusMsg(`Discovery Hub online (${ip}:${port}) — 0 hosts registered.`);
      return;
    }

    setEndpoints((prev) => {
      const existingUrls = new Set(prev.map((p) => p.url.toLowerCase()));
      const additions = [];
      for (const h of hosts) {
        const target = h.target || (h.ip ? `${h.ip}:${h.port || 9182}` : null);
        if (!target) continue;
        const url = target.startsWith('http') ? target : `http://${target}`;
        if (!existingUrls.has(url.toLowerCase())) {
          additions.push({
            id: `hub-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            label: h.hostname || h.host || target,
            url,
            clientId: scopedClient?.id || 'PARTUM-SOFTWARES-001'
          });
        }
      }
      return [...prev, ...additions];
    });
    setHubStatusMsg(`Synced ${hosts.length} endpoint(s) from Discovery Hub.`);
  };

  const handleAddEndpoint = (e) => {
    e.preventDefault();
    if (!newUrl.trim()) return;
    let formatted = newUrl.trim();
    if (!formatted.startsWith('http://') && !formatted.startsWith('https://')) {
      formatted = `http://${formatted}`;
    }
    setEndpoints((prev) => [
      ...prev,
      {
        id: `ep-${Date.now()}`,
        label: newLabel.trim() || formatted,
        url: formatted,
        clientId: scopedClient?.id || 'PARTUM-SOFTWARES-001'
      }
    ]);
    setNewLabel('');
    setNewUrl('');
  };

  const handleRemoveEndpoint = (id) => {
    setEndpoints((prev) => prev.filter((ep) => ep.id !== id));
  };

  const policyJson = JSON.stringify(
    buildAgentPolicyConfig({
      discoveryIp: scopedClient?.serverIp || '10.252.1.189',
      discoveryPort: scopedClient?.discoveryPort || 8088,
      prometheusPort: scopedClient?.prometheusPort || 9090,
      policy
    }),
    null,
    2
  );

  const handleCopyPolicy = () => {
    navigator.clipboard.writeText(policyJson);
    setCopiedPolicy(true);
    setTimeout(() => setCopiedPolicy(false), 2000);
  };

  const handleDownloadPolicy = () => {
    const blob = new Blob([policyJson], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'appsettings.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handlePushPolicyLive = async () => {
    let listToPush = [];
    if (selectedTarget === 'all') {
      const targets = visibleEndpoints.filter((ep) => telemetryMap[ep.id]?.online);
      listToPush = targets.length > 0 ? targets : visibleEndpoints;
    } else {
      const found = visibleEndpoints.find((ep) => ep.id === selectedTarget);
      if (found) listToPush = [found];
    }

    if (listToPush.length === 0) {
      setPushResultMsg('No matching target endpoint found to apply policy.');
      return;
    }

    setIsPushingPolicy(true);
    const targetLabel = selectedTarget === 'all' ? 'All Endpoints' : (visibleEndpoints.find((ep) => ep.id === selectedTarget)?.label || selectedTarget);
    setPushResultMsg(`Pushing live policy to [${targetLabel}] (${listToPush.length} machine)...`);

    const results = await Promise.all(
      listToPush.map((ep) => pushPolicyToAgent(ep.url, policy))
    );
    const okCount = results.filter((r) => r.success).length;
    setPushResultMsg(`Policy applied to [${targetLabel}]: ${okCount}/${listToPush.length} endpoint(s) updated successfully.`);
    setIsPushingPolicy(false);
    if (okCount > 0) {
      await pollAllEndpoints();
    }
  };

  const handlePushUpdateLive = async () => {
    const targets = visibleEndpoints.filter((ep) => telemetryMap[ep.id]?.online);
    const listToUpdate = targets.length > 0 ? targets : visibleEndpoints;
    setIsPushingUpdate(true);
    setUpdateResultMsg(`Triggering auto-update (${updateVersion}) on ${listToUpdate.length} endpoint(s)...`);

    const results = await Promise.all(
      listToUpdate.map((ep) => pushUpdateToAgent(ep.url, updatePkgUrl, updateVersion))
    );
    const okCount = results.filter((r) => r.success).length;
    setUpdateResultMsg(`Auto-update queued: ${okCount}/${listToUpdate.length} endpoint(s) accepted update.`);
    setIsPushingUpdate(false);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Fleet Controls Bar */}
      <div className="glass-panel">
        <div className="section-header" style={{ marginBottom: '12px' }}>
          <h2 className="section-title">
            <Radio size={18} color="#00f5d4" /> Live Endpoint Telemetry (Core · DLP Guard · NetPulse)
          </h2>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className={`btn ${autoRefresh ? 'btn-success' : 'btn-secondary'}`}
              onClick={() => setAutoRefresh((v) => !v)}
            >
              <Wifi size={14} /> {autoRefresh ? 'Auto-Poll: ON (5s)' : 'Auto-Poll: OFF'}
            </button>
            <button type="button" className="btn btn-secondary" onClick={handleSyncHub}>
              <RefreshCw size={14} /> Sync Discovery Hub
            </button>
            <button type="button" className="btn btn-primary" onClick={pollAllEndpoints} disabled={isPolling}>
              <RefreshCw size={14} /> {isPolling ? 'Polling...' : 'Poll Live Agents'}
            </button>
            {!isReadOnly && endpoints.length > 0 && (
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => {
                  setEndpoints([]);
                  setHubStatusMsg('All endpoints removed. Ready for clean VM/cross-platform testing.');
                }}
              >
                <Trash2 size={14} /> Clear All
              </button>
            )}
          </div>
        </div>

        {hubStatusMsg && (
          <div className="info-box" style={{ marginBottom: '14px' }}>
            {hubStatusMsg}
          </div>
        )}

        {!isReadOnly && (
          <form
            onSubmit={handleAddEndpoint}
            style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center', marginBottom: '16px' }}
          >
            <input
              type="text"
              className="form-input"
              style={{ flex: '1 1 180px' }}
              placeholder="Endpoint Label (e.g. Finance-PC-04)"
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
            />
            <input
              type="text"
              className="form-input text-mono"
              style={{ flex: '2 1 240px' }}
              placeholder="Agent URL (e.g. http://10.252.1.110:9182)"
              value={newUrl}
              onChange={(e) => setNewUrl(e.target.value)}
              required
            />
            <button type="submit" className="btn btn-secondary">
              <Plus size={14} /> Add Endpoint
            </button>
          </form>
        )}

        {/* Endpoint Telemetry Grid */}
        <div className="module-grid">
          {visibleEndpoints.map((ep) => {
            const state = telemetryMap[ep.id];
            const online = state?.online;
            const d = state?.data;

            return (
              <div
                key={ep.id}
                className={`module-card ${online ? 'green' : ''}`}
                style={{ padding: '16px' }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px' }}>
                  <div>
                    <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '0.98rem' }}>
                      {d?.host || ep.label}
                    </div>
                    <div className="text-mono" style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
                      {ep.url}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    {!state ? (
                      <span className="badge badge-info">Not Polled</span>
                    ) : online ? (
                      <span className="badge badge-active">● Online</span>
                    ) : (
                      <span className="badge badge-expired">● Offline</span>
                    )}
                    {!isReadOnly && (
                      <button
                        type="button"
                        className="btn btn-secondary"
                        style={{ padding: '4px 6px' }}
                        onClick={() => handleRemoveEndpoint(ep.id)}
                        title="Remove endpoint"
                      >
                        <Trash2 size={12} />
                      </button>
                    )}
                  </div>
                </div>

                {!state ? (
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    Click "Poll Live Agents" to query `/api/status`.
                  </div>
                ) : !online ? (
                  <div style={{ fontSize: '0.8rem', color: '#fbbf24' }}>
                    {state.error}
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.8rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
                      <span><Laptop size={13} style={{ verticalAlign: 'middle' }} /> Core / UltraViewer:</span>
                      <span className="text-mono" style={{ color: d.core?.sessionActive ? '#34d399' : 'var(--text-primary)' }}>
                        {d.core?.sessionActive ? 'Session Active' : d.core?.ultraViewerRunning ? 'Running' : 'Idle'} ({Math.round(d.core?.idleSeconds || 0)}s)
                      </span>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
                      <span><Shield size={13} style={{ verticalAlign: 'middle' }} /> DLP Clipboard / File Xfer:</span>
                      <span className="text-mono" style={{ color: !d.dlpGuard?.enabled ? '#fbbf24' : d.dlpGuard?.clipboardLockdownActive ? '#60a5fa' : 'var(--text-primary)' }}>
                        {!d.dlpGuard?.enabled ? (d.dlpGuard?.lastPolicyEvent || 'Disabled') : d.dlpGuard?.clipboardLockdownActive ? 'LOCKED' : 'Armed'} · Clips: {d.dlpGuard?.clipboardClearedTotal ?? 0} · Xfer: {d.dlpGuard?.fileTransferBlockedTotal ?? 0}
                      </span>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
                      <span><Shield size={13} style={{ verticalAlign: 'middle' }} /> USB / Screen Guard:</span>
                      <span className="text-mono">
                        USB: {d.dlpGuard?.usbStorageBlocked ? 'Blocked' : 'Allowed'} · Cap: {d.dlpGuard?.screenCaptureDetected ? 'ALERT' : 'Clear'}
                      </span>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
                      <span><Globe size={13} style={{ verticalAlign: 'middle' }} /> Web Domain Shield:</span>
                      <span className="text-mono" style={{ color: d.dlpGuard?.webDomainsBlocked ? '#34d399' : 'var(--text-muted)' }}>
                        {d.dlpGuard?.webDomainsBlocked ? `Enforced (${d.dlpGuard?.blockedWebDomainsCount || 0} domains)` : 'Unrestricted'}
                      </span>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
                      <span><Network size={13} style={{ verticalAlign: 'middle' }} /> NetPulse RTT / Loss:</span>
                      <span className="text-mono" style={{ color: '#a78bfa' }}>
                        GW {d.netPulse?.gatewayLatencyMs >= 0 ? `${d.netPulse.gatewayLatencyMs}ms` : 'N/A'} · Loss {d.netPulse?.packetLossPercent ?? 0}%
                      </span>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
                      <span><Network size={13} style={{ verticalAlign: 'middle' }} /> Throughput (Rx / Tx):</span>
                      <span className="text-mono">
                        {formatBytesPerSec(d.netPulse?.rxBytesPerSec)} / {formatBytesPerSec(d.netPulse?.txBytesPerSec)}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Live Security & DLP Incident Feed */}
      <div className="glass-panel">
        <div className="section-header">
          <h2 className="section-title">
            <AlertTriangle size={18} color="#f59e0b" /> Live Security & DLP Incident Log
          </h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span className="badge badge-info">{incidents.length} Event(s)</span>
            {incidents.length > 0 && (
              <button
                type="button"
                className="btn btn-secondary"
                style={{ padding: '4px 10px', fontSize: '0.75rem' }}
                onClick={() => setIncidents([])}
              >
                Clear Log
              </button>
            )}
          </div>
        </div>
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>Time</th>
                <th>Endpoint</th>
                <th>Module</th>
                <th>Policy Event</th>
                <th>Severity</th>
              </tr>
            </thead>
            <tbody>
              {incidents.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', padding: '20px', color: 'var(--text-muted)' }}>
                    No live incidents recorded in this session. Poll active agents to monitor events.
                  </td>
                </tr>
              ) : (
                incidents.map((inc) => (
                  <tr key={inc.id}>
                    <td className="text-mono" style={{ fontSize: '0.78rem' }}>{inc.time}</td>
                    <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{inc.host}</td>
                    <td>{inc.module}</td>
                    <td>
                      {inc.event}
                      {inc.count > 1 && (
                        <span className="badge badge-info" style={{ marginLeft: '8px', fontSize: '0.7rem' }}>
                          ×{inc.count}
                        </span>
                      )}
                    </td>
                    <td>
                      <span className={`badge ${inc.severity === 'danger' ? 'badge-expired' : inc.severity === 'warning' ? 'badge-warning' : 'badge-info'}`}>
                        {inc.severity.toUpperCase()}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* DLP & NetPulse Policy Builder (Super Admin Only) */}
      {!isReadOnly && (
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.15fr) minmax(0, 0.85fr)', gap: '20px', alignItems: 'start' }}>
          <div className="glass-panel">
            <div className="section-header">
              <h2 className="section-title"><Sliders size={18} color="#3b82f6" /> NiteOps™ DLP & NetPulse Policy Builder</h2>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {/* Target Endpoint Scope Selector */}
              <div style={{ background: 'rgba(59, 130, 246, 0.08)', border: '1px solid rgba(59, 130, 246, 0.25)', borderRadius: '8px', padding: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px', fontSize: '0.86rem', fontWeight: 600, color: '#60a5fa' }}>
                  <Target size={16} /> Target Endpoint Scope
                </div>
                <select
                  className="form-input"
                  style={{ background: '#0a1628', color: '#f8fafc', border: '1px solid rgba(255,255,255,0.18)' }}
                  value={selectedTarget}
                  onChange={(e) => setSelectedTarget(e.target.value)}
                >
                  <option value="all">● All Online Fleet Endpoints (Global Broadcast)</option>
                  {visibleEndpoints.map((ep) => {
                    const isOnline = telemetryMap[ep.id]?.online;
                    const hostLabel = telemetryMap[ep.id]?.data?.host || ep.label;
                    return (
                      <option key={ep.id} value={ep.id}>
                        💻 {hostLabel} ({ep.url}) — {isOnline ? '● ONLINE' : '○ Offline'}
                      </option>
                    );
                  })}
                </select>
                <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)', marginTop: '6px' }}>
                  {selectedTarget === 'all'
                    ? 'Global Broadcast: Pushes settings to all active fleet machines simultaneously.'
                    : `Dedicated Target: Pushes exclusively to ${visibleEndpoints.find(e => e.id === selectedTarget)?.label || selectedTarget}. Perfect for blocking social media or USB on specific workstations while exempting others (e.g. Marketing vs Finance).`}
                </div>
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.86rem', color: 'var(--text-primary)', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={policy.dlpEnabled}
                  onChange={(e) => setPolicy((p) => ({ ...p, dlpEnabled: e.target.checked }))}
                />
                <span style={{ fontWeight: 600 }}>Enable Module 2: NiteOps™ DLP Guard</span>
              </label>

              <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.86rem', color: '#60a5fa', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={policy.blockClipboardDuringRemote}
                  onChange={(e) => setPolicy((p) => ({ ...p, blockClipboardDuringRemote: e.target.checked }))}
                />
                <span>Lockdown Clipboard During UltraViewer / AnyDesk / TeamViewer (Active Sessions Only)</span>
              </label>

              <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.86rem', color: '#60a5fa', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={policy.blockRemoteFileTransfer ?? true}
                  onChange={(e) => setPolicy((p) => ({ ...p, blockRemoteFileTransfer: e.target.checked }))}
                />
                <span>Block Remote File Transfer (Allow Screen Control, Block File Send/Receive & Chat Exfil)</span>
              </label>

              {/* Web Domain & URL Restriction Card */}
              <div style={{ background: 'rgba(16, 185, 129, 0.06)', border: '1px solid rgba(16, 185, 129, 0.25)', borderRadius: '8px', padding: '12px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.88rem', fontWeight: 600, color: '#34d399', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={policy.blockWebDomains || false}
                    onChange={(e) => setPolicy((p) => ({ ...p, blockWebDomains: e.target.checked }))}
                  />
                  <span><Globe size={15} style={{ verticalAlign: 'middle', marginRight: '4px' }} /> Enforce Web Domain & URL Restriction (Hosts Engine)</span>
                </label>
                
                {policy.blockWebDomains && (
                  <div style={{ marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        style={{ padding: '3px 8px', fontSize: '0.72rem' }}
                        onClick={() => {
                          const social = 'facebook.com, instagram.com, tiktok.com, reddit.com, twitter.com, x.com, linkedin.com, snapchat.com, pinterest.com';
                          setPolicy((p) => ({
                            ...p,
                            blockedWebDomains: p.blockedWebDomains ? `${p.blockedWebDomains}, ${social}` : social
                          }));
                        }}
                      >
                        🚫 + Block Social Media
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        style={{ padding: '3px 8px', fontSize: '0.72rem' }}
                        onClick={() => {
                          const stream = 'netflix.com, twitch.tv, dailymotion.com, vimeo.com, hulu.com, disneyplus.com';
                          setPolicy((p) => ({
                            ...p,
                            blockedWebDomains: p.blockedWebDomains ? `${p.blockedWebDomains}, ${stream}` : stream
                          }));
                        }}
                      >
                        🚫 + Block Streaming
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        style={{ padding: '3px 8px', fontSize: '0.72rem' }}
                        onClick={() => {
                          const gaming = 'bet365.com, pokerstars.com, roblox.com, steamcommunity.com, epicgames.com';
                          setPolicy((p) => ({
                            ...p,
                            blockedWebDomains: p.blockedWebDomains ? `${p.blockedWebDomains}, ${gaming}` : gaming
                          }));
                        }}
                      >
                        🚫 + Block Gaming & Bets
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        style={{ padding: '3px 8px', fontSize: '0.72rem', color: '#10b981' }}
                        onClick={() => {
                          setPolicy((p) => ({ ...p, blockedWebDomains: '' }));
                        }}
                      >
                        ✅ Clear Domains
                      </button>
                    </div>

                    <textarea
                      className="form-input text-mono"
                      rows={3}
                      style={{ fontSize: '0.78rem', resize: 'vertical' }}
                      placeholder="e.g. facebook.com, instagram.com, tiktok.com, reddit.com, twitter.com, x.com"
                      value={policy.blockedWebDomains || ''}
                      onChange={(e) => setPolicy((p) => ({ ...p, blockedWebDomains: e.target.value }))}
                    />
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                      System-wide OS driver interception: Maps target hostnames to <code className="text-mono">127.0.0.1</code> in <code className="text-mono">C:\Windows\System32\drivers\etc\hosts</code>. Blocks Edge, Chrome, Firefox, Brave, and applications with zero bypass.
                    </div>
                  </div>
                )}
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.86rem', color: '#60a5fa', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={policy.blockUsb}
                  onChange={(e) => setPolicy((p) => ({ ...p, blockUsb: e.target.checked }))}
                />
                <span>Block USB Mass Storage (USBSTOR = 4)</span>
              </label>

              <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.86rem', color: '#60a5fa', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={policy.monitorScreenCapture}
                  onChange={(e) => setPolicy((p) => ({ ...p, monitorScreenCapture: e.target.checked }))}
                />
                <span>Detect Screen Capture Tools (Snipping Tool / OBS / ShareX)</span>
              </label>

              <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.86rem', color: '#60a5fa', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={policy.enforceWallpaper}
                  onChange={(e) => setPolicy((p) => ({ ...p, enforceWallpaper: e.target.checked }))}
                />
                <span>Enforce Corporate Wallpaper Policy (Server URL or Local Path)</span>
              </label>

              {policy.enforceWallpaper && (
                <div>
                  <label className="form-label">Corporate Wallpaper URL or Path (Auto-Downloaded by All Agents)</label>
                  <input
                    type="text"
                    className="form-input text-mono"
                    value={policy.wallpaperPath}
                    onChange={(e) => setPolicy((p) => ({ ...p, wallpaperPath: e.target.value }))}
                    placeholder="http://10.252.1.221:8090/niteops-logo.jpg"
                  />
                </div>
              )}

              <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.86rem', color: '#60a5fa', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={policy.enforceProcessBlacklist}
                  onChange={(e) => setPolicy((p) => ({ ...p, enforceProcessBlacklist: e.target.checked }))}
                />
                <span>Terminate Blacklisted Processes</span>
              </label>

              <div className="form-group" style={{ marginBottom: '4px' }}>
                <label className="form-label">Blacklisted Process Names (comma-separated)</label>
                <input
                  type="text"
                  className="form-input text-mono"
                  value={policy.blacklistedProcesses}
                  onChange={(e) => setPolicy((p) => ({ ...p, blacklistedProcesses: e.target.value }))}
                />
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.86rem', color: '#a78bfa', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={policy.netPulseEnabled}
                  onChange={(e) => setPolicy((p) => ({ ...p, netPulseEnabled: e.target.checked }))}
                />
                <span>Enable Module 3: NiteOps™ NetPulse</span>
              </label>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">NetPulse Ping Targets (comma-separated)</label>
                <input
                  type="text"
                  className="form-input text-mono"
                  value={policy.pingTargets}
                  onChange={(e) => setPolicy((p) => ({ ...p, pingTargets: e.target.value }))}
                />
              </div>
            </div>
          </div>

          <div className="glass-panel">
            <div className="section-header">
              <h2 className="section-title"><CheckCircle2 size={18} color="#10b981" /> Generated Agent `appsettings.json`</h2>
            </div>
            <div className="license-output" style={{ maxHeight: '360px', marginBottom: '14px' }}>
              {policyJson}
            </div>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-secondary" style={{ flex: 1, justifyContent: 'center' }} onClick={handleCopyPolicy}>
                {copiedPolicy ? <Check size={15} /> : <Copy size={15} />}
                {copiedPolicy ? 'Copied!' : 'Copy JSON'}
              </button>
              <button type="button" className="btn btn-secondary" style={{ flex: 1, justifyContent: 'center' }} onClick={handleDownloadPolicy}>
                <Download size={15} /> Download
              </button>
              <button
                type="button"
                className="btn btn-primary"
                style={{ flex: '1 1 100%', justifyContent: 'center' }}
                onClick={handlePushPolicyLive}
                disabled={isPushingPolicy}
              >
                <Sliders size={15} /> {isPushingPolicy ? 'Pushing Policy...' : `Push Policy Live to ${selectedTarget === 'all' ? 'All Online Agents' : 'Selected Target'}`}
              </button>
            </div>
            {pushResultMsg && (
              <div className="info-box" style={{ marginTop: '12px' }}>
                {pushResultMsg}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Centralized Fleet Auto-Update & Agent Download (Super Admin Only) */}
      {!isReadOnly && (
        <div className="glass-panel">
          <div className="section-header">
            <h2 className="section-title"><RefreshCw size={18} color="#00f5d4" /> Centralized Fleet Auto-Update & Agent Download</h2>
            <div style={{ display: 'flex', gap: '8px' }}>
              <a
                href="/NiteOps-Agent-Installer.zip"
                download="NiteOps-Agent-Installer.zip"
                className="btn btn-secondary"
                style={{ textDecoration: 'none' }}
              >
                <Download size={15} /> Download NiteOps Agent (.zip)
              </a>
              <a
                href="/SentriGrid-Agent-Installer.zip"
                download="SentriGrid-Agent-Installer.zip"
                className="btn btn-secondary"
                style={{ textDecoration: 'none', opacity: 0.7 }}
                title="Legacy compatibility archive"
              >
                <Download size={15} /> Legacy ZIP
              </a>
            </div>
          </div>
          <div className="info-box" style={{ marginBottom: '14px' }}>
            Deploy upgrades to all connected Win7 / Win10 / Win11 agents in 1 click without manual re-installation. Agents preserve their existing <code className="text-mono">appsettings.json</code> and <code className="text-mono">license.lic</code> during self-update.
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr auto', gap: '12px', alignItems: 'end' }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Update Package ZIP URL</label>
              <input
                type="text"
                className="form-input text-mono"
                value={updatePkgUrl}
                onChange={(e) => setUpdatePkgUrl(e.target.value)}
              />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Target Version</label>
              <input
                type="text"
                className="form-input text-mono"
                value={updateVersion}
                onChange={(e) => setUpdateVersion(e.target.value)}
              />
            </div>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handlePushUpdateLive}
              disabled={isPushingUpdate}
            >
              <RefreshCw size={15} /> {isPushingUpdate ? 'Pushing...' : 'Push Auto-Update to Fleet'}
            </button>
          </div>
          {updateResultMsg && (
            <div className="info-box" style={{ marginTop: '12px' }}>
              {updateResultMsg}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
