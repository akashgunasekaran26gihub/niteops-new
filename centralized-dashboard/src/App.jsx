import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, 
  KeyRound, 
  Users, 
  Server, 
  Activity, 
  Download, 
  Copy, 
  Check, 
  Plus, 
  RefreshCw, 
  Clock, 
  AlertTriangle, 
  Laptop, 
  Lock,
  Unlock,
  EyeOff,
  Calendar,
  LogOut,
  Settings,
  Shield,
  Layers,
  Network,
  Cpu,
  Boxes,
  Code2,
  CheckCircle2,
  Sparkles,
  ExternalLink,
  Terminal,
  FileCheck,
  Radio,
  HardDrive,
  Info
} from 'lucide-react';
import BrandLogo from './components/BrandLogo';
import { signLicense, downloadLicenseFile } from './services/cryptoService';

// Default Master Password
const DEFAULT_MASTER_PASSWORD = "NitechSpark@2026#SecureAdmin";

export default function App() {
  const getStoredPassword = () => {
    return localStorage.getItem('ns_custom_admin_pwd') || DEFAULT_MASTER_PASSWORD;
  };

  // Authentication State
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    return sessionStorage.getItem('ns_admin_auth') === 'true';
  });
  const [passwordInput, setPasswordInput] = useState('');
  const [authError, setAuthError] = useState('');

  // Password Change Modal
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [currentPwdInput, setCurrentPwdInput] = useState('');
  const [newPwdInput, setNewPwdInput] = useState('');
  const [pwdModalMsg, setPwdModalMsg] = useState({ text: '', isError: false });

  // Privacy Policy Modal
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);

  // Navigation State (4 Restructured Central Management Tabs)
  const [activeTab, setActiveTab] = useState('overview'); // overview, clients_licenses, deployments, agent_catalog

  // Modals & Generation State
  const [showIssueModal, setShowIssueModal] = useState(false);
  const [showOnboardModal, setShowOnboardModal] = useState(false);
  const [showAddAgentModal, setShowAddAgentModal] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedLicense, setGeneratedLicense] = useState(null);
  const [isCopied, setIsCopied] = useState(false);
  const [copiedPromptId, setCopiedPromptId] = useState('');
  const [copiedSnippet, setCopiedSnippet] = useState('');

  // Agent Types Catalog (Extensible Multi-Agent Architecture)
  const [agentCatalog, setAgentCatalog] = useState([
    {
      id: "ideal_windows",
      name: "Ideal Windows Monitoring Agent",
      defaultPort: 9182,
      job: "partum_windows_laptop",
      category: "Endpoint & Workstation",
      icon: "laptop",
      version: "1.2.0-standalone",
      status: "Production Ready",
      description: "Monitors endpoint idle time via Win32 API, UltraViewer multi-signal session tracking, CPU/RAM/Disk hardware counters, and automated LAN registration.",
      features: [
        "Win32 Real-Time Idle Duration Sensor",
        "UltraViewer Multi-Signal Corroboration (Process vs Active Session)",
        "Hardware Performance (CPU, RAM, Free Disk)",
        "Automatic LAN Registration to Discovery Hub (:8088)",
        "Standalone Self-Contained Deployment (Zero .NET SDK requirement)"
      ]
    },
    {
      id: "network_monitor",
      name: "Network Monitoring Agent",
      defaultPort: 9183,
      job: "nitechspark_network_monitoring_agent",
      category: "Network Performance",
      icon: "network",
      version: "1.0.0-standalone",
      status: "Production Ready",
      description: "Monitors ICMP/TCP ping latency, packet loss percentage, bandwidth jitter, and network adapter throughput in real time across LAN gateways.",
      features: [
        "Continuous Multi-Target ICMP/TCP Ping Latency",
        "Automated Packet Loss & Jitter Tracking",
        "Active Network Interface Throughput (Rx/Tx)",
        "Zero-Config Prometheus Metrics Endpoint (:9183)",
        "Compatible with Partum Multi-Agent Discovery Hub"
      ]
    },
    {
      id: "linux_server_agent",
      name: "Linux Infrastructure Agent",
      defaultPort: 9184,
      job: "nitechspark_linux_server_agent",
      category: "Server & Cloud Hub",
      icon: "server",
      version: "1.0.0-future",
      status: "Architecture Ready",
      description: "Monitors Linux systemd services, CPU load averages, memory swap, disk I/O, and docker container health status across client server nodes.",
      features: [
        "Systemd Service Health Tracking",
        "Linux Load Average & Kernel Memory Metrics",
        "Disk I/O Latency & Space Consumption",
        "Direct Integration with Discovery Hub HTTP_SD"
      ]
    }
  ]);

  // Client Organizations Database (Multi-Client Commercial Registry)
  const [clients, setClients] = useState([
    {
      id: "PARTUM-SOFTWARES-001",
      name: "Partum Softwares",
      startDate: "2026-10-22",
      endDate: "2027-10-22",
      validDays: 365,
      maxWorkstations: 50,
      serverIp: "192.168.1.101",
      discoveryPort: 8088,
      prometheusPort: 9090,
      grafanaPort: 3000,
      status: "active",
      networkType: "Air-Gapped Private Office LAN (192.168.1.x)",
      installerUrl: "http://192.168.1.101:8088/Partum-Agent-Installer.zip",
      enabledAgents: ["ideal_windows", "network_monitor"]
    }
  ]);

  // On-demand LAN connectivity diagnostic test state
  const [testStatus, setTestStatus] = useState({});

  const testServerReachability = async (client) => {
    setTestStatus(prev => ({ ...prev, [client.id]: { loading: true, message: 'Probing LAN server...' } }));
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 2500);
      const res = await fetch(`http://${client.serverIp}:${client.discoveryPort}/api/status`, {
        mode: 'cors',
        signal: controller.signal
      });
      clearTimeout(timeoutId);

      if (res.ok) {
        const data = await res.json();
        const count = data.hosts ? data.hosts.length : (Array.isArray(data) ? data.length : 'Active');
        setTestStatus(prev => ({
          ...prev,
          [client.id]: {
            loading: false,
            success: true,
            message: `LAN Hub Online: Reporting ${count} target(s). Server IP is reachable from this machine.`
          }
        }));
      } else {
        setTestStatus(prev => ({
          ...prev,
          [client.id]: {
            loading: false,
            success: false,
            message: `Discovery Hub answered HTTP ${res.status}.`
          }
        }));
      }
    } catch (err) {
      setTestStatus(prev => ({
        ...prev,
        [client.id]: {
          loading: false,
          success: false,
          message: `Private Network Boundary: Cannot route to http://${client.serverIp}:${client.discoveryPort} from outside the client's physical office LAN. (Normal behavior for isolated internal networks).`
        }
      }));
    }
  };

  // License Modal Form State
  const [licenseForm, setLicenseForm] = useState({
    clientName: "Partum Softwares",
    clientId: "PARTUM-SOFTWARES-001",
    durationPreset: "365",
    startDate: "2026-10-22",
    endDate: "2027-10-22",
    maxWorkstations: 50,
    selectedAgents: ["ideal_windows", "network_monitor"]
  });

  // Onboard New Client Form
  const [onboardForm, setOnboardForm] = useState({
    clientName: "",
    clientId: "",
    durationPreset: "365",
    startDate: "2026-10-22",
    endDate: "2027-10-22",
    maxWorkstations: 50,
    serverIp: "",
    selectedAgents: ["ideal_windows", "network_monitor"]
  });

  // Add Agent Module Form
  const [agentForm, setAgentForm] = useState({
    name: "",
    id: "",
    category: "Endpoint & Workstation",
    defaultPort: 9184,
    job: "",
    description: "",
    features: ""
  });

  // Calculate End Date helper
  const calculateEndDate = (startDateStr, days) => {
    if (!startDateStr) return '';
    const date = new Date(startDateStr);
    date.setDate(date.getDate() + parseInt(days));
    return date.toISOString().split('T')[0];
  };

  const handleDurationPresetChange = (presetValue, isOnboard = false) => {
    if (isOnboard) {
      if (presetValue === 'custom') {
        setOnboardForm(prev => ({ ...prev, durationPreset: 'custom' }));
      } else {
        const newEnd = calculateEndDate(onboardForm.startDate, presetValue);
        setOnboardForm(prev => ({ ...prev, durationPreset: presetValue, endDate: newEnd }));
      }
    } else {
      if (presetValue === 'custom') {
        setLicenseForm(prev => ({ ...prev, durationPreset: 'custom' }));
      } else {
        const newEnd = calculateEndDate(licenseForm.startDate, presetValue);
        setLicenseForm(prev => ({ ...prev, durationPreset: presetValue, endDate: newEnd }));
      }
    }
  };

  // Login handler
  const handleLogin = (e) => {
    e.preventDefault();
    if (passwordInput === getStoredPassword()) {
      setIsAuthenticated(true);
      sessionStorage.setItem('ns_admin_auth', 'true');
      setAuthError('');
      setPasswordInput('');
    } else {
      setAuthError('Invalid Master Password. Access denied.');
    }
  };

  // Logout handler
  const handleLogout = () => {
    setIsAuthenticated(false);
    sessionStorage.removeItem('ns_admin_auth');
  };

  // Change Password
  const handlePasswordChange = (e) => {
    e.preventDefault();
    if (currentPwdInput !== getStoredPassword()) {
      setPwdModalMsg({ text: 'Current password does not match.', isError: true });
      return;
    }
    if (newPwdInput.length < 6) {
      setPwdModalMsg({ text: 'New password must be at least 6 characters.', isError: true });
      return;
    }

    localStorage.setItem('ns_custom_admin_pwd', newPwdInput);
    setPwdModalMsg({ text: 'Master Password changed successfully!', isError: false });
    setTimeout(() => {
      setShowPasswordModal(false);
      setCurrentPwdInput('');
      setNewPwdInput('');
      setPwdModalMsg({ text: '', isError: false });
    }, 1500);
  };

  // Sign & Generate License
  const handleSignLicense = async (e) => {
    e.preventDefault();
    setIsGenerating(true);

    try {
      const start = new Date(licenseForm.startDate);
      const end = new Date(licenseForm.endDate);
      const diffTime = Math.abs(end - start);
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) || 365;

      const payload = {
        client_name: licenseForm.clientName,
        client_id: licenseForm.clientId,
        vendor: "NitechSpark Technologies",
        issued_at_utc: `${licenseForm.startDate}T00:00:00Z`,
        expires_at_utc: `${licenseForm.endDate}T23:59:59Z`,
        valid_days: diffDays,
        max_workstations: Number(licenseForm.maxWorkstations),
        enabled_agents: licenseForm.selectedAgents,
        features: [
          "endpoint_idle_monitoring",
          "ultraviewer_session_tracking",
          "network_telemetry_monitoring",
          "prometheus_http_service_discovery",
          "dynamic_network_reconnection",
          "security_alerts"
        ]
      };

      const signed = await signLicense(payload);
      setGeneratedLicense(signed);
    } catch (err) {
      alert("Signing failed: " + err.message);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownload = () => {
    if (!generatedLicense) return;
    const filename = `${generatedLicense.license_data.client_id.toLowerCase()}.lic`;
    downloadLicenseFile(generatedLicense, filename);
  };

  const handleCopy = () => {
    if (!generatedLicense) return;
    navigator.clipboard.writeText(JSON.stringify(generatedLicense, null, 2));
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const copyTextToClipboard = (text, snippetId) => {
    navigator.clipboard.writeText(text);
    setCopiedSnippet(snippetId);
    setTimeout(() => setCopiedSnippet(''), 2000);
  };

  const handleOnboardSubmit = (e) => {
    e.preventDefault();
    if (!onboardForm.clientName || !onboardForm.clientId) return;

    const start = new Date(onboardForm.startDate);
    const end = new Date(onboardForm.endDate);
    const diffTime = Math.abs(end - start);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) || 365;

    const newClient = {
      id: onboardForm.clientId,
      name: onboardForm.clientName,
      startDate: onboardForm.startDate,
      endDate: onboardForm.endDate,
      validDays: diffDays,
      maxWorkstations: Number(onboardForm.maxWorkstations),
      serverIp: onboardForm.serverIp || "192.168.1.100",
      discoveryPort: 8088,
      prometheusPort: 9090,
      grafanaPort: 3000,
      status: "active",
      networkType: "Air-Gapped Private Office LAN",
      installerUrl: `http://${onboardForm.serverIp || "192.168.1.100"}:8088/Partum-Agent-Installer.zip`,
      enabledAgents: onboardForm.selectedAgents
    };

    setClients(prev => [...prev, newClient]);
    setShowOnboardModal(false);

    setLicenseForm({
      clientName: newClient.name,
      clientId: newClient.id,
      durationPreset: onboardForm.durationPreset,
      startDate: newClient.startDate,
      endDate: newClient.endDate,
      maxWorkstations: newClient.maxWorkstations,
      selectedAgents: newClient.enabledAgents
    });
    setGeneratedLicense(null);
    setShowIssueModal(true);
  };

  const handleAddAgentSubmit = (e) => {
    e.preventDefault();
    if (!agentForm.name || !agentForm.defaultPort) return;

    const newAgent = {
      id: agentForm.id || agentForm.name.toLowerCase().replace(/[^a-z0-9]/g, '_'),
      name: agentForm.name,
      defaultPort: Number(agentForm.defaultPort),
      job: agentForm.job || `nitechspark_${agentForm.id || 'custom_agent'}`,
      category: agentForm.category,
      icon: "laptop",
      version: "1.0.0-custom",
      status: "Registered Module",
      description: agentForm.description || "Custom enterprise monitoring agent module.",
      features: agentForm.features ? agentForm.features.split('\n').filter(Boolean) : ["Prometheus /metrics Exporter", "Auto-Discovery Heartbeat"]
    };

    setAgentCatalog(prev => [...prev, newAgent]);
    setShowAddAgentModal(false);
    setAgentForm({
      name: "",
      id: "",
      category: "Endpoint & Workstation",
      defaultPort: 9184,
      job: "",
      description: "",
      features: ""
    });
  };

  const copyIntegrationPrompt = (agent) => {
    const promptText = `Instructions to integrate "${agent.name}" into NitechSpark Architecture:
1. Expose Prometheus metrics on port ${agent.defaultPort} at path /metrics.
2. In appsettings.json configure:
   - "AutoRegistrationEnabled": true
   - "DiscoveryServerUrl": "http://192.168.1.101:8088/api/register"
   - "DiscoveryJobName": "${agent.job}"
   - "LicenseFilePath": "license.lic"
3. Adhere to Zero-Leak privacy guidelines: transmit only machine reachability metrics (Hostname, IP, Port, Job, and Heartbeat).
4. Drop in LicenseValidator.cs with the NitechSpark RSA-4096 public key.`;

    navigator.clipboard.writeText(promptText);
    setCopiedPromptId(agent.id);
    setTimeout(() => setCopiedPromptId(''), 2500);
  };

  // Login barrier
  if (!isAuthenticated) {
    return (
      <div className="login-container">
        <div className="login-card">
          <div style={{margin: '0 auto 16px auto', display: 'flex', justifyContent: 'center'}}>
            <BrandLogo size={64} />
          </div>
          <h2 style={{fontSize: '1.5rem', fontWeight: 800, marginBottom: '6px', letterSpacing: '-0.02em'}}>
            NitechSpark Portal
          </h2>
          <p style={{fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '24px'}}>
            Authorized Administrator Access Only
          </p>

          <form onSubmit={handleLogin}>
            <div className="form-group" style={{textAlign: 'left'}}>
              <label className="form-label">Master Admin Password</label>
              <input 
                type="password" 
                className="form-input" 
                placeholder="Enter master password..."
                value={passwordInput}
                onChange={e => setPasswordInput(e.target.value)}
                autoFocus
                required
              />
            </div>

            {authError && (
              <div style={{color: '#f87171', fontSize: '0.82rem', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '6px', justifyContent: 'center'}}>
                <AlertTriangle size={15} /> {authError}
              </div>
            )}

            <button type="submit" className="btn btn-primary" style={{width: '100%', justifyContent: 'center', padding: '12px'}}>
              <Unlock size={16} /> Unlock Dashboard
            </button>
          </form>

          <div style={{marginTop: '24px', fontSize: '0.75rem', color: 'var(--text-dim)'}}>
            🔒 Protected by NitechSpark Cryptographic License Architecture
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="app-container">
      {/* Top Header */}
      <header className="app-header">
        <div className="brand-container">
          <BrandLogo size={42} />
          <div>
            <h1 className="brand-title">NitechSpark Centralized Management</h1>
            <p className="brand-subtitle">Commercial Multi-Agent & Cryptographic License Control Portal</p>
          </div>
        </div>

        <div className="header-badges">
          <button 
            onClick={() => setShowPrivacyModal(true)}
            className="status-pill privacy-btn"
            style={{background: 'rgba(16, 185, 129, 0.12)', color: '#34d399', border: '1px solid rgba(16, 185, 129, 0.25)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px'}}
            title="View Security & Privacy Compliance Guarantee"
          >
            <ShieldCheck size={14} />
            <span>Zero-Leak Privacy</span>
          </button>

          <div className="status-pill secured">
            <Lock size={13} />
            <span>RSA-4096 Signed</span>
          </div>

          <button 
            onClick={() => setShowPasswordModal(true)}
            className="btn btn-secondary" 
            style={{padding: '6px 10px', fontSize: '0.8rem'}}
            title="Change Master Admin Password"
          >
            <Settings size={14} />
          </button>

          <button 
            onClick={handleLogout}
            className="btn btn-secondary" 
            style={{padding: '6px 12px', fontSize: '0.8rem'}}
            title="Log out"
          >
            <LogOut size={14} /> Exit
          </button>
        </div>
      </header>

      {/* Tabs Navigation (4 Restructured Enterprise Tabs) */}
      <nav className="tabs-nav">
        <button 
          className={`tab-btn ${activeTab === 'overview' ? 'active' : ''}`}
          onClick={() => setActiveTab('overview')}
        >
          <Activity size={17} /> Overview
        </button>
        <button 
          className={`tab-btn ${activeTab === 'clients_licenses' ? 'active' : ''}`}
          onClick={() => setActiveTab('clients_licenses')}
        >
          <Users size={17} /> Clients & Licenses ({clients.length})
        </button>
        <button 
          className={`tab-btn ${activeTab === 'deployments' ? 'active' : ''}`}
          onClick={() => setActiveTab('deployments')}
        >
          <Server size={17} /> Client Infrastructure & Deployments ({clients.length})
        </button>
        <button 
          className={`tab-btn ${activeTab === 'agent_catalog' ? 'active' : ''}`}
          onClick={() => setActiveTab('agent_catalog')}
        >
          <Boxes size={17} /> Agent Catalog & Future Modules ({agentCatalog.length})
        </button>
      </nav>

      {/* Main Content Area */}
      <main className="main-content">

        {/* TAB 1: OVERVIEW */}
        {activeTab === 'overview' && (
          <div>
            <div className="kpi-grid">
              <div className="glass-panel kpi-card">
                <div>
                  <div className="kpi-title">Active Commercial Clients</div>
                  <div className="kpi-value">{clients.length}</div>
                  <div className="kpi-subtext">Partum Softwares Active</div>
                </div>
                <div className="kpi-icon-wrapper"><Users size={24} /></div>
              </div>

              <div className="glass-panel kpi-card green">
                <div>
                  <div className="kpi-title">Supported Agent Modules</div>
                  <div className="kpi-value">{agentCatalog.length} Modules</div>
                  <div className="kpi-subtext">Windows (:9182) & Network (:9183)</div>
                </div>
                <div className="kpi-icon-wrapper" style={{color: '#34d399'}}><Layers size={24} /></div>
              </div>

              <div className="glass-panel kpi-card purple">
                <div>
                  <div className="kpi-title">Partum Agreement</div>
                  <div className="kpi-value">1 Year</div>
                  <div className="kpi-subtext">Expires: Oct 22, 2027</div>
                </div>
                <div className="kpi-icon-wrapper" style={{color: '#c084fc'}}><ShieldCheck size={24} /></div>
              </div>

              <div className="glass-panel kpi-card amber">
                <div>
                  <div className="kpi-title">Authorized Workstation Quota</div>
                  <div className="kpi-value">50 Cap</div>
                  <div className="kpi-subtext">Air-Gapped Private LAN Quota</div>
                </div>
                <div className="kpi-icon-wrapper" style={{color: '#fbbf24'}}><HardDrive size={24} /></div>
              </div>
            </div>

            {/* Zero-Leak Intranet Guarantee Banner */}
            <div className="glass-panel" style={{padding: '18px 24px', marginBottom: '24px', background: 'rgba(16, 185, 129, 0.05)', border: '1px solid rgba(16, 185, 129, 0.25)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '20px'}}>
              <div style={{display: 'flex', alignItems: 'center', gap: '14px'}}>
                <div style={{background: 'rgba(16, 185, 129, 0.15)', color: '#34d399', padding: '10px', borderRadius: '8px'}}>
                  <ShieldCheck size={26} />
                </div>
                <div>
                  <h4 style={{fontSize: '0.98rem', fontWeight: 700, color: '#34d399', marginBottom: '2px'}}>
                    Zero-Leak Private Intranet Architecture
                  </h4>
                  <p style={{fontSize: '0.84rem', color: 'var(--text-muted)', lineHeight: '1.4'}}>
                    Client telemetry (idle times, UltraViewer sessions, ping) runs <b>100% inside client local networks (192.168.1.x)</b> on private Prometheus & Grafana hubs. Central SaaS governs commercial licensing and future agent modules without exposing private employee data to the Internet.
                  </p>
                </div>
              </div>
              <button 
                className="btn btn-secondary" 
                style={{whiteSpace: 'nowrap', fontSize: '0.8rem', padding: '8px 14px'}}
                onClick={() => setActiveTab('deployments')}
              >
                Inspect Infrastructure →
              </button>
            </div>

            <div className="section-header">
              <div>
                <h2 className="section-title">Current Client Deployment</h2>
                <p className="section-subtitle">Real-time status of client commercial contracts and active license health</p>
              </div>
              <div style={{display: 'flex', gap: '10px'}}>
                <button className="btn btn-secondary" onClick={() => setActiveTab('deployments')}>
                  <Server size={16} /> Server Hub Directory
                </button>
                <button className="btn btn-primary" onClick={() => setShowOnboardModal(true)}>
                  <Plus size={16} /> Onboard New Client
                </button>
              </div>
            </div>

            {/* Partum Softwares Main Card */}
            {clients.map(c => (
              <div key={c.id} className="glass-panel" style={{padding: '24px', marginBottom: '20px'}}>
                <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px'}}>
                  <div style={{display: 'flex', alignItems: 'center', gap: '12px'}}>
                    <div style={{background: 'rgba(6, 182, 212, 0.15)', color: '#38bdf8', padding: '10px', borderRadius: '8px'}}>
                      <Server size={22} />
                    </div>
                    <div>
                      <h3 style={{fontSize: '1.25rem', fontWeight: 700}}>{c.name}</h3>
                      <p style={{fontSize: '0.85rem', color: 'var(--text-muted)'}}>
                        Internal Server: <code>{c.serverIp}</code> | Discovery Hub: Port <code>{c.discoveryPort}</code> | Grafana: Port <code>{c.grafanaPort}</code>
                      </p>
                    </div>
                  </div>
                  <div style={{display: 'flex', gap: '8px'}}>
                    <button 
                      className="btn btn-secondary"
                      style={{padding: '6px 12px', fontSize: '0.82rem'}}
                      onClick={() => {
                        setLicenseForm({
                          clientName: c.name,
                          clientId: c.id,
                          durationPreset: "365",
                          startDate: c.startDate,
                          endDate: c.endDate,
                          maxWorkstations: c.maxWorkstations,
                          selectedAgents: c.enabledAgents || ["ideal_windows", "network_monitor"]
                        });
                        setGeneratedLicense(null);
                        setShowIssueModal(true);
                      }}
                    >
                      <KeyRound size={14} /> Issue / Renew License
                    </button>
                    <span className="status-pill online">
                      <span className="dot-pulse"></span> Active Agreement
                    </span>
                  </div>
                </div>

                {/* Licensed Agent Modules Chips */}
                <div style={{display: 'flex', gap: '10px', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap'}}>
                  <span style={{fontSize: '0.8rem', color: 'var(--text-dim)', textTransform: 'uppercase', fontWeight: 600}}>Licensed Agents:</span>
                  <span className="status-pill" style={{background: 'rgba(56, 189, 248, 0.12)', color: '#38bdf8', border: '1px solid rgba(56, 189, 248, 0.25)'}}>
                    <Laptop size={13} /> Ideal Windows Agent (:9182)
                  </span>
                  <span className="status-pill" style={{background: 'rgba(168, 85, 247, 0.12)', color: '#c084fc', border: '1px solid rgba(168, 85, 247, 0.25)'}}>
                    <Network size={13} /> Network Monitoring Agent (:9183)
                  </span>
                  <span className="status-pill" style={{background: 'rgba(16, 185, 129, 0.12)', color: '#34d399', border: '1px solid rgba(16, 185, 129, 0.25)'}}>
                    <Radio size={13} /> On-Premise Discovery Hub (:8088)
                  </span>
                </div>

                <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', background: 'rgba(0,0,0,0.2)', padding: '16px', borderRadius: '8px'}}>
                  <div>
                    <span style={{fontSize: '0.75rem', color: 'var(--text-dim)', textTransform: 'uppercase'}}>Client ID</span>
                    <div style={{fontWeight: 600, fontSize: '0.95rem'}}><code>{c.id}</code></div>
                  </div>
                  <div>
                    <span style={{fontSize: '0.75rem', color: 'var(--text-dim)', textTransform: 'uppercase'}}>Contract Validity</span>
                    <div style={{fontWeight: 600, fontSize: '0.95rem', color: '#34d399'}}>
                      {c.startDate} → {c.endDate}
                    </div>
                  </div>
                  <div>
                    <span style={{fontSize: '0.75rem', color: 'var(--text-dim)', textTransform: 'uppercase'}}>Workstations Cap</span>
                    <div style={{fontWeight: 600, fontSize: '0.95rem'}}>{c.maxWorkstations} Endpoints Allowed</div>
                  </div>
                  <div>
                    <span style={{fontSize: '0.75rem', color: 'var(--text-dim)', textTransform: 'uppercase'}}>Cryptographic Integrity</span>
                    <div style={{fontWeight: 600, fontSize: '0.95rem', color: '#38bdf8'}}>RSA-4096 Digitally Signed</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB 2: CLIENTS & LICENSES (UNIFIED) */}
        {activeTab === 'clients_licenses' && (
          <div>
            <div className="section-header">
              <div>
                <h2 className="section-title">Client Portfolio & License Governance</h2>
                <p className="section-subtitle">Manage client agreements, seat quotas, and issue RSA-4096 signed tamper-proof licenses</p>
              </div>
              <button className="btn btn-primary" onClick={() => setShowOnboardModal(true)}>
                <Plus size={16} /> Onboard New Client
              </button>
            </div>

            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Client Organization</th>
                    <th>Client ID</th>
                    <th>Licensed Agent Modules</th>
                    <th>Contract Start</th>
                    <th>Contract Expiry</th>
                    <th>Workstation Limit</th>
                    <th>License Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {clients.map(client => (
                    <tr key={client.id}>
                      <td>
                        <div style={{fontWeight: 700}}>{client.name}</div>
                        <div style={{fontSize: '0.78rem', color: 'var(--text-dim)'}}>Server: {client.serverIp}</div>
                      </td>
                      <td><code>{client.id}</code></td>
                      <td>
                        <div style={{display: 'flex', flexDirection: 'column', gap: '4px'}}>
                          <span style={{fontSize: '0.75rem', color: '#38bdf8'}}>🖥️ Windows Agent (:9182)</span>
                          <span style={{fontSize: '0.75rem', color: '#c084fc'}}>🌐 Network Agent (:9183)</span>
                        </div>
                      </td>
                      <td>{client.startDate}</td>
                      <td>
                        <b style={{color: '#34d399'}}>{client.endDate}</b>
                      </td>
                      <td>{client.maxWorkstations} Workstations</td>
                      <td>
                        <span className="status-pill online">
                          ● Active (1 Yr)
                        </span>
                      </td>
                      <td>
                        <button 
                          className="btn btn-secondary" 
                          style={{padding: '6px 12px', fontSize: '0.8rem'}}
                          onClick={() => {
                            setLicenseForm({
                              clientName: client.name,
                              clientId: client.id,
                              durationPreset: "365",
                              startDate: client.startDate,
                              endDate: client.endDate,
                              maxWorkstations: client.maxWorkstations,
                              selectedAgents: client.enabledAgents || ["ideal_windows", "network_monitor"]
                            });
                            setGeneratedLicense(null);
                            setShowIssueModal(true);
                          }}
                        >
                          <KeyRound size={13} /> Issue / Renew License
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: CLIENT INFRASTRUCTURE & DEPLOYMENTS (RESTRUCTURED) */}
        {activeTab === 'deployments' && (
          <div>
            <div className="section-header">
              <div>
                <h2 className="section-title">Client Infrastructure & Server Hubs</h2>
                <p className="section-subtitle">
                  Centrally oversee on-premise monitoring hubs, private network services, and workstation rollout artifacts
                </p>
              </div>
            </div>

            {/* Private LAN Architecture Callout */}
            <div className="glass-panel" style={{padding: '20px 24px', marginBottom: '28px', borderLeft: '4px solid var(--accent-cyan)'}}>
              <div style={{display: 'flex', alignItems: 'flex-start', gap: '14px'}}>
                <Info size={22} color="var(--accent-cyan)" style={{flexShrink: 0, marginTop: '2px'}} />
                <div>
                  <h4 style={{fontSize: '1rem', fontWeight: 700, marginBottom: '4px'}}>
                    Why Live Telemetry is Kept Inside Client Private Networks (Zero-Leak Security)
                  </h4>
                  <p style={{fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: '1.6'}}>
                    Workstation agents run inside the client's corporate LAN (<code>192.168.1.x</code>). To uphold enterprise privacy and prevent data leakage:
                    <br />
                    1. <b>Zero Public Exposure:</b> No live employee metrics or UltraViewer states are sent outside the company firewall.
                    <br />
                    2. <b>On-Premise Discovery Hub:</b> The local Prometheus server (<code>192.168.1.101:9090</code>) scrapes directly from workstation agents on the local LAN.
                    <br />
                    3. <b>Central Management Role:</b> This Central Portal manages <b>commercial licensing, client contracts, software packages, and multi-agent capabilities</b> while allowing internal IT to view dashboards securely on their internal Grafana instance.
                  </p>
                </div>
              </div>
            </div>

            {/* Client Infrastructure Cards */}
            {clients.map(client => (
              <div key={client.id} className="glass-panel" style={{padding: '24px', marginBottom: '28px'}}>
                <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '20px', flexWrap: 'wrap', gap: '12px'}}>
                  <div>
                    <div style={{display: 'flex', alignItems: 'center', gap: '10px'}}>
                      <Server size={24} color="var(--accent-cyan)" />
                      <h3 style={{fontSize: '1.3rem', fontWeight: 700}}>{client.name} — Infrastructure Profile</h3>
                    </div>
                    <p style={{fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '4px'}}>
                      Network Environment: <b>{client.networkType}</b> | Primary Host: <code>{client.serverIp}</code>
                    </p>
                  </div>
                  <div style={{display: 'flex', gap: '10px'}}>
                    <button 
                      className="btn btn-secondary"
                      style={{padding: '8px 14px', fontSize: '0.82rem'}}
                      onClick={() => testServerReachability(client)}
                      disabled={testStatus[client.id]?.loading}
                    >
                      <RefreshCw size={14} className={testStatus[client.id]?.loading ? 'dot-pulse' : ''} />
                      {testStatus[client.id]?.loading ? "Testing LAN..." : "Test Local Connectivity"}
                    </button>
                    <span className="status-pill online">
                      ● Linux Server Provisioned
                    </span>
                  </div>
                </div>

                {/* Connectivity test feedback banner */}
                {testStatus[client.id] && (
                  <div style={{
                    padding: '12px 16px',
                    borderRadius: '8px',
                    marginBottom: '20px',
                    fontSize: '0.85rem',
                    background: testStatus[client.id].success ? 'rgba(16, 185, 129, 0.12)' : 'rgba(239, 68, 68, 0.1)',
                    border: `1px solid ${testStatus[client.id].success ? 'rgba(16, 185, 129, 0.3)' : 'rgba(239, 68, 68, 0.25)'}`,
                    color: testStatus[client.id].success ? '#34d399' : '#fca5a5'
                  }}>
                    {testStatus[client.id].message}
                  </div>
                )}

                {/* Service Endpoints Grid */}
                <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px', marginBottom: '24px'}}>
                  {/* Discovery Hub Card */}
                  <div style={{background: 'rgba(0,0,0,0.25)', padding: '18px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.06)'}}>
                    <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px'}}>
                      <div style={{fontWeight: 700, fontSize: '0.95rem', color: '#38bdf8', display: 'flex', alignItems: 'center', gap: '8px'}}>
                        <Radio size={16} /> Discovery Hub & Registry
                      </div>
                      <span className="status-pill online" style={{fontSize: '0.72rem', padding: '3px 8px'}}>Port {client.discoveryPort}</span>
                    </div>
                    <p style={{fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '12px', lineHeight: '1.4'}}>
                      Prometheus HTTP_SD targets engine, RSA-4096 license guard, and target management service.
                    </p>
                    <div style={{fontSize: '0.78rem', color: 'var(--text-dim)', marginBottom: '12px'}}>
                      URL: <code>http://{client.serverIp}:{client.discoveryPort}/</code>
                    </div>
                    <a 
                      href={`http://${client.serverIp}:${client.discoveryPort}/`} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="btn btn-secondary"
                      style={{width: '100%', justifyContent: 'center', fontSize: '0.8rem', textDecoration: 'none'}}
                    >
                      <ExternalLink size={14} /> Open Internal Hub
                    </a>
                  </div>

                  {/* Grafana Dashboard Card */}
                  <div style={{background: 'rgba(0,0,0,0.25)', padding: '18px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.06)'}}>
                    <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px'}}>
                      <div style={{fontWeight: 700, fontSize: '0.95rem', color: '#c084fc', display: 'flex', alignItems: 'center', gap: '8px'}}>
                        <Activity size={16} /> Grafana Telemetry Portal
                      </div>
                      <span className="status-pill" style={{fontSize: '0.72rem', padding: '3px 8px', background: 'rgba(168, 85, 247, 0.15)', color: '#c084fc'}}>Port {client.grafanaPort}</span>
                    </div>
                    <p style={{fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '12px', lineHeight: '1.4'}}>
                      Real-time dashboard for employee mouse/keyboard idle time, UltraViewer sessions, and CPU/RAM charts.
                    </p>
                    <div style={{fontSize: '0.78rem', color: 'var(--text-dim)', marginBottom: '12px'}}>
                      URL: <code>http://{client.serverIp}:{client.grafanaPort}/</code>
                    </div>
                    <a 
                      href={`http://${client.serverIp}:${client.grafanaPort}/`} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="btn btn-secondary"
                      style={{width: '100%', justifyContent: 'center', fontSize: '0.8rem', textDecoration: 'none'}}
                    >
                      <ExternalLink size={14} /> Open Grafana
                    </a>
                  </div>

                  {/* Prometheus Engine Card */}
                  <div style={{background: 'rgba(0,0,0,0.25)', padding: '18px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.06)'}}>
                    <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px'}}>
                      <div style={{fontWeight: 700, fontSize: '0.95rem', color: '#fb923c', display: 'flex', alignItems: 'center', gap: '8px'}}>
                        <Layers size={16} /> Prometheus Scraper
                      </div>
                      <span className="status-pill" style={{fontSize: '0.72rem', padding: '3px 8px', background: 'rgba(251, 146, 60, 0.15)', color: '#fb923c'}}>Port {client.prometheusPort}</span>
                    </div>
                    <p style={{fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '12px', lineHeight: '1.4'}}>
                      Scrapes workstations every 10 seconds via HTTP Service Discovery without requiring manual server edits.
                    </p>
                    <div style={{fontSize: '0.78rem', color: 'var(--text-dim)', marginBottom: '12px'}}>
                      URL: <code>http://{client.serverIp}:{client.prometheusPort}/classic/targets</code>
                    </div>
                    <a 
                      href={`http://${client.serverIp}:${client.prometheusPort}/classic/targets`} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="btn btn-secondary"
                      style={{width: '100%', justifyContent: 'center', fontSize: '0.8rem', textDecoration: 'none'}}
                    >
                      <ExternalLink size={14} /> Open Prometheus Targets
                    </a>
                  </div>
                </div>

                {/* Standalone Workstation Rollout Package */}
                <div style={{background: 'rgba(0,0,0,0.3)', padding: '20px', borderRadius: '12px', border: '1px solid rgba(56, 189, 248, 0.2)'}}>
                  <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '10px'}}>
                    <div style={{display: 'flex', alignItems: 'center', gap: '10px'}}>
                      <div style={{background: 'rgba(56, 189, 248, 0.15)', color: '#38bdf8', padding: '8px', borderRadius: '8px'}}>
                        <Download size={20} />
                      </div>
                      <div>
                        <h4 style={{fontSize: '1.05rem', fontWeight: 700}}>Zero-Dependency Workstation Rollout Package</h4>
                        <p style={{fontSize: '0.8rem', color: 'var(--text-muted)'}}>
                          Single-click installation bundle for 33+ client machines (No .NET installation required)
                        </p>
                      </div>
                    </div>
                    <a 
                      href={client.installerUrl}
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="btn btn-primary"
                      style={{padding: '8px 16px', fontSize: '0.85rem', textDecoration: 'none'}}
                    >
                      <Download size={15} /> Download Standalone Package (30.2 MB)
                    </a>
                  </div>

                  {/* Package contents & Rollout Guide */}
                  <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '14px', fontSize: '0.82rem', color: 'var(--text-muted)'}}>
                    <div style={{background: 'rgba(255,255,255,0.03)', padding: '12px', borderRadius: '8px'}}>
                      <b style={{color: '#f8fafc', display: 'block', marginBottom: '4px'}}>📦 Package Inclusions:</b>
                      <ul style={{paddingLeft: '16px', lineHeight: '1.6'}}>
                        <li><code>NitechSparkWindowsAgent.exe</code> (Self-contained x64 runtime)</li>
                        <li><code>license.lic</code> (Partum Softwares RSA-4096 Signed)</li>
                        <li><code>appsettings.json</code> (Pre-configured to <code>{client.serverIp}:8088</code>)</li>
                        <li><code>INSTALL-SERVICE.bat</code> & <code>UNINSTALL-SERVICE.bat</code></li>
                      </ul>
                    </div>

                    <div style={{background: 'rgba(255,255,255,0.03)', padding: '12px', borderRadius: '8px'}}>
                      <b style={{color: '#f8fafc', display: 'block', marginBottom: '4px'}}>⚡ 30-Second Installation Steps:</b>
                      <ol style={{paddingLeft: '16px', lineHeight: '1.6'}}>
                        <li>Download <code>Partum-Agent-Installer.zip</code> on the client workstation.</li>
                        <li>Extract to <code>C:\NitechSparkAgent\</code>.</li>
                        <li>Right-click <code>INSTALL-SERVICE.bat</code> ➔ <b>Run as administrator</b>.</li>
                        <li>Agent automatically starts on boot and reports to the local server.</li>
                      </ol>
                    </div>

                    <div style={{background: 'rgba(255,255,255,0.03)', padding: '12px', borderRadius: '8px'}}>
                      <b style={{color: '#f8fafc', display: 'block', marginBottom: '4px'}}>🔍 UltraViewer Detection Reference:</b>
                      <ul style={{paddingLeft: '16px', lineHeight: '1.6'}}>
                        <li><code>process_running == 0</code>: Employee closed UltraViewer.</li>
                        <li><code>process_running == 1, session_active == 0</code>: Open & Waiting (Idle).</li>
                        <li><code>session_active == 1</code>: <b>Active Remote Technician Connection</b>.</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB 4: AGENT CATALOG & SDK (FUTURE EXPANSION) */}
        {activeTab === 'agent_catalog' && (
          <div>
            <div className="section-header">
              <div>
                <h2 className="section-title">Agent Catalog & Integration Hub</h2>
                <p className="section-subtitle">Manage agent types, inspect supported capabilities, and integrate future agent modules</p>
              </div>
              <button className="btn btn-primary" onClick={() => setShowAddAgentModal(true)}>
                <Plus size={16} /> Register New Agent Module
              </button>
            </div>

            {/* Agent Cards Grid */}
            <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '20px', marginBottom: '32px'}}>
              {agentCatalog.map(agent => (
                <div key={agent.id} className="glass-panel" style={{padding: '24px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between'}}>
                  <div>
                    <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '14px'}}>
                      <div style={{display: 'flex', alignItems: 'center', gap: '10px'}}>
                        <div style={{background: 'rgba(6, 182, 212, 0.15)', color: '#38bdf8', padding: '10px', borderRadius: '8px'}}>
                          {agent.id === 'network_monitor' ? <Network size={22} /> : (agent.id === 'linux_server_agent' ? <Server size={22} /> : <Laptop size={22} />)}
                        </div>
                        <div>
                          <h3 style={{fontSize: '1.1rem', fontWeight: 700}}>{agent.name}</h3>
                          <span style={{fontSize: '0.75rem', color: 'var(--text-dim)', textTransform: 'uppercase'}}>{agent.category}</span>
                        </div>
                      </div>
                      <span className="status-pill online">Port {agent.defaultPort}</span>
                    </div>

                    <p style={{fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '16px', lineHeight: '1.5'}}>
                      {agent.description}
                    </p>

                    <div style={{marginBottom: '16px'}}>
                      <span style={{fontSize: '0.75rem', color: 'var(--text-dim)', textTransform: 'uppercase', fontWeight: 600, display: 'block', marginBottom: '6px'}}>Key Capabilities:</span>
                      <ul style={{fontSize: '0.8rem', color: 'var(--text-muted)', paddingLeft: '18px', lineHeight: '1.7'}}>
                        {agent.features.map((f, i) => (
                          <li key={i}>{f}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div style={{borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                    <div style={{fontSize: '0.78rem', color: 'var(--text-dim)'}}>
                      Job: <code>{agent.job}</code>
                    </div>
                    {agent.id === 'ideal_windows' || agent.id === 'network_monitor' ? (
                      <span className="status-pill online" style={{fontSize: '0.78rem', padding: '4px 10px'}}>
                        <CheckCircle2 size={13} /> Active Module
                      </span>
                    ) : (
                      <button 
                        className="btn btn-primary" 
                        style={{padding: '6px 12px', fontSize: '0.8rem'}}
                        onClick={() => copyIntegrationPrompt(agent)}
                      >
                        {copiedPromptId === agent.id ? <Check size={14} color="#34d399" /> : <Copy size={14} />}
                        {copiedPromptId === agent.id ? "Prompt Copied!" : "Copy Integration Prompt"}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Quick Integration Instructions */}
            <div className="glass-panel" style={{padding: '24px'}}>
              <h3 style={{fontSize: '1.15rem', fontWeight: 700, marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px'}}>
                <Code2 size={20} color="var(--accent-cyan)" /> How to Integrate Any Future Agent in 3 Simple Steps
              </h3>
              <p style={{fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '16px'}}>
                Our central architecture is completely modular. To connect any future agent (e.g. Linux Agent, Database Agent, Security Agent) to our Discovery Hub:
              </p>
              
              <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px'}}>
                <div style={{background: 'rgba(0,0,0,0.2)', padding: '16px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.05)'}}>
                  <div style={{fontSize: '0.8rem', fontWeight: 700, color: '#38bdf8', marginBottom: '4px'}}>Step 1: Pick Scrape Port</div>
                  <p style={{fontSize: '0.8rem', color: 'var(--text-muted)'}}>Choose an available port (e.g. 9184, 9185) for your agent's Prometheus /metrics endpoint.</p>
                </div>
                <div style={{background: 'rgba(0,0,0,0.2)', padding: '16px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.05)'}}>
                  <div style={{fontSize: '0.8rem', fontWeight: 700, color: '#34d399', marginBottom: '4px'}}>Step 2: Add AutoRegistrationService</div>
                  <p style={{fontSize: '0.8rem', color: 'var(--text-muted)'}}>Include the standard registration heartbeat to <code>http://192.168.1.101:8088/api/register</code>.</p>
                </div>
                <div style={{background: 'rgba(0,0,0,0.2)', padding: '16px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.05)'}}>
                  <div style={{fontSize: '0.8rem', fontWeight: 700, color: '#c084fc', marginBottom: '4px'}}>Step 3: Add LicenseValidator</div>
                  <p style={{fontSize: '0.8rem', color: 'var(--text-muted)'}}>Drop in <code>LicenseValidator.cs</code> with the vendor public key to verify client licenses.</p>
                </div>
              </div>
            </div>
          </div>
        )}

      </main>

      {/* MODAL: ISSUE / RENEW LICENSE */}
      {showIssueModal && (
        <div className="modal-overlay">
          <div className="modal-card" style={{maxWidth: '620px'}}>
            <div className="modal-header">
              <h3 style={{fontSize: '1.2rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px'}}>
                <KeyRound size={20} color="var(--accent-cyan)" /> Issue Cryptographic License
              </h3>
              <button 
                onClick={() => setShowIssueModal(false)}
                style={{background: 'none', border: 'none', color: 'var(--text-dim)', cursor: 'pointer', fontSize: '1.2rem'}}
              >
                ✕
              </button>
            </div>

            <div className="modal-body">
              {!generatedLicense ? (
                <form onSubmit={handleSignLicense}>
                  <div className="form-group">
                    <label className="form-label">Client Name</label>
                    <input 
                      type="text" 
                      className="form-input" 
                      value={licenseForm.clientName}
                      onChange={e => setLicenseForm({...licenseForm, clientName: e.target.value})}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Client ID (Unique)</label>
                    <input 
                      type="text" 
                      className="form-input" 
                      value={licenseForm.clientId}
                      onChange={e => setLicenseForm({...licenseForm, clientId: e.target.value})}
                      required
                    />
                  </div>

                  {/* Included Agents Selection */}
                  <div className="form-group">
                    <label className="form-label">Select Licensed Agent Modules</label>
                    <div style={{display: 'flex', gap: '12px', flexWrap: 'wrap'}}>
                      {agentCatalog.map(agent => (
                        <label key={agent.id} style={{display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem', cursor: 'pointer', background: 'rgba(255,255,255,0.04)', padding: '6px 12px', borderRadius: '6px'}}>
                          <input 
                            type="checkbox" 
                            checked={licenseForm.selectedAgents.includes(agent.id)}
                            onChange={e => {
                              if (e.target.checked) {
                                setLicenseForm({ ...licenseForm, selectedAgents: [...licenseForm.selectedAgents, agent.id] });
                              } else {
                                setLicenseForm({ ...licenseForm, selectedAgents: licenseForm.selectedAgents.filter(id => id !== agent.id) });
                              }
                            }}
                          />
                          <span>{agent.name} (:{agent.defaultPort})</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* Duration Selection */}
                  <div className="form-group">
                    <label className="form-label">License Duration Period</label>
                    <div style={{display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '8px', marginBottom: '12px'}}>
                      {[
                        { label: '1 Month', value: '30' },
                        { label: '3 Months', value: '90' },
                        { label: '6 Months', value: '180' },
                        { label: '1 Year', value: '365' },
                        { label: 'Custom', value: 'custom' }
                      ].map(p => (
                        <button
                          key={p.value}
                          type="button"
                          className={`btn ${licenseForm.durationPreset === p.value ? 'btn-primary' : 'btn-secondary'}`}
                          style={{padding: '8px 4px', fontSize: '0.8rem', justifyContent: 'center'}}
                          onClick={() => handleDurationPresetChange(p.value, false)}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>

                    <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px'}}>
                      <div>
                        <label style={{fontSize: '0.78rem', color: 'var(--text-dim)'}}>Start Date</label>
                        <input 
                          type="date" 
                          className="form-input" 
                          value={licenseForm.startDate}
                          onChange={e => setLicenseForm({...licenseForm, startDate: e.target.value})}
                          required
                        />
                      </div>
                      <div>
                        <label style={{fontSize: '0.78rem', color: 'var(--text-dim)'}}>End Date (Accurate Expiry)</label>
                        <input 
                          type="date" 
                          className="form-input" 
                          value={licenseForm.endDate}
                          onChange={e => setLicenseForm({...licenseForm, endDate: e.target.value})}
                          required
                        />
                      </div>
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Workstation Seat Limit</label>
                    <input 
                      type="number" 
                      className="form-input" 
                      value={licenseForm.maxWorkstations}
                      onChange={e => setLicenseForm({...licenseForm, maxWorkstations: e.target.value})}
                      required
                    />
                  </div>

                  <button 
                    type="submit" 
                    className="btn btn-primary" 
                    style={{width: '100%', justifyContent: 'center', marginTop: '10px'}}
                    disabled={isGenerating}
                  >
                    {isGenerating ? <RefreshCw className="dot-pulse" size={16} /> : <ShieldCheck size={16} />}
                    {isGenerating ? "Signing RSA-4096..." : "Sign & Generate .lic File"}
                  </button>
                </form>
              ) : (
                <div>
                  <div className="notice-box security">
                    <ShieldCheck size={20} style={{flexShrink: 0}} />
                    <div>
                      <b>License Successfully Signed & Sealed</b>
                      <div style={{fontSize: '0.82rem', marginTop: '2px'}}>
                        Valid for <b>{generatedLicense.license_data.client_name}</b> from <b>{generatedLicense.license_data.issued_at_utc.split('T')[0]}</b> to <b>{generatedLicense.license_data.expires_at_utc.split('T')[0]}</b> ({generatedLicense.license_data.valid_days} days).
                      </div>
                    </div>
                  </div>

                  <pre className="code-preview">
                    {JSON.stringify(generatedLicense, null, 2)}
                  </pre>

                  <div style={{display: 'flex', gap: '10px', marginTop: '18px'}}>
                    <button className="btn btn-secondary" onClick={handleCopy} style={{flex: 1, justifyContent: 'center'}}>
                      {isCopied ? <Check size={15} color="#34d399" /> : <Copy size={15} />}
                      {isCopied ? "Copied" : "Copy JSON"}
                    </button>
                    <button className="btn btn-success" onClick={handleDownload} style={{flex: 1, justifyContent: 'center'}}>
                      <Download size={15} /> Download .lic File
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button 
                type="button" 
                className="btn btn-secondary" 
                onClick={() => {
                  setShowIssueModal(false);
                  setGeneratedLicense(null);
                }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: ONBOARD NEW CLIENT */}
      {showOnboardModal && (
        <div className="modal-overlay">
          <div className="modal-card">
            <div className="modal-header">
              <h3 style={{fontSize: '1.2rem', fontWeight: 700}}>Onboard New Client Organization</h3>
              <button 
                onClick={() => setShowOnboardModal(false)}
                style={{background: 'none', border: 'none', color: 'var(--text-dim)', cursor: 'pointer', fontSize: '1.2rem'}}
              >
                ✕
              </button>
            </div>
            
            <form onSubmit={handleOnboardSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Client Organization Name</label>
                  <input 
                    type="text" 
                    className="form-input" 
                    placeholder="e.g. Acme Softwares"
                    value={onboardForm.clientName}
                    onChange={e => setOnboardForm({...onboardForm, clientName: e.target.value})}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Client Identifier (Unique ID)</label>
                  <input 
                    type="text" 
                    className="form-input" 
                    placeholder="e.g. ACME-002"
                    value={onboardForm.clientId}
                    onChange={e => setOnboardForm({...onboardForm, clientId: e.target.value})}
                    required
                  />
                </div>

                {/* Agents to Enable */}
                <div className="form-group">
                  <label className="form-label">Select Agent Modules for this Client</label>
                  <div style={{display: 'flex', gap: '12px', flexWrap: 'wrap'}}>
                    {agentCatalog.map(agent => (
                      <label key={agent.id} style={{display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem', cursor: 'pointer', background: 'rgba(255,255,255,0.04)', padding: '6px 12px', borderRadius: '6px'}}>
                        <input 
                          type="checkbox" 
                          checked={onboardForm.selectedAgents.includes(agent.id)}
                          onChange={e => {
                            if (e.target.checked) {
                              setOnboardForm({ ...onboardForm, selectedAgents: [...onboardForm.selectedAgents, agent.id] });
                            } else {
                              setOnboardForm({ ...onboardForm, selectedAgents: onboardForm.selectedAgents.filter(id => id !== agent.id) });
                            }
                          }}
                        />
                        <span>{agent.name} (:{agent.defaultPort})</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Duration Presets */}
                <div className="form-group">
                  <label className="form-label">Initial Agreement Period</label>
                  <div style={{display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '8px', marginBottom: '12px'}}>
                    {[
                      { label: '1 Month', value: '30' },
                      { label: '3 Months', value: '90' },
                      { label: '6 Months', value: '180' },
                      { label: '1 Year', value: '365' },
                      { label: 'Custom', value: 'custom' }
                    ].map(p => (
                      <button
                        key={p.value}
                        type="button"
                        className={`btn ${onboardForm.durationPreset === p.value ? 'btn-primary' : 'btn-secondary'}`}
                        style={{padding: '8px 4px', fontSize: '0.8rem', justifyContent: 'center'}}
                        onClick={() => handleDurationPresetChange(p.value, true)}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>

                  <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px'}}>
                    <div>
                      <label style={{fontSize: '0.78rem', color: 'var(--text-dim)'}}>Start Date</label>
                      <input 
                        type="date" 
                        className="form-input" 
                        value={onboardForm.startDate}
                        onChange={e => setOnboardForm({...onboardForm, startDate: e.target.value})}
                        required
                      />
                    </div>
                    <div>
                      <label style={{fontSize: '0.78rem', color: 'var(--text-dim)'}}>End Date</label>
                      <input 
                        type="date" 
                        className="form-input" 
                        value={onboardForm.endDate}
                        onChange={e => setOnboardForm({...onboardForm, endDate: e.target.value})}
                        required
                      />
                    </div>
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Allowed Workstations Capacity</label>
                  <input 
                    type="number" 
                    className="form-input" 
                    value={onboardForm.maxWorkstations}
                    onChange={e => setOnboardForm({...onboardForm, maxWorkstations: e.target.value})}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Client LAN Server IP Address</label>
                  <input 
                    type="text" 
                    className="form-input" 
                    placeholder="e.g. 192.168.1.150"
                    value={onboardForm.serverIp}
                    onChange={e => setOnboardForm({...onboardForm, serverIp: e.target.value})}
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowOnboardModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Proceed to License Issuance
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: REGISTER NEW AGENT MODULE */}
      {showAddAgentModal && (
        <div className="modal-overlay">
          <div className="modal-card">
            <div className="modal-header">
              <h3 style={{fontSize: '1.2rem', fontWeight: 700}}>Register New Agent Module</h3>
              <button 
                onClick={() => setShowAddAgentModal(false)}
                style={{background: 'none', border: 'none', color: 'var(--text-dim)', cursor: 'pointer', fontSize: '1.2rem'}}
              >
                ✕
              </button>
            </div>
            
            <form onSubmit={handleAddAgentSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Agent Module Name</label>
                  <input 
                    type="text" 
                    className="form-input" 
                    placeholder="e.g. PostgreSQL Database Agent"
                    value={agentForm.name}
                    onChange={e => setAgentForm({...agentForm, name: e.target.value})}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Default Prometheus Scrape Port</label>
                  <input 
                    type="number" 
                    className="form-input" 
                    placeholder="e.g. 9185"
                    value={agentForm.defaultPort}
                    onChange={e => setAgentForm({...agentForm, defaultPort: e.target.value})}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Category</label>
                  <select 
                    className="form-input"
                    value={agentForm.category}
                    onChange={e => setAgentForm({...agentForm, category: e.target.value})}
                  >
                    <option value="Endpoint & Workstation">Endpoint & Workstation</option>
                    <option value="Network Performance">Network Performance</option>
                    <option value="Database & Storage">Database & Storage</option>
                    <option value="Server & Infrastructure">Server & Infrastructure</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Prometheus Job Identifier</label>
                  <input 
                    type="text" 
                    className="form-input" 
                    placeholder="e.g. nitechspark_postgresql_agent"
                    value={agentForm.job}
                    onChange={e => setAgentForm({...agentForm, job: e.target.value})}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea 
                    className="form-input" 
                    rows={2}
                    placeholder="Describe what this agent monitors..."
                    value={agentForm.description}
                    onChange={e => setAgentForm({...agentForm, description: e.target.value})}
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowAddAgentModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Register Agent Module
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: CHANGE MASTER PASSWORD */}
      {showPasswordModal && (
        <div className="modal-overlay">
          <div className="modal-card" style={{maxWidth: '460px'}}>
            <div className="modal-header">
              <h3 style={{fontSize: '1.2rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px'}}>
                <KeyRound size={20} color="var(--accent-cyan)" /> Change Master Admin Password
              </h3>
              <button 
                onClick={() => setShowPasswordModal(false)}
                style={{background: 'none', border: 'none', color: 'var(--text-dim)', cursor: 'pointer', fontSize: '1.2rem'}}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handlePasswordChange}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Current Master Password</label>
                  <input 
                    type="password" 
                    className="form-input" 
                    placeholder="Enter current password..."
                    value={currentPwdInput}
                    onChange={e => setCurrentPwdInput(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">New Master Password (min 6 chars)</label>
                  <input 
                    type="password" 
                    className="form-input" 
                    placeholder="Enter new password..."
                    value={newPwdInput}
                    onChange={e => setNewPwdInput(e.target.value)}
                    required
                  />
                </div>

                {pwdModalMsg.text && (
                  <div style={{
                    color: pwdModalMsg.isError ? '#f87171' : '#34d399', 
                    fontSize: '0.85rem', 
                    marginBottom: '10px',
                    display: 'flex', 
                    alignItems: 'center', 
                    gap: '6px'
                  }}>
                    {pwdModalMsg.isError ? <AlertTriangle size={15} /> : <Check size={15} />}
                    {pwdModalMsg.text}
                  </div>
                )}
              </div>

              <div className="modal-footer">
                <button 
                  type="button" 
                  className="btn btn-secondary" 
                  onClick={() => setShowPasswordModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Save New Password
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: SECURITY & PRIVACY AUDIT GUARANTEE */}
      {showPrivacyModal && (
        <div className="modal-overlay">
          <div className="modal-card" style={{maxWidth: '680px'}}>
            <div className="modal-header">
              <h3 style={{fontSize: '1.2rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px', color: '#34d399'}}>
                <ShieldCheck size={22} /> Security & Privacy Compliance Architecture
              </h3>
              <button 
                onClick={() => setShowPrivacyModal(false)}
                style={{background: 'none', border: 'none', color: 'var(--text-dim)', cursor: 'pointer', fontSize: '1.2rem'}}
              >
                ✕
              </button>
            </div>

            <div className="modal-body" style={{lineHeight: '1.6'}}>
              <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px'}}>
                <div style={{background: 'rgba(16, 185, 129, 0.08)', border: '1px solid rgba(16, 185, 129, 0.25)', padding: '16px', borderRadius: '10px'}}>
                  <h4 style={{fontSize: '0.95rem', fontWeight: 700, color: '#34d399', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px'}}>
                    <EyeOff size={16} /> Client Privacy Guarantee
                  </h4>
                  <p style={{fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '8px'}}>
                    Designed for IT Managers to inspect server/desktop reliability without violating employee privacy:
                  </p>
                  <ul style={{fontSize: '0.78rem', color: 'var(--text-muted)', paddingLeft: '16px', lineHeight: '1.7'}}>
                    <li><b>NO Screen Recording:</b> Does not capture screenshots, window contents, or display pixels.</li>
                    <li><b>NO Keystroke Logging:</b> Uses standard Win32 <code>GetLastInputInfo</code> timestamp only without recording keys or passwords.</li>
                    <li><b>NO File Scanning:</b> Never accesses employee emails, browser history, or confidential docs.</li>
                  </ul>
                </div>

                <div style={{background: 'rgba(6, 182, 212, 0.08)', border: '1px solid rgba(6, 182, 212, 0.25)', padding: '16px', borderRadius: '10px'}}>
                  <h4 style={{fontSize: '0.95rem', fontWeight: 700, color: '#38bdf8', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px'}}>
                    <Lock size={16} /> Vendor Cryptographic Lock
                  </h4>
                  <p style={{fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '8px'}}>
                    Protects your software against unauthorized reuse or license extension across client servers:
                  </p>
                  <ul style={{fontSize: '0.78rem', color: 'var(--text-muted)', paddingLeft: '16px', lineHeight: '1.7'}}>
                    <li><b>RSA-4096 Digital Signatures:</b> Every <code>.lic</code> file is cryptographically signed with your private key.</li>
                    <li><b>Tamper-Proof:</b> Any manual editing of dates instantly breaks the digital signature.</li>
                    <li><b>Auto-Expiry:</b> Automatically halts scrape responses when the 1-year contract concludes.</li>
                  </ul>
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button 
                type="button" 
                className="btn btn-secondary" 
                onClick={() => setShowPrivacyModal(false)}
              >
                Close Guarantee
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
