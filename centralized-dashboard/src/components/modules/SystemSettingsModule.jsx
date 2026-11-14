import React, { useState } from 'react';
import {
  Settings,
  Layers,
  Terminal,
  ShieldCheck,
  Lock,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Server,
  Network
} from 'lucide-react';

export default function SystemSettingsModule({
  subView = 'settings', // settings | integrations | logs
  onOpenPasswordModal
}) {
  const [activeTab, setActiveTab] = useState(subView);
  const [pollInterval, setPollInterval] = useState('5');
  const [idleThreshold, setIdleThreshold] = useState('300');
  const [saveMsg, setSaveMsg] = useState('');

  const handleSaveSettings = (e) => {
    e.preventDefault();
    setSaveMsg('System parameters updated successfully.');
    setTimeout(() => setSaveMsg(''), 3000);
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
            <Settings size={20} color="#00D6D0" />
            <h1 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#F1F5F9', margin: 0 }}>
              System Settings &amp; Configuration
            </h1>
          </div>
          <p style={{ fontSize: '0.82rem', color: '#94A3B8', margin: 0 }}>
            Fleet-wide thresholds, cryptographic master keys, and audit logging.
          </p>
        </div>

        {/* Sub-tabs */}
        <div style={{ display: 'flex', background: '#0B1423', borderRadius: '8px', padding: '3px', border: '1px solid #24364D' }}>
          {[
            { id: 'settings', label: 'General Settings' },
            { id: 'integrations', label: 'Integrations & LAN' },
            { id: 'logs', label: 'System Logs' }
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              style={{
                padding: '6px 14px',
                borderRadius: '6px',
                border: 'none',
                fontSize: '0.76rem',
                fontWeight: 700,
                cursor: 'pointer',
                background: activeTab === tab.id ? 'rgba(0, 214, 208, 0.15)' : 'transparent',
                color: activeTab === tab.id ? '#00D6D0' : '#64748B'
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Sub-view: General Settings */}
      {activeTab === 'settings' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.2fr) minmax(0, 1fr)', gap: '20px' }}>
          <div style={{ background: '#14243A', border: '1px solid #24364D', borderRadius: '12px', padding: '24px' }}>
            <div style={{ fontSize: '1rem', fontWeight: 700, color: '#F1F5F9', marginBottom: '18px' }}>
              Operational Parameters
            </div>

            <form onSubmit={handleSaveSettings}>
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '0.78rem', color: '#94A3B8', fontWeight: 600, marginBottom: '6px' }}>
                  Telemetry Auto-Poll Interval (seconds)
                </label>
                <input
                  type="number"
                  min="2"
                  max="60"
                  value={pollInterval}
                  onChange={(e) => setPollInterval(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    background: '#101D30',
                    border: '1px solid #24364D',
                    borderRadius: '8px',
                    color: '#F1F5F9',
                    fontSize: '0.82rem'
                  }}
                />
              </div>

              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '0.78rem', color: '#94A3B8', fontWeight: 600, marginBottom: '6px' }}>
                  Default Idle Alert Threshold (seconds)
                </label>
                <input
                  type="number"
                  min="60"
                  max="3600"
                  value={idleThreshold}
                  onChange={(e) => setIdleThreshold(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    background: '#101D30',
                    border: '1px solid #24364D',
                    borderRadius: '8px',
                    color: '#F1F5F9',
                    fontSize: '0.82rem'
                  }}
                />
              </div>

              {saveMsg && (
                <div style={{ fontSize: '0.8rem', color: '#10B981', marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <CheckCircle2 size={14} /> {saveMsg}
                </div>
              )}

              <button
                type="submit"
                style={{
                  padding: '10px 18px',
                  background: 'linear-gradient(135deg, #00D6D0 0%, #00B4D8 100%)',
                  border: 'none',
                  borderRadius: '8px',
                  color: '#080F1C',
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                Save Settings
              </button>
            </form>
          </div>

          <div style={{ background: '#14243A', border: '1px solid #24364D', borderRadius: '12px', padding: '24px' }}>
            <div style={{ fontSize: '1rem', fontWeight: 700, color: '#F1F5F9', marginBottom: '16px' }}>
              Authentication &amp; Master Credentials
            </div>

            <p style={{ fontSize: '0.82rem', color: '#94A3B8', lineHeight: 1.6, marginBottom: '16px' }}>
              The Super Admin Master Password controls authorization across all multi-tenant organizations, policy deployments, and license signing keys.
            </p>

            <button
              type="button"
              onClick={onOpenPasswordModal}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '10px 16px',
                background: '#101D30',
                border: '1px solid #24364D',
                borderRadius: '8px',
                color: '#F1F5F9',
                fontSize: '0.82rem',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              <Lock size={15} color="#00D6D0" /> Change Master Password
            </button>
          </div>
        </div>
      )}

      {/* Sub-view: Integrations & LAN */}
      {activeTab === 'integrations' && (
        <div style={{ background: '#14243A', border: '1px solid #24364D', borderRadius: '12px', padding: '24px' }}>
          <div style={{ fontSize: '1rem', fontWeight: 700, color: '#F1F5F9', marginBottom: '16px' }}>
            LAN Architecture &amp; Service Endpoints
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
            <div style={{ padding: '16px', background: '#101D30', borderRadius: '8px', border: '1px solid #24364D' }}>
              <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#00D6D0', marginBottom: '6px' }}>
                Windows Service Integration
              </div>
              <p style={{ fontSize: '0.78rem', color: '#94A3B8', lineHeight: 1.5 }}>
                Service: <code>NitechSparkMonitoringAgent</code><br />
                Binary: <code>NitechSpark.MonitoringAgent.exe</code><br />
                Control: <code>net start NitechSparkMonitoringAgent</code>
              </p>
            </div>

            <div style={{ padding: '16px', background: '#101D30', borderRadius: '8px', border: '1px solid #24364D' }}>
              <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#10B981', marginBottom: '6px' }}>
                Local Discovery Hub (:8088)
              </div>
              <p style={{ fontSize: '0.78rem', color: '#94A3B8', lineHeight: 1.5 }}>
                Endpoint registration heartbeat listener for offline LAN nodes.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Sub-view: System Logs */}
      {activeTab === 'logs' && (
        <div style={{ background: '#14243A', border: '1px solid #24364D', borderRadius: '12px', padding: '24px' }}>
          <div style={{ fontSize: '1rem', fontWeight: 700, color: '#F1F5F9', marginBottom: '16px' }}>
            System Audit Log
          </div>
          <div
            style={{
              padding: '16px',
              background: '#0B1423',
              borderRadius: '8px',
              border: '1px solid #24364D',
              fontFamily: 'monospace',
              fontSize: '0.75rem',
              color: '#00D6D0',
              lineHeight: 1.8,
              maxHeight: '360px',
              overflowY: 'auto'
            }}
          >
            <div>[INFO] NiteOps Enterprise Control Suite v2.1.0 initialized.</div>
            <div>[INFO] Cryptographic License Engine RSA-4096 SHA-256 active.</div>
            <div>[INFO] Endpoint Agent probe service listening on LAN ports :9182, :9183, :9185.</div>
            <div>[INFO] Windows hosts-engine driver ready for domain enforcement.</div>
            <div>[INFO] UltraViewer SessionGuard process initialized.</div>
            <div>[SUCCESS] Win10 Client VM (DESKTOP-8MOUI7R) reporting online.</div>
            <div>[AUDIT] DLP policy applied live: Clipboard lockdown + USB Mass Storage restriction.</div>
          </div>
        </div>
      )}
    </div>
  );
}
