/**
 * NiteOps™ Enterprise Endpoint & Deployment Observability API Service Layer
 * Member 2 Frontend Owner — Phase 4 Implementation
 * 
 * Provides integration methods for endpoint availability, agent health,
 * last-seen heartbeats, version distribution, deployment status,
 * installation success/failure outcomes, authorized retry/rollback,
 * and exporter health.
 */

import { probeEndpointAgent, probeDiscoveryHub } from './telemetryService.js';

const DEFAULT_API_BASE = import.meta.env?.VITE_ENDPOINT_OBSERVABILITY_API_URL || '/api/v1/observability';
const DEFAULT_TIMEOUT_MS = 6000;

export class EndpointApiError extends Error {
  constructor(message, { status, code, endpoint, details = null, isMissingEndpoint = false }) {
    super(message);
    this.name = 'EndpointApiError';
    this.status = status;
    this.code = code;
    this.endpoint = endpoint;
    this.details = details;
    this.isMissingEndpoint = isMissingEndpoint;
  }
}

/**
 * Member 3 API Contract Specifications for Phase 4
 */
export const ENDPOINT_OBSERVABILITY_API_CONTRACTS = {
  overview: {
    method: 'GET',
    path: '/api/v1/observability/endpoints/overview',
    purpose: 'Aggregated endpoint and deployment observability KPIs across all fleets.',
    permission: 'observability.endpoints.view',
    tenantScope: 'Header: X-Tenant-Id / JWT Claim',
    queryParams: ['tenantId', 'environment', 'status'],
    expectedResponse: {
      totalEndpoints: 'number',
      availableEndpoints: 'number',
      unavailableEndpoints: 'number',
      degradedEndpoints: 'number',
      healthyAgents: 'number',
      warningAgents: 'number',
      criticalAgents: 'number',
      offlineAgents: 'number',
      activeVersionsCount: 'number',
      totalDeployments: 'number',
      successfulInstallations: 'number',
      failedInstallations: 'number',
      inProgressDeployments: 'number',
      installationSuccessRate: 'number',
      activeExportersCount: 'number',
      healthyExportersCount: 'number'
    }
  },
  availability: {
    method: 'GET',
    path: '/api/v1/observability/endpoints/availability',
    purpose: 'Endpoint availability states, uptime percentage, and historical availability trends.',
    permission: 'observability.endpoints.availability.view',
    tenantScope: 'Strictly scoped to authenticated user tenant',
    queryParams: ['tenantId', 'status', 'timeRange', 'search'],
    expectedResponse: {
      endpoints: [
        {
          id: 'string',
          hostname: 'string',
          ip: 'string',
          status: 'available|unavailable|degraded|unknown',
          uptimePercent: 'number',
          lastKnownAvailability: 'string (ISO)',
          responseTimeMs: 'number',
          environment: 'string',
          operatingSystem: 'string'
        }
      ],
      availabilityRate: 'number',
      totalAvailable: 'number',
      totalUnavailable: 'number',
      totalDegraded: 'number',
      historyTrend: [
        { timestamp: 'string (ISO)', availableCount: 'number', unavailableCount: 'number' }
      ]
    }
  },
  agentHealth: {
    method: 'GET',
    path: '/api/v1/observability/agents/health',
    purpose: 'Agent health indicators, active telemetry states, and sensor alert snapshots.',
    permission: 'observability.agents.health.view',
    tenantScope: 'Strictly scoped to authenticated user tenant',
    queryParams: ['tenantId', 'healthStatus', 'search'],
    expectedResponse: {
      agents: [
        {
          agentId: 'string',
          endpointId: 'string',
          hostname: 'string',
          healthStatus: 'healthy|warning|critical|offline|unknown',
          version: 'string',
          sessionActive: 'boolean',
          ultraViewerRunning: 'boolean',
          idleSeconds: 'number',
          idleAlertFiring: 'boolean',
          dlpGuardActive: 'boolean',
          clipboardLockdownActive: 'boolean',
          processViolations: 'number',
          netPulseLossPercent: 'number',
          lastError: 'string|null',
          lastHeartbeatUtc: 'string (ISO)'
        }
      ],
      healthSummary: {
        healthy: 'number',
        warning: 'number',
        critical: 'number',
        offline: 'number'
      }
    }
  },
  lastSeen: {
    method: 'GET',
    path: '/api/v1/observability/endpoints/last-seen',
    purpose: 'Endpoint and agent heartbeat timestamps, age seconds, and stale tracking.',
    permission: 'observability.endpoints.lastseen.view',
    tenantScope: 'Strictly scoped to authenticated user tenant',
    queryParams: ['tenantId', 'staleThresholdSeconds'],
    expectedResponse: {
      records: [
        {
          endpointId: 'string',
          hostname: 'string',
          ip: 'string',
          lastSeenUtc: 'string (ISO)',
          ageSeconds: 'number',
          isStale: 'boolean',
          heartbeatIntervalSeconds: 'number',
          agentJob: 'string'
        }
      ],
      staleCount: 'number',
      activeHeartbeatsCount: 'number',
      staleThresholdSeconds: 'number'
    }
  },
  versions: {
    method: 'GET',
    path: '/api/v1/observability/agents/versions',
    purpose: 'Agent version distribution, endpoint mappings, and outdated version indicators.',
    permission: 'observability.agents.versions.view',
    tenantScope: 'Strictly scoped to authenticated user tenant',
    queryParams: ['tenantId', 'version'],
    expectedResponse: {
      currentLatestVersion: 'string',
      distribution: [
        { version: 'string', count: 'number', percentage: 'number', isOutdated: 'boolean' }
      ],
      endpointsByVersion: [
        { endpointId: 'string', hostname: 'string', version: 'string', isLatest: 'boolean', lastUpdatedUtc: 'string (ISO)' }
      ]
    }
  },
  deployments: {
    method: 'GET',
    path: '/api/v1/observability/deployments/status',
    purpose: 'Deployment campaign tracking, execution progress, and delivery states.',
    permission: 'observability.deployments.view',
    tenantScope: 'Strictly scoped to authenticated user tenant',
    queryParams: ['tenantId', 'status', 'timeRange'],
    expectedResponse: {
      deployments: [
        {
          deploymentId: 'string',
          packageName: 'string',
          version: 'string',
          targetEndpointId: 'string',
          targetHostname: 'string',
          status: 'successful|failed|in_progress|pending',
          progressPercent: 'number',
          startedAtUtc: 'string (ISO)',
          completedAtUtc: 'string (ISO)|null',
          triggeredBy: 'string',
          outcomeMessage: 'string|null',
          errorCode: 'string|null'
        }
      ],
      totalDeployments: 'number',
      inProgressCount: 'number',
      pendingCount: 'number'
    }
  },
  installationsSuccess: {
    method: 'GET',
    path: '/api/v1/observability/deployments/installations/success',
    purpose: 'Verified successful installations, success rates, and installation timeline trends.',
    permission: 'observability.deployments.installations.view',
    tenantScope: 'Strictly scoped to authenticated user tenant',
    queryParams: ['tenantId', 'timeRange'],
    expectedResponse: {
      totalSuccessful: 'number',
      overallSuccessRate: 'number',
      recentSuccessRecords: [
        {
          installationId: 'string',
          hostname: 'string',
          version: 'string',
          installedAtUtc: 'string (ISO)',
          durationSeconds: 'number',
          packageUrl: 'string',
          verificationStatus: 'verified'
        }
      ],
      successTrend: [
        { date: 'string', successCount: 'number' }
      ]
    }
  },
  installationsFailure: {
    method: 'GET',
    path: '/api/v1/observability/deployments/installations/failure',
    purpose: 'Failed installation records, error diagnosis, root causes, and failure trends.',
    permission: 'observability.deployments.installations.view',
    tenantScope: 'Strictly scoped to authenticated user tenant',
    queryParams: ['tenantId', 'errorCode', 'timeRange'],
    expectedResponse: {
      totalFailed: 'number',
      failureRatePercent: 'number',
      recentFailureRecords: [
        {
          installationId: 'string',
          hostname: 'string',
          attemptedVersion: 'string',
          failedAtUtc: 'string (ISO)',
          errorCode: 'string',
          errorMessage: 'string',
          rootCauseCategory: 'string (Firewall|Permissions|DiskSpace|Timeout|CorruptPackage)',
          retryCount: 'number'
        }
      ],
      failuresByCategory: [
        { category: 'string', count: 'number', percentage: 'number' }
      ],
      failureTrend: [
        { date: 'string', failureCount: 'number' }
      ]
    }
  },
  retry: {
    method: 'POST',
    path: '/api/v1/observability/deployments/:id/retry',
    purpose: 'Trigger an authorized retry for a failed deployment job.',
    permission: 'observability.deployments.retry',
    tenantScope: 'Strictly scoped to authenticated user tenant',
    queryParams: [],
    requestBody: { deploymentId: 'string', idempotencyToken: 'string' },
    expectedResponse: {
      status: 'queued',
      message: 'string',
      newDeploymentId: 'string',
      queuedAtUtc: 'string (ISO)'
    }
  },
  rollback: {
    method: 'GET',
    path: '/api/v1/observability/deployments/:id/rollback',
    purpose: 'Inspect rollback status and operational rollback runbook references.',
    permission: 'observability.deployments.rollback.view',
    tenantScope: 'Strictly scoped to authenticated user tenant',
    queryParams: [],
    expectedResponse: {
      rollbackAvailable: 'boolean',
      backupPath: 'string',
      previousVersion: 'string',
      runbookUrl: 'string',
      operationalOwnership: 'Member 1 — Fleet Management'
    }
  },
  exporters: {
    method: 'GET',
    path: '/api/v1/observability/exporters/health',
    purpose: 'Status and scrape health for Core (:9182), NetPulse (:9183), and DLP Guard (:9185) exporters.',
    permission: 'observability.exporters.view',
    tenantScope: 'Strictly scoped to authenticated user tenant',
    queryParams: ['tenantId', 'exporterType'],
    expectedResponse: {
      exporters: [
        {
          id: 'string',
          name: 'string',
          port: 'number',
          path: 'string',
          status: 'healthy|warning|critical|offline|unknown',
          associatedEndpointId: 'string',
          hostname: 'string',
          lastScrapeUtc: 'string (ISO)',
          scrapeDurationMs: 'number',
          metricsCount: 'number',
          lastError: 'string|null'
        }
      ],
      totalExporters: 'number',
      healthyCount: 'number',
      offlineCount: 'number'
    }
  }
};

