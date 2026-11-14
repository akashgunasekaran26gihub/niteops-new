import React, { useState } from 'react';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import { CheckCircle2, X, AlertTriangle, Plus } from 'lucide-react';

export default function EnterpriseLayout({
  activeRoute = 'command_center',
  onRouteChange,
  role = 'superadmin',
  clients = [],
  selectedOrgId = '',
  onSelectOrg,
  searchQuery = '',
  onSearchChange,
  incidents = [],
  onLogout,
  toastMessage = '',
  // Modals & triggers
  showPasswordModal,
  setShowPasswordModal,
  onPasswordChange,
  currentPwdInput,
  setCurrentPwdInput,
  newPwdInput,
  setNewPwdInput,
  pwdModalMsg,
  showPrivacyModal,
  setShowPrivacyModal,
  showOnboardModal,
  setShowOnboardModal,
  onOnboardSubmit,
  onboardForm,
  setOnboardForm,
  showAddModuleModal,
  setShowAddModuleModal,
  onAddModuleSubmit,
  agentForm,
  setAgentForm,
  children
}) {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  return (
    <div
      className="enterprise-shell"
      style={{
        display: 'flex',
        minHeight: '100vh',
        background: '#080F1C',
        color: '#F1F5F9',
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
      }}
    >
      {/* Toast Notification */}
      {toastMessage && (
        <div
          style={{
            position: 'fixed',
            bottom: '24px',
            right: '24px',
            zIndex: 200,
            background: '#192B42',
            border: '1px solid #00D6D0',
            color: '#F1F5F9',
            padding: '12px 18px',
            borderRadius: '10px',
            boxShadow: '0 10px 25px rgba(0, 214, 208, 0.25)',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            fontSize: '0.85rem',
            fontWeight: 600,
            animation: 'fadeIn 0.2s ease-out'
          }}
        >
          <CheckCircle2 size={16} color="#00D6D0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Persistent Left Sidebar */}
      <Sidebar
        activeRoute={activeRoute}
        onRouteChange={onRouteChange}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
        role={role}
        incidentCount={incidents.filter((i) => i.severity === 'WARNING' || i.severity === 'DANGER').length}
        onLogout={onLogout}
      />

      {/* Main Column */}
      <div
        className="enterprise-main"
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          minWidth: 0,
          background: '#080F1C'
        }}
      >
        {/* Topbar */}
        <Topbar
          clients={clients}
          selectedOrgId={selectedOrgId}
          onSelectOrg={onSelectOrg}
          searchQuery={searchQuery}
          onSearchChange={onSearchChange}
          role={role}
          incidents={incidents}
          onOpenPrivacyModal={() => setShowPrivacyModal(true)}
          onOpenPasswordModal={() => setShowPasswordModal(true)}
          onLogout={onLogout}
          onSelectIncident={() => onRouteChange('security_ops')}
        />

        {/* Workspace Content */}
        <main
          className="enterprise-workspace"
          style={{
            flex: 1,
            padding: '24px 28px',
            overflowY: 'auto'
          }}
        >
          {children}
        </main>

        {/* Enterprise Global Footer */}
        <footer
          style={{
            padding: '14px 28px',
            textAlign: 'center',
            fontSize: '0.74rem',
            color: '#64748B',
            borderTop: '1px solid #24364D',
            background: '#0B1423'
          }}
        >
          © 2026 NSK Groups · NitechSpark Division · NiteOps™ Enterprise Control Suite · All Rights Reserved
        </footer>
      </div>

      {/* ===================================================================== */}
      {/* MODALS                                                                */}
      {/* ===================================================================== */}

      {/* Change Password Modal */}
      {showPasswordModal && (
        <div className="modal-overlay" onClick={() => setShowPasswordModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Change Super Admin Password</h3>
              <button className="btn btn-secondary" style={{ padding: '6px' }} onClick={() => setShowPasswordModal(false)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={onPasswordChange}>
              <div className="form-group">
                <label className="form-label">Current Master Password</label>
                <input
                  type="password"
                  className="form-input"
                  value={currentPwdInput}
                  onChange={(e) => setCurrentPwdInput(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">New Master Password</label>
                <input
                  type="password"
                  className="form-input"
                  value={newPwdInput}
                  onChange={(e) => setNewPwdInput(e.target.value)}
                  required
                />
              </div>
              {pwdModalMsg?.text && (
                <div style={{ fontSize: '0.82rem', marginBottom: '14px', color: pwdModalMsg.isError ? '#f87171' : '#34d399' }}>
                  {pwdModalMsg.text}
                </div>
              )}
              <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }}>
                Update Password
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Zero-Leak Privacy Modal */}
      {showPrivacyModal && (
        <div className="modal-overlay" onClick={() => setShowPrivacyModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">NiteOps™ Zero-Leak Architecture</h3>
              <button className="btn btn-secondary" style={{ padding: '6px' }} onClick={() => setShowPrivacyModal(false)}>
                <X size={16} />
              </button>
            </div>
            <div className="info-box" style={{ marginBottom: '16px' }}>
              All endpoint telemetry, DLP enforcement, and license verification occur strictly inside the client's local LAN. No screenshots, keystrokes, or clipboard contents are ever transmitted outside the enterprise perimeter.
            </div>
            <ul className="feature-list">
              <li>Air-Gapped LAN Operation Supported</li>
              <li>Offline RSA-4096 Cryptographic License Verification</li>
              <li>Local Prometheus &amp; Grafana Stack Ownership</li>
              <li>Zero Cloud Telemetry Dependency</li>
            </ul>
          </div>
        </div>
      )}

      {/* Onboard New Client Modal */}
      {showOnboardModal && (
        <div className="modal-overlay" onClick={() => setShowOnboardModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Onboard New Organization Tenant</h3>
              <button className="btn btn-secondary" style={{ padding: '6px' }} onClick={() => setShowOnboardModal(false)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={onOnboardSubmit}>
              <div className="form-group">
                <label className="form-label">Organization Name</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. Acme Corp"
                  value={onboardForm.clientName}
                  onChange={(e) => {
                    const name = e.target.value;
                    const suggested = name
                      .toUpperCase()
                      .replace(/[^A-Z0-9]+/g, '-')
                      .replace(/^-|-$/g, '');
                    setOnboardForm((prev) => ({
                      ...prev,
                      clientName: name,
                      clientCode: suggested ? `${suggested}-001` : ''
                    }));
                  }}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div className="form-group">
                  <label className="form-label">Client Code</label>
                  <input
                    type="text"
                    className="form-input text-mono"
                    value={onboardForm.clientCode}
                    onChange={(e) => setOnboardForm((prev) => ({ ...prev, clientCode: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Client Portal Password</label>
                  <input
                    type="text"
                    className="form-input text-mono"
                    value={onboardForm.clientPassword}
                    onChange={(e) => setOnboardForm((prev) => ({ ...prev, clientPassword: e.target.value }))}
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div className="form-group">
                  <label className="form-label">LAN Server IP</label>
                  <input
                    type="text"
                    className="form-input text-mono"
                    value={onboardForm.serverIp}
                    onChange={(e) => setOnboardForm((prev) => ({ ...prev, serverIp: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Max Endpoints</label>
                  <input
                    type="number"
                    min="1"
                    className="form-input"
                    value={onboardForm.maxWorkstations}
                    onChange={(e) => setOnboardForm((prev) => ({ ...prev, maxWorkstations: e.target.value }))}
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div className="form-group">
                  <label className="form-label">Start Date</label>
                  <input
                    type="date"
                    className="form-input text-mono"
                    value={onboardForm.startDate}
                    onChange={(e) => setOnboardForm((prev) => ({ ...prev, startDate: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">End Date</label>
                  <input
                    type="date"
                    className="form-input text-mono"
                    value={onboardForm.endDate}
                    onChange={(e) => setOnboardForm((prev) => ({ ...prev, endDate: e.target.value }))}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Enabled Modules</label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.84rem', color: '#10B981' }}>
                    <input type="checkbox" checked disabled /> NiteOps™ Core
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.84rem', color: '#00D6D0' }}>
                    <input
                      type="checkbox"
                      checked={onboardForm.enableDlpGuard}
                      onChange={(e) => setOnboardForm((prev) => ({ ...prev, enableDlpGuard: e.target.checked }))}
                    />
                    NiteOps™ DLP Guard
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.84rem', color: '#A78BFA' }}>
                    <input
                      type="checkbox"
                      checked={onboardForm.enableNetPulse}
                      onChange={(e) => setOnboardForm((prev) => ({ ...prev, enableNetPulse: e.target.checked }))}
                    />
                    NiteOps™ NetPulse
                  </label>
                </div>
              </div>

              <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }}>
                <Plus size={16} /> Register Organization Tenant
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Add Module Modal */}
      {showAddModuleModal && (
        <div className="modal-overlay" onClick={() => setShowAddModuleModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Register Custom NiteOps™ Module</h3>
              <button className="btn btn-secondary" style={{ padding: '6px' }} onClick={() => setShowAddModuleModal(false)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={onAddModuleSubmit}>
              <div className="form-group">
                <label className="form-label">Module Name</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. NiteOps Linux Sentinel"
                  value={agentForm.name}
                  onChange={(e) => setAgentForm((prev) => ({ ...prev, name: e.target.value }))}
                  required
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div className="form-group">
                  <label className="form-label">Exporter Port</label>
                  <input
                    type="number"
                    className="form-input text-mono"
                    value={agentForm.defaultPort}
                    onChange={(e) => setAgentForm((prev) => ({ ...prev, defaultPort: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Prometheus Job Name</label>
                  <input
                    type="text"
                    className="form-input text-mono"
                    placeholder="sparklock_custom"
                    value={agentForm.job}
                    onChange={(e) => setAgentForm((prev) => ({ ...prev, job: e.target.value }))}
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-input"
                  rows={2}
                  value={agentForm.description}
                  onChange={(e) => setAgentForm((prev) => ({ ...prev, description: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Features (one per line)</label>
                <textarea
                  className="form-input"
                  rows={3}
                  placeholder="Feature 1&#10;Feature 2"
                  value={agentForm.features}
                  onChange={(e) => setAgentForm((prev) => ({ ...prev, features: e.target.value }))}
                />
              </div>
              <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }}>
                <Plus size={16} /> Add Module to Catalog
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
