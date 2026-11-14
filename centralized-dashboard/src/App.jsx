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
  Eye,
  EyeOff,
  Calendar,
  LogOut,
  Settings,
  Shield,
  Layers,
  Network,
  Boxes,
  CheckCircle2,
  ExternalLink,
  Terminal,
  Crown,
  UserCheck,
  Building2,
  X,
  BarChart3,
  FileJson,
  Radio
} from 'lucide-react';
import BrandLogo from './components/BrandLogo';
import LiveFleetDlpPanel from './components/LiveFleetDlpPanel';
import UserManagementPanel from './components/UserManagementPanel';
import WorkstationMonitoringPanel from './components/WorkstationMonitoringPanel';
import { signLicense, downloadLicenseFile, downloadPreLicensedClientBundle } from './services/cryptoService';

const DEFAULT_MASTER_PASSWORD = "NitechSpark@2026#SecureAdmin";
const OPERATOR_USER = "operator";
const OPERATOR_PASS = "Operator@NSK2026";

const getTodayStr = () => new Date().toISOString().split('T')[0];

const addMonths = (dateStr, months) => {
  const d = new Date(dateStr);
  d.setMonth(d.getMonth() + months);
  return d.toISOString().split('T')[0];
};

const calcDaysBetween = (startStr, endStr) => {
  if (!startStr || !endStr) return 365;
  const s = new Date(startStr);
  const e = new Date(endStr);
  const diff = Math.ceil((e - s) / (1000 * 60 * 60 * 24));
  return diff > 0 ? diff : 1;
};