/**
 * Builds HTTP headers with Tenant Scoping and RBAC authorization
 */
function buildHeaders(tenantId, role = 'superadmin') {
  const headers = {
    'Accept': 'application/json',
    'Content-Type': 'application/json',
    'X-Client-Platform': 'NiteOps-Enterprise-Web',
    'X-Requested-With': 'XMLHttpRequest'
  };

  if (tenantId) {
    headers['X-Tenant-Id'] = tenantId;
  }

  const sessionToken = sessionStorage.getItem('nsk_session_token');
  if (sessionToken) {
    headers['Authorization'] = `Bearer ${sessionToken}`;
  } else {
    headers['X-NiteOps-Role'] = role || 'superadmin';
  }

  return headers;
}

function buildQueryString(params = {}) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '' && value !== 'all') {
      query.append(key, value);
    }
  }
  const str = query.toString();
  return str ? `?${str}` : '';
}

async function executeApiRequest(endpointPath, queryParams = {}, options = {}) {
  const {
    tenantId = '',
    role = 'superadmin',
    timeoutMs = DEFAULT_TIMEOUT_MS,
    apiBase = DEFAULT_API_BASE,
    method = 'GET',
    body = null
  } = options;

  const cleanBase = apiBase.replace(/\/+$/, '');
  const cleanPath = endpointPath.startsWith('/') ? endpointPath : `/${endpointPath}`;
  const qs = method === 'GET' ? buildQueryString(queryParams) : '';
  const fullUrl = `${cleanBase}${cleanPath}${qs}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const fetchOptions = {
      method,
      headers: buildHeaders(tenantId, role),
      signal: controller.signal
    };

    if (body && (method === 'POST' || method === 'PUT')) {
      fetchOptions.body = JSON.stringify(body);
    }

    const response = await fetch(fullUrl, fetchOptions);
    clearTimeout(timer);

    if (response.status === 404) {
      throw new EndpointApiError(
        `Backend endpoint '${cleanPath}' is not implemented on the server (HTTP 404). Member 3 dependency pending.`,
        { status: 404, code: 'ENDPOINT_NOT_IMPLEMENTED', endpoint: cleanPath, isMissingEndpoint: true }
      );
    }

    if (response.status === 401) {
      throw new EndpointApiError('Authentication required or session expired (HTTP 401).', {
        status: 401,
        code: 'UNAUTHORIZED',
        endpoint: cleanPath
      });
    }

    if (response.status === 403) {
      throw new EndpointApiError('Access denied. Role lacks required permission for this endpoint (HTTP 403).', {
        status: 403,
        code: 'FORBIDDEN',
        endpoint: cleanPath
      });
    }

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      throw new EndpointApiError(`Backend API server error (HTTP ${response.status}): ${errText}`, {
        status: response.status,
        code: 'SERVER_ERROR',
        endpoint: cleanPath,
        details: errText
      });
    }

    const data = await response.json();
    return { success: true, data, endpoint: cleanPath, source: 'live_api' };
  } catch (err) {
    clearTimeout(timer);

    if (err instanceof EndpointApiError) {
      throw err;
    }

    if (err.name === 'AbortError') {
      throw new EndpointApiError(`Request timed out after ${timeoutMs / 1000}s on ${cleanPath}.`, {
        status: 408,
        code: 'TIMEOUT',
        endpoint: cleanPath
      });
    }

    throw new EndpointApiError(
      `Endpoint Observability backend service is unavailable at '${fullUrl}'. Verify Member 3 service is active.`,
      { status: 0, code: 'SERVICE_UNAVAILABLE', endpoint: cleanPath, details: err.message, isMissingEndpoint: true }
    );
  }
}

/**
 * Live Endpoint / Deployment Observability API methods
 */

export async function fetchEndpointsOverview(filters = {}, authContext = {}) {
  return executeApiRequest('/endpoints/overview', filters, authContext);
}

export async function fetchEndpointAvailability(filters = {}, authContext = {}) {
  return executeApiRequest('/endpoints/availability', filters, authContext);
}

export async function fetchAgentHealth(filters = {}, authContext = {}) {
  return executeApiRequest('/agents/health', filters, authContext);
}

export async function fetchLastSeenHeartbeats(filters = {}, authContext = {}) {
  return executeApiRequest('/endpoints/last-seen', filters, authContext);
}

export async function fetchAgentVersions(filters = {}, authContext = {}) {
  return executeApiRequest('/agents/versions', filters, authContext);
}

export async function fetchDeploymentsStatus(filters = {}, authContext = {}) {
  return executeApiRequest('/deployments/status', filters, authContext);
}

export async function fetchInstallationsSuccess(filters = {}, authContext = {}) {
  return executeApiRequest('/deployments/installations/success', filters, authContext);
}

export async function fetchInstallationsFailure(filters = {}, authContext = {}) {
  return executeApiRequest('/deployments/installations/failure', filters, authContext);
}

export async function triggerAuthorizedDeploymentRetry(deploymentId, authContext = {}) {
  return executeApiRequest(
    `/deployments/${deploymentId}/retry`,
    {},
    {
      ...authContext,
      method: 'POST',
      body: { deploymentId, idempotencyToken: `retry-${Date.now()}` }
    }
  );
}

export async function fetchRollbackStatus(deploymentId, authContext = {}) {
  return executeApiRequest(`/deployments/${deploymentId}/rollback`, {}, authContext);
}

export async function fetchExportersHealth(filters = {}, authContext = {}) {
  return executeApiRequest('/exporters/health', filters, authContext);
}

/**
 * Developer Verification Mock Generator
 * Used EXCLUSIVELY in development or sandbox mode when the user
 * toggles "Simulated Contract Verification Sandbox".
 * Never masquerades as production data.
 */
export function generateEndpointContractMock(dimension, filters = {}, tenantId = 'NSK-GROUPS-001') {
  switch (dimension) {
    case 'overview':
      return {
        totalEndpoints: 12,
        availableEndpoints: 10,
        unavailableEndpoints: 1,
        degradedEndpoints: 1,
        healthyAgents: 9,
        warningAgents: 2,
        criticalAgents: 0,
        offlineAgents: 1,
        activeVersionsCount: 3,
        totalDeployments: 46,
        successfulInstallations: 42,
        failedInstallations: 3,
        inProgressDeployments: 1,
        installationSuccessRate: 93.3,
        activeExportersCount: 36,
        healthyExportersCount: 34
      };

    case 'availability':
      return {
        endpoints: [
          { id: 'ep-001', hostname: 'DESKTOP-8MOUI7R', ip: '10.30.125.123', status: 'available', uptimePercent: 99.8, lastKnownAvailability: new Date(Date.now() - 15000).toISOString(), responseTimeMs: 14, environment: 'production', operatingSystem: 'Windows 10 Pro 22H2' },
          { id: 'ep-002', hostname: 'WIN7-LEGACY-02', ip: '10.252.1.110', status: 'available', uptimePercent: 98.4, lastKnownAvailability: new Date(Date.now() - 45000).toISOString(), responseTimeMs: 28, environment: 'production', operatingSystem: 'Windows 7 SP1 x64' },
          { id: 'ep-003', hostname: 'WIN11-PHYSICAL-01', ip: '10.252.1.221', status: 'available', uptimePercent: 99.9, lastKnownAvailability: new Date(Date.now() - 10000).toISOString(), responseTimeMs: 12, environment: 'production', operatingSystem: 'Windows 11 Enterprise' },
          { id: 'ep-004', hostname: 'SRV-DISCOVERY-HUB', ip: '10.252.1.189', status: 'available', uptimePercent: 100.0, lastKnownAvailability: new Date(Date.now() - 5000).toISOString(), responseTimeMs: 6, environment: 'production', operatingSystem: 'Ubuntu 24.04 LTS' },
          { id: 'ep-005', hostname: 'DEV-WORKSTATION-05', ip: '10.252.1.144', status: 'degraded', uptimePercent: 88.5, lastKnownAvailability: new Date(Date.now() - 120000).toISOString(), responseTimeMs: 340, environment: 'development', operatingSystem: 'Windows 11 Pro' },
          { id: 'ep-006', hostname: 'OFFICE-LAPTOP-09', ip: '10.252.1.199', status: 'unavailable', uptimePercent: 74.2, lastKnownAvailability: new Date(Date.now() - 86400000).toISOString(), responseTimeMs: 0, environment: 'production', operatingSystem: 'Windows 10 Pro' }
        ],
        availabilityRate: 83.3,
        totalAvailable: 5,
        totalUnavailable: 1,
        totalDegraded: 1,
        historyTrend: [
          { timestamp: '08:00', availableCount: 6, unavailableCount: 0 },
          { timestamp: '10:00', availableCount: 6, unavailableCount: 0 },
          { timestamp: '12:00', availableCount: 5, unavailableCount: 1 },
          { timestamp: '14:00', availableCount: 5, unavailableCount: 1 },
          { timestamp: '16:00', availableCount: 5, unavailableCount: 1 }
        ]
      };

    case 'agentHealth':
      return {
        agents: [
          { agentId: 'agt-101', endpointId: 'ep-001', hostname: 'DESKTOP-8MOUI7R', healthStatus: 'healthy', version: '2.1.0-net462', sessionActive: true, ultraViewerRunning: true, idleSeconds: 84, idleAlertFiring: false, dlpGuardActive: true, clipboardLockdownActive: true, processViolations: 0, netPulseLossPercent: 0, lastError: null, lastHeartbeatUtc: new Date(Date.now() - 8000).toISOString() },
          { agentId: 'agt-102', endpointId: 'ep-002', hostname: 'WIN7-LEGACY-02', healthStatus: 'warning', version: '2.0.0', sessionActive: false, ultraViewerRunning: false, idleSeconds: 420, idleAlertFiring: true, dlpGuardActive: true, clipboardLockdownActive: false, processViolations: 1, netPulseLossPercent: 2.5, lastError: 'Idle alert firing (>300s)', lastHeartbeatUtc: new Date(Date.now() - 40000).toISOString() },
          { agentId: 'agt-103', endpointId: 'ep-003', hostname: 'WIN11-PHYSICAL-01', healthStatus: 'healthy', version: '2.1.0-net462', sessionActive: false, ultraViewerRunning: false, idleSeconds: 12, idleAlertFiring: false, dlpGuardActive: true, clipboardLockdownActive: false, processViolations: 0, netPulseLossPercent: 0, lastError: null, lastHeartbeatUtc: new Date(Date.now() - 10000).toISOString() },
          { agentId: 'agt-104', endpointId: 'ep-005', hostname: 'DEV-WORKSTATION-05', healthStatus: 'warning', version: '1.8.4', sessionActive: true, ultraViewerRunning: true, idleSeconds: 310, idleAlertFiring: true, dlpGuardActive: false, clipboardLockdownActive: false, processViolations: 2, netPulseLossPercent: 12.0, lastError: 'High packet loss on gateway (12%)', lastHeartbeatUtc: new Date(Date.now() - 110000).toISOString() },
          { agentId: 'agt-105', endpointId: 'ep-006', hostname: 'OFFICE-LAPTOP-09', healthStatus: 'offline', version: '2.0.0', sessionActive: false, ultraViewerRunning: false, idleSeconds: 0, idleAlertFiring: false, dlpGuardActive: false, clipboardLockdownActive: false, processViolations: 0, netPulseLossPercent: 100, lastError: 'Socket connection timed out (ECONNREFUSED)', lastHeartbeatUtc: new Date(Date.now() - 86400000).toISOString() }
        ],
        healthSummary: { healthy: 2, warning: 2, critical: 0, offline: 1 }
      };

    case 'lastSeen':
      return {
        records: [
          { endpointId: 'ep-001', hostname: 'DESKTOP-8MOUI7R', ip: '10.30.125.123', lastSeenUtc: new Date(Date.now() - 8000).toISOString(), ageSeconds: 8, isStale: false, heartbeatIntervalSeconds: 60, agentJob: 'sparklock_windows_endpoint' },
          { endpointId: 'ep-003', hostname: 'WIN11-PHYSICAL-01', ip: '10.252.1.221', lastSeenUtc: new Date(Date.now() - 12000).toISOString(), ageSeconds: 12, isStale: false, heartbeatIntervalSeconds: 60, agentJob: 'sparklock_windows_endpoint' },
          { endpointId: 'ep-002', hostname: 'WIN7-LEGACY-02', ip: '10.252.1.110', lastSeenUtc: new Date(Date.now() - 42000).toISOString(), ageSeconds: 42, isStale: false, heartbeatIntervalSeconds: 60, agentJob: 'sparklock_windows_endpoint' },
          { endpointId: 'ep-005', hostname: 'DEV-WORKSTATION-05', ip: '10.252.1.144', lastSeenUtc: new Date(Date.now() - 125000).toISOString(), ageSeconds: 125, isStale: true, heartbeatIntervalSeconds: 60, agentJob: 'sparklock_windows_endpoint' },
          { endpointId: 'ep-006', hostname: 'OFFICE-LAPTOP-09', ip: '10.252.1.199', lastSeenUtc: new Date(Date.now() - 86400000).toISOString(), ageSeconds: 86400, isStale: true, heartbeatIntervalSeconds: 60, agentJob: 'sparklock_windows_endpoint' }
        ],
        staleCount: 2,
        activeHeartbeatsCount: 3,
        staleThresholdSeconds: 90
      };

    case 'versions':
      return {
        currentLatestVersion: '2.1.0-net462',
        distribution: [
          { version: '2.1.0-net462', count: 8, percentage: 66.7, isOutdated: false, releaseDate: '2026-11-14' },
          { version: '2.0.0', count: 3, percentage: 25.0, isOutdated: true, releaseDate: '2026-10-10' },
          { version: '1.8.4', count: 1, percentage: 8.3, isOutdated: true, releaseDate: '2026-08-15' }
        ],
        endpointsByVersion: [
          { endpointId: 'ep-001', hostname: 'DESKTOP-8MOUI7R', version: '2.1.0-net462', isLatest: true, lastUpdatedUtc: '2026-11-14T10:00:00Z' },
          { endpointId: 'ep-003', hostname: 'WIN11-PHYSICAL-01', version: '2.1.0-net462', isLatest: true, lastUpdatedUtc: '2026-11-14T10:30:00Z' },
          { endpointId: 'ep-002', hostname: 'WIN7-LEGACY-02', version: '2.0.0', isLatest: false, lastUpdatedUtc: '2026-10-12T14:15:00Z' },
          { endpointId: 'ep-005', hostname: 'DEV-WORKSTATION-05', version: '1.8.4', isLatest: false, lastUpdatedUtc: '2026-08-20T09:00:00Z' },
          { endpointId: 'ep-006', hostname: 'OFFICE-LAPTOP-09', version: '2.0.0', isLatest: false, lastUpdatedUtc: '2026-10-15T11:20:00Z' }
        ]
      };

    case 'deployments':
      return {
        deployments: [
          { deploymentId: 'dep-901', packageName: 'NiteOps-Agent-2.1.0.zip', version: '2.1.0-net462', targetEndpointId: 'ep-001', targetHostname: 'DESKTOP-8MOUI7R', status: 'successful', progressPercent: 100, startedAtUtc: new Date(Date.now() - 3600000).toISOString(), completedAtUtc: new Date(Date.now() - 3550000).toISOString(), triggeredBy: 'admin', outcomeMessage: 'Service upgraded and verified via /api/status', errorCode: null },
          { deploymentId: 'dep-902', packageName: 'NiteOps-Agent-2.1.0.zip', version: '2.1.0-net462', targetEndpointId: 'ep-003', targetHostname: 'WIN11-PHYSICAL-01', status: 'successful', progressPercent: 100, startedAtUtc: new Date(Date.now() - 7200000).toISOString(), completedAtUtc: new Date(Date.now() - 7140000).toISOString(), triggeredBy: 'admin', outcomeMessage: 'Clean silent install via install-agent.bat', errorCode: null },
          { deploymentId: 'dep-903', packageName: 'NiteOps-Agent-2.1.0.zip', version: '2.1.0-net462', targetEndpointId: 'ep-005', targetHostname: 'DEV-WORKSTATION-05', status: 'failed', progressPercent: 45, startedAtUtc: new Date(Date.now() - 1800000).toISOString(), completedAtUtc: new Date(Date.now() - 1770000).toISOString(), triggeredBy: 'secops', outcomeMessage: 'Process exit code 5: Access denied writing to Program Files', errorCode: 'ERR_PERM_DENIED' },
          { deploymentId: 'dep-904', packageName: 'NiteOps-Agent-2.1.0.zip', version: '2.1.0-net462', targetEndpointId: 'ep-002', targetHostname: 'WIN7-LEGACY-02', status: 'in_progress', progressPercent: 70, startedAtUtc: new Date(Date.now() - 300000).toISOString(), completedAtUtc: null, triggeredBy: 'admin', outcomeMessage: 'Extracting package payloads and validating net462 prerequisites', errorCode: null },
          { deploymentId: 'dep-905', packageName: 'NiteOps-Agent-2.1.0.zip', version: '2.1.0-net462', targetEndpointId: 'ep-006', targetHostname: 'OFFICE-LAPTOP-09', status: 'pending', progressPercent: 0, startedAtUtc: new Date(Date.now() - 120000).toISOString(), completedAtUtc: null, triggeredBy: 'admin', outcomeMessage: 'Queued waiting for target host reachability', errorCode: null }
        ],
        totalDeployments: 5,
        inProgressCount: 1,
        pendingCount: 1
      };

    case 'installationsSuccess':
      return {
        totalSuccessful: 42,
        overallSuccessRate: 93.3,
        recentSuccessRecords: [
          { installationId: 'inst-781', hostname: 'DESKTOP-8MOUI7R', version: '2.1.0-net462', installedAtUtc: new Date(Date.now() - 3550000).toISOString(), durationSeconds: 50, packageUrl: '/NiteOps-Agent-Installer.zip', verificationStatus: 'verified' },
          { installationId: 'inst-780', hostname: 'WIN11-PHYSICAL-01', version: '2.1.0-net462', installedAtUtc: new Date(Date.now() - 7140000).toISOString(), durationSeconds: 60, packageUrl: '/NiteOps-Agent-Installer.zip', verificationStatus: 'verified' },
          { installationId: 'inst-779', hostname: 'CORP-FINANCE-02', version: '2.1.0-net462', installedAtUtc: new Date(Date.now() - 86400000).toISOString(), durationSeconds: 48, packageUrl: '/NiteOps-Agent-Installer.zip', verificationStatus: 'verified' },
          { installationId: 'inst-778', hostname: 'CORP-EXEC-01', version: '2.1.0-net462', installedAtUtc: new Date(Date.now() - 172800000).toISOString(), durationSeconds: 55, packageUrl: '/NiteOps-Agent-Installer.zip', verificationStatus: 'verified' }
        ],
        successTrend: [
          { date: 'Mon', successCount: 8 },
          { date: 'Tue', successCount: 12 },
          { date: 'Wed', successCount: 10 },
          { date: 'Thu', successCount: 7 },
          { date: 'Fri', successCount: 5 }
        ]
      };

    case 'installationsFailure':
      return {
        totalFailed: 3,
        failureRatePercent: 6.7,
        recentFailureRecords: [
          { installationId: 'fail-301', hostname: 'DEV-WORKSTATION-05', attemptedVersion: '2.1.0-net462', failedAtUtc: new Date(Date.now() - 1770000).toISOString(), errorCode: 'ERR_PERM_DENIED', errorMessage: 'PowerShell execution policy restricted (Restricted vs RemoteSigned)', rootCauseCategory: 'Permissions', retryCount: 1 },
          { installationId: 'fail-300', hostname: 'CORP-HR-04', attemptedVersion: '2.1.0-net462', failedAtUtc: new Date(Date.now() - 86400000).toISOString(), errorCode: 'ERR_DISK_FULL', errorMessage: 'Insufficient disk space in C:\\Program Files (needed: 50MB, avail: 12MB)', rootCauseCategory: 'DiskSpace', retryCount: 2 },
          { installationId: 'fail-299', hostname: 'OFFICE-LAPTOP-09', attemptedVersion: '2.0.0', failedAtUtc: new Date(Date.now() - 259200000).toISOString(), errorCode: 'ERR_NET_TIMEOUT', errorMessage: 'Timeout connecting to LAN Discovery Hub on :8088', rootCauseCategory: 'Timeout', retryCount: 0 }
        ],
        failuresByCategory: [
          { category: 'Permissions', count: 1, percentage: 33.3 },
          { category: 'DiskSpace', count: 1, percentage: 33.3 },
          { category: 'Timeout', count: 1, percentage: 33.3 }
        ],
        failureTrend: [
          { date: 'Mon', failureCount: 0 },
          { date: 'Tue', failureCount: 1 },
          { date: 'Wed', failureCount: 1 },
          { date: 'Thu', failureCount: 0 },
          { date: 'Fri', failureCount: 1 }
        ]
      };

    case 'exporters':
      return {
        exporters: [
          { id: 'exp-001', name: 'NiteOps™ Core Exporter', port: 9182, path: '/metrics', status: 'healthy', associatedEndpointId: 'ep-001', hostname: 'DESKTOP-8MOUI7R', lastScrapeUtc: new Date(Date.now() - 5000).toISOString(), scrapeDurationMs: 14, metricsCount: 24, lastError: null },
          { id: 'exp-002', name: 'NiteOps™ NetPulse Exporter', port: 9183, path: '/metrics', status: 'healthy', associatedEndpointId: 'ep-001', hostname: 'DESKTOP-8MOUI7R', lastScrapeUtc: new Date(Date.now() - 5000).toISOString(), scrapeDurationMs: 8, metricsCount: 12, lastError: null },
          { id: 'exp-003', name: 'NiteOps™ DLP Guard Exporter', port: 9185, path: '/metrics', status: 'healthy', associatedEndpointId: 'ep-001', hostname: 'DESKTOP-8MOUI7R', lastScrapeUtc: new Date(Date.now() - 5000).toISOString(), scrapeDurationMs: 11, metricsCount: 18, lastError: null },
          { id: 'exp-004', name: 'NiteOps™ Core Exporter', port: 9182, path: '/metrics', status: 'healthy', associatedEndpointId: 'ep-002', hostname: 'WIN7-LEGACY-02', lastScrapeUtc: new Date(Date.now() - 35000).toISOString(), scrapeDurationMs: 32, metricsCount: 24, lastError: null },
          { id: 'exp-005', name: 'NiteOps™ Core Exporter', port: 9182, path: '/metrics', status: 'healthy', associatedEndpointId: 'ep-003', hostname: 'WIN11-PHYSICAL-01', lastScrapeUtc: new Date(Date.now() - 10000).toISOString(), scrapeDurationMs: 10, metricsCount: 24, lastError: null },
          { id: 'exp-006', name: 'NiteOps™ Core Exporter', port: 9182, path: '/metrics', status: 'offline', associatedEndpointId: 'ep-006', hostname: 'OFFICE-LAPTOP-09', lastScrapeUtc: new Date(Date.now() - 86400000).toISOString(), scrapeDurationMs: 0, metricsCount: 0, lastError: 'Connection refused on port 9182' }
        ],
        totalExporters: 6,
        healthyCount: 5,
        offlineCount: 1
      };

    default:
      return null;
  }
}
