import React from 'react';
import {
  Laptop,
  Users,
  Download,
  Plus,
  Server,
  RefreshCw,
  ExternalLink,
  Copy,
  Check,
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';
import { downloadPreLicensedClientBundle } from '../../services/cryptoService';

export default function FleetManagementModule({
  clients = [],
  endpoints = [],
  telemetryMap = {},
  onOpenOnboardModal,
  showToast,
  testStatus = {},
  onTestReachability,
  onCopyText
}) {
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
            <Laptop size={20} color="#00D6D0" />
            <h1 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#F1F5F9', margin: 0 }}>
              Fleet Management &amp; Client Deployments
            </h1>
          </div>
          <p style={{ fontSize: '0.82rem', color: '#94A3B8', margin: 0 }}>
            Workstation inventory, pre-licensed agent distribution packages, and LAN server discovery configuration.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <a
            href="/NiteOps-Agent-Installer.zip"
            download="NiteOps-Agent-Installer.zip"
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
              textDecoration: 'none'
            }}
          >
            <Download size={14} /> Generic Agent (.zip)
          </a>

          <button
            type="button"
            onClick={onOpenOnboardModal}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 16px',
              background: 'linear-gradient(135deg, #00D6D0 0%, #00B4D8 100%)',
              border: 'none',
              borderRadius: '8px',
              color: '#080F1C',
              fontSize: '0.78rem',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            <Plus size={14} /> Onboard Organization
          </button>
        </div>
      </div>

      {/* Client Fleet Packages */}
      <div
        style={{
          background: '#14243A',
          border: '1px solid #24364D',
          borderRadius: '12px',
          padding: '20px'
        }}
      >
        <div style={{ fontSize: '0.92rem', fontWeight: 700, color: '#F1F5F9', marginBottom: '16px' }}>
          Organization Fleets &amp; 1-Click Installer Packages
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem' }}>
            <thead>
              <tr style={{ background: '#101D30', textAlign: 'left', color: '#64748B', borderBottom: '1px solid #24364D' }}>
                <th style={{ padding: '10px 14px', fontWeight: 600 }}>ORGANIZATION</th>
                <th style={{ padding: '10px 14px', fontWeight: 600 }}>SERVER IP</th>
                <th style={{ padding: '10px 14px', fontWeight: 600 }}>PORTS (DISC/PROM/GRAF)</th>
                <th style={{ padding: '10px 14px', fontWeight: 600 }}>MAX WORKSTATIONS</th>
                <th style={{ padding: '10px 14px', fontWeight: 600 }}>NETWORK TYPE</th>
                <th style={{ padding: '10px 14px', fontWeight: 600, textAlign: 'right' }}>DEPLOYMENT ACTION</th>
              </tr>
            </thead>
            <tbody>
              {clients.map((client) => {
                const test = testStatus[client.id];

                return (
                  <tr
                    key={client.id}
                    style={{
                      borderBottom: '1px solid rgba(36, 54, 77, 0.5)',
                      color: '#F1F5F9'
                    }}
                  >
                    <td style={{ padding: '12px 14px' }}>
                      <div style={{ fontWeight: 700, color: '#F1F5F9' }}>{client.name}</div>
                      <div style={{ fontSize: '0.7rem', color: '#00D6D0', fontFamily: 'monospace' }}>
                        {client.id}
                      </div>
                    </td>
                    <td style={{ padding: '12px 14px', fontFamily: 'monospace' }}>
                      {client.serverIp}
                    </td>
                    <td style={{ padding: '12px 14px', fontFamily: 'monospace', color: '#94A3B8' }}>
                      :{client.discoveryPort} / :{client.prometheusPort} / :{client.grafanaPort}
                    </td>
                    <td style={{ padding: '12px 14px', fontWeight: 600 }}>
                      {client.maxWorkstations} Endpoints
                    </td>
                    <td style={{ padding: '12px 14px', color: '#94A3B8' }}>
                      {client.networkType}
                    </td>
                    <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: '8px' }}>
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await downloadPreLicensedClientBundle(client, showToast);
                            } catch (err) {
                              showToast(`Error: ${err.message}`, true);
                            }
                          }}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '5px',
                            padding: '6px 12px',
                            background: 'linear-gradient(135deg, #00D6D0 0%, #00B4D8 100%)',
                            border: 'none',
                            borderRadius: '6px',
                            color: '#080F1C',
                            fontSize: '0.74rem',
                            fontWeight: 700,
                            cursor: 'pointer'
                          }}
                          title={`Download pre-configured installer bundle for ${client.name}`}
                        >
                          <Download size={13} /> Installer (.zip)
                        </button>

                        <button
                          type="button"
                          onClick={() => onTestReachability(client)}
                          disabled={test?.loading}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '5px',
                            padding: '6px 10px',
                            background: '#101D30',
                            border: '1px solid #24364D',
                            borderRadius: '6px',
                            color: '#94A3B8',
                            fontSize: '0.74rem',
                            cursor: 'pointer'
                          }}
                        >
                          <RefreshCw size={12} className={test?.loading ? 'spin-icon' : ''} />
                          <span>{test?.loading ? 'Testing...' : 'Ping'}</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Cross-Platform Instructions Box */}
      <div
        style={{
          padding: '18px 20px',
          background: 'rgba(0, 214, 208, 0.04)',
          border: '1px solid rgba(0, 214, 208, 0.25)',
          borderRadius: '10px'
        }}
      >
        <div style={{ fontWeight: 700, color: '#00D6D0', fontSize: '0.88rem', marginBottom: '8px' }}>
          Cross-Platform Agent Deployment Specification
        </div>
        <div style={{ fontSize: '0.8rem', color: '#94A3B8', lineHeight: 1.6 }}>
          <strong>Windows 7 SP1+ / 10 / 11:</strong> Extract <code>NiteOps-Agent-Installer.zip</code> on target machine and execute <code>install-agent.bat</code> with Administrator rights (installs as <code>NitechSparkMonitoringAgent</code> service).<br />
          <strong>Linux &amp; macOS (.NET 8):</strong> Run <code>bash deploy/cross-platform/install-linux-mac.sh</code> or execute <code>dotnet run -c Release -f net8.0</code> inside <code>src/NitechSpark.MonitoringAgent</code>.
        </div>
      </div>
    </div>
  );
}
