import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Laptop,
  Activity,
  Radio,
  Layers,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  RefreshCw,
  FileCode,
  ShieldCheck,
  Zap,
  Server
} from 'lucide-react';

import EndpointObservabilityFilterBar from '../endpoint-observability/EndpointObservabilityFilterBar';
import EndpointMetricCard from '../endpoint-observability/EndpointMetricCard';
import EndpointApiBanner from '../endpoint-observability/EndpointApiBanner';
import EndpointAvailabilityView from '../endpoint-observability/EndpointAvailabilityView';
import AgentHealthView from '../endpoint-observability/AgentHealthView';
import LastSeenView from '../endpoint-observability/LastSeenView';
import AgentVersionsView from '../endpoint-observability/AgentVersionsView';
import DeploymentStatusView from '../endpoint-observability/DeploymentStatusView';
import InstallationSuccessView from '../endpoint-observability/InstallationSuccessView';
import InstallationFailureView from '../endpoint-observability/InstallationFailureView';
import RetryRollbackModal from '../endpoint-observability/RetryRollbackModal';
import ExporterHealthView from '../endpoint-observability/ExporterHealthView';

import {
  fetchEndpointsOverview,
  fetchEndpointAvailability,
  fetchAgentHealth,
  fetchLastSeenHeartbeats,
  fetchAgentVersions,
  fetchDeploymentsStatus,
  fetchInstallationsSuccess,
  fetchInstallationsFailure,
  fetchExportersHealth,
  generateEndpointContractMock,
  ENDPOINT_OBSERVABILITY_API_CONTRACTS,
  EndpointApiError
} from '../../services/endpointObservabilityService';

