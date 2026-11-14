import React, { useState } from 'react';
import {
  KeyRound,
  Users,
  Building2,
  Boxes,
  Lock,
  Download,
  Copy,
  Check,
  Plus,
  RefreshCw,
  Eye,
  EyeOff,
  Terminal,
  FileJson,
  CheckCircle2
} from 'lucide-react';
import UserManagementPanel from '../UserManagementPanel';
import { downloadLicenseFile, downloadPreLicensedClientBundle } from '../../services/cryptoService';

export default function GovernanceModule({
  subView = 'license_studio', // license_studio | user_management | org_management | module_management
  clients = [],
  moduleCatalog = [],
  licenseForm,
  onLicenseFormChange,
  onSelectClientForLicense,
  onDurationPreset,
  onSignLicense,
  isGenerating,
  generatedLicense,
  isCopied,
  onCopyLicense,
  onDownloadLicense,
  showToast,
  onOpenOnboardModal,
  onOpenAddModuleModal,
  revealedPasswords = {},
  onToggleRevealPassword,
  copiedPromptId = '',
  onCopyIntegrationPrompt,
  openLicenseStudioForClient
}) {
  const [activeTab, setActiveTab] = useState(subView);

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
            <KeyRound size={20} color="#A78BFA" />
            <h1 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#F1F5F9', margin: 0 }}>
              Fleet Governance &amp; Cryptographic License Authority
            </h1>
          </div>
          <p style={{ fontSize: '0.82rem', color: '#94A3B8', margin: 0 }}>
            RSA-4096 SHA-256 PSS offline license generator, multi-tenant organizations, and role-based user management.
          </p>
        </div>

        {/* Governance Tabs */}
        <div style={{ display: 'flex', background: '#0B1423', borderRadius: '8px', padding: '3px', border: '1px solid #24364D' }}>
          {[
            { id: 'license_studio', label: 'License Studio' },
            { id: 'user_management', label: 'User Management' },
            { id: 'org_management', label: 'Organizations' },
            { id: 'module_management', label: 'Module Catalog' }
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
                background: activeTab === tab.id ? 'rgba(167, 139, 250, 0.2)' : 'transparent',
                color: activeTab === tab.id ? '#A78BFA' : '#64748B'
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* ===================================================================== */}
      {/* SUB-VIEW 1: RSA-4096 LICENSE STUDIO                                   */}
      {/* ===================================================================== */}
      {activeTab === 'license_studio' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.4fr) minmax(0, 1fr)', gap: '20px', alignItems: 'start' }}>
          {/* Left: License Builder Form */}
          <div style={{ background: '#14243A', border: '1px solid #24364D', borderRadius: '12px', padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
              <div style={{ fontSize: '1rem', fontWeight: 700, color: '#F1F5F9' }}>
                Date-to-Date Cryptographic License Studio
              </div>
              <span
                style={{
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  padding: '3px 8px',
                  borderRadius: '6px',
                  background: 'rgba(167, 139, 250, 0.15)',
                  color: '#A78BFA',
                  border: '1px solid rgba(167, 139, 250, 0.3)'
                }}
              >
                RSA-4096 PSS
              </span>
            </div>

            <form onSubmit={onSignLicense}>
              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '0.78rem', color: '#94A3B8', fontWeight: 600, marginBottom: '6px' }}>
                  Target Organization
                </label>
                <select
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    background: '#101D30',
                    border: '1px solid #24364D',
                    borderRadius: '8px',
                    color: '#F1F5F9',
                    fontSize: '0.82rem'
                  }}
                  value={licenseForm.clientId}
                  onChange={(e) => onSelectClientForLicense(e.target.value)}
                >
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.id})
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: '#94A3B8', fontWeight: 600, marginBottom: '6px' }}>
                    Organization Name
                  </label>
                  <input
                    type="text"
                    style={{
                      width: '100%',
                      padding: '8px 12px',
                      background: '#101D30',
                      border: '1px solid #24364D',
                      borderRadius: '8px',
                      color: '#F1F5F9',
                      fontSize: '0.82rem'
                    }}
                    value={licenseForm.clientName}
                    onChange={(e) => onLicenseFormChange((prev) => ({ ...prev, clientName: e.target.value }))}
                    required
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: '#94A3B8', fontWeight: 600, marginBottom: '6px' }}>
                    Client Code
                  </label>
                  <input
                    type="text"
                    style={{
                      width: '100%',
                      padding: '8px 12px',
                      background: '#101D30',
                      border: '1px solid #24364D',
                      borderRadius: '8px',
                      color: '#00D6D0',
                      fontFamily: 'monospace',
                      fontSize: '0.82rem',
                      opacity: 0.8
                    }}
                    value={licenseForm.clientId}
                    readOnly
                  />
                </div>
              </div>

              {/* Duration Presets */}
              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '0.78rem', color: '#94A3B8', fontWeight: 600, marginBottom: '6px' }}>
                  License Duration Presets
                </label>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {[
                    { id: '1M', label: '1 Month' },
                    { id: '3M', label: '3 Months' },
                    { id: '6M', label: '6 Months' },
                    { id: '1Y', label: '1 Year' },
                    { id: 'Custom', label: 'Custom Date-to-Date' }
                  ].map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => onDurationPreset(p.id)}
                      style={{
                        padding: '6px 12px',
                        borderRadius: '6px',
                        border: `1px solid ${licenseForm.durationPreset === p.id ? '#00D6D0' : '#24364D'}`,
                        background: licenseForm.durationPreset === p.id ? 'rgba(0, 214, 208, 0.15)' : '#101D30',
                        color: licenseForm.durationPreset === p.id ? '#00D6D0' : '#94A3B8',
                        fontSize: '0.76rem',
                        fontWeight: 600,
                        cursor: 'pointer'
                      }}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px', marginBottom: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: '#94A3B8', fontWeight: 600, marginBottom: '6px' }}>
                    Start Date
                  </label>
                  <input
                    type="date"
                    style={{
                      width: '100%',
                      padding: '8px 10px',
                      background: '#101D30',
                      border: '1px solid #24364D',
                      borderRadius: '8px',
                      color: '#F1F5F9',
                      fontSize: '0.78rem',
                      fontFamily: 'monospace'
                    }}
                    value={licenseForm.startDate}
                    onChange={(e) =>
                      onLicenseFormChange((prev) => ({ ...prev, durationPreset: 'Custom', startDate: e.target.value }))
                    }
                    required
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: '#94A3B8', fontWeight: 600, marginBottom: '6px' }}>
                    End Date
                  </label>
                  <input
                    type="date"
                    style={{
                      width: '100%',
                      padding: '8px 10px',
                      background: '#101D30',
                      border: '1px solid #24364D',
                      borderRadius: '8px',
                      color: '#F1F5F9',
                      fontSize: '0.78rem',
                      fontFamily: 'monospace'
                    }}
                    value={licenseForm.endDate}
                    onChange={(e) =>
                      onLicenseFormChange((prev) => ({ ...prev, durationPreset: 'Custom', endDate: e.target.value }))
                    }
                    required
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: '#94A3B8', fontWeight: 600, marginBottom: '6px' }}>
                    Max Endpoints
                  </label>
                  <input
                    type="number"
                    min="1"
                    style={{
                      width: '100%',
                      padding: '8px 10px',
                      background: '#101D30',
                      border: '1px solid #24364D',
                      borderRadius: '8px',
                      color: '#F1F5F9',
                      fontSize: '0.82rem'
                    }}
                    value={licenseForm.maxEndpoints}
                    onChange={(e) => onLicenseFormChange((prev) => ({ ...prev, maxEndpoints: e.target.value }))}
                    required
                  />
                </div>
              </div>

              {/* Module Entitlements */}
              <div style={{ marginBottom: '18px' }}>
                <label style={{ display: 'block', fontSize: '0.78rem', color: '#94A3B8', fontWeight: 600, marginBottom: '8px' }}>
                  Licensed Entitlement Modules
                </label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem', color: '#10B981', cursor: 'not-allowed' }}>
                    <input type="checkbox" checked disabled />
                    <span>NiteOps™ Core (Workstation & Remote Monitor — Always Included)</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem', color: '#00D6D0', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={licenseForm.enableDlpGuard}
                      onChange={(e) => onLicenseFormChange((prev) => ({ ...prev, enableDlpGuard: e.target.checked }))}
                    />
                    <span>NiteOps™ DLP Guard (Clipboard, Domain Blocker, USB, Screen Guard)</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem', color: '#A78BFA', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={licenseForm.enableNetPulse}
                      onChange={(e) => onLicenseFormChange((prev) => ({ ...prev, enableNetPulse: e.target.checked }))}
                    />
                    <span>NiteOps™ NetPulse (Gateway Latency, Ping & Socket Telemetry)</span>
                  </label>
                </div>
              </div>

              <button
                type="submit"
                disabled={isGenerating}
                style={{
                  width: '100%',
                  padding: '12px',
                  background: 'linear-gradient(135deg, #A78BFA 0%, #8B5CF6 100%)',
                  border: 'none',
                  borderRadius: '8px',
                  color: '#FFFFFF',
                  fontWeight: 700,
                  fontSize: '0.85rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  cursor: 'pointer'
                }}
              >
                {isGenerating ? (
                  <>
                    <RefreshCw size={16} className="spin-icon" /> Signing RSA-4096 Payload...
                  </>
                ) : (
                  <>
                    <Lock size={16} /> Generate &amp; Sign License
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Right: Signed License Output */}
          <div style={{ background: '#14243A', border: '1px solid #24364D', borderRadius: '12px', padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <div style={{ fontSize: '1rem', fontWeight: 700, color: '#F1F5F9' }}>
                Signed License Artifact (.lic)
              </div>
              {generatedLicense && (
                <span
                  style={{
                    fontSize: '0.7rem',
                    fontWeight: 700,
                    padding: '3px 8px',
                    borderRadius: '6px',
                    background: 'rgba(16, 185, 129, 0.15)',
                    color: '#10B981'
                  }}
                >
                  ✓ Valid Signature
                </span>
              )}
            </div>

            {!generatedLicense ? (
              <div style={{ textAlign: 'center', padding: '40px 16px', color: '#64748B', fontSize: '0.82rem' }}>
                <KeyRound size={32} color="#00D6D0" style={{ margin: '0 auto 12px auto' }} />
                <div style={{ fontWeight: 600, color: '#F1F5F9', marginBottom: '4px' }}>Ready to Sign</div>
                Configure the client parameters on the left and click Generate & Sign License.
              </div>
            ) : (
              <div>
                <pre
                  style={{
                    maxHeight: '260px',
                    overflowY: 'auto',
                    padding: '12px',
                    background: '#0B1423',
                    borderRadius: '8px',
                    border: '1px solid #24364D',
                    fontSize: '0.72rem',
                    color: '#00D6D0',
                    fontFamily: 'monospace',
                    marginBottom: '14px'
                  }}
                >
                  {JSON.stringify(generatedLicense, null, 2)}
                </pre>

                <div style={{ display: 'flex', gap: '10px', marginBottom: '10px' }}>
                  <button
                    type="button"
                    onClick={onCopyLicense}
                    style={{
                      flex: 1,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '6px',
                      padding: '8px',
                      background: '#101D30',
                      border: '1px solid #24364D',
                      borderRadius: '8px',
                      color: '#F1F5F9',
                      fontSize: '0.78rem',
                      fontWeight: 600,
                      cursor: 'pointer'
                    }}
                  >
                    {isCopied ? <Check size={14} color="#10B981" /> : <Copy size={14} />}
                    <span>{isCopied ? 'Copied!' : 'Copy JSON'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={onDownloadLicense}
                    style={{
                      flex: 1,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '6px',
                      padding: '8px',
                      background: '#101D30',
                      border: '1px solid #24364D',
                      borderRadius: '8px',
                      color: '#F1F5F9',
                      fontSize: '0.78rem',
                      fontWeight: 600,
                      cursor: 'pointer'
                    }}
                  >
                    <Download size={14} /> Download .lic
                  </button>
                </div>

                <button
                  type="button"
                  onClick={async () => {
                    try {
                      const targetClient = clients.find((c) => c.id === generatedLicense.license_data.client_id) || {
                        id: generatedLicense.license_data.client_id,
                        name: generatedLicense.license_data.client_name,
                        enabledModules: generatedLicense.license_data.modules,
                        startDate: generatedLicense.license_data.issued_at_utc.split('T')[0],
                        endDate: generatedLicense.license_data.expires_at_utc.split('T')[0],
                        maxWorkstations: generatedLicense.license_data.max_endpoints
                      };
                      await downloadPreLicensedClientBundle(targetClient, showToast);
                    } catch (err) {
                      showToast(`Bundle error: ${err.message}`, true);
                    }
                  }}
                  style={{
                    width: '100%',
                    padding: '10px',
                    background: 'linear-gradient(135deg, #00D6D0 0%, #00B4D8 100%)',
                    border: 'none',
                    borderRadius: '8px',
                    color: '#080F1C',
                    fontWeight: 700,
                    fontSize: '0.8rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    cursor: 'pointer'
                  }}
                >
                  <Download size={14} /> Download Pre-Licensed Installer (.zip)
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* SUB-VIEW 2: USER MANAGEMENT & RBAC                                    */}
      {/* ===================================================================== */}
      {activeTab === 'user_management' && <UserManagementPanel />}

      {/* ===================================================================== */}
      {/* SUB-VIEW 3: CLIENT ORGANIZATIONS                                      */}
      {/* ===================================================================== */}
      {activeTab === 'org_management' && (
        <div style={{ background: '#14243A', border: '1px solid #24364D', borderRadius: '12px', padding: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <div style={{ fontSize: '0.96rem', fontWeight: 700, color: '#F1F5F9' }}>
              Client Organizations &amp; Credential Vault
            </div>
            <button
              type="button"
              onClick={onOpenOnboardModal}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '7px 14px',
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

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem' }}>
              <thead>
                <tr style={{ background: '#101D30', textAlign: 'left', color: '#64748B', borderBottom: '1px solid #24364D' }}>
                  <th style={{ padding: '10px 14px', fontWeight: 600 }}>ORGANIZATION</th>
                  <th style={{ padding: '10px 14px', fontWeight: 600 }}>CLIENT CODE</th>
                  <th style={{ padding: '10px 14px', fontWeight: 600 }}>PORTAL PASSWORD</th>
                  <th style={{ padding: '10px 14px', fontWeight: 600 }}>TERM</th>
                  <th style={{ padding: '10px 14px', fontWeight: 600 }}>WORKSTATIONS</th>
                  <th style={{ padding: '10px 14px', fontWeight: 600 }}>STATUS</th>
                  <th style={{ padding: '10px 14px', fontWeight: 600, textAlign: 'right' }}>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {clients.map((c) => {
                  const isRevealed = !!revealedPasswords[c.id];

                  return (
                    <tr key={c.id} style={{ borderBottom: '1px solid rgba(36, 54, 77, 0.5)', color: '#F1F5F9' }}>
                      <td style={{ padding: '12px 14px', fontWeight: 700 }}>{c.name}</td>
                      <td style={{ padding: '12px 14px', color: '#00D6D0', fontFamily: 'monospace' }}>{c.id}</td>
                      <td style={{ padding: '12px 14px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span style={{ fontFamily: 'monospace', fontSize: '0.76rem' }}>
                            {isRevealed ? c.clientPassword : '••••••••••••'}
                          </span>
                          <button
                            type="button"
                            onClick={() => onToggleRevealPassword(c.id)}
                            style={{
                              background: '#101D30',
                              border: '1px solid #24364D',
                              borderRadius: '4px',
                              padding: '3px 6px',
                              color: '#94A3B8',
                              cursor: 'pointer'
                            }}
                          >
                            {isRevealed ? <EyeOff size={12} /> : <Eye size={12} />}
                          </button>
                        </div>
                      </td>
                      <td style={{ padding: '12px 14px', fontFamily: 'monospace', color: '#94A3B8' }}>
                        {c.startDate} → {c.endDate}
                      </td>
                      <td style={{ padding: '12px 14px', fontWeight: 600 }}>{c.maxWorkstations} Endpoints</td>
                      <td style={{ padding: '12px 14px' }}>
                        <span
                          style={{
                            padding: '3px 8px',
                            borderRadius: '12px',
                            background: 'rgba(16, 185, 129, 0.15)',
                            color: '#10B981',
                            fontSize: '0.7rem',
                            fontWeight: 700
                          }}
                        >
                          ● Active
                        </span>
                      </td>
                      <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: '6px' }}>
                          <button
                            type="button"
                            onClick={() => openLicenseStudioForClient(c)}
                            style={{
                              padding: '5px 10px',
                              background: '#101D30',
                              border: '1px solid #24364D',
                              borderRadius: '6px',
                              color: '#00D6D0',
                              fontSize: '0.74rem',
                              fontWeight: 600,
                              cursor: 'pointer'
                            }}
                          >
                            Issue License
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
      )}

      {/* ===================================================================== */}
      {/* SUB-VIEW 4: MODULE CATALOG                                            */}
      {/* ===================================================================== */}
      {activeTab === 'module_management' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <div style={{ fontSize: '0.96rem', fontWeight: 700, color: '#F1F5F9' }}>
              NiteOps™ Agent Telemetry Module Catalog
            </div>
            <button
              type="button"
              onClick={onOpenAddModuleModal}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '7px 14px',
                background: 'linear-gradient(135deg, #00D6D0 0%, #00B4D8 100%)',
                border: 'none',
                borderRadius: '8px',
                color: '#080F1C',
                fontSize: '0.78rem',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              <Plus size={14} /> Register Custom Module
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '16px' }}>
            {moduleCatalog.map((mod) => (
              <div
                key={mod.id}
                style={{
                  background: '#14243A',
                  border: '1px solid #24364D',
                  borderRadius: '12px',
                  padding: '20px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '14px'
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <span
                      style={{
                        padding: '3px 8px',
                        borderRadius: '6px',
                        fontSize: '0.7rem',
                        fontWeight: 700,
                        background: 'rgba(0, 214, 208, 0.15)',
                        color: '#00D6D0'
                      }}
                    >
                      {mod.statusBadge}
                    </span>
                    <span style={{ fontSize: '0.72rem', color: '#64748B', fontFamily: 'monospace' }}>
                      v{mod.version}
                    </span>
                  </div>

                  <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#F1F5F9', margin: '0 0 4px 0' }}>
                    {mod.name}
                  </h3>
                  <div style={{ fontSize: '0.74rem', color: '#64748B', marginBottom: '10px' }}>
                    Job: <span style={{ fontFamily: 'monospace', color: '#94A3B8' }}>{mod.job}</span> · Port{' '}
                    <span style={{ fontFamily: 'monospace', color: '#00D6D0' }}>:{mod.defaultPort}</span>
                  </div>

                  <p style={{ fontSize: '0.8rem', color: '#94A3B8', lineHeight: 1.5, margin: '0 0 12px 0' }}>
                    {mod.description}
                  </p>

                  <ul style={{ paddingLeft: '18px', margin: 0, fontSize: '0.75rem', color: '#F1F5F9', lineHeight: 1.6 }}>
                    {mod.features.map((feat, idx) => (
                      <li key={idx}>{feat}</li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => onCopyIntegrationPrompt(mod)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    padding: '8px',
                    background: '#101D30',
                    border: '1px solid #24364D',
                    borderRadius: '8px',
                    color: '#94A3B8',
                    fontSize: '0.76rem',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  {copiedPromptId === mod.id ? <Check size={13} color="#10B981" /> : <Terminal size={13} />}
                  <span>{copiedPromptId === mod.id ? 'Integration Spec Copied!' : 'Copy Integration Spec'}</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
