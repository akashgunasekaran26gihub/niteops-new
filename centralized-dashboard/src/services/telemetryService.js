/**
 * NSK SentriGrid™ Live Telemetry & Discovery Polling Service
 * Fetches live /api/status from SentriGrid Endpoint Agents (:9182)
 * and /api/status from the LAN Discovery Hub (:8088).
 */

function toCamelCaseKeys(obj) {
  if (Array.isArray(obj)) return obj.map(toCamelCaseKeys);
  if (obj && typeof obj === 'object') {
    return Object.fromEntries(
      Object.entries(obj).map(([k, v]) => [
        k.charAt(0).toLowerCase() + k.slice(1),
        toCamelCaseKeys(v)
      ])
    );
  }
  return obj;
}

export async function probeEndpointAgent(endpointUrl, timeoutMs = 5000) {
  const cleanUrl = endpointUrl.replace(/\/+$/, '');
  const url = cleanUrl.endsWith('/api/status') ? cleanUrl : `${cleanUrl}/api/status`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, { mode: 'cors', signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) {
      return { online: false, url: cleanUrl, error: `HTTP ${res.status}` };
    }
    const raw = await res.json();
    const data = toCamelCaseKeys(raw);
    return { online: true, url: cleanUrl, data };
  } catch (err) {
    clearTimeout(timer);
    return {
      online: false,
      url: cleanUrl,
      error: err.name === 'AbortError' ? 'Timeout (5.0s)' : 'Unreachable from browser (LAN/CORS)'
    };
  }
}

export async function probeDiscoveryHub(serverIp, discoveryPort = 8088, timeoutMs = 2500) {
  const url = `http://${serverIp}:${discoveryPort}/api/status`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, { mode: 'cors', signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) {
      return { online: false, error: `Discovery Hub returned HTTP ${res.status}` };
    }
    const data = await res.json();
    return { online: true, data };
  } catch (err) {
    clearTimeout(timer);
    return {
      online: false,
      error: err.name === 'AbortError' ? 'Timeout (2.5s)' : `Cannot reach ${url} from this network`
    };
  }
}

export async function pushPolicyToAgent(endpointUrl, policy, discoveryIp = '10.252.1.189', prometheusPort = 9090, timeoutMs = 3000) {
  const cleanUrl = endpointUrl.replace(/\/+$/, '');
  const url = `${cleanUrl}/api/policy`;

  const payload = {
    dlpGuard: {
      Enabled: policy.dlpEnabled,
      BlockClipboardDuringRemoteSession: policy.blockClipboardDuringRemote,
      BlockRemoteFileTransfer: policy.blockRemoteFileTransfer ?? true,
      EnforceCorporateWallpaper: policy.enforceWallpaper,
      CorporateWallpaperPath: policy.wallpaperPath || '',
      BlockUsbMassStorage: policy.blockUsb,
      MonitorScreenCaptureTools: policy.monitorScreenCapture,
      EnforceProcessBlacklist: policy.enforceProcessBlacklist,
      BlacklistedProcesses: (policy.blacklistedProcesses || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      BlockWebDomains: policy.blockWebDomains ?? false,
      BlockedWebDomains: (policy.blockedWebDomains || '')
        .split(/[\n,]/)
        .map((s) => s.trim())
        .filter(Boolean),
      RemoteDesktopProcesses: [
        'UltraViewer_Desktop',
        'UltraViewer_Service',
        'AnyDesk',
        'TeamViewer'
      ]
    },
    netPulse: {
      Enabled: policy.netPulseEnabled,
      PingTargets: (policy.pingTargets || '8.8.8.8')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      PingTimeoutMs: 1500,
      TcpProbeTargets: [`${discoveryIp}:${prometheusPort}`]
    }
  };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, {
      method: 'POST',
      mode: 'cors',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal
    });
    clearTimeout(timer);
    if (!res.ok) {
      return { success: false, url: cleanUrl, error: `HTTP ${res.status}` };
    }
    return { success: true, url: cleanUrl };
  } catch (err) {
    clearTimeout(timer);
    return { success: false, url: cleanUrl, error: err.name === 'AbortError' ? 'Timeout' : 'Unreachable' };
  }
}