export default function EndpointObservabilityModule({
  subView = 'overview',
  role = 'superadmin',
  selectedOrgId = 'NSK-GROUPS-001',
  clients = [],
  onSelectOrg
}) {
  const [activeTab, setActiveTab] = useState(subView);
  const [simulationMode, setSimulationMode] = useState(false);
  const [lastRefreshed, setLastRefreshed] = useState(new Date().toLocaleTimeString());
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(false);

  // Filters State
  const [filters, setFilters] = useState({
    search: '',
    tenantId: selectedOrgId,
    status: 'all',
    healthStatus: 'all',
    version: 'all',
    deploymentStatus: 'all'
  });

  // Sync tenant ID with selected organization
  useEffect(() => {
    if (selectedOrgId && filters.tenantId !== selectedOrgId) {
      setFilters((prev) => ({ ...prev, tenantId: selectedOrgId }));
    }
  }, [selectedOrgId]);

  // Telemetry Data States
  const [overviewData, setOverviewData] = useState(null);
  const [availabilityData, setAvailabilityData] = useState(null);
  const [agentHealthData, setAgentHealthData] = useState(null);
  const [lastSeenData, setLastSeenData] = useState(null);
  const [versionsData, setVersionsData] = useState(null);
  const [deploymentsData, setDeploymentsData] = useState(null);
  const [installSuccessData, setInstallSuccessData] = useState(null);
  const [installFailureData, setInstallFailureData] = useState(null);
  const [exportersData, setExportersData] = useState(null);

  // Loading & Error States
  const [loadingMap, setLoadingMap] = useState({});
  const [errorMap, setErrorMap] = useState({});
  const [isLiveApiConnected, setIsLiveApiConnected] = useState(false);
  const [lastApiError, setLastApiError] = useState(null);

  // Modal State for Retry / Rollback
  const [modalState, setModalState] = useState({
    isOpen: false,
    mode: 'retry',
    targetItem: null
  });

  const loadEndpointData = useCallback(async () => {
    setIsRefreshing(true);
    const authContext = { tenantId: filters.tenantId, role };

    if (simulationMode) {
      setOverviewData(generateEndpointContractMock('overview', filters, filters.tenantId));
      setAvailabilityData(generateEndpointContractMock('availability', filters, filters.tenantId));
      setAgentHealthData(generateEndpointContractMock('agentHealth', filters, filters.tenantId));
      setLastSeenData(generateEndpointContractMock('lastSeen', filters, filters.tenantId));
      setVersionsData(generateEndpointContractMock('versions', filters, filters.tenantId));
      setDeploymentsData(generateEndpointContractMock('deployments', filters, filters.tenantId));
      setInstallSuccessData(generateEndpointContractMock('installationsSuccess', filters, filters.tenantId));
      setInstallFailureData(generateEndpointContractMock('installationsFailure', filters, filters.tenantId));
      setExportersData(generateEndpointContractMock('exporters', filters, filters.tenantId));
      setErrorMap({});
      setIsRefreshing(false);
      setLastRefreshed(new Date().toLocaleTimeString());
      return;
    }

    // Live API Mode
    setLoadingMap({
      overview: true,
      availability: true,
      agentHealth: true,
      lastSeen: true,
      versions: true,
      deployments: true,
      installSuccess: true,
      installFailure: true,
      exporters: true
    });

    try {
      const results = await Promise.allSettled([
        fetchEndpointsOverview(filters, authContext),
        fetchEndpointAvailability(filters, authContext),
        fetchAgentHealth(filters, authContext),
        fetchLastSeenHeartbeats(filters, authContext),
        fetchAgentVersions(filters, authContext),
        fetchDeploymentsStatus(filters, authContext),
        fetchInstallationsSuccess(filters, authContext),
        fetchInstallationsFailure(filters, authContext),
        fetchExportersHealth(filters, authContext)
      ]);

      const [
        resOverview,
        resAvail,
        resHealth,
        resLastSeen,
        resVersions,
        resDeploy,
        resSuccess,
        resFailure,
        resExporters
      ] = results;

      const nextErrors = {};
      let anyLiveSuccess = false;

      if (resOverview.status === 'fulfilled') {
        setOverviewData(resOverview.value.data);
        anyLiveSuccess = true;
      } else {
        nextErrors.overview = resOverview.reason;
        setOverviewData(null);
      }

      if (resAvail.status === 'fulfilled') {
        setAvailabilityData(resAvail.value.data);
        anyLiveSuccess = true;
      } else {
        nextErrors.availability = resAvail.reason;
        setAvailabilityData(null);
      }

      if (resHealth.status === 'fulfilled') {
        setAgentHealthData(resHealth.value.data);
        anyLiveSuccess = true;
      } else {
        nextErrors.agentHealth = resHealth.reason;
        setAgentHealthData(null);
      }

      if (resLastSeen.status === 'fulfilled') {
        setLastSeenData(resLastSeen.value.data);
        anyLiveSuccess = true;
      } else {
        nextErrors.lastSeen = resLastSeen.reason;
        setLastSeenData(null);
      }

      if (resVersions.status === 'fulfilled') {
        setVersionsData(resVersions.value.data);
        anyLiveSuccess = true;
      } else {
        nextErrors.versions = resVersions.reason;
        setVersionsData(null);
      }

      if (resDeploy.status === 'fulfilled') {
        setDeploymentsData(resDeploy.value.data);
        anyLiveSuccess = true;
      } else {
        nextErrors.deployments = resDeploy.reason;
        setDeploymentsData(null);
      }

      if (resSuccess.status === 'fulfilled') {
        setInstallSuccessData(resSuccess.value.data);
        anyLiveSuccess = true;
      } else {
        nextErrors.installSuccess = resSuccess.reason;
        setInstallSuccessData(null);
      }

      if (resFailure.status === 'fulfilled') {
        setInstallFailureData(resFailure.value.data);
        anyLiveSuccess = true;
      } else {
        nextErrors.installFailure = resFailure.reason;
        setInstallFailureData(null);
      }

      if (resExporters.status === 'fulfilled') {
        setExportersData(resExporters.value.data);
        anyLiveSuccess = true;
      } else {
        nextErrors.exporters = resExporters.reason;
        setExportersData(null);
      }

      setErrorMap(nextErrors);
      setIsLiveApiConnected(anyLiveSuccess);
      if (!anyLiveSuccess && resOverview.status === 'rejected') {
        setLastApiError(resOverview.reason);
      }
    } catch (err) {
      setIsLiveApiConnected(false);
      setLastApiError(err);
    } finally {
      setLoadingMap({});
      setIsRefreshing(false);
      setLastRefreshed(new Date().toLocaleTimeString());
    }
  }, [filters, simulationMode, role]);

  useEffect(() => {
    loadEndpointData();
  }, [loadEndpointData]);

  const handleFilterChange = (key, value) => {
    setFilters((prev) => {
      const next = { ...prev, [key]: value };
      if (key === 'tenantId' && onSelectOrg) {
        onSelectOrg(value);
      }
      return next;
    });
  };

  const handleResetFilters = () => {
    setFilters({
      search: '',
      tenantId: selectedOrgId,
      status: 'all',
      healthStatus: 'all',
      version: 'all',
      deploymentStatus: 'all'
    });
  };

  const tabs = [
    { id: 'overview', label: '1. Endpoint Overview' },
    { id: 'availability', label: '2. Endpoint Availability' },
    { id: 'health', label: '3. Agent Health' },
    { id: 'last_seen', label: '4. Last Seen' },
    { id: 'versions', label: '5. Agent Versions' },
    { id: 'deployments', label: '6. Deployment Status' },
    { id: 'install_success', label: '7. Installation Success' },
    { id: 'install_failure', label: '8. Installation Failures' },
    { id: 'exporters', label: '9. Exporter Health' },
    { id: 'contracts', label: '10. Member 3 API Contracts' }
  ];

  // Client-side search filtering helper
  const filteredAvailabilityData = useMemo(() => {
    if (!availabilityData) return null;
    let list = availabilityData.endpoints || [];
    if (filters.search) {
      const q = filters.search.toLowerCase();
      list = list.filter((e) => e.hostname?.toLowerCase().includes(q) || e.ip?.toLowerCase().includes(q) || e.id?.toLowerCase().includes(q));
    }
    if (filters.status && filters.status !== 'all') {
      list = list.filter((e) => e.status === filters.status);
    }
    return { ...availabilityData, endpoints: list };
  }, [availabilityData, filters.search, filters.status]);

  const filteredAgentHealthData = useMemo(() => {
    if (!agentHealthData) return null;
    let list = agentHealthData.agents || [];
    if (filters.search) {
      const q = filters.search.toLowerCase();
      list = list.filter((a) => a.hostname?.toLowerCase().includes(q) || a.agentId?.toLowerCase().includes(q) || a.endpointId?.toLowerCase().includes(q));
    }
    if (filters.healthStatus && filters.healthStatus !== 'all') {
      list = list.filter((a) => a.healthStatus === filters.healthStatus);
    }
    if (filters.version && filters.version !== 'all') {
      list = list.filter((a) => a.version === filters.version);
    }
    return { ...agentHealthData, agents: list };
  }, [agentHealthData, filters.search, filters.healthStatus, filters.version]);

  const filteredDeploymentsData = useMemo(() => {
    if (!deploymentsData) return null;
    let list = deploymentsData.deployments || [];
    if (filters.search) {
      const q = filters.search.toLowerCase();
      list = list.filter((d) => d.targetHostname?.toLowerCase().includes(q) || d.deploymentId?.toLowerCase().includes(q));
    }
    if (filters.deploymentStatus && filters.deploymentStatus !== 'all') {
      list = list.filter((d) => d.status === filters.deploymentStatus);
    }
    return { ...deploymentsData, deployments: list };
  }, [deploymentsData, filters.search, filters.deploymentStatus]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '16px',
          background: 'linear-gradient(135deg, rgba(16, 29, 48, 0.8) 0%, rgba(20, 36, 58, 0.95) 100%)',
          padding: '20px 24px',
          borderRadius: '12px',
          border: '1px solid #24364D'
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
            <span
              style={{
                fontSize: '0.72rem',
                fontWeight: 700,
                letterSpacing: '0.06em',
                padding: '3px 8px',
                borderRadius: '6px',
                background: 'rgba(0, 214, 208, 0.12)',
                border: '1px solid rgba(0, 214, 208, 0.3)',
                color: '#00D6D0'
              }}
            >
              PHASE 4 · ENDPOINT / DEPLOYMENT OBSERVABILITY
            </span>
            <span
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '0.74rem',
                color: isLiveApiConnected ? '#10B981' : simulationMode ? '#F59E0B' : '#64748B',
                fontWeight: 600
              }}
            >
              <span
                style={{
                  width: '7px',
                  height: '7px',
                  borderRadius: '50%',
                  background: isLiveApiConnected ? '#10B981' : simulationMode ? '#F59E0B' : '#EF4444'
                }}
              />
              {isLiveApiConnected ? 'Live Backend Connected' : simulationMode ? 'Sandbox Mode' : 'Awaiting Member 3 API'}
            </span>
          </div>

          <h1 style={{ fontSize: '1.45rem', fontWeight: 800, color: '#F1F5F9', margin: '0 0 4px 0' }}>
            Endpoint &amp; Deployment Observability
          </h1>
          <p style={{ fontSize: '0.82rem', color: '#94A3B8', margin: 0 }}>
            Unified operational telemetry across endpoint availability, agent health states, heartbeat timeliness, version distribution, and deployment outcomes.
          </p>
        </div>

        {/* Refresh & Quick Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button
            type="button"
            onClick={loadEndpointData}
            disabled={isRefreshing}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '7px 14px',
              background: '#101D30',
              border: '1px solid #24364D',
              borderRadius: '8px',
              color: '#00D6D0',
              fontSize: '0.78rem',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            <RefreshCw size={13} className={isRefreshing ? 'animate-spin' : ''} />
            <span>{isRefreshing ? 'Refreshing...' : 'Refresh'}</span>
          </button>

          <span style={{ fontSize: '0.7rem', color: '#64748B' }}>
            Updated: {lastRefreshed}
          </span>
        </div>
      </div>

      {/* Dependency Status Banner */}
      <EndpointApiBanner
        isLiveApiConnected={isLiveApiConnected}
        lastError={lastApiError}
        activeDimension={activeTab === 'contracts' ? 'overview' : activeTab}
        simulationMode={simulationMode}
        onToggleSimulationMode={() => setSimulationMode((prev) => !prev)}
      />

      {/* Multi-Dimensional Filter Bar */}
      <EndpointObservabilityFilterBar
        filters={filters}
        onChangeFilter={handleFilterChange}
        onResetFilters={handleResetFilters}
        clients={clients}
        currentTenantId={selectedOrgId}
        disabled={isRefreshing}
      />

      {/* Navigation Tabs */}
      <div
        style={{
          display: 'flex',
          overflowX: 'auto',
          background: '#0B1423',
          borderRadius: '8px',
          padding: '4px',
          border: '1px solid #24364D',
          gap: '4px'
        }}
      >
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            style={{
              padding: '8px 14px',
              borderRadius: '6px',
              border: 'none',
              fontSize: '0.76rem',
              fontWeight: 700,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              transition: 'all 0.15s ease',
              background: activeTab === tab.id ? 'rgba(0, 214, 208, 0.16)' : 'transparent',
              color: activeTab === tab.id ? '#00D6D0' : '#94A3B8'
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Endpoint Overview */}
      {activeTab === 'overview' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
            <EndpointMetricCard
              title="Total Endpoints"
              value={overviewData?.totalEndpoints}
              subtext="Registered in tenant inventory"
              icon={Laptop}
              accentColor="#00D6D0"
              isLoading={loadingMap.overview}
              error={errorMap.overview}
              onClick={() => setActiveTab('availability')}
              tooltip="Click to inspect endpoint availability"
            />

            <EndpointMetricCard
              title="Available (Online)"
              value={overviewData?.availableEndpoints}
              subtext="Sockets active &amp; healthy"
              icon={CheckCircle2}
              accentColor="#10B981"
              isLoading={loadingMap.overview}
              error={errorMap.overview}
              onClick={() => setActiveTab('availability')}
              tooltip="Click to view online endpoints"
            />

            <EndpointMetricCard
              title="Agent Health Rating"
              value={
                overviewData?.healthyAgents != null && overviewData?.totalEndpoints
                  ? `${Math.round((overviewData.healthyAgents / overviewData.totalEndpoints) * 100)}%`
                  : null
              }
              subtext="Agents in normal status"
              icon={Activity}
              accentColor="#00D6D0"
              isLoading={loadingMap.overview}
              error={errorMap.overview}
              onClick={() => setActiveTab('health')}
              tooltip="Click to inspect agent health"
            />

            <EndpointMetricCard
              title="Installation Success Rate"
              value={overviewData?.installationSuccessRate != null ? `${overviewData.installationSuccessRate}%` : null}
              subtext="Completed without rollback"
              icon={ShieldCheck}
              accentColor="#10B981"
              isLoading={loadingMap.overview}
              error={errorMap.overview}
              onClick={() => setActiveTab('install_success')}
              tooltip="Click to inspect installation success"
            />
          </div>

          {/* Quick Preview of Availability and Agent Health */}
          <EndpointAvailabilityView
            data={filteredAvailabilityData}
            isLoading={loadingMap.availability}
            error={errorMap.availability}
          />

          <AgentHealthView
            data={filteredAgentHealthData}
            isLoading={loadingMap.agentHealth}
            error={errorMap.agentHealth}
          />
        </div>
      )}

      {/* Tab 2: Endpoint Availability */}
      {activeTab === 'availability' && (
        <EndpointAvailabilityView
          data={filteredAvailabilityData}
          isLoading={loadingMap.availability}
          error={errorMap.availability}
        />
      )}

      {/* Tab 3: Agent Health */}
      {activeTab === 'health' && (
        <AgentHealthView
          data={filteredAgentHealthData}
          isLoading={loadingMap.agentHealth}
          error={errorMap.agentHealth}
        />
      )}

      {/* Tab 4: Last Seen */}
      {activeTab === 'last_seen' && (
        <LastSeenView
          data={lastSeenData}
          isLoading={loadingMap.lastSeen}
          error={errorMap.lastSeen}
        />
      )}

      {/* Tab 5: Agent Versions */}
      {activeTab === 'versions' && (
        <AgentVersionsView
          data={versionsData}
          isLoading={loadingMap.versions}
          error={errorMap.versions}
        />
      )}

      {/* Tab 6: Deployment Status */}
      {activeTab === 'deployments' && (
        <DeploymentStatusView
          data={filteredDeploymentsData}
          isLoading={loadingMap.deployments}
          error={errorMap.deployments}
          onOpenRetryModal={(item) => setModalState({ isOpen: true, mode: 'retry', targetItem: item })}
          onOpenRollbackModal={(item) => setModalState({ isOpen: true, mode: 'rollback', targetItem: item })}
        />
      )}

      {/* Tab 7: Installation Success */}
      {activeTab === 'install_success' && (
        <InstallationSuccessView
          data={installSuccessData}
          isLoading={loadingMap.installSuccess}
          error={errorMap.installSuccess}
        />
      )}

      {/* Tab 8: Installation Failures */}
      {activeTab === 'install_failure' && (
        <InstallationFailureView
          data={installFailureData}
          isLoading={loadingMap.installFailure}
          error={errorMap.installFailure}
          onOpenRetryModal={(item) => setModalState({ isOpen: true, mode: 'retry', targetItem: item })}
        />
      )}

      {/* Tab 9: Exporter Health */}
      {activeTab === 'exporters' && (
        <ExporterHealthView
          data={exportersData}
          isLoading={loadingMap.exporters}
          error={errorMap.exporters}
        />
      )}

      {/* Tab 10: Member 3 API Contracts */}
      {activeTab === 'contracts' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div style={{ padding: '18px 22px', background: '#14243A', border: '1px solid #24364D', borderRadius: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
              <FileCode size={20} color="#00D6D0" />
              <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#F1F5F9', margin: 0 }}>
                Phase 4 — Endpoint &amp; Deployment API Specifications
              </h2>
            </div>
            <p style={{ fontSize: '0.8rem', color: '#94A3B8', margin: 0 }}>
              Official specifications for all 10 endpoints required from Member 3 for Phase 4 completion.
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {Object.entries(ENDPOINT_OBSERVABILITY_API_CONTRACTS).map(([key, c]) => (
              <div
                key={key}
                style={{
                  background: '#14243A',
                  border: '1px solid #24364D',
                  borderRadius: '10px',
                  padding: '18px 20px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span
                      style={{
                        padding: '3px 8px',
                        borderRadius: '4px',
                        background: '#00D6D0',
                        color: '#080F1C',
                        fontWeight: 800,
                        fontSize: '0.74rem'
                      }}
                    >
                      {c.method}
                    </span>
                    <code style={{ fontSize: '0.88rem', color: '#00D6D0', fontFamily: 'monospace', fontWeight: 700 }}>
                      {c.path}
                    </code>
                  </div>
                  <span
                    style={{
                      fontSize: '0.72rem',
                      padding: '3px 8px',
                      borderRadius: '6px',
                      background: 'rgba(167, 139, 250, 0.15)',
                      color: '#A78BFA',
                      border: '1px solid rgba(167, 139, 250, 0.3)',
                      fontWeight: 700
                    }}
                  >
                    Permission: {c.permission}
                  </span>
                </div>

                <div style={{ fontSize: '0.82rem', color: '#F1F5F9' }}>
                  <strong>Purpose:</strong> {c.purpose}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '10px', fontSize: '0.76rem' }}>
                  <div>
                    <span style={{ color: '#64748B' }}>Tenant Scope: </span>
                    <span style={{ color: '#F1F5F9' }}>{c.tenantScope}</span>
                  </div>
                  <div>
                    <span style={{ color: '#64748B' }}>Supported Parameters: </span>
                    <code style={{ color: '#38BDF8' }}>{c.queryParams?.join(', ') || 'None'}</code>
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 600, marginBottom: '6px' }}>
                    Required Response Schema:
                  </div>
                  <pre
                    style={{
                      margin: 0,
                      padding: '12px',
                      background: '#0B1423',
                      borderRadius: '8px',
                      border: '1px solid #1E2D40',
                      color: '#38BDF8',
                      fontSize: '0.72rem',
                      fontFamily: 'monospace',
                      overflowX: 'auto'
                    }}
                  >
                    {JSON.stringify(c.expectedResponse, null, 2)}
                  </pre>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Retry / Rollback Modal Dialog */}
      <RetryRollbackModal
        isOpen={modalState.isOpen}
        mode={modalState.mode}
        targetItem={modalState.targetItem}
        onClose={() => setModalState({ isOpen: false, mode: 'retry', targetItem: null })}
        onSuccess={loadEndpointData}
        role={role}
        tenantId={filters.tenantId}
      />
    </div>
  );
}
