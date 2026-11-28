import React, { useState, useEffect, useCallback } from 'react';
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
import EnterpriseLayout from './components/layout/EnterpriseLayout';
import CommandCenter from './components/command-center/CommandCenter';
import ItInfrastructureModule from './components/modules/ItInfrastructureModule';
import NetworkOperationsModule from './components/modules/NetworkOperationsModule';
import SecurityOperationsModule from './components/modules/SecurityOperationsModule';
import FleetManagementModule from './components/modules/FleetManagementModule';
import GovernanceModule from './components/modules/GovernanceModule';
import ObservabilityModule from './components/modules/ObservabilityModule';
import ServiceDeskObservabilityModule from './components/modules/ServiceDeskObservabilityModule';
import EndpointObservabilityModule from './components/modules/EndpointObservabilityModule';
import SystemSettingsModule from './components/modules/SystemSettingsModule';
import LiveFleetDlpPanel from './components/LiveFleetDlpPanel';
import { signLicense, downloadLicenseFile, downloadPreLicensedClientBundle } from './services/cryptoService';
import { probeEndpointAgent } from './services/telemetryService';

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

  // Enterprise Layout Active Route
  const [activeRoute, setActiveRoute] = useState('command_center');
  const [selectedOrgId, setSelectedOrgId] = useState('NSK-GROUPS-001');
  const [searchQuery, setSearchQuery] = useState('');
  const [toastMessage, setToastMessage] = useState('');

  // Core Data State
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

  const [endpoints, setEndpoints] = useState(() => {
    try {
      const saved = localStorage.getItem('nsk_endpoints_v2');
      return saved ? JSON.parse(saved) : DEFAULT_ENDPOINTS;
    } catch {
      return DEFAULT_ENDPOINTS;
    }
  });

  const [policy, setPolicy] = useState(() => {
    try {
      const saved = localStorage.getItem('nsk_dlp_policy_v2');
      return saved ? JSON.parse(saved) : DEFAULT_POLICY;
    } catch {
      return DEFAULT_POLICY;
    }
  });

  const [telemetryMap, setTelemetryMap] = useState({});
  const [incidents, setIncidents] = useState([]);
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    localStorage.setItem('nsk_clients_v2', JSON.stringify(clients));
  }, [clients]);

  useEffect(() => {
    localStorage.setItem('nsk_modules_v2', JSON.stringify(moduleCatalog));
  }, [moduleCatalog]);

  useEffect(() => {
    localStorage.setItem('nsk_endpoints_v2', JSON.stringify(endpoints));
  }, [endpoints]);

  useEffect(() => {
    localStorage.setItem('nsk_dlp_policy_v2', JSON.stringify(policy));
  }, [policy]);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3500);
  };

  // Telemetry Polling Function
  const pollAllEndpoints = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const results = await Promise.all(
        endpoints.map(async (ep) => {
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
              endpointLabel: ep.label,
              module: 'Core',
              message: `Idle threshold exceeded during active remote session (${Math.round(d.core.idleSeconds)}s)`,
              severity: 'WARNING'
            });
          }
          if (d.dlpGuard?.screenCaptureDetected) {
            newEvents.push({
              id: `${ep.id}-cap-${Date.now()}`,
              time: new Date().toLocaleTimeString(),
              endpointLabel: ep.label,
              module: 'DLP Guard',
              message: d.dlpGuard.lastPolicyEvent || 'Screen capture tool detected',
              severity: 'DANGER'
            });
          }
          if (d.dlpGuard?.processViolationsTotal > 0) {
            newEvents.push({
              id: `${ep.id}-proc-${Date.now()}`,
              time: new Date().toLocaleTimeString(),
              endpointLabel: ep.label,
              module: 'DLP Guard',
              message: d.dlpGuard.lastPolicyEvent || `Terminated blacklisted process (Violations: ${d.dlpGuard.processViolationsTotal})`,
              severity: 'DANGER'
            });
          }
          if (d.dlpGuard?.fileTransferBlockActive) {
            newEvents.push({
              id: `${ep.id}-xfer-${Date.now()}`,
              time: new Date().toLocaleTimeString(),
              endpointLabel: ep.label,
              module: 'DLP Guard',
              message: d.dlpGuard.lastPolicyEvent || 'Blocked remote file transfer window',
              severity: 'WARNING'
            });
          }
          if (d.dlpGuard?.clipboardLockdownActive) {
            newEvents.push({
              id: `${ep.id}-clip-${Date.now()}`,
              time: new Date().toLocaleTimeString(),
              endpointLabel: ep.label,
              module: 'DLP Guard',
              message: `Clipboard lockdown enforcing (${d.dlpGuard.activeRemoteApp || 'UltraViewer'}) · Clears: ${d.dlpGuard.clipboardClearedTotal || 0}`,
              severity: 'INFO'
            });
          }
          if (d.dlpGuard?.usbMassStorageBlocked) {
            newEvents.push({
              id: `${ep.id}-usb-${Date.now()}`,
              time: new Date().toLocaleTimeString(),
              endpointLabel: ep.label,
              module: 'DLP Guard',
              message: 'USB Mass Storage blocked (USBSTOR=4)',
              severity: 'WARNING'
            });
          }
          if (d.netPulse?.packetLossPercent > 0) {
            newEvents.push({
              id: `${ep.id}-net-${Date.now()}`,
              time: new Date().toLocaleTimeString(),
              endpointLabel: ep.label,
              module: 'NetPulse',
              message: `Packet loss detected: ${d.netPulse.packetLossPercent}%`,
              severity: 'WARNING'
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
              (m) => m.endpointLabel === ev.endpointLabel && m.module === ev.module && m.message === ev.message
            );
            if (idx >= 0) {
              const existing = merged[idx];
              merged.splice(idx, 1);
              merged.unshift({ ...existing, time: ev.time });
            } else {
              merged.unshift(ev);
            }
          }
          return merged.slice(0, 40);
        });
      }
    } catch {
      // ignore
    } finally {
      setIsRefreshing(false);
    }
  }, [endpoints]);

  useEffect(() => {
    pollAllEndpoints();
    const interval = setInterval(pollAllEndpoints, 6000);
    return () => clearInterval(interval);
  }, [pollAllEndpoints]);

  // Modals State
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [currentPwdInput, setCurrentPwdInput] = useState('');
  const [newPwdInput, setNewPwdInput] = useState('');
  const [pwdModalMsg, setPwdModalMsg] = useState({ text: '', isError: false });

  const [showPrivacyModal, setShowPrivacyModal] = useState(false);
  const [showOnboardModal, setShowOnboardModal] = useState(false);
  const [showAddModuleModal, setShowAddModuleModal] = useState(false);
  const [revealedPasswords, setRevealedPasswords] = useState({});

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

  const [testStatus, setTestStatus] = useState({});
  const [copiedPromptId, setCopiedPromptId] = useState('');

  // Auth Handlers
  const handleLogin = (e) => {
    e.preventDefault();
    setAuthError('');

    if (loginRoleTab === 'superadmin') {
      if (adminPasswordInput === getStoredAdminPassword()) {
        sessionStorage.setItem('nsk_role', 'superadmin');
        sessionStorage.removeItem('nsk_client_id');
        setRole('superadmin');
        setActiveRoute('command_center');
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
        setActiveRoute('command_center');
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
      enableDlpGuard: c.enabledModules?.includes('sparklock_dlp_guard'),
      enableNetPulse: c.enabledModules?.includes('sparklock_netpulse')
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
      enableDlpGuard: client.enabledModules?.includes('sparklock_dlp_guard'),
      enableNetPulse: client.enabledModules?.includes('sparklock_netpulse')
    });
    setGeneratedLicense(null);
    setActiveRoute('license_studio');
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
      installerUrl: '/NiteOps-Agent-Installer.zip',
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
    showToast(`Onboarded organization: ${newClient.name} (${newClient.id})`);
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
    setShowAddModuleModal(false);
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

  const testServerReachability = async (client) => {
    setTestStatus((prev) => ({
      ...prev,
      [client.id]: { loading: true, message: 'Testing reachability...' }
    }));

    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 2000);
      await fetch(`http://${client.serverIp}:${client.discoveryPort}/api/status`, {
        mode: 'no-cors',
        signal: controller.signal
      });
      clearTimeout(timer);
      setTestStatus((prev) => ({
        ...prev,
        [client.id]: { loading: false, success: true, message: `Reachable (LAN)` }
      }));
    } catch {
      setTestStatus((prev) => ({
        ...prev,
        [client.id]: {
          loading: false,
          success: false,
          message: `Unreachable from this browser`
        }
      }));
    }
  };

  const toggleRevealPassword = (clientId) => {
    setRevealedPasswords((prev) => ({
      ...prev,
      [clientId]: !prev[clientId]
    }));
  };

  const copyIntegrationPrompt = (mod) => {
    const promptText = `
=== NiteOps™ Custom Module Integration Spec ===
Module: ${mod.name} (Job: ${mod.job})
Category: ${mod.category}
Default Exporter Port: :${mod.defaultPort}
Metrics Path: /metrics
Description: ${mod.description}

Required Integration Tasks:
1. Expose Prometheus metrics on port :${mod.defaultPort}/metrics using standard client library.
2. Implement LAN auto-discovery heartbeat POST to http://10.252.1.189:8088/api/register every 60s.
3. Validate offline RSA-4096 license using public key authority.
`.trim();

    navigator.clipboard.writeText(promptText);
    setCopiedPromptId(mod.id);
    setTimeout(() => setCopiedPromptId(''), 2500);
    showToast(`Copied integration prompt for ${mod.name}`);
  };

  // =========================================================================
  // AUTHENTICATION SCREEN (LOGIN GATEWAY)
  // =========================================================================
  if (!role) {
    return (
      <div className="login-container" style={{ background: '#080F1C' }}>
        <div className="login-card" style={{ background: '#14243A', border: '1px solid #24364D' }}>
          <div style={{ textAlign: 'center', marginBottom: '24px' }}>
            <BrandLogo size={68} />
            <h1
              className="brand-title"
              style={{ fontSize: '1.9rem', fontWeight: 800, marginTop: '12px', color: '#F1F5F9' }}
            >
              <span style={{ color: '#F1F5F9' }}>Nite</span>
              <span style={{ color: '#00D6D0' }}>Ops</span>
              <span style={{ fontSize: '0.85rem', verticalAlign: 'super', opacity: 0.75, marginLeft: '2px' }}>
                ™
              </span>
            </h1>
            <p className="brand-subtitle" style={{ color: '#94A3B8' }}>
              Enterprise Control Suite · NSK Groups
            </p>
          </div>

          {/* Role Selector Tabs */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: '6px',
              marginBottom: '20px',
              padding: '4px',
              background: '#0B1423',
              borderRadius: '10px',
              border: '1px solid #24364D'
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
                  transition: 'all 0.18s',
                  background: loginRoleTab === item.key ? 'rgba(0, 214, 208, 0.16)' : 'transparent',
                  color: loginRoleTab === item.key ? '#00D6D0' : '#64748B'
                }}
              >
                {item.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleLogin}>
            {loginRoleTab === 'superadmin' && (
              <div className="form-group" style={{ textAlign: 'left' }}>
                <label className="form-label" style={{ color: '#94A3B8' }}>Super Admin Master Password</label>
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
                  <label className="form-label" style={{ color: '#94A3B8' }}>Operator Username</label>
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
                  <label className="form-label" style={{ color: '#94A3B8' }}>Operator Password</label>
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
                  <label className="form-label" style={{ color: '#94A3B8' }}>Organization Client Code</label>
                  <input
                    type="text"
                    className="form-input text-mono"
                    placeholder="e.g. NSK-GROUPS-001"
                    value={clientCodeInput}
                    onChange={(e) => setClientCodeInput(e.target.value)}
                    autoFocus
                    required
                  />
                </div>
                <div className="form-group" style={{ textAlign: 'left' }}>
                  <label className="form-label" style={{ color: '#94A3B8' }}>Client Password</label>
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
                  color: '#EF4444',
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
              style={{
                width: '100%',
                justifyContent: 'center',
                padding: '12px',
                background: 'linear-gradient(135deg, #00D6D0 0%, #00B4D8 100%)',
                color: '#080F1C',
                fontWeight: 700
              }}
            >
              <Unlock size={16} /> Authenticate Session
            </button>
          </form>

          <div style={{ marginTop: '22px', fontSize: '0.74rem', color: '#64748B', textAlign: 'center' }}>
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

    return (
      <div style={{ minHeight: '100vh', background: '#080F1C', color: '#F1F5F9' }}>
        <header
          style={{
            height: '64px',
            background: '#0B1423',
            borderBottom: '1px solid #24364D',
            padding: '0 24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <BrandLogo size={38} />
            <div>
              <div style={{ fontSize: '1.2rem', fontWeight: 800 }}>
                <span style={{ color: '#F1F5F9' }}>Nite</span>
                <span style={{ color: '#00D6D0' }}>Ops</span>™ Client Portal
              </div>
              <div style={{ fontSize: '0.7rem', color: '#64748B' }}>
                {myClient.name} · Enterprise Tenant Control
              </div>
            </div>
          </div>

          <button
            onClick={handleLogout}
            style={{
              padding: '6px 12px',
              fontSize: '0.78rem',
              background: '#14243A',
              border: '1px solid #24364D',
              borderRadius: '6px',
              color: '#94A3B8',
              cursor: 'pointer'
            }}
          >
            <LogOut size={14} /> Exit
          </button>
        </header>

        <main style={{ padding: '24px 28px' }}>
          <LiveFleetDlpPanel isReadOnly={true} scopedClient={myClient} />
        </main>
      </div>
    );
  }

  // =========================================================================
  // SUPER ADMIN & OPERATOR PORTAL (ENTERPRISE SHELL)
  // =========================================================================
  const currentOrg = clients.find((c) => c.id === selectedOrgId) || clients[0];

  return (
    <EnterpriseLayout
      activeRoute={activeRoute}
      onRouteChange={setActiveRoute}
      role={role}
      clients={clients}
      selectedOrgId={selectedOrgId}
      onSelectOrg={setSelectedOrgId}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      incidents={incidents}
      onLogout={handleLogout}
      toastMessage={toastMessage}
      showPasswordModal={showPasswordModal}
      setShowPasswordModal={setShowPasswordModal}
      onPasswordChange={handlePasswordChange}
      currentPwdInput={currentPwdInput}
      setCurrentPwdInput={setCurrentPwdInput}
      newPwdInput={newPwdInput}
      setNewPwdInput={setNewPwdInput}
      pwdModalMsg={pwdModalMsg}
      showPrivacyModal={showPrivacyModal}
      setShowPrivacyModal={setShowPrivacyModal}
      showOnboardModal={showOnboardModal}
      setShowOnboardModal={setShowOnboardModal}
      onOnboardSubmit={handleOnboardSubmit}
      onboardForm={onboardForm}
      setOnboardForm={setOnboardForm}
      showAddModuleModal={showAddModuleModal}
      setShowAddModuleModal={setShowAddModuleModal}
      onAddModuleSubmit={handleAddAgentSubmit}
      agentForm={agentForm}
      setAgentForm={setAgentForm}
    >
      {/* 1. COMMAND CENTER (HOMEPAGE OPERATIONAL SOC/NOC) */}
      {activeRoute === 'command_center' && (
        <CommandCenter
          currentOrg={currentOrg}
          endpoints={endpoints}
          telemetryMap={telemetryMap}
          incidents={incidents}
          policy={policy}
          onRefresh={pollAllEndpoints}
          isRefreshing={isRefreshing}
          onNavigateToRoute={setActiveRoute}
        />
      )}

      {/* 2. IT INFRASTRUCTURE */}
      {activeRoute === 'it_infrastructure' && (
        <ItInfrastructureModule
          onNavigateToDlp={() => setActiveRoute('dlp_security')}
          onNavigateToAdmin={() => setActiveRoute('license_studio')}
        />
      )}

      {/* 3. NETWORK OPERATIONS */}
      {activeRoute === 'network_ops' && (
        <NetworkOperationsModule
          endpoints={endpoints}
          telemetryMap={telemetryMap}
          onRefresh={pollAllEndpoints}
          isRefreshing={isRefreshing}
        />
      )}

      {/* 4. DLP & SECURITY */}
      {activeRoute === 'dlp_security' && (
        <LiveFleetDlpPanel
          isReadOnly={role !== 'superadmin'}
          endpoints={endpoints}
          setEndpoints={setEndpoints}
          policy={policy}
          setPolicy={setPolicy}
          telemetryMap={telemetryMap}
          setTelemetryMap={setTelemetryMap}
          incidents={incidents}
          setIncidents={setIncidents}
        />
      )}

      {/* 5. SECURITY OPERATIONS (SOC) */}
      {activeRoute === 'security_ops' && (
        <SecurityOperationsModule
          incidents={incidents}
          onClearIncidents={() => setIncidents([])}
        />
      )}

      {/* 6. FLEET MANAGEMENT */}
      {activeRoute === 'fleet_management' && (
        <FleetManagementModule
          clients={clients}
          endpoints={endpoints}
          telemetryMap={telemetryMap}
          onOpenOnboardModal={() => setShowOnboardModal(true)}
          showToast={showToast}
          testStatus={testStatus}
          onTestReachability={testServerReachability}
          onCopyText={(text, id) => navigator.clipboard.writeText(text)}
        />
      )}

      {/* 7. GOVERNANCE: LICENSE STUDIO */}
      {activeRoute === 'license_studio' && (
        <GovernanceModule
          subView="license_studio"
          clients={clients}
          moduleCatalog={moduleCatalog}
          licenseForm={licenseForm}
          onLicenseFormChange={setLicenseForm}
          onSelectClientForLicense={handleSelectClientForLicense}
          onDurationPreset={handleDurationPreset}
          onSignLicense={handleSignLicense}
          isGenerating={isGenerating}
          generatedLicense={generatedLicense}
          isCopied={isCopied}
          onCopyLicense={handleCopyLicense}
          onDownloadLicense={handleDownloadLicense}
          showToast={showToast}
          onOpenOnboardModal={() => setShowOnboardModal(true)}
          onOpenAddModuleModal={() => setShowAddModuleModal(true)}
          revealedPasswords={revealedPasswords}
          onToggleRevealPassword={toggleRevealPassword}
          copiedPromptId={copiedPromptId}
          onCopyIntegrationPrompt={copyIntegrationPrompt}
          openLicenseStudioForClient={openLicenseStudioForClient}
        />
      )}

      {/* 8. GOVERNANCE: USER MANAGEMENT */}
      {activeRoute === 'user_management' && (
        <GovernanceModule subView="user_management" />
      )}

      {/* 9. GOVERNANCE: ORGANIZATIONS */}
      {activeRoute === 'org_management' && (
        <GovernanceModule
          subView="org_management"
          clients={clients}
          moduleCatalog={moduleCatalog}
          licenseForm={licenseForm}
          onLicenseFormChange={setLicenseForm}
          onSelectClientForLicense={handleSelectClientForLicense}
          onDurationPreset={handleDurationPreset}
          onSignLicense={handleSignLicense}
          isGenerating={isGenerating}
          generatedLicense={generatedLicense}
          isCopied={isCopied}
          onCopyLicense={handleCopyLicense}
          onDownloadLicense={handleDownloadLicense}
          showToast={showToast}
          onOpenOnboardModal={() => setShowOnboardModal(true)}
          onOpenAddModuleModal={() => setShowAddModuleModal(true)}
          revealedPasswords={revealedPasswords}
          onToggleRevealPassword={toggleRevealPassword}
          copiedPromptId={copiedPromptId}
          onCopyIntegrationPrompt={copyIntegrationPrompt}
          openLicenseStudioForClient={openLicenseStudioForClient}
        />
      )}

      {/* 10. GOVERNANCE: MODULE CATALOG */}
      {activeRoute === 'module_management' && (
        <GovernanceModule
          subView="module_management"
          clients={clients}
          moduleCatalog={moduleCatalog}
          licenseForm={licenseForm}
          onLicenseFormChange={setLicenseForm}
          onSelectClientForLicense={handleSelectClientForLicense}
          onDurationPreset={handleDurationPreset}
          onSignLicense={handleSignLicense}
          isGenerating={isGenerating}
          generatedLicense={generatedLicense}
          isCopied={isCopied}
          onCopyLicense={handleCopyLicense}
          onDownloadLicense={handleDownloadLicense}
          showToast={showToast}
          onOpenOnboardModal={() => setShowOnboardModal(true)}
          onOpenAddModuleModal={() => setShowAddModuleModal(true)}
          revealedPasswords={revealedPasswords}
          onToggleRevealPassword={toggleRevealPassword}
          copiedPromptId={copiedPromptId}
          onCopyIntegrationPrompt={copyIntegrationPrompt}
          openLicenseStudioForClient={openLicenseStudioForClient}
        />
      )}

      {/* 11. OBSERVABILITY: SERVICE DESK (PHASE 3) */}
      {activeRoute === 'service_desk_observability' && (
        <ServiceDeskObservabilityModule
          subView="overview"
          role={role}
          selectedOrgId={selectedOrgId}
          clients={clients}
          onSelectOrg={setSelectedOrgId}
        />
      )}

      {/* 12. OBSERVABILITY: ENDPOINT & DEPLOYMENT (PHASE 4) */}
      {activeRoute === 'endpoint_observability' && (
        <EndpointObservabilityModule
          subView="overview"
          role={role}
          selectedOrgId={selectedOrgId}
          clients={clients}
          onSelectOrg={setSelectedOrgId}
        />
      )}

      {/* 12. OBSERVABILITY: GRAFANA */}
      {activeRoute === 'observability_grafana' && (
        <ObservabilityModule subView="grafana" />
      )}

      {/* 12. OBSERVABILITY: PROMETHEUS */}
      {activeRoute === 'observability_prometheus' && (
        <ObservabilityModule subView="prometheus" />
      )}

      {/* 13. OBSERVABILITY: EXPORTER HEALTH */}
      {activeRoute === 'observability_exporter' && (
        <ObservabilityModule subView="exporter" />
      )}

      {/* 14. OBSERVABILITY: METRICS EXPLORER */}
      {activeRoute === 'observability_explorer' && (
        <ObservabilityModule subView="explorer" />
      )}

      {/* 15. SYSTEM: SETTINGS */}
      {activeRoute === 'system_settings' && (
        <SystemSettingsModule
          subView="settings"
          onOpenPasswordModal={() => setShowPasswordModal(true)}
        />
      )}

      {/* 16. SYSTEM: INTEGRATIONS */}
      {activeRoute === 'system_integrations' && (
        <SystemSettingsModule subView="integrations" />
      )}

      {/* 17. SYSTEM: LOGS */}
      {activeRoute === 'system_logs' && (
        <SystemSettingsModule subView="logs" />
      )}
    </EnterpriseLayout>
  );
}