const generateRandomPassword = () => {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  let res = "NSK@";
  for (let i = 0; i < 6; i++) {
    res += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return res;
};

const INITIAL_CLIENTS = [
  {
    id: "NITEOPS-DEMO-001",
    name: "Enterprise Fleet Client",
    clientPassword: "Client@NSK2026",
    startDate: "2026-10-22",
    endDate: "2027-10-22",
    validDays: 365,
    maxWorkstations: 50,
    serverIp: "10.252.1.189",
    discoveryPort: 8088,
    prometheusPort: 9090,
    grafanaPort: 3000,
    status: "active",
    networkType: "Office LAN (10.252.1.x)",
    installerUrl: "/NiteOps-Agent-Installer.zip",
    enabledModules: ["sparklock_core", "sparklock_dlp_guard", "sparklock_netpulse"]
  },
  {
    id: "NSK-GROUPS-001",
    name: "NSK Groups",
    clientPassword: "NSK@Groups2026",
    startDate: "2026-11-12",
    endDate: "2027-11-12",
    validDays: 365,
    maxWorkstations: 100,
    serverIp: "10.252.1.189",
    discoveryPort: 8088,
    prometheusPort: 9090,
    grafanaPort: 3000,
    status: "active",
    networkType: "All OS (Windows · Linux · macOS)",
    installerUrl: "/NiteOps-Agent-Installer.zip",
    enabledModules: ["sparklock_core", "sparklock_dlp_guard", "sparklock_netpulse"]
  }
];

const INITIAL_MODULES = [
  {
    id: "sparklock_core",
    name: "NiteOps™ Workstation & Remote Monitor",
    shortName: "NiteOps™ Core",
    theme: "green",
    colorHex: "#10b981",
    defaultPort: 9182,
    job: "sparklock_windows_endpoint",
    category: "Endpoint & Remote Telemetry",
    version: "2.1.0-net462",
    statusBadge: "● Production Active",
    isProduction: true,
    description:
      "Real-time idle detection, UltraViewer/AnyDesk session tracking, CPU/RAM/Disk telemetry via Win32 API. Windows 7 SP1+ compatible.",
    features: [
      "Win32 Idle Sensor",
      "UltraViewer Multi-Signal Tracking",
      "Hardware Performance Counters",
      "Auto LAN Registration (:8088)",
      "Windows 7 SP1 Compatible (net462)"
    ]
  },
  {
    id: "sparklock_dlp_guard",
    name: "NiteOps™ DLP Guard",
    shortName: "DLP Guard",
    theme: "blue",
    colorHex: "#3b82f6",
    defaultPort: 9185,
    job: "sparklock_dlp_guard",
    category: "Data Loss Prevention & Policy",
    version: "2.1.0-net462",
    statusBadge: "● Active Enforcing",
    isProduction: true,
    description:
      "Clipboard lockdown during active remote sessions, web domain & URL blocking via hosts engine, remote file transfer protection, USB restriction, screen capture protection.",
    features: [
      "Active Session Clipboard Lockdown",
      "Web Domain & URL Restriction Engine",
      "Remote File Transfer & Chat Blocker",
      "USB Mass Storage Restriction",
      "Screen Capture Tool Detection"
    ]
  },
  {
    id: "sparklock_netpulse",
    name: "NiteOps™ NetPulse",
    shortName: "NetPulse",
    theme: "violet",
    colorHex: "#8b5cf6",
    defaultPort: 9183,
    job: "sparklock_netpulse",
    category: "Network Intelligence",
    version: "2.1.0-net462",
    statusBadge: "● Active Monitoring",
    isProduction: true,
    description:
      "Gateway latency monitoring, ICMP/TCP ping, socket telemetry, network interface throughput across LAN segments.",
    features: [
      "ICMP/TCP Ping Latency",
      "Packet Loss & Jitter",
      "Interface Rx/Tx Throughput",
      "Multi-Gateway Socket Telemetry",
      "Zero-Config Prometheus Endpoint (:9183)"
    ]
  }
];

export default function App() {
  const getStoredAdminPassword = () => {
    return (
      localStorage.getItem('nsk_admin_pwd') ||
      localStorage.getItem('ns_custom_admin_pwd') ||
      DEFAULT_MASTER_PASSWORD
    );
  };

  // RBAC Auth State
  const [role, setRole] = useState(() => sessionStorage.getItem('nsk_role') || '');
  const [activeClientId, setActiveClientId] = useState(() => sessionStorage.getItem('nsk_client_id') || '');

  // Login Form State
  const [loginRoleTab, setLoginRoleTab] = useState('superadmin'); // superadmin | operator | client
  const [adminPasswordInput, setAdminPasswordInput] = useState('');
  const [operatorUserInput, setOperatorUserInput] = useState('');
  const [operatorPassInput, setOperatorPassInput] = useState('');
  const [clientCodeInput, setClientCodeInput] = useState('');
  const [clientPassInput, setClientPassInput] = useState('');
  const [authError, setAuthError] = useState('');

  // Navigation Tabs
  const [activeTab, setActiveTab] = useState('home');
  const [adminSubTab, setAdminSubTab] = useState('clients');

  useEffect(() => {
    if (activeTab === 'clients_licenses') {
      setActiveTab('admin_console');
      setAdminSubTab('clients');
    } else if (activeTab === 'license_studio') {
      setActiveTab('admin_console');
      setAdminSubTab('license_studio');
    } else if (activeTab === 'deployments') {
      setActiveTab('admin_console');
      setAdminSubTab('deployments');
    } else if (activeTab === 'module_catalog') {
      setActiveTab('admin_console');
      setAdminSubTab('module_catalog');
    } else if (activeTab === 'grafana_links') {
      setActiveTab('admin_console');
      setAdminSubTab('grafana_links');
    }
  }, [activeTab]);

  // Core Data State (Persisted in localStorage)
  const [clients, setClients] = useState(() => {
    try {
      const saved = localStorage.getItem('nsk_clients_v2');
      if (!saved) return INITIAL_CLIENTS;
      const parsed = JSON.parse(saved);
      if (!Array.isArray(parsed)) return INITIAL_CLIENTS;
      const existingIds = new Set(parsed.map((c) => c.id));
      const missing = INITIAL_CLIENTS.filter((c) => !existingIds.has(c.id));
      return missing.length > 0 ? [...parsed, ...missing] : parsed;
    } catch {
      return INITIAL_CLIENTS;
    }
  });
  const [moduleCatalog, setModuleCatalog] = useState(() => {
    try {
      const saved = localStorage.getItem('nsk_modules_v2');
      return saved ? JSON.parse(saved) : INITIAL_MODULES;
    } catch {
      return INITIAL_MODULES;
    }
  });

  useEffect(() => {
    localStorage.setItem('nsk_clients_v2', JSON.stringify(clients));
  }, [clients]);

  useEffect(() => {
    localStorage.setItem('nsk_modules_v2', JSON.stringify(moduleCatalog));
  }, [moduleCatalog]);
  const [revealedPasswords, setRevealedPasswords] = useState({});
  const [toastMessage, setToastMessage] = useState('');

  // Modals State
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [currentPwdInput, setCurrentPwdInput] = useState('');
  const [newPwdInput, setNewPwdInput] = useState('');
  const [pwdModalMsg, setPwdModalMsg] = useState({ text: '', isError: false });

  const [showPrivacyModal, setShowPrivacyModal] = useState(false);
  const [showOnboardModal, setShowOnboardModal] = useState(false);
  const [showAddAgentModal, setShowAddAgentModal] = useState(false);

  // License Studio State
  const today = getTodayStr();
  const [licenseForm, setLicenseForm] = useState({
    clientId: INITIAL_CLIENTS[0].id,
    clientName: INITIAL_CLIENTS[0].name,
    durationPreset: '1Y',
    startDate: today,
    endDate: addMonths(today, 12),
    maxEndpoints: INITIAL_CLIENTS[0].maxWorkstations,
    enableDlpGuard: false,
    enableNetPulse: true
  });
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedLicense, setGeneratedLicense] = useState(null);
  const [isCopied, setIsCopied] = useState(false);

  // Onboard Client Form State
  const [onboardForm, setOnboardForm] = useState({
    clientName: '',
    clientCode: '',
    clientPassword: generateRandomPassword(),
    serverIp: '10.252.1.189',
    startDate: today,
    endDate: addMonths(today, 12),
    maxWorkstations: 25,
    enableDlpGuard: false,
    enableNetPulse: true
  });

  // Add Module Form State
  const [agentForm, setAgentForm] = useState({
    name: '',
    id: '',
    category: 'Endpoint & Remote Telemetry',
    defaultPort: 9186,
    job: '',
    description: '',
    features: ''
  });

  // Diagnostics & Copy Helpers
  const [testStatus, setTestStatus] = useState({});
  const [copiedSnippet, setCopiedSnippet] = useState('');
  const [copiedPromptId, setCopiedPromptId] = useState('');

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3500);
  };

  // Auth Handlers
  const handleLogin = (e) => {
    e.preventDefault();
    setAuthError('');

    if (loginRoleTab === 'superadmin') {
      if (adminPasswordInput === getStoredAdminPassword()) {
        sessionStorage.setItem('nsk_role', 'superadmin');
        sessionStorage.removeItem('nsk_client_id');
        setRole('superadmin');
        setActiveTab('home');
        setAdminPasswordInput('');
      } else {
        setAuthError('Invalid Super Admin Master Password. Access denied.');
      }
      return;
    }

    if (loginRoleTab === 'operator') {
      if (operatorUserInput.trim() === OPERATOR_USER && operatorPassInput === OPERATOR_PASS) {
        sessionStorage.setItem('nsk_role', 'operator');
        sessionStorage.removeItem('nsk_client_id');
        setRole('operator');
        setActiveTab('home');
        setOperatorUserInput('');
        setOperatorPassInput('');
      } else {
        setAuthError('Invalid Operator credentials.');
      }
      return;
    }

    if (loginRoleTab === 'client') {
      const matched = clients.find(
        (c) =>
          c.id.toLowerCase() === clientCodeInput.trim().toLowerCase() &&
          c.clientPassword === clientPassInput
      );
      if (matched) {
        sessionStorage.setItem('nsk_role', 'client');
        sessionStorage.setItem('nsk_client_id', matched.id);
        setRole('client');
        setActiveClientId(matched.id);
        setClientCodeInput('');
        setClientPassInput('');
      } else {
        setAuthError('Invalid Client Code or Client Password.');
      }
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem('nsk_role');
    sessionStorage.removeItem('nsk_client_id');
    setRole('');
    setActiveClientId('');
    setAuthError('');
  };

  const handlePasswordChange = (e) => {
    e.preventDefault();
    if (currentPwdInput !== getStoredAdminPassword()) {
      setPwdModalMsg({ text: 'Current password does not match.', isError: true });
      return;
    }
    if (newPwdInput.length < 6) {
      setPwdModalMsg({ text: 'New password must be at least 6 characters.', isError: true });
      return;
    }
    localStorage.setItem('nsk_admin_pwd', newPwdInput);
    setPwdModalMsg({ text: 'Master Password updated successfully!', isError: false });
    setTimeout(() => {
      setShowPasswordModal(false);
      setCurrentPwdInput('');
      setNewPwdInput('');
      setPwdModalMsg({ text: '', isError: false });
    }, 1400);
  };

  // License Studio Handlers
  const handleSelectClientForLicense = (clientId) => {
    const c = clients.find((item) => item.id === clientId);
    if (!c) return;
    setLicenseForm((prev) => ({
      ...prev,
      clientId: c.id,
      clientName: c.name,
      maxEndpoints: c.maxWorkstations,
      enableDlpGuard: c.enabledModules.includes('sparklock_dlp_guard'),
      enableNetPulse: c.enabledModules.includes('sparklock_netpulse')
    }));
  };

  const handleDurationPreset = (preset) => {
    if (preset === 'Custom') {
      setLicenseForm((prev) => ({ ...prev, durationPreset: 'Custom' }));
      return;
    }
    const monthsMap = { '1M': 1, '3M': 3, '6M': 6, '1Y': 12 };
    const start = getTodayStr();
    const end = addMonths(start, monthsMap[preset]);
    setLicenseForm((prev) => ({
      ...prev,
      durationPreset: preset,
      startDate: start,
      endDate: end
    }));
  };

  const openLicenseStudioForClient = (client) => {
    setLicenseForm({
      clientId: client.id,
      clientName: client.name,
      durationPreset: 'Custom',
      startDate: client.startDate,
      endDate: client.endDate,
      maxEndpoints: client.maxWorkstations,
      enableDlpGuard: client.enabledModules.includes('sparklock_dlp_guard'),
      enableNetPulse: client.enabledModules.includes('sparklock_netpulse')
    });
    setGeneratedLicense(null);
    setActiveTab('admin_console');
    setAdminSubTab('license_studio');
  };

  const handleSignLicense = async (e) => {
    e.preventDefault();
    setIsGenerating(true);

    try {
      const modules = ['sparklock_core'];
      const features = [
        'endpoint_idle_monitoring',
        'ultraviewer_session_tracking',
        'hardware_telemetry',
        'prometheus_http_service_discovery'
      ];

      if (licenseForm.enableDlpGuard) {
        modules.push('sparklock_dlp_guard');
        features.push(
          'remote_clipboard_lockdown',
          'active_session_guard',
          'web_domain_url_restriction',
          'remote_file_transfer_block',
          'corporate_wallpaper_policy',
          'usb_peripheral_restriction',
          'screen_capture_protection'
        );
      }

      if (licenseForm.enableNetPulse) {
        modules.push('sparklock_netpulse');
        features.push(
          'icmp_tcp_ping_latency',
          'packet_loss_jitter_tracking',
          'interface_throughput_telemetry'
        );
      }

      const validDays = calcDaysBetween(licenseForm.startDate, licenseForm.endDate);

      const payload = {
        product: 'NiteOps™ Enterprise',
        vendor: 'NSK Groups — NitechSpark Division',
        license_tier: 'enterprise',
        client_name: licenseForm.clientName,
        client_id: licenseForm.clientId,
        issued_at_utc: `${licenseForm.startDate}T00:00:00Z`,
        expires_at_utc: `${licenseForm.endDate}T23:59:59Z`,
        valid_days: validDays,
        max_endpoints: Number(licenseForm.maxEndpoints),
        modules,
        features
      };

      const signed = await signLicense(payload);
      setGeneratedLicense(signed);
      showToast(`Signed RSA-4096 license for ${licenseForm.clientName}`);
    } catch (err) {
      alert('License signing failed: ' + err.message);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownloadLicense = () => {
    if (!generatedLicense) return;
    const filename = `${generatedLicense.license_data.client_id.toLowerCase()}.lic`;
    downloadLicenseFile(generatedLicense, filename);
  };

  const handleCopyLicense = () => {
    if (!generatedLicense) return;
    navigator.clipboard.writeText(JSON.stringify(generatedLicense, null, 2));
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  // Onboard Client Handler
  const handleOnboardSubmit = (e) => {
    e.preventDefault();
    if (!onboardForm.clientName.trim() || !onboardForm.clientCode.trim()) return;

    const enabledModules = ['sparklock_core'];
    if (onboardForm.enableDlpGuard) enabledModules.push('sparklock_dlp_guard');
    if (onboardForm.enableNetPulse) enabledModules.push('sparklock_netpulse');

    const ip = onboardForm.serverIp.trim() || '10.252.1.189';
    const newClient = {
      id: onboardForm.clientCode.trim().toUpperCase(),
      name: onboardForm.clientName.trim(),
      clientPassword: onboardForm.clientPassword.trim() || 'Client@NSK2026',
      startDate: onboardForm.startDate,
      endDate: onboardForm.endDate,
      validDays: calcDaysBetween(onboardForm.startDate, onboardForm.endDate),
      maxWorkstations: Number(onboardForm.maxWorkstations) || 25,
      serverIp: ip,
      discoveryPort: 8088,
      prometheusPort: 9090,
      grafanaPort: 3000,
      status: 'active',
      networkType: 'Private Office LAN',
      installerUrl: `http://${ip}:8088/Partum-Agent-Installer.zip`,
      enabledModules
    };

    setClients((prev) => [...prev, newClient]);
    setShowOnboardModal(false);
    setOnboardForm({
      clientName: '',
      clientCode: '',
      clientPassword: generateRandomPassword(),
      serverIp: '10.252.1.189',
      startDate: today,
      endDate: addMonths(today, 12),
      maxWorkstations: 25,
      enableDlpGuard: false,
      enableNetPulse: true
    });
    showToast(`Onboarded client: ${newClient.name} (${newClient.id})`);
  };

  // Add Module Handler
  const handleAddAgentSubmit = (e) => {
    e.preventDefault();
    if (!agentForm.name.trim() || !agentForm.defaultPort) return;
    const modId =
      agentForm.id.trim() ||
      `sparklock_${agentForm.name.toLowerCase().replace(/[^a-z0-9]/g, '_')}`;

    const newMod = {
      id: modId,
      name: agentForm.name.trim(),
      shortName: agentForm.name.trim(),
      theme: 'blue',
      colorHex: '#3b82f6',
      defaultPort: Number(agentForm.defaultPort),
      job: agentForm.job.trim() || modId,
      category: agentForm.category,
      version: '1.0.0-custom',
      statusBadge: '◎ Custom Module',
      isProduction: false,
      description: agentForm.description.trim() || 'Custom NiteOps™ enterprise telemetry module.',
      features: agentForm.features
        ? agentForm.features.split('\n').filter(Boolean)
        : ['Prometheus /metrics Exporter', 'Auto-Discovery Heartbeat']
    };

    setModuleCatalog((prev) => [...prev, newMod]);
    setShowAddAgentModal(false);
    setAgentForm({
      name: '',
      id: '',
      category: 'Endpoint & Remote Telemetry',
      defaultPort: 9186,
      job: '',
      description: '',
      features: ''
    });
    showToast(`Registered module: ${newMod.name}`);
  };

  // Reachability Diagnostic
  const testServerReachability = async (client) => {
    setTestStatus((prev) => ({
      ...prev,
      [client.id]: { loading: true, message: 'Probing LAN Hub...' }
    }));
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
        const count = data.hosts ? data.hosts.length : Array.isArray(data) ? data.length : 'Active';
        setTestStatus((prev) => ({
          ...prev,
          [client.id]: {
            loading: false,
            success: true,
            message: `LAN Hub Online: ${count} target(s) active.`
          }
        }));
      } else {
        setTestStatus((prev) => ({
          ...prev,
          [client.id]: {
            loading: false,
            success: false,
            message: `Discovery Hub returned HTTP ${res.status}.`
          }
        }));
      }
    } catch {
      setTestStatus((prev) => ({
        ...prev,
        [client.id]: {
          loading: false,
          success: false,
          message: `Private LAN Boundary: Cannot reach http://${client.serverIp}:${client.discoveryPort} from outside office LAN.`
        }
      }));
    }
  };

  const copyTextToClipboard = (text, snippetId) => {
    navigator.clipboard.writeText(text);
    setCopiedSnippet(snippetId);
    setTimeout(() => setCopiedSnippet(''), 2000);
  };

  const copyIntegrationPrompt = (mod) => {
    const promptText = `NiteOps™ Module Integration Spec — "${mod.name}"
1. Expose Prometheus metrics on port ${mod.defaultPort} at /metrics.
2. Configure appsettings.json:
   - "AutoRegistrationEnabled": true
   - "DiscoveryServerUrl": "http://10.252.1.189:8088/api/register"
   - "DiscoveryJobName": "${mod.job}"
   - "LicenseFilePath": "license.lic"
3. Enforce Zero-Leak privacy: transmit only endpoint reachability & policy telemetry.
4. Validate RSA-4096 signed license payload against NSK Groups public key.`;

    navigator.clipboard.writeText(promptText);
    setCopiedPromptId(mod.id);
    setTimeout(() => setCopiedPromptId(''), 2500);
  };

  const getClientStatus = (endDateStr) => {
    return new Date(endDateStr) >= new Date(getTodayStr()) ? 'active' : 'expired';
  };

  const toggleRevealPassword = (clientId) => {
    setRevealedPasswords((prev) => ({ ...prev, [clientId]: !prev[clientId] }));
  };

  const totalLicensedEndpoints = clients.reduce((sum, c) => sum + (c.maxWorkstations || 0), 0);

  // =========================================================================
  // LOGIN GATEWAY (RBAC)
  // =========================================================================
  if (!role) {
    return (
      <div className="login-container">
        <div className="login-card" style={{ maxWidth: '430px' }}>
          <div style={{ margin: '0 auto 14px auto', display: 'flex', justifyContent: 'center' }}>
            <BrandLogo size={92} />
          </div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800, margin: '0 0 4px 0', letterSpacing: '-0.02em' }}>
            NiteOps™ Enterprise
          </h1>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', margin: '0 0 6px 0' }}>
            NitechSpark Division · NSK Groups
          </p>
          <p style={{ fontSize: '0.73rem', color: 'var(--text-muted)', margin: '0 0 20px 0' }}>
            Unified Endpoint DLP · Remote Exfiltration Guard · Network Intelligence
          </p>

          {/* Role Selector Tabs */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: '6px',
              marginBottom: '20px',
              padding: '4px',
              background: 'rgba(0,0,0,0.28)',
              borderRadius: '10px',
              border: '1px solid var(--border-subtle)'
            }}
          >
            {[
              { key: 'superadmin', label: 'Super Admin' },
              { key: 'operator', label: 'Operator' },
              { key: 'client', label: 'Client Tenant' }
            ].map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  setLoginRoleTab(item.key);
                  setAuthError('');
                }}
                style={{
                  padding: '8px 6px',
                  borderRadius: '7px',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: '0.76rem',
                  fontWeight: 700,
                  fontFamily: 'Outfit, sans-serif',
                  transition: 'all 0.18s',
                  background: loginRoleTab === item.key ? 'rgba(0, 245, 212, 0.16)' : 'transparent',
                  color: loginRoleTab === item.key ? 'var(--cyan-primary)' : 'var(--text-muted)',
                  boxShadow:
                    loginRoleTab === item.key ? 'inset 0 0 0 1px rgba(0, 245, 212, 0.35)' : 'none'
                }}
              >
                {item.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleLogin}>
            {loginRoleTab === 'superadmin' && (
              <div className="form-group" style={{ textAlign: 'left' }}>
                <label className="form-label">Super Admin Master Password</label>
                <input
                  type="password"
                  className="form-input"
                  placeholder="Enter master password..."
                  value={adminPasswordInput}
                  onChange={(e) => setAdminPasswordInput(e.target.value)}
                  autoFocus
                  required
                />
              </div>
            )}

            {loginRoleTab === 'operator' && (
              <>
                <div className="form-group" style={{ textAlign: 'left' }}>
                  <label className="form-label">Operator Username</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g. operator"
                    value={operatorUserInput}
                    onChange={(e) => setOperatorUserInput(e.target.value)}
                    autoFocus
                    required
                  />
                </div>
                <div className="form-group" style={{ textAlign: 'left' }}>
                  <label className="form-label">Operator Password</label>
                  <input
                    type="password"
                    className="form-input"
                    placeholder="Enter operator password..."
                    value={operatorPassInput}
                    onChange={(e) => setOperatorPassInput(e.target.value)}
                    required
                  />
                </div>
              </>
            )}

            {loginRoleTab === 'client' && (
              <>
                <div className="form-group" style={{ textAlign: 'left' }}>
                  <label className="form-label">Client Code</label>
                  <input
                    type="text"
                    className="form-input text-mono"
                    placeholder="e.g. PARTUM-SOFTWARES-001"
                    value={clientCodeInput}
                    onChange={(e) => setClientCodeInput(e.target.value)}
                    autoFocus
                    required
                  />
                </div>
                <div className="form-group" style={{ textAlign: 'left' }}>
                  <label className="form-label">Client Password</label>
                  <input
                    type="password"
                    className="form-input"
                    placeholder="Enter client password..."
                    value={clientPassInput}
                    onChange={(e) => setClientPassInput(e.target.value)}
                    required
                  />
                </div>
              </>
            )}

            {authError && (
              <div
                style={{
                  color: '#f87171',
                  fontSize: '0.82rem',
                  marginBottom: '16px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  justifyContent: 'center'
                }}
              >
                <AlertTriangle size={15} /> {authError}
              </div>
            )}

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%', justifyContent: 'center', padding: '12px' }}
            >
              <Unlock size={16} /> Authenticate
            </button>
          </form>

          <div style={{ marginTop: '22px', fontSize: '0.74rem', color: 'var(--text-muted)' }}>
            Protected by NiteOps™ RSA-4096 Cryptographic License Authority
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // CLIENT TENANT VIEW (SCOPED)
  // =========================================================================
  if (role === 'client') {
    const myClient = clients.find((c) => c.id === activeClientId) || clients[0];
    const clientStatus = getClientStatus(myClient.endDate);

    return (
      <div className="app-container">
        <header className="app-header">
          <div className="brand-container">
            <BrandLogo size={64} />
            <div>
              <h1 className="brand-title" style={{ fontSize: '1.85rem', fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.1 }}>
                <span style={{ color: '#ffffff' }}>Nite</span><span style={{ color: '#00f5d4' }}>Ops</span><span style={{ fontSize: '0.85rem', verticalAlign: 'super', opacity: 0.75, marginLeft: '2px' }}>™</span> Client Portal
              </h1>
              <p className="brand-subtitle">{myClient.name} · Enterprise Control Portal</p>
            </div>
          </div>

          <div className="header-badges">
            <span className="role-badge client">
              <Building2 size={13} /> Client Tenant
            </span>
            <button onClick={handleLogout} className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: '0.8rem' }}>
              <LogOut size={14} /> Exit
            </button>
          </div>
        </header>

        <main className="main-content">
          <div className="kpi-grid">
            <div className="glass-panel kpi-card">
              <div>
                <div className="kpi-title">Organization</div>
                <div className="kpi-value" style={{ fontSize: '1.2rem' }}>{myClient.name}</div>
                <div className="kpi-subtext text-mono">{myClient.id}</div>
              </div>
              <div className="kpi-icon-wrapper"><Building2 size={24} /></div>
            </div>

            <div className="glass-panel kpi-card green">
              <div>
                <div className="kpi-title">License Status</div>
                <div className="kpi-value" style={{ fontSize: '1.3rem', color: clientStatus === 'active' ? '#34d399' : '#f87171' }}>
                  {clientStatus === 'active' ? 'Active' : 'Expired'}
                </div>
                <div className="kpi-subtext">Valid until {myClient.endDate}</div>
              </div>
              <div className="kpi-icon-wrapper" style={{ color: '#34d399' }}><KeyRound size={24} /></div>
            </div>

            <div className="glass-panel kpi-card blue">
              <div>
                <div className="kpi-title">Licensed Endpoints</div>
                <div className="kpi-value">{myClient.maxWorkstations}</div>
                <div className="kpi-subtext">Authorized Workstations</div>
              </div>
              <div className="kpi-icon-wrapper" style={{ color: '#60a5fa' }}><Laptop size={24} /></div>
            </div>
          </div>

          {/* My License Card */}
          <div className="glass-panel" style={{ marginBottom: '20px' }}>
            <div className="section-header">
              <h2 className="section-title"><KeyRound size={18} color="#00f5d4" /> My License & Enabled Modules</h2>
              <span className={`badge ${clientStatus === 'active' ? 'badge-active' : 'badge-expired'}`}>
                {clientStatus === 'active' ? '● Valid License' : '● Expired'}
              </span>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginBottom: '12px' }}>
              {myClient.enabledModules.map((modId) => {
                const mod = moduleCatalog.find((m) => m.id === modId);
                return (
                  <span key={modId} className="badge badge-info">
                    <CheckCircle2 size={13} /> {mod ? mod.name : modId}
                  </span>
                );
              })}
            </div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
              Term: <span className="text-mono">{myClient.startDate}</span> → <span className="text-mono">{myClient.endDate}</span> ({myClient.validDays} days)
            </div>
          </div>

          {/* Live Scoped Endpoint Telemetry & Incident Feed */}
          <LiveFleetDlpPanel isReadOnly={true} scopedClient={myClient} />
        </main>

        <footer style={{ padding: '16px 24px', textAlign: 'center', fontSize: '0.75rem', color: 'var(--text-muted)', borderTop: '1px solid var(--border-subtle)' }}>
          © 2026 NSK Groups · NitechSpark Division · NiteOps™ Enterprise · All Rights Reserved
        </footer>
      </div>
    );
  }

  // =========================================================================
  // SUPER ADMIN & OPERATOR PORTAL
  // =========================================================================
  const isSuperAdmin = role === 'superadmin';

  return (
    <div className="app-container">
      {/* Toast Notification */}
      {toastMessage && (
        <div
          style={{
            position: 'fixed',
            bottom: '24px',
            right: '24px',
            zIndex: 200,
            background: 'var(--bg-elevated)',
            border: '1px solid var(--cyan-primary)',
            color: 'var(--text-primary)',
            padding: '12px 18px',
            borderRadius: '10px',
            boxShadow: 'var(--shadow-glow)',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            fontSize: '0.85rem',
            fontWeight: 600
          }}
        >
          <CheckCircle2 size={16} color="#00f5d4" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Header */}
      <header className="app-header">
        <div className="brand-container">
          <BrandLogo size={64} />
          <div>
            <h1 className="brand-title" style={{ fontSize: '1.85rem', fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.1 }}>
              <span style={{ color: '#ffffff' }}>Nite</span><span style={{ color: '#00f5d4' }}>Ops</span><span style={{ fontSize: '0.85rem', verticalAlign: 'super', opacity: 0.75, marginLeft: '2px' }}>™</span>
            </h1>
            <p className="brand-subtitle">Enterprise Control Portal</p>
          </div>
        </div>

        <div className="header-badges">
          {isSuperAdmin ? (
            <span className="role-badge superadmin">
              <Crown size={13} /> Super Admin
            </span>
          ) : (
            <span className="role-badge operator">
              <UserCheck size={13} /> Operator
            </span>
          )}

          <button
            onClick={() => setShowPrivacyModal(true)}
            className="status-pill privacy-btn"
            title="View Zero-Leak Privacy Architecture"
          >
            <ShieldCheck size={14} />
            <span>Zero-Leak Privacy</span>
          </button>

          <div className="status-pill secured">
            <Lock size={13} />
            <span>RSA-4096 Signed</span>
          </div>

          {isSuperAdmin && (
            <button
              onClick={() => setShowPasswordModal(true)}
              className="btn btn-secondary"
              style={{ padding: '6px 10px', fontSize: '0.8rem' }}
              title="Change Super Admin Master Password"
            >
              <Settings size={14} />
            </button>
          )}

          <button
            onClick={handleLogout}
            className="btn btn-secondary"
            style={{ padding: '6px 12px', fontSize: '0.8rem' }}
          >
            <LogOut size={14} /> Exit
          </button>
        </div>
      </header>

      {/* Operator Restriction Banner */}
      {!isSuperAdmin && (
        <div
          style={{
            background: 'rgba(139, 92, 246, 0.12)',
            borderBottom: '1px solid rgba(139, 92, 246, 0.3)',
            padding: '10px 24px',
            fontSize: '0.82rem',
            color: '#c4b5fd',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}
        >
          <AlertTriangle size={15} />
          <span>Operator access — License Studio and Client Management are Super Admin only.</span>
        </div>
      )}

      {/* Platform Navigation Tabs */}
      <nav className="tabs-nav" style={{ overflowX: 'auto', display: 'flex', gap: '8px' }}>
        <button
          className={`tab-btn ${activeTab === 'home' ? 'active' : ''}`}
          onClick={() => setActiveTab('home')}
        >
          <Building2 size={16} /> Home
        </button>

        <button
          className={`tab-btn ${activeTab === 'workstation_monitoring' || activeTab === 'overview' ? 'active' : ''}`}
          onClick={() => setActiveTab('workstation_monitoring')}
        >
          <Activity size={16} color="#10b981" /> Workstation & Idle Monitoring
        </button>

        <button
          className={`tab-btn ${(activeTab === 'dlp_security' || activeTab === 'live_fleet') ? 'active' : ''}`}
          onClick={() => setActiveTab('dlp_security')}
        >
          <Shield size={16} color="#00f5d4" /> DLP Security
        </button>

        {isSuperAdmin && (
          <button
            className={`tab-btn ${activeTab === 'admin_console' ? 'active' : ''}`}
            onClick={() => setActiveTab('admin_console')}
          >
            <Settings size={16} color="#a78bfa" /> Admin Console
          </button>
        )}
      </nav>

      {/* Main Content */}
      <main className="main-content">
        {/* HOME HUB TAB */}
        {activeTab === 'home' && (
          <div>
            {/* Hero Security & IT Infrastructure Banner */}
            <div
              className="glass-panel"
              style={{
                background: 'linear-gradient(135deg, rgba(0, 245, 212, 0.08) 0%, rgba(10, 22, 40, 0.85) 60%, rgba(139, 92, 246, 0.08) 100%)',
                border: '1px solid rgba(0, 245, 212, 0.3)',
                borderRadius: '14px',
                padding: '24px 28px',
                marginBottom: '24px',
                position: 'relative',
                overflow: 'hidden'
              }}
            >
              <div style={{ maxWidth: '820px' }}>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '4px 12px', borderRadius: '16px', background: 'rgba(0, 245, 212, 0.12)', border: '1px solid rgba(0, 245, 212, 0.35)', color: '#00f5d4', fontSize: '0.78rem', fontWeight: 700, marginBottom: '12px' }}>
                  <ShieldCheck size={14} /> ENTERPRISE SECURITY & IT INFRASTRUCTURE OPERATIONS
                </div>
                <h1 style={{ fontSize: '1.95rem', fontWeight: 800, margin: '0 0 10px 0', letterSpacing: '-0.02em', lineHeight: 1.2 }}>
                  NiteOps™ Enterprise Control Hub
                </h1>
                <p style={{ fontSize: '0.92rem', color: 'var(--text-secondary)', lineHeight: 1.6, margin: '0 0 16px 0' }}>
                  Centralized platform for live workstation telemetry, active UltraViewer idle detection, kernel-level web domain blocking, remote clipboard/file shielding, and RSA-4096 offline cryptographic licensing.
                </p>

                {/* Live Operational Health Status */}
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  <span className="badge badge-active" style={{ padding: '6px 12px', fontSize: '0.76rem' }}>
                    ● Fleet Operations: Active
                  </span>
                  <span className="badge badge-info" style={{ padding: '6px 12px', fontSize: '0.76rem' }}>
                    🔒 Zero-Leak Privacy: 100% Air-Gapped LAN
                  </span>
                  <span className="badge badge-warning" style={{ padding: '6px 12px', fontSize: '0.76rem' }}>
                    🛡️ Cryptographic Engine: RSA-4096 SHA-256
                  </span>
                  <span className="badge badge-violet" style={{ padding: '6px 12px', fontSize: '0.76rem' }}>
                    📊 Observability Stack: Prometheus :9090 & Grafana :3000
                  </span>
                </div>
              </div>
            </div>

            {/* 3 Prominent Interactive Suite Showcase Cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '22px', marginBottom: '28px' }}>
              {/* Card 1: Workstation & Idle Monitoring */}
              <div
                className="glass-panel"
                style={{
                  padding: '24px',
                  borderRadius: '12px',
                  borderTop: '4px solid #10b981',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  transition: 'transform 0.2s ease, box-shadow 0.2s ease'
                }}
                onClick={() => setActiveTab('workstation_monitoring')}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '14px' }}>
                    <div style={{ width: 48, height: 48, borderRadius: '12px', background: 'rgba(16, 185, 129, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Activity size={26} color="#10b981" />
                    </div>
                    <span className="badge badge-active">Live Telemetry</span>
                  </div>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: 800, margin: '0 0 8px 0', color: 'var(--text-primary)' }}>
                    Workstation & Idle Monitoring
                  </h3>
                  <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.5, margin: '0 0 16px 0' }}>
                    Real-time UltraViewer session detection, Win32 idle sensors, hardware performance metrics, and zero-config Prometheus scraping (:9182).
                  </p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '16px' }}>
                    <span className="badge badge-info" style={{ fontSize: '0.72rem' }}>UltraViewer Tracker</span>
                    <span className="badge badge-info" style={{ fontSize: '0.72rem' }}>Win32 Idle Sensor</span>
                    <span className="badge badge-info" style={{ fontSize: '0.72rem' }}>Grafana Dashboard</span>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ width: '100%', justifyContent: 'center', background: '#10b981', borderColor: '#10b981' }}
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveTab('workstation_monitoring');
                  }}
                >
                  <Activity size={15} /> Launch Workstation Monitor →
                </button>
              </div>

              {/* Card 2: DLP Security */}
              <div
                className="glass-panel"
                style={{
                  padding: '24px',
                  borderRadius: '12px',
                  borderTop: '4px solid #00f5d4',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  transition: 'transform 0.2s ease, box-shadow 0.2s ease'
                }}
                onClick={() => setActiveTab('dlp_security')}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '14px' }}>
                    <div style={{ width: 48, height: 48, borderRadius: '12px', background: 'rgba(0, 245, 212, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Shield size={26} color="#00f5d4" />
                    </div>
                    <span className="badge badge-active" style={{ background: 'rgba(0, 245, 212, 0.2)', color: '#00f5d4' }}>Active Defense</span>
                  </div>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: 800, margin: '0 0 8px 0', color: 'var(--text-primary)' }}>
                    DLP Security
                  </h3>
                  <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.5, margin: '0 0 16px 0' }}>
                    Cross-browser Web Domain & URL Blocker (OS hosts engine), active remote session clipboard lockdown, file transfer shielding, USB restriction, and real-time incident audit feed.
                  </p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '16px' }}>
                    <span className="badge badge-info" style={{ fontSize: '0.72rem' }}>Web Domain Blocker</span>
                    <span className="badge badge-info" style={{ fontSize: '0.72rem' }}>Active Session Clipboard</span>
                    <span className="badge badge-info" style={{ fontSize: '0.72rem' }}>USB Mass Storage Block</span>
                    <span className="badge badge-info" style={{ fontSize: '0.72rem' }}>Dedicated Endpoints</span>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ width: '100%', justifyContent: 'center' }}
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveTab('dlp_security');
                  }}
                >
                  <Shield size={15} /> Launch DLP Security Suite →
                </button>
              </div>

              {/* Card 3: Admin Console */}
              {isSuperAdmin && (
                <div
                  className="glass-panel"
                  style={{
                    padding: '24px',
                    borderRadius: '12px',
                    borderTop: '4px solid #a78bfa',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    transition: 'transform 0.2s ease, box-shadow 0.2s ease'
                  }}
                  onClick={() => setActiveTab('admin_console')}
                >
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '14px' }}>
                      <div style={{ width: 48, height: 48, borderRadius: '12px', background: 'rgba(167, 139, 250, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Settings size={26} color="#a78bfa" />
                      </div>
                      <span className="badge badge-violet">Governance Hub</span>
                    </div>
                    <h3 style={{ fontSize: '1.25rem', fontWeight: 800, margin: '0 0 8px 0', color: 'var(--text-primary)' }}>
                      Admin Console
                    </h3>
                    <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.5, margin: '0 0 16px 0' }}>
                      Multi-tenant client management, date-to-date RSA-4096 offline cryptographic licensing, RBAC user role creation, and 1-click agent deployment bundles.
                    </p>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '16px' }}>
                      <span className="badge badge-violet" style={{ fontSize: '0.72rem' }}>Clients & Workstations</span>
                      <span className="badge badge-violet" style={{ fontSize: '0.72rem' }}>RSA-4096 Studio</span>
                      <span className="badge badge-violet" style={{ fontSize: '0.72rem' }}>User Management</span>
                      <span className="badge badge-violet" style={{ fontSize: '0.72rem' }}>Deployments</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{ width: '100%', justifyContent: 'center', background: '#8b5cf6', borderColor: '#8b5cf6' }}
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveTab('admin_console');
                    }}
                  >
                    <Settings size={15} /> Launch Admin Console →
                  </button>
                </div>
              )}
            </div>

            {/* Executive Infrastructure & Fleet Health KPIs */}
            <div className="kpi-grid">
              <div className="glass-panel kpi-card" style={{ borderLeft: '3px solid var(--cyan-primary)' }}>
                <div>
                  <div className="kpi-title">Active Clients</div>
                  <div className="kpi-value">{clients.length}</div>
                  <div className="kpi-subtext">Enterprise Tenants</div>
                </div>
                <div className="kpi-icon-wrapper"><Users size={24} /></div>
              </div>

              <div className="glass-panel kpi-card green">
                <div>
                  <div className="kpi-title">Module Suite</div>
                  <div className="kpi-value">{moduleCatalog.length} Modules</div>
                  <div className="kpi-subtext">Core · DLP Guard · NetPulse</div>
                </div>
                <div className="kpi-icon-wrapper" style={{ color: '#10b981' }}><Layers size={24} /></div>
              </div>

              <div className="glass-panel kpi-card blue">
                <div>
                  <div className="kpi-title">Licensed Endpoints</div>
                  <div className="kpi-value">{totalLicensedEndpoints}</div>
                  <div className="kpi-subtext">Authorized Workstations</div>
                </div>
                <div className="kpi-icon-wrapper" style={{ color: '#3b82f6' }}><Laptop size={24} /></div>
              </div>

              <div className="glass-panel kpi-card gold">
                <div>
                  <div className="kpi-title">License Authority</div>
                  <div className="kpi-value" style={{ fontSize: '1.15rem' }}>RSA-4096 · SHA-256</div>
                  <div className="kpi-subtext">Cryptographic Offline Signer</div>
                </div>
                <div className="kpi-icon-wrapper" style={{ color: '#f59e0b' }}><ShieldCheck size={24} /></div>
              </div>
            </div>
          </div>
        )}

        {/* WORKSTATION & IDLE MONITORING TAB */}
        {(activeTab === 'workstation_monitoring' || activeTab === 'overview') && (
          <WorkstationMonitoringPanel
            onNavigateToDlp={() => setActiveTab('dlp_security')}
            onNavigateToAdmin={() => setActiveTab('admin_console')}
          />
        )}

        {/* DLP SECURITY TAB */}
        {(activeTab === 'dlp_security' || activeTab === 'live_fleet') && (
          <LiveFleetDlpPanel isReadOnly={!isSuperAdmin} />
        )}

        {/* MODULE 3: ADMIN CONSOLE (CONSOLIDATED HUB) */}
        {activeTab === 'admin_console' && isSuperAdmin && (
          <div>
            <div
              className="admin-subtabs"
              style={{
                display: 'flex',
                gap: '8px',
                marginBottom: '20px',
                flexWrap: 'wrap',
                borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
                paddingBottom: '12px'
              }}
            >
              <button
                type="button"
                className={`btn ${adminSubTab === 'clients' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setAdminSubTab('clients')}
              >
                <Users size={15} /> Clients & Workstations ({clients.length})
              </button>
              <button
                type="button"
                className={`btn ${adminSubTab === 'license_studio' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setAdminSubTab('license_studio')}
              >
                <KeyRound size={15} /> RSA-4096 License Studio
              </button>
              <button
                type="button"
                className={`btn ${adminSubTab === 'users' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setAdminSubTab('users')}
              >
                <UserCheck size={15} /> User Management & RBAC
              </button>
              <button
                type="button"
                className={`btn ${adminSubTab === 'deployments' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setAdminSubTab('deployments')}
              >
                <Server size={15} /> Deployments & Installers
              </button>
              <button
                type="button"
                className={`btn ${adminSubTab === 'module_catalog' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setAdminSubTab('module_catalog')}
              >
                <Boxes size={15} /> Module Catalog ({moduleCatalog.length})
              </button>
              <button
                type="button"
                className={`btn ${adminSubTab === 'grafana_links' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setAdminSubTab('grafana_links')}
              >
                <BarChart3 size={15} /> Grafana Observability Hub
              </button>
            </div>

            {/* Sub-tab 1: Clients & Workstations */}
            {adminSubTab === 'clients' && (
          <div className="glass-panel">
            <div className="section-header">
              <h2 className="section-title"><Users size={18} color="#00f5d4" /> Client Organizations & License Registry</h2>
              <button className="btn btn-primary" onClick={() => setShowOnboardModal(true)}>
                <Plus size={16} /> Onboard New Client
              </button>
            </div>

            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Client Name</th>
                    <th>Client Code</th>
                    <th>Client Password</th>
                    <th>License Period</th>
                    <th>Endpoints</th>
                    <th>Modules</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {clients.map((client) => {
                    const status = getClientStatus(client.endDate);
                    const isRevealed = !!revealedPasswords[client.id];
                    return (
                      <tr key={client.id}>
                        <td style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{client.name}</td>
                        <td className="text-mono" style={{ fontSize: '0.8rem', color: 'var(--cyan-primary)' }}>{client.id}</td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span className="text-mono" style={{ fontSize: '0.78rem' }}>
                              {isRevealed ? client.clientPassword : '••••••••••••'}
                            </span>
                            <button
                              type="button"
                              onClick={() => toggleRevealPassword(client.id)}
                              className="btn btn-secondary"
                              style={{ padding: '4px 6px' }}
                              title={isRevealed ? 'Hide password' : 'Show password'}
                            >
                              {isRevealed ? <EyeOff size={13} /> : <Eye size={13} />}
                            </button>
                          </div>
                        </td>
                        <td className="text-mono" style={{ fontSize: '0.78rem' }}>
                          {client.startDate} → {client.endDate}
                        </td>
                        <td>{client.maxWorkstations}</td>
                        <td>
                          <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                            {client.enabledModules.map((m) => (
                              <span
                                key={m}
                                className={`badge ${
                                  m === 'sparklock_core' ? 'badge-active' : m === 'sparklock_dlp_guard' ? 'badge-info' : 'badge-violet'
                                }`}
                              >
                                {m === 'sparklock_core' ? 'Core' : m === 'sparklock_dlp_guard' ? 'DLP' : 'NetPulse'}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td>
                          <span className={`badge ${status === 'active' ? 'badge-active' : 'badge-expired'}`}>
                            {status === 'active' ? '● Active' : '● Expired'}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '6px' }}>
                            <button
                              className="btn btn-primary"
                              style={{ 
                                padding: '6px 10px', 
                                fontSize: '0.76rem',
                                background: 'linear-gradient(135deg, #00f5d4 0%, #00b4d8 100%)',
                                color: '#041019',
                                fontWeight: 700,
                                border: 'none'
                              }}
                              title={`Download Pre-Licensed 1-Click Installer Bundle (.zip) for ${client.name}`}
                              onClick={async () => {
                                try {
                                  await downloadPreLicensedClientBundle(client, showToast);
                                } catch (err) {
                                  showToast(`Error: ${err.message}`, true);
                                }
                              }}
                            >
                              <Download size={13} /> Installer (.zip)
                            </button>
                            <button
                              className="btn btn-secondary"
                              style={{ padding: '6px 10px', fontSize: '0.76rem' }}
                              onClick={() => openLicenseStudioForClient(client)}
                            >
                              <KeyRound size={13} /> Issue License
                            </button>
                            <button
                              className="btn btn-secondary"
                              style={{ padding: '6px 10px', fontSize: '0.76rem' }}
                              title="Client editing coming in Phase 2"
                              onClick={() => showToast(`Edit modal for ${client.name} scheduled for Phase 2`)}
                            >
                              Edit
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div style={{ marginTop: '20px', padding: '16px', background: 'rgba(0, 245, 212, 0.05)', border: '1px solid rgba(0, 245, 212, 0.25)', borderRadius: '10px' }}>
              <div style={{ fontWeight: 700, color: '#00f5d4', marginBottom: '6px', fontSize: '0.92rem' }}>
                Cross-Platform Agent Deployment (Windows 7/10/11 · Linux · macOS)
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                <strong>Windows 7 SP1+ / 10 / 11:</strong> Extract <code>NiteOps-Agent-Installer.zip</code> and run <code>install-agent.bat</code> (or run <code>NitechSpark.MonitoringAgent.exe</code>).<br />
                <strong>Linux &amp; macOS (.NET 8):</strong> Run <code>bash deploy/cross-platform/install-linux-mac.sh</code> or execute <code>dotnet run -c Release -f net8.0</code> inside <code>src/NitechSpark.MonitoringAgent</code>.
              </div>
            </div>
          </div>
        )}

        {/* Sub-tab 2: License Studio */}
        {adminSubTab === 'license_studio' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.5fr) minmax(0, 1fr)', gap: '20px', alignItems: 'start' }}>
            {/* Left Side: License Builder (60%) */}
            <div className="glass-panel">
              <div className="section-header">
                <h2 className="section-title"><KeyRound size={18} color="#00f5d4" /> Date-to-Date Cryptographic License Studio</h2>
                <span className="badge badge-warning">RSA-4096 PSS</span>
              </div>

              <form onSubmit={handleSignLicense}>
                <div className="form-group">
                  <label className="form-label">Select Client</label>
                  <select
                    className="form-select"
                    value={licenseForm.clientId}
                    onChange={(e) => handleSelectClientForLicense(e.target.value)}
                  >
                    {clients.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.id})
                      </option>
                    ))}
                  </select>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div className="form-group">
                    <label className="form-label">Organization Name</label>
                    <input
                      type="text"
                      className="form-input"
                      value={licenseForm.clientName}
                      onChange={(e) => setLicenseForm((prev) => ({ ...prev, clientName: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Client Code</label>
                    <input
                      type="text"
                      className="form-input text-mono"
                      value={licenseForm.clientId}
                      readOnly
                      style={{ opacity: 0.8 }}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">License Duration Presets</label>
                  <div className="duration-presets">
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
                        className={`preset-btn ${licenseForm.durationPreset === p.id ? 'active' : ''}`}
                        onClick={() => handleDurationPreset(p.id)}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
                  <div className="form-group">
                    <label className="form-label">Start Date</label>
                    <input
                      type="date"
                      className="form-input text-mono"
                      value={licenseForm.startDate}
                      onChange={(e) =>
                        setLicenseForm((prev) => ({ ...prev, durationPreset: 'Custom', startDate: e.target.value }))
                      }
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">End Date</label>
                    <input
                      type="date"
                      className="form-input text-mono"
                      value={licenseForm.endDate}
                      onChange={(e) =>
                        setLicenseForm((prev) => ({ ...prev, durationPreset: 'Custom', endDate: e.target.value }))
                      }
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Max Endpoints</label>
                    <input
                      type="number"
                      min="1"
                      className="form-input"
                      value={licenseForm.maxEndpoints}
                      onChange={(e) => setLicenseForm((prev) => ({ ...prev, maxEndpoints: e.target.value }))}
                      required
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Licensed NiteOps™ Modules</label>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '6px' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.86rem', color: '#34d399', cursor: 'not-allowed' }}>
                      <input type="checkbox" checked disabled />
                      <span>NiteOps™ Core (Workstation & Remote Monitor — Always Included)</span>
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.86rem', color: '#60a5fa', cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={licenseForm.enableDlpGuard}
                        onChange={(e) => setLicenseForm((prev) => ({ ...prev, enableDlpGuard: e.target.checked }))}
                      />
                      <span>NiteOps™ DLP Guard (Clipboard, Web Blocker, USB, Screen Guard)</span>
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.86rem', color: '#a78bfa', cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={licenseForm.enableNetPulse}
                        onChange={(e) => setLicenseForm((prev) => ({ ...prev, enableNetPulse: e.target.checked }))}
                      />
                      <span>NiteOps™ NetPulse (Gateway Latency, Ping & Socket Telemetry)</span>
                    </label>
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={isGenerating}
                  style={{ width: '100%', justifyContent: 'center', padding: '12px' }}
                >
                  {isGenerating ? (
                    <>
                      <RefreshCw size={16} /> Signing RSA-4096 Payload...
                    </>
                  ) : (
                    <>
                      <Lock size={16} /> Generate & Sign License
                    </>
                  )}
                </button>
              </form>
            </div>

            {/* Right Side: License Output (40%) */}
            <div className="glass-panel">
              <div className="section-header">
                <h2 className="section-title"><FileJson size={18} color="#3b82f6" /> Signed License Artifact</h2>
              </div>

              {!generatedLicense ? (
                <div className="info-box" style={{ textAlign: 'center', padding: '36px 16px' }}>
                  <KeyRound size={28} color="#00f5d4" style={{ marginBottom: '10px' }} />
                  <div style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: '6px' }}>
                    Ready to Sign
                  </div>
                  <div>
                    Configure the client, date range, and modules on the left, then click Generate & Sign License.
                  </div>
                </div>
              ) : (
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', fontSize: '0.8rem' }}>
                    <span className="badge badge-active">✓ Signature Valid</span>
                    <span className="text-mono" style={{ color: 'var(--text-muted)' }}>
                      {generatedLicense.license_data.valid_days} days
                    </span>
                  </div>

                  <div className="license-output" style={{ maxHeight: '300px', marginBottom: '14px' }}>
                    {JSON.stringify(generatedLicense, null, 2)}
                  </div>

                  <div style={{ display: 'flex', gap: '10px', marginBottom: '10px' }}>
                    <button type="button" className="btn btn-secondary" style={{ flex: 1, justifyContent: 'center' }} onClick={handleCopyLicense}>
                      {isCopied ? <Check size={15} /> : <Copy size={15} />}
                      {isCopied ? 'Copied!' : 'Copy JSON'}
                    </button>
                    <button type="button" className="btn btn-secondary" style={{ flex: 1, justifyContent: 'center' }} onClick={handleDownloadLicense}>
                      <Download size={15} /> Download .lic
                    </button>
                  </div>
                  <button 
                    type="button" 
                    className="btn btn-primary" 
                    style={{ 
                      width: '100%', 
                      justifyContent: 'center',
                      background: 'linear-gradient(135deg, #00f5d4 0%, #00b4d8 100%)',
                      color: '#041019',
                      fontWeight: 700
                    }} 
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
                  >
                    <Download size={15} /> Download Pre-Licensed Installer (.zip)
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Sub-tab 3: User Management & RBAC */}
        {adminSubTab === 'users' && (
          <UserManagementPanel />
        )}

        {/* Sub-tab 4: Deployments */}
        {adminSubTab === 'deployments' && (
          <div className="glass-panel">
            <div className="section-header">
              <h2 className="section-title"><Server size={18} color="#00f5d4" /> Client Infrastructure & LAN Deployments</h2>
              <a
                href="/NiteOps-Agent-Installer.zip"
                download="NiteOps-Agent-Installer.zip"
                className="btn btn-primary"
                style={{ textDecoration: 'none' }}
              >
                <Download size={15} /> Download NiteOps™ Agent (.zip)
              </a>
            </div>

            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Client</th>
                    <th>Server IP</th>
                    <th>Discovery</th>
                    <th>Prometheus</th>
                    <th>Grafana</th>
                    <th>Network Type</th>
                    <th>Installer URL</th>
                    <th>Reachability Test</th>
                  </tr>
                </thead>
                <tbody>
                  {clients.map((client) => {
                    const test = testStatus[client.id];
                    return (
                      <tr key={client.id}>
                        <td style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{client.name}</td>
                        <td className="text-mono">{client.serverIp}</td>
                        <td className="text-mono">:{client.discoveryPort}</td>
                        <td className="text-mono">:{client.prometheusPort}</td>
                        <td className="text-mono">:{client.grafanaPort}</td>
                        <td>{client.networkType}</td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <code style={{ fontSize: '0.73rem', color: 'var(--cyan-primary)' }}>
                              {client.installerUrl}
                            </code>
                            <button
                              type="button"
                              className="btn btn-secondary"
                              style={{ padding: '4px 7px' }}
                              onClick={() => copyTextToClipboard(client.installerUrl, client.id)}
                            >
                              {copiedSnippet === client.id ? <Check size={12} /> : <Copy size={12} />}
                            </button>
                          </div>
                        </td>
                        <td>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                            <button
                              type="button"
                              className="btn btn-secondary"
                              style={{ padding: '6px 10px', fontSize: '0.76rem' }}
                              onClick={() => testServerReachability(client)}
                              disabled={test?.loading}
                            >
                              <RefreshCw size={13} /> {test?.loading ? 'Testing...' : 'Test Reachability'}
                            </button>
                            {test && (
                              <span
                                style={{
                                  fontSize: '0.72rem',
                                  color: test.success ? '#34d399' : '#fbbf24'
                                }}
                              >
                                {test.message}
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div style={{ marginTop: '20px', padding: '16px', background: 'rgba(0, 245, 212, 0.05)', border: '1px solid rgba(0, 245, 212, 0.25)', borderRadius: '10px' }}>
              <div style={{ fontWeight: 700, color: '#00f5d4', marginBottom: '6px', fontSize: '0.92rem' }}>
                Cross-Platform Agent Deployment (Windows 7/10/11 · Linux · macOS)
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                <strong>Windows 7 SP1+ / 10 / 11:</strong> Extract <code>NiteOps-Agent-Installer.zip</code> and run <code>install-agent.bat</code> (or run <code>NitechSpark.MonitoringAgent.exe</code>).<br />
                <strong>Linux &amp; macOS (.NET 8):</strong> Run <code>bash deploy/cross-platform/install-linux-mac.sh</code> or execute <code>dotnet run -c Release -f net8.0</code> inside <code>src/NitechSpark.MonitoringAgent</code>.
              </div>
            </div>
          </div>
        )}

        {/* Sub-tab 5: Module Catalog */}
        {adminSubTab === 'module_catalog' && (
          <div>
            <div className="section-header">
              <h2 className="section-title"><Boxes size={18} color="#00f5d4" /> NiteOps™ Agent Module Catalog</h2>
              {isSuperAdmin && (
                <button className="btn btn-primary" onClick={() => setShowAddAgentModal(true)}>
                  <Plus size={16} /> Register Module
                </button>
              )}
            </div>

            <div className="module-grid">
              {moduleCatalog.map((mod) => (
                <div key={mod.id} className={`module-card ${mod.theme}`}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px' }}>
                    <span
                      className={`badge ${
                        mod.theme === 'green' ? 'badge-active' : mod.theme === 'blue' ? 'badge-info' : 'badge-violet'
                      }`}
                    >
                      {mod.statusBadge}
                    </span>
                    <span className="text-mono" style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      v{mod.version}
                    </span>
                  </div>

                  <h3 style={{ margin: '6px 0 4px 0', fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                    {mod.name}
                  </h3>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: '10px' }}>
                    Job: <span className="text-mono">{mod.job}</span> · Port <span className="text-mono">:{mod.defaultPort}</span>
                  </div>

                  <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5, margin: '0 0 12px 0' }}>
                    {mod.description}
                  </p>

                  <ul className="feature-list" style={{ marginBottom: '16px' }}>
                    {mod.features.map((feat, idx) => (
                      <li key={idx}>{feat}</li>
                    ))}
                  </ul>

                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ width: '100%', justifyContent: 'center', fontSize: '0.78rem' }}
                    onClick={() => copyIntegrationPrompt(mod)}
                  >
                    {copiedPromptId === mod.id ? <Check size={14} /> : <Terminal size={14} />}
                    {copiedPromptId === mod.id ? 'Integration Spec Copied!' : 'Copy Integration Spec'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Sub-tab 6: Grafana Observability Hub */}
        {adminSubTab === 'grafana_links' && (
          <div>
            <div className="section-header">
              <h2 className="section-title"><BarChart3 size={18} color="#00f5d4" /> Observability Stack — Live Intelligence Links</h2>
            </div>

            <div className="info-box" style={{ marginBottom: '20px' }}>
              Grafana and Prometheus run as an independent, dedicated stack. The NiteOps™ Portal deep-links to your dashboards and never replaces them.
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '16px', marginBottom: '20px' }}>
              {[
                {
                  title: 'Grafana Main Dashboard',
                  url: 'http://10.252.1.189:3000',
                  desc: 'Main observability UI. Login and browse all dashboards.',
                  icon: <BarChart3 size={22} color="#00f5d4" />
                },
                {
                  title: 'Endpoint & Remote Session Dashboard',
                  url: 'http://10.252.1.189:3000/d/partum_ultraviewer_monitor',
                  desc: 'Windows idle, UltraViewer session, hardware telemetry.',
                  icon: <Laptop size={22} color="#10b981" />
                },
                {
                  title: 'Prometheus Targets',
                  url: 'http://10.252.1.189:9090/targets',
                  desc: 'Live scrape targets — Win7 (10.252.1.110:9182) + Win11 (10.252.1.221:9182)',
                  icon: <Server size={22} color="#3b82f6" />
                },
                {
                  title: 'Prometheus Query Explorer',
                  url: 'http://10.252.1.189:9090',
                  desc: 'Raw PromQL query interface.',
                  icon: <Network size={22} color="#8b5cf6" />
                }
              ].map((link) => (
                <div key={link.url} className="grafana-link-card">
                  <div style={{ display: 'flex', gap: '14px', alignItems: 'flex-start' }}>
                    <div style={{ marginTop: '2px' }}>{link.icon}</div>
                    <div>
                      <div style={{ fontWeight: 700, color: 'var(--text-primary)', marginBottom: '4px' }}>{link.title}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>{link.desc}</div>
                      <div className="text-mono" style={{ fontSize: '0.73rem', color: 'var(--cyan-primary)' }}>{link.url}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{ flexShrink: 0 }}
                    onClick={() => window.open(link.url, '_blank', 'noopener,noreferrer')}
                  >
                    Open <ExternalLink size={14} />
                  </button>
                </div>
              ))}
            </div>

            <div className="info-box">
              <strong>Grafana Dashboard JSON:</strong>{' '}
              <code className="text-mono" style={{ color: 'var(--cyan-primary)' }}>deploy/grafana/dashboard.json</code> — Import this file into any Grafana instance to restore the full NiteOps™ dashboard.
            </div>
          </div>
        )}
      </div>
    )}
  </main>

      {/* Footer */}
      <footer
        style={{
          padding: '16px 24px',
          textAlign: 'center',
          fontSize: '0.75rem',
          color: 'var(--text-muted)',
          borderTop: '1px solid var(--border-subtle)'
        }}
      >
        © 2026 NSK Groups · NitechSpark Division · NiteOps™ Enterprise · All Rights Reserved
      </footer>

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
            <form onSubmit={handlePasswordChange}>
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
              {pwdModalMsg.text && (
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
              <li>Local Prometheus & Grafana Stack Ownership</li>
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
              <h3 className="modal-title">Onboard New Client Tenant</h3>
              <button className="btn btn-secondary" style={{ padding: '6px' }} onClick={() => setShowOnboardModal(false)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleOnboardSubmit}>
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
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.84rem', color: '#34d399' }}>
                    <input type="checkbox" checked disabled /> NiteOps™ Core
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.84rem', color: '#60a5fa' }}>
                    <input
                      type="checkbox"
                      checked={onboardForm.enableDlpGuard}
                      onChange={(e) => setOnboardForm((prev) => ({ ...prev, enableDlpGuard: e.target.checked }))}
                    />
                    NiteOps™ DLP Guard
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.84rem', color: '#a78bfa' }}>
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
                <Plus size={16} /> Register Client Tenant
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Add Agent Module Modal */}
      {showAddAgentModal && (
        <div className="modal-overlay" onClick={() => setShowAddAgentModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Register Custom NiteOps™ Module</h3>
              <button className="btn btn-secondary" style={{ padding: '6px' }} onClick={() => setShowAddAgentModal(false)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleAddAgentSubmit}>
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
