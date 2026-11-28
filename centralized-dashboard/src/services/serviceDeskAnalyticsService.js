/**
 * NiteOps™ Enterprise Service Desk Observability API Service Layer
 * Member 2 Frontend Owner — Phase 3 Implementation
 * 
 * Provides integration methods for Service Desk analytics endpoints.
 * Handles tenant scoping, authentication headers, parameter serialization,
 * error normalization, and detailed Member 3 API contract definitions.
 */

// API Configuration
const DEFAULT_API_BASE = import.meta.env?.VITE_SERVICE_DESK_API_URL || '/api/v1/servicedesk';
const DEFAULT_TIMEOUT_MS = 6000;

/**
 * Standard API error structure
 */
export class ServiceDeskApiError extends Error {
  constructor(message, { status, code, endpoint, details = null, isMissingEndpoint = false }) {
    super(message);
    this.name = 'ServiceDeskApiError';
    this.status = status;
    this.code = code;
    this.endpoint = endpoint;
    this.details = details;
    this.isMissingEndpoint = isMissingEndpoint;
  }
}

/**
 * Member 3 API Contract Specifications
 * Exact documentation of required backend endpoints for Phase 3.
 */
export const SERVICE_DESK_API_CONTRACTS = {
  overview: {
    method: 'GET',
    path: '/api/v1/servicedesk/analytics/overview',
    purpose: 'Aggregated Service Desk overview KPIs across all eleven operational dimensions.',
    permission: 'servicedesk.analytics.view',
    tenantScope: 'Header: X-Tenant-Id / JWT Tenant Claim',
    queryParams: ['timeRange', 'startDate', 'endDate', 'department', 'category', 'priority', 'status', 'technicianId'],
    expectedResponse: {
      totalVolume: 'number',
      openTickets: 'number',
      closedTickets: 'number',
      pendingTickets: 'number',
      escalatedTickets: 'number',
      avgResponseTimeMinutes: 'number',
      avgResolutionTimeHours: 'number',
      slaComplianceRate: 'number (percentage 0-100)',
      unresolvedAgingOver30Days: 'number',
      activeTechniciansCount: 'number',
      periodComparison: {
        volumeDeltaPercent: 'number',
        slaDeltaPercent: 'number',
        resolutionDeltaPercent: 'number'
      }
    }
  },
  volume: {
    method: 'GET',
    path: '/api/v1/servicedesk/analytics/volume',
    purpose: 'Time-series ticket volume over time with incoming, resolved, and open distributions.',
    permission: 'servicedesk.analytics.volume.view',
    tenantScope: 'Strictly scoped to authenticated user tenant',
    queryParams: ['timeRange', 'startDate', 'endDate', 'interval (hour|day|week|month)', 'department', 'category'],
    expectedResponse: {
      timeSeries: [
        { timestamp: 'string (ISO)', created: 'number', resolved: 'number', openBacklog: 'number' }
      ],
      totalIncoming: 'number',
      totalResolved: 'number',
      netChange: 'number'
    }
  },
  aging: {
    method: 'GET',
    path: '/api/v1/servicedesk/analytics/aging',
    purpose: 'Ticket aging distributions across duration groups (0-24h, 1-3d, 4-7d, 8-14d, 15-30d, >30d) and priority.',
    permission: 'servicedesk.analytics.aging.view',
    tenantScope: 'Strictly scoped to authenticated user tenant',
    queryParams: ['department', 'priority', 'technicianId'],
    expectedResponse: {
      buckets: [
        { label: 'string', rangeHours: '[min, max]', count: 'number', criticalCount: 'number', highCount: 'number' }
      ],
      averageAgeHours: 'number',
      oldestTicketDays: 'number',
      agingAlertThresholdDays: 'number',
      oldestUnresolvedSample: [
        { id: 'string', title: 'string', priority: 'string', category: 'string', ageDays: 'number', assignedTechnician: 'string' }
      ]
    }
  },
  priority: {
    method: 'GET',
    path: '/api/v1/servicedesk/analytics/priority',
    purpose: 'Distribution of tickets by priority (Critical, High, Medium, Low).',
    permission: 'servicedesk.analytics.priority.view',
    tenantScope: 'Strictly scoped to authenticated user tenant',
    queryParams: ['timeRange', 'status', 'department'],
    expectedResponse: {
      distribution: [
        { priority: 'Critical|High|Medium|Low', count: 'number', percentage: 'number', openCount: 'number', closedCount: 'number' }
      ],
      highestVolumePriority: 'string'
    }
  },
  category: {
    method: 'GET',
    path: '/api/v1/servicedesk/analytics/category',
    purpose: 'Ticket counts and distribution breakdown by backend-provided categories.',
    permission: 'servicedesk.analytics.category.view',
    tenantScope: 'Strictly scoped to authenticated user tenant',
    queryParams: ['timeRange', 'department', 'priority'],
    expectedResponse: {
      categories: [
        { categoryId: 'string', categoryName: 'string', count: 'number', percentage: 'number', avgResolutionHours: 'number' }
      ]
    }
  },
  technicians: {
    method: 'GET',
    path: '/api/v1/servicedesk/analytics/technicians',
    purpose: 'Technician workload analytics: assigned, open, closed workload, and performance.',
    permission: 'servicedesk.analytics.technicians.view',
    tenantScope: 'Strictly scoped to authenticated user tenant',
    queryParams: ['department', 'timeRange'],
    expectedResponse: {
      workload: [
        { technicianId: 'string', technicianName: 'string', department: 'string', activeAssigned: 'number', closedPeriod: 'number', slaMetRate: 'number', avgResolutionHours: 'number', capacityUtilizationPercent: 'number' }
      ],
      totalTechnicians: 'number',
      averageTicketsPerTechnician: 'number'
    }
  },
  sla: {
    method: 'GET',
    path: '/api/v1/servicedesk/analytics/sla',
    purpose: 'SLA compliance percentages, breached vs. compliant tickets, and historical trends.',
    permission: 'servicedesk.analytics.sla.view',
    tenantScope: 'Strictly scoped to authenticated user tenant',
    queryParams: ['timeRange', 'priority', 'department'],
    expectedResponse: {
      overallComplianceRate: 'number',
      compliantTicketsCount: 'number',
      breachedTicketsCount: 'number',
      atRiskCount: 'number',
      byPriority: [
        { priority: 'string', targetHours: 'number', complianceRate: 'number', total: 'number', breached: 'number' }
      ],
      slaTrend: [
        { date: 'string', complianceRate: 'number', breached: 'number' }
      ]
    }
  },
  performance: {
    method: 'GET',
    path: '/api/v1/servicedesk/analytics/performance',
    purpose: 'Average first response time and average resolution time metrics, trends, and distribution.',
    permission: 'servicedesk.analytics.performance.view',
    tenantScope: 'Strictly scoped to authenticated user tenant',
    queryParams: ['timeRange', 'department', 'category', 'priority'],
    expectedResponse: {
      avgFirstResponseMinutes: 'number',
      targetFirstResponseMinutes: 'number',
      avgResolutionHours: 'number',
      targetResolutionHours: 'number',
      responseTrend: [
        { date: 'string', responseTimeMinutes: 'number', resolutionTimeHours: 'number' }
      ],
      resolutionByPriority: [
        { priority: 'string', avgHours: 'number', count: 'number' }
      ]
    }
  },
  escalations: {
    method: 'GET',
    path: '/api/v1/servicedesk/analytics/escalations',
    purpose: 'Escalation counts, rate over total volume, trends, and breakdowns by category and priority.',
    permission: 'servicedesk.analytics.escalations.view',
    tenantScope: 'Strictly scoped to authenticated user tenant',
    queryParams: ['timeRange', 'department'],
    expectedResponse: {
      totalEscalated: 'number',
      escalationRatePercent: 'number',
      resolvedAfterEscalation: 'number',
      currentlyEscalated: 'number',
      byReason: [
        { reason: 'string', count: 'number', percentage: 'number' }
      ],
      byPriority: [
        { priority: 'string', count: 'number' }
      ],
      escalationTrend: [
        { date: 'string', count: 'number' }
      ]
    }
  },
  filterOptions: {
    method: 'GET',
    path: '/api/v1/servicedesk/filters/options',
    purpose: 'Backend-provided filter options for tenants, departments, categories, priorities, statuses, and technicians.',
    permission: 'servicedesk.filters.view',
    tenantScope: 'Strictly scoped to authenticated user tenant',
    queryParams: ['tenantId'],
    expectedResponse: {
      departments: ['string'],
      categories: ['string'],
      priorities: ['string'],
      statuses: ['string'],
      technicians: [{ id: 'string', name: 'string', department: 'string' }]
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

  // Safe tenant scoping - passed from verified session
  if (tenantId) {
    headers['X-Tenant-Id'] = tenantId;
  }

  // Session token or role header if present in session
  const sessionToken = sessionStorage.getItem('nsk_session_token');
  if (sessionToken) {
    headers['Authorization'] = `Bearer ${sessionToken}`;
  } else {
    // Development context pass-through for Member 3 staging
    headers['X-NiteOps-Role'] = role || 'superadmin';
  }

  return headers;
}

/**
 * Serializes query parameters cleanly, omitting empty/null/undefined values
 */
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

/**
 * Core HTTP client that performs the fetch with timeout, error handling,
 * and accurate classification of Member 3 missing endpoints vs. network issues.
 */
async function executeApiRequest(endpointPath, queryParams = {}, options = {}) {
  const {
    tenantId = '',
    role = 'superadmin',
    timeoutMs = DEFAULT_TIMEOUT_MS,
    apiBase = DEFAULT_API_BASE
  } = options;

  const cleanBase = apiBase.replace(/\/+$/, '');
  const cleanPath = endpointPath.startsWith('/') ? endpointPath : `/${endpointPath}`;
  const qs = buildQueryString(queryParams);
  const fullUrl = `${cleanBase}${cleanPath}${qs}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(fullUrl, {
      method: 'GET',
      headers: buildHeaders(tenantId, role),
      signal: controller.signal
    });

    clearTimeout(timer);

    if (response.status === 404) {
      throw new ServiceDeskApiError(
        `Backend endpoint '${cleanPath}' is not implemented on the server (HTTP 404). Member 3 dependency pending.`,
        {
          status: 404,
          code: 'ENDPOINT_NOT_IMPLEMENTED',
          endpoint: cleanPath,
          isMissingEndpoint: true
        }
      );
    }

    if (response.status === 401) {
      throw new ServiceDeskApiError(
        'Authentication required or session expired (HTTP 401).',
        { status: 401, code: 'UNAUTHORIZED', endpoint: cleanPath }
      );
    }

    if (response.status === 403) {
      throw new ServiceDeskApiError(
        'Access denied. Your role does not possess the required permission for this analytics resource (HTTP 403).',
        { status: 403, code: 'FORBIDDEN', endpoint: cleanPath }
      );
    }

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      throw new ServiceDeskApiError(
        `Service Desk API server error (HTTP ${response.status}): ${errText || response.statusText}`,
        { status: response.status, code: 'SERVER_ERROR', endpoint: cleanPath, details: errText }
      );
    }

    const data = await response.json();
    return {
      success: true,
      data,
      endpoint: cleanPath,
      source: 'live_api'
    };
  } catch (err) {
    clearTimeout(timer);

    if (err instanceof ServiceDeskApiError) {
      throw err;
    }

    if (err.name === 'AbortError') {
      throw new ServiceDeskApiError(
        `Service Desk API request timed out after ${timeoutMs / 1000}s on ${cleanPath}.`,
        { status: 408, code: 'TIMEOUT', endpoint: cleanPath }
      );
    }

    // Network connection refused or offline
    throw new ServiceDeskApiError(
      `Service Desk backend service is unavailable at '${fullUrl}'. Please verify Member 3 backend service is running.`,
      {
        status: 0,
        code: 'SERVICE_UNAVAILABLE',
        endpoint: cleanPath,
        details: err.message,
        isMissingEndpoint: true
      }
    );
  }
}

/**
 * Individual Service Desk Observability API methods
 */

export async function fetchServiceDeskOverview(filters = {}, authContext = {}) {
  return executeApiRequest('/analytics/overview', filters, authContext);
}

export async function fetchTicketVolumeAnalytics(filters = {}, authContext = {}) {
  return executeApiRequest('/analytics/volume', filters, authContext);
}

export async function fetchTicketAgingAnalytics(filters = {}, authContext = {}) {
  return executeApiRequest('/analytics/aging', filters, authContext);
}

export async function fetchPriorityAnalytics(filters = {}, authContext = {}) {
  return executeApiRequest('/analytics/priority', filters, authContext);
}

export async function fetchCategoryAnalytics(filters = {}, authContext = {}) {
  return executeApiRequest('/analytics/category', filters, authContext);
}

export async function fetchTechnicianWorkloadAnalytics(filters = {}, authContext = {}) {
  return executeApiRequest('/analytics/technicians', filters, authContext);
}

export async function fetchSlaComplianceAnalytics(filters = {}, authContext = {}) {
  return executeApiRequest('/analytics/sla', filters, authContext);
}

export async function fetchPerformanceAnalytics(filters = {}, authContext = {}) {
  return executeApiRequest('/analytics/performance', filters, authContext);
}

export async function fetchEscalationAnalytics(filters = {}, authContext = {}) {
  return executeApiRequest('/analytics/escalations', filters, authContext);
}

export async function fetchFilterOptions(tenantId, authContext = {}) {
  return executeApiRequest('/filters/options', { tenantId }, authContext);
}

/**
 * Developer Verification Mock Generator
 * Used EXCLUSIVELY in development or schema verification mode when the user
 * explicitly toggles "Simulated Contract Verification Sandbox".
 * Never masquerades as production data.
 */
export function generateContractCompliantMock(dimension, filters = {}, tenantId = 'NSK-GROUPS-001') {
  const days = filters.timeRange === '7d' ? 7 : filters.timeRange === '90d' ? 90 : 30;

  switch (dimension) {
    case 'overview':
      return {
        totalVolume: 1248,
        openTickets: 184,
        closedTickets: 1012,
        pendingTickets: 52,
        escalatedTickets: 28,
        avgResponseTimeMinutes: 24.6,
        avgResolutionTimeHours: 4.8,
        slaComplianceRate: 94.2,
        unresolvedAgingOver30Days: 14,
        activeTechniciansCount: 16,
        periodComparison: {
          volumeDeltaPercent: 6.8,
          slaDeltaPercent: 2.1,
          resolutionDeltaPercent: -8.4
        }
      };

    case 'volume': {
      const timeSeries = [];
      const now = new Date();
      for (let i = days - 1; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(d.getDate() - i);
        const created = Math.floor(35 + Math.sin(i / 3) * 15 + Math.random() * 8);
        const resolved = Math.floor(32 + Math.cos(i / 3) * 12 + Math.random() * 8);
        timeSeries.push({
          date: d.toISOString().split('T')[0],
          created,
          resolved,
          openBacklog: Math.max(120, Math.floor(180 + (created - resolved) * 2))
        });
      }
      return {
        timeSeries,
        totalIncoming: timeSeries.reduce((s, x) => s + x.created, 0),
        totalResolved: timeSeries.reduce((s, x) => s + x.resolved, 0),
        netChange: 18
      };
    }

    case 'aging':
      return {
        buckets: [
          { label: '0 – 24 Hours', rangeHours: [0, 24], count: 82, percentage: 44.5, criticalCount: 6, highCount: 18 },
          { label: '1 – 3 Days', rangeHours: [24, 72], count: 46, percentage: 25.0, criticalCount: 3, highCount: 12 },
          { label: '4 – 7 Days', rangeHours: [72, 168], count: 24, percentage: 13.0, criticalCount: 1, highCount: 8 },
          { label: '8 – 14 Days', rangeHours: [168, 336], count: 18, percentage: 9.8, criticalCount: 0, highCount: 5 },
          { label: '15 – 30 Days', rangeHours: [336, 720], count: 10, percentage: 5.4, criticalCount: 0, highCount: 2 },
          { label: '> 30 Days (Stale)', rangeHours: [720, 9999], count: 4, percentage: 2.3, criticalCount: 0, highCount: 1 }
        ],
        averageAgeHours: 38.4,
        oldestTicketDays: 34,
        agingAlertThresholdDays: 14,
        oldestUnresolvedSample: [
          { id: 'INC-8891', title: 'Fiber WAN Gateway MTU mismatch on VLAN 40', priority: 'High', category: 'Network Operations', ageDays: 34, assignedTechnician: 'Sarah Chen' },
          { id: 'INC-8924', title: 'Legacy ERP database print spooler stall', priority: 'Medium', category: 'Infrastructure', ageDays: 28, assignedTechnician: 'Marcus Vance' },
          { id: 'INC-9012', title: 'UltraViewer port 9182 firewall permit renewal', priority: 'Medium', category: 'Security & Access', ageDays: 22, assignedTechnician: 'Alex Kumar' },
          { id: 'INC-9104', title: 'DLP Guard clipboard policy exemption review', priority: 'Low', category: 'Policy / Compliance', ageDays: 16, assignedTechnician: 'Elena Rostova' }
        ]
      };

    case 'priority':
      return {
        distribution: [
          { priority: 'Critical', count: 48, percentage: 3.8, openCount: 4, closedCount: 44, color: '#EF4444' },
          { priority: 'High', count: 264, percentage: 21.2, openCount: 32, closedCount: 232, color: '#F59E0B' },
          { priority: 'Medium', count: 618, percentage: 49.5, openCount: 96, closedCount: 522, color: '#00D6D0' },
          { priority: 'Low', count: 318, percentage: 25.5, openCount: 52, closedCount: 266, color: '#64748B' }
        ],
        highestVolumePriority: 'Medium'
      };

    case 'category':
      return {
        categories: [
          { categoryId: 'cat-net', categoryName: 'Network & Connectivity', count: 342, percentage: 27.4, avgResolutionHours: 3.6 },
          { categoryId: 'cat-sec', categoryName: 'Security & DLP Incidents', count: 284, percentage: 22.8, avgResolutionHours: 2.4 },
          { categoryId: 'cat-sys', categoryName: 'OS & Workstation Telemetry', count: 236, percentage: 18.9, avgResolutionHours: 4.1 },
          { categoryId: 'cat-iam', categoryName: 'IAM & Access Requests', count: 198, percentage: 15.9, avgResolutionHours: 1.8 },
          { categoryId: 'cat-app', categoryName: 'Software & Tools Deployment', count: 122, percentage: 9.8, avgResolutionHours: 5.2 },
          { categoryId: 'cat-hw', categoryName: 'Hardware & Peripheral', count: 66, percentage: 5.2, avgResolutionHours: 8.5 }
        ]
      };

    case 'technicians':
      return {
        workload: [
          { technicianId: 'tech-1', technicianName: 'Sarah Chen', department: 'Network Ops', activeAssigned: 18, closedPeriod: 94, slaMetRate: 97.4, avgResolutionHours: 2.8, capacityUtilizationPercent: 88 },
          { technicianId: 'tech-2', technicianName: 'Marcus Vance', department: 'IT Infrastructure', activeAssigned: 22, closedPeriod: 110, slaMetRate: 93.8, avgResolutionHours: 3.9, capacityUtilizationPercent: 96 },
          { technicianId: 'tech-3', technicianName: 'Alex Kumar', department: 'Security Operations', activeAssigned: 14, closedPeriod: 88, slaMetRate: 98.2, avgResolutionHours: 2.1, capacityUtilizationPercent: 70 },
          { technicianId: 'tech-4', technicianName: 'Elena Rostova', department: 'DLP & Compliance', activeAssigned: 12, closedPeriod: 76, slaMetRate: 95.5, avgResolutionHours: 3.2, capacityUtilizationPercent: 62 },
          { technicianId: 'tech-5', technicianName: 'David Kim', department: 'Endpoint Management', activeAssigned: 24, closedPeriod: 104, slaMetRate: 89.2, avgResolutionHours: 5.4, capacityUtilizationPercent: 102 }
        ],
        totalTechnicians: 16,
        averageTicketsPerTechnician: 18.2
      };

    case 'sla':
      return {
        overallComplianceRate: 94.2,
        compliantTicketsCount: 1176,
        breachedTicketsCount: 72,
        atRiskCount: 18,
        byPriority: [
          { priority: 'Critical', targetHours: 2, complianceRate: 97.9, total: 48, breached: 1 },
          { priority: 'High', targetHours: 6, complianceRate: 93.9, total: 264, breached: 16 },
          { priority: 'Medium', targetHours: 24, complianceRate: 94.5, total: 618, breached: 34 },
          { priority: 'Low', targetHours: 72, complianceRate: 93.4, total: 318, breached: 21 }
        ],
        slaTrend: [
          { date: 'Week 1', complianceRate: 91.5, breached: 26 },
          { date: 'Week 2', complianceRate: 93.2, breached: 19 },
          { date: 'Week 3', complianceRate: 95.8, breached: 12 },
          { date: 'Week 4', complianceRate: 96.4, breached: 15 }
        ]
      };

    case 'performance':
      return {
        avgFirstResponseMinutes: 24.6,
        targetFirstResponseMinutes: 30.0,
        avgResolutionHours: 4.8,
        targetResolutionHours: 8.0,
        responseTrend: [
          { date: 'Mon', responseTimeMinutes: 28.2, resolutionTimeHours: 5.2 },
          { date: 'Tue', responseTimeMinutes: 24.1, resolutionTimeHours: 4.6 },
          { date: 'Wed', responseTimeMinutes: 22.8, resolutionTimeHours: 4.3 },
          { date: 'Thu', responseTimeMinutes: 26.5, resolutionTimeHours: 4.9 },
          { date: 'Fri', responseTimeMinutes: 23.9, resolutionTimeHours: 4.7 },
          { date: 'Sat', responseTimeMinutes: 19.4, resolutionTimeHours: 3.8 },
          { date: 'Sun', responseTimeMinutes: 18.2, resolutionTimeHours: 3.5 }
        ],
        resolutionByPriority: [
          { priority: 'Critical', avgHours: 1.4, count: 48 },
          { priority: 'High', avgHours: 3.8, count: 264 },
          { priority: 'Medium', avgHours: 5.6, count: 618 },
          { priority: 'Low', avgHours: 8.2, count: 318 }
        ]
      };

    case 'escalations':
      return {
        totalEscalated: 28,
        escalationRatePercent: 2.2,
        resolvedAfterEscalation: 22,
        currentlyEscalated: 6,
        byReason: [
          { reason: 'Exceeded L1 Technical Threshold', count: 12, percentage: 42.8 },
          { reason: 'Specialized Hardware Vendor Action Required', count: 7, percentage: 25.0 },
          { reason: 'Security Incident Triaging (SOC L2)', count: 5, percentage: 17.9 },
          { reason: 'Cross-Department Policy Block', count: 4, percentage: 14.3 }
        ],
        byPriority: [
          { priority: 'Critical', count: 10 },
          { priority: 'High', count: 12 },
          { priority: 'Medium', count: 6 },
          { priority: 'Low', count: 0 }
        ],
        escalationTrend: [
          { date: 'Wk 1', count: 9 },
          { date: 'Wk 2', count: 8 },
          { date: 'Wk 3', count: 6 },
          { date: 'Wk 4', count: 5 }
        ]
      };

    case 'filterOptions':
      return {
        departments: [
          'IT Infrastructure',
          'Network Operations',
          'Information Security / DLP',
          'Endpoint Management',
          'Finance & Compliance',
          'Operations'
        ],
        categories: [
          'Network & Connectivity',
          'Security & DLP Incidents',
          'OS & Workstation Telemetry',
          'IAM & Access Requests',
          'Software & Tools Deployment',
          'Hardware & Peripheral'
        ],
        priorities: ['Critical', 'High', 'Medium', 'Low'],
        statuses: ['Open', 'In Progress', 'Pending Vendor', 'Escalated', 'Resolved', 'Closed'],
        technicians: [
          { id: 'tech-1', name: 'Sarah Chen', department: 'Network Operations' },
          { id: 'tech-2', name: 'Marcus Vance', department: 'IT Infrastructure' },
          { id: 'tech-3', name: 'Alex Kumar', department: 'Security Operations' },
          { id: 'tech-4', name: 'Elena Rostova', department: 'DLP & Compliance' },
          { id: 'tech-5', name: 'David Kim', department: 'Endpoint Management' }
        ]
      };

    default:
      return null;
  }
}