export async function pushUpdateToAgent(endpointUrl, packageUrl, version = '2.0.1', timeoutMs = 4000) {
  const cleanUrl = endpointUrl.replace(/\/+$/, '');
  const url = `${cleanUrl}/api/update`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, {
      method: 'POST',
      mode: 'cors',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ packageUrl, version }),
      signal: controller.signal
    });
    clearTimeout(timer);
    if (!res.ok) {
      return { success: false, url: cleanUrl, error: `HTTP ${res.status}` };
    }
    return { success: true, url: cleanUrl };
  } catch (err) {
    clearTimeout(timer);
    return { success: false, url: cleanUrl, error: err.name === 'AbortError' ? 'Timeout' : 'Unreachable' };
  }
}

export function formatBytesPerSec(bps) {
  if (!bps || bps < 0) return '0 B/s';
  if (bps < 1024) return `${bps.toFixed(0)} B/s`;
  if (bps < 1024 * 1024) return `${(bps / 1024).toFixed(1)} KB/s`;
  return `${(bps / (1024 * 1024)).toFixed(2)} MB/s`;
}

export function buildAgentPolicyConfig({
  discoveryIp = '10.252.1.189',
  discoveryPort = 8088,
  prometheusPort = 9090,
  policy
}) {
  return {
    Logging: {
      LogLevel: {
        Default: 'Information',
        'Microsoft.Hosting.Lifetime': 'Information',
        'NitechSpark.MonitoringAgent': 'Debug'
      }
    },
    MonitoringAgent: {
      Port: 9182,
      HostBinding: '*',
      AllowedSubnets: [
        '127.0.0.1/32',
        '::1/128',
        '10.0.0.0/8',
        '172.16.0.0/12',
        '192.168.0.0/16'
      ],
      IdleThresholdSeconds: 300,
      PollingIntervalSeconds: 5,
      AlertCooldownSeconds: 120,
      HostIdentifier: '',
      EnvironmentName: 'production',
      CustomUltraViewerPath: '',
      EnforceIpAllowlist: true,
      AutoRegistrationEnabled: true,
      DiscoveryServerUrl: `http://${discoveryIp}:${discoveryPort}/api/register`,
      DiscoveryJobName: 'niteops_windows_workstation',
      HeartbeatIntervalSeconds: 60,
      LicenseFilePath: 'license.lic',
      DlpGuard: {
        Enabled: policy.dlpEnabled,
        BlockClipboardDuringRemoteSession: policy.blockClipboardDuringRemote,
        BlockRemoteFileTransfer: policy.blockRemoteFileTransfer ?? true,
        EnforceCorporateWallpaper: policy.enforceWallpaper,
        CorporateWallpaperPath: policy.wallpaperPath || '',
        BlockUsbMassStorage: policy.blockUsb,
        MonitorScreenCaptureTools: policy.monitorScreenCapture,
        EnforceProcessBlacklist: policy.enforceProcessBlacklist,
        BlacklistedProcesses: (policy.blacklistedProcesses || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        BlockWebDomains: policy.blockWebDomains ?? false,
        BlockedWebDomains: (policy.blockedWebDomains || '')
          .split(/[\n,]/)
          .map((s) => s.trim())
          .filter(Boolean),
        RemoteDesktopProcesses: [
          'UltraViewer_Desktop',
          'UltraViewer_Service',
          'AnyDesk',
          'TeamViewer'
        ]
      },
      NetPulse: {
        Enabled: policy.netPulseEnabled,
        PingTargets: (policy.pingTargets || '8.8.8.8')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        PingTimeoutMs: 1500,
        TcpProbeTargets: [`${discoveryIp}:${prometheusPort}`]
      }
    }
  };
}
