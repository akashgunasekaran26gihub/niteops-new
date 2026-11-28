import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  BarChart3,
  RefreshCw,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Zap,
  Award,
  Users,
  ShieldAlert,
  FolderKanban,
  FileCode,
  Layers,
  Sparkles,
  ExternalLink,
  ShieldCheck,
  TrendingUp,
  Sliders,
  Filter
} from 'lucide-react';

import ServiceDeskFilterBar from '../servicedesk/ServiceDeskFilterBar';
import MetricCard from '../servicedesk/MetricCard';
import ApiDependencyStatusBanner from '../servicedesk/ApiDependencyStatusBanner';
import TicketVolumeChart from '../servicedesk/TicketVolumeChart';
import OpenClosedBreakdown from '../servicedesk/OpenClosedBreakdown';
import TicketAgingChart from '../servicedesk/TicketAgingChart';
import PriorityDistributionChart from '../servicedesk/PriorityDistributionChart';
import CategoryDistributionChart from '../servicedesk/CategoryDistributionChart';
import TechnicianWorkloadChart from '../servicedesk/TechnicianWorkloadChart';
import SlaComplianceChart from '../servicedesk/SlaComplianceChart';
import ResponseResolutionTimeChart from '../servicedesk/ResponseResolutionTimeChart';
import EscalationAnalyticsChart from '../servicedesk/EscalationAnalyticsChart';

import {
  fetchServiceDeskOverview,
  fetchTicketVolumeAnalytics,
  fetchTicketAgingAnalytics,
  fetchPriorityAnalytics,
  fetchCategoryAnalytics,
  fetchTechnicianWorkloadAnalytics,
  fetchSlaComplianceAnalytics,
  fetchPerformanceAnalytics,
  fetchEscalationAnalytics,
  fetchFilterOptions,
  generateContractCompliantMock,
  SERVICE_DESK_API_CONTRACTS,
  ServiceDeskApiError
} from '../../services/serviceDeskAnalyticsService';

export default function ServiceDeskObservabilityModule({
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

  // Multi-dimensional Filter State
  const [filters, setFilters] = useState({
    timeRange: '30d',
    startDate: '',
    endDate: '',
    tenantId: selectedOrgId,
    department: 'all',
    category: 'all',
    priority: 'all',
    status: 'all',
    technicianId: 'all'
  });

  // Keep tenant filter aligned with selected organization
  useEffect(() => {
    if (selectedOrgId && filters.tenantId !== selectedOrgId) {
      setFilters((prev) => ({ ...prev, tenantId: selectedOrgId }));
    }
  }, [selectedOrgId]);

  // Analytics Data States
  const [overviewData, setOverviewData] = useState(null);
  const [volumeData, setVolumeData] = useState(null);
  const [agingData, setAgingData] = useState(null);
  const [priorityData, setPriorityData] = useState(null);
  const [categoryData, setCategoryData] = useState(null);
  const [techniciansData, setTechniciansData] = useState(null);
  const [slaData, setSlaData] = useState(null);
  const [performanceData, setPerformanceData] = useState(null);
  const [escalationsData, setEscalationsData] = useState(null);
  const [filterOptions, setFilterOptions] = useState({});

  // Loading & Error States
  const [loadingMap, setLoadingMap] = useState({});
  const [errorMap, setErrorMap] = useState({});
  const [isLiveApiConnected, setIsLiveApiConnected] = useState(false);
  const [lastApiError, setLastApiError] = useState(null);

  // Master Data Loader
  const loadAnalyticsData = useCallback(async () => {
    setIsRefreshing(true);
    const authContext = { tenantId: filters.tenantId, role };

    if (simulationMode) {
      // Contract Sandbox mode: Load simulated data strictly adhering to Member 3 schema
      setOverviewData(generateContractCompliantMock('overview', filters, filters.tenantId));
      setVolumeData(generateContractCompliantMock('volume', filters, filters.tenantId));
      setAgingData(generateContractCompliantMock('aging', filters, filters.tenantId));
      setPriorityData(generateContractCompliantMock('priority', filters, filters.tenantId));
      setCategoryData(generateContractCompliantMock('category', filters, filters.tenantId));
      setTechniciansData(generateContractCompliantMock('technicians', filters, filters.tenantId));
      setSlaData(generateContractCompliantMock('sla', filters, filters.tenantId));
      setPerformanceData(generateContractCompliantMock('performance', filters, filters.tenantId));
      setEscalationsData(generateContractCompliantMock('escalations', filters, filters.tenantId));
      setFilterOptions(generateContractCompliantMock('filterOptions', filters, filters.tenantId));
      setErrorMap({});
      setIsRefreshing(false);
      setLastRefreshed(new Date().toLocaleTimeString());
      return;
    }

    // Live API Mode: Call actual backend endpoints
    setLoadingMap({
      overview: true,
      volume: true,
      aging: true,
      priority: true,
      category: true,
      technicians: true,
      sla: true,
      performance: true,
      escalations: true
    });

    try {
      const results = await Promise.allSettled([
        fetchServiceDeskOverview(filters, authContext),
        fetchTicketVolumeAnalytics(filters, authContext),
        fetchTicketAgingAnalytics(filters, authContext),
        fetchPriorityAnalytics(filters, authContext),
        fetchCategoryAnalytics(filters, authContext),
        fetchTechnicianWorkloadAnalytics(filters, authContext),
        fetchSlaComplianceAnalytics(filters, authContext),
        fetchPerformanceAnalytics(filters, authContext),
        fetchEscalationAnalytics(filters, authContext),
        fetchFilterOptions(filters.tenantId, authContext)
      ]);

      const [
        resOverview,
        resVolume,
        resAging,
        resPriority,
        resCategory,
        resTech,
        resSla,
        resPerf,
        resEsc,
        resFilters
      ] = results;

      const nextErrors = {};
      let anyLiveSuccess = false;

      // 1. Overview
      if (resOverview.status === 'fulfilled') {
        setOverviewData(resOverview.value.data);
        anyLiveSuccess = true;
      } else {
        nextErrors.overview = resOverview.reason;
        setOverviewData(null);
      }

      // 2. Volume
      if (resVolume.status === 'fulfilled') {
        setVolumeData(resVolume.value.data);
        anyLiveSuccess = true;
      } else {
        nextErrors.volume = resVolume.reason;
        setVolumeData(null);
      }

      // 3. Aging
      if (resAging.status === 'fulfilled') {
        setAgingData(resAging.value.data);
        anyLiveSuccess = true;
      } else {
        nextErrors.aging = resAging.reason;
        setAgingData(null);
      }

      // 4. Priority
      if (resPriority.status === 'fulfilled') {
        setPriorityData(resPriority.value.data);
        anyLiveSuccess = true;
      } else {
        nextErrors.priority = resPriority.reason;
        setPriorityData(null);
      }

      // 5. Category
      if (resCategory.status === 'fulfilled') {
        setCategoryData(resCategory.value.data);
        anyLiveSuccess = true;
      } else {
        nextErrors.category = resCategory.reason;
        setCategoryData(null);
      }

      // 6. Technicians
      if (resTech.status === 'fulfilled') {
        setTechniciansData(resTech.value.data);
        anyLiveSuccess = true;
      } else {
        nextErrors.technicians = resTech.reason;
        setTechniciansData(null);
      }

      // 7. SLA
      if (resSla.status === 'fulfilled') {
        setSlaData(resSla.value.data);
        anyLiveSuccess = true;
      } else {
        nextErrors.sla = resSla.reason;
        setSlaData(null);
      }

      // 8. Performance
      if (resPerf.status === 'fulfilled') {
        setPerformanceData(resPerf.value.data);
        anyLiveSuccess = true;
      } else {
        nextErrors.performance = resPerf.reason;
        setPerformanceData(null);
      }

      // 9. Escalations
      if (resEsc.status === 'fulfilled') {
        setEscalationsData(resEsc.value.data);
        anyLiveSuccess = true;
      } else {
        nextErrors.escalations = resEsc.reason;
        setEscalationsData(null);
      }

      // 10. Filter Options
      if (resFilters.status === 'fulfilled') {
        setFilterOptions(resFilters.value.data);
      } else {
        // Fallback to initial defaults if filter endpoint pending
        setFilterOptions(generateContractCompliantMock('filterOptions', filters, filters.tenantId));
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
    loadAnalyticsData();
  }, [loadAnalyticsData]);

  // Auto-refresh interval (when user enables it)
  useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(loadAnalyticsData, 15000);
    return () => clearInterval(interval);
  }, [autoRefresh, loadAnalyticsData]);

  // Filter handlers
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
      timeRange: '30d',
      startDate: '',
      endDate: '',
      tenantId: selectedOrgId,
      department: 'all',
      category: 'all',
      priority: 'all',
      status: 'all',
      technicianId: 'all'
    });
  };

  const tabs = [
    { id: 'overview', label: '1. Overview' },
    { id: 'volume', label: '2. Ticket Volume' },
    { id: 'aging', label: '3. Ticket Aging' },
    { id: 'priority_category', label: '4. Priority & Category' },
    { id: 'technicians', label: '5. Technician Workload' },
    { id: 'sla', label: '6. SLA Analytics' },
    { id: 'performance', label: '7. Response & Resolution' },
    { id: 'escalations', label: '8. Escalations' },
    { id: 'api_contract', label: '9. Member 3 API Contracts' }
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* ===================================================================== */}
      {/* SECTION 1: HEADER & MASTER CONTROLS                                  */}
      {/* ===================================================================== */}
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
              PHASE 3 · OBSERVABILITY FRONTEND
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
              {isLiveApiConnected ? 'Live Backend Active' : simulationMode ? 'Sandbox Simulated' : 'Awaiting Member 3 API'}
            </span>
          </div>

          <h1 style={{ fontSize: '1.45rem', fontWeight: 800, color: '#F1F5F9', margin: '0 0 4px 0' }}>
            Service Desk Observability &amp; Operational Analytics
          </h1>
          <p style={{ fontSize: '0.82rem', color: '#94A3B8', margin: 0 }}>
            Unified real-time monitoring across ticket volume, backlog aging, technician workloads, SLA adherence, and escalation trajectories.
          </p>
        </div>

        {/* Refresh & Quick Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button
            type="button"
            onClick={loadAnalyticsData}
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

      {/* ===================================================================== */}
      {/* SECTION 2: MEMBER 3 STATUS & CONTRACT BANNER                          */}
      {/* ===================================================================== */}
      <ApiDependencyStatusBanner
        isLiveApiConnected={isLiveApiConnected}
        lastError={lastApiError}
        activeDimension={activeTab === 'priority_category' ? 'priority' : activeTab}
        simulationMode={simulationMode}
        onToggleSimulationMode={() => setSimulationMode((prev) => !prev)}
      />

      {/* ===================================================================== */}
      {/* SECTION 3: SHARED MULTI-DIMENSIONAL FILTER BAR                        */}
      {/* ===================================================================== */}
      <ServiceDeskFilterBar
        filters={filters}
        onChangeFilter={handleFilterChange}
        onResetFilters={handleResetFilters}
        filterOptions={filterOptions}
        clients={clients}
        currentTenantId={selectedOrgId}
        disabled={isRefreshing}
      />

      {/* ===================================================================== */}
      {/* SECTION 4: TAB NAVIGATION                                             */}
      {/* ===================================================================== */}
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

      {/* ===================================================================== */}
      {/* SECTION 5: TAB CONTENT VIEWS                                          */}
      {/* ===================================================================== */}

      {/* TAB 1: OVERVIEW (EXECUTIVE DASHBOARD ACROSS ALL 11 AREAS) */}
      {activeTab === 'overview' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Top 4 Primary KPI Summary Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
            <MetricCard
              title="Total Ticket Volume"
              value={overviewData?.totalVolume}
              subtext="Total requests logged"
              delta={overviewData?.periodComparison?.volumeDeltaPercent}
              deltaPositiveIsGood={false}
              icon={BarChart3}
              accentColor="#00D6D0"
              isLoading={loadingMap.overview}
              error={errorMap.overview}
              onClick={() => setActiveTab('volume')}
              tooltip="Click to inspect ticket volume time-series"
            />

            <MetricCard
              title="Open Backlog"
              value={overviewData?.openTickets}
              subtext="Unresolved in progress"
              delta={-4.2}
              deltaPositiveIsGood={false}
              icon={Clock}
              accentColor="#F59E0B"
              isLoading={loadingMap.overview}
              error={errorMap.overview}
              onClick={() => setActiveTab('volume')}
              tooltip="Click to view open tickets"
            />

            <MetricCard
              title="Closed Tickets"
              value={overviewData?.closedTickets}
              subtext="Successfully resolved"
              delta={8.6}
              deltaPositiveIsGood={true}
              icon={CheckCircle2}
              accentColor="#10B981"
              isLoading={loadingMap.overview}
              error={errorMap.overview}
              onClick={() => setActiveTab('volume')}
              tooltip="Click to view closure trends"
            />

            <MetricCard
              title="SLA Compliance Rate"
              value={overviewData?.slaComplianceRate != null ? `${overviewData.slaComplianceRate}%` : null}
              subtext="Enterprise target: 95%"
              delta={overviewData?.periodComparison?.slaDeltaPercent}
              deltaPositiveIsGood={true}
              icon={Award}
              accentColor="#00D6D0"
              isLoading={loadingMap.overview}
              error={errorMap.overview}
              onClick={() => setActiveTab('sla')}
              tooltip="Click to inspect SLA compliance"
            />
          </div>

          {/* Secondary 4 KPI Cards (Aging, Response, Resolution, Escalations) */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
            <MetricCard
              title="Aging Over 30 Days"
              value={overviewData?.unresolvedAgingOver30Days}
              subtext="Tickets exceeding SLA window"
              delta={-12.5}
              deltaPositiveIsGood={true}
              icon={Clock}
              accentColor="#EF4444"
              isLoading={loadingMap.overview}
              error={errorMap.overview}
              onClick={() => setActiveTab('aging')}
            />

            <MetricCard
              title="Mean First Response"
              value={overviewData?.avgResponseTimeMinutes != null ? `${overviewData.avgResponseTimeMinutes}m` : null}
              subtext="MTTA across active queues"
              delta={-5.1}
              deltaPositiveIsGood={true}
              icon={Zap}
              accentColor="#00D6D0"
              isLoading={loadingMap.overview}
              error={errorMap.overview}
              onClick={() => setActiveTab('performance')}
            />

            <MetricCard
              title="Mean Resolution Time"
              value={overviewData?.avgResolutionTimeHours != null ? `${overviewData.avgResolutionTimeHours}h` : null}
              subtext="MTTR from open to closed"
              delta={overviewData?.periodComparison?.resolutionDeltaPercent}
              deltaPositiveIsGood={true}
              icon={CheckCircle2}
              accentColor="#10B981"
              isLoading={loadingMap.overview}
              error={errorMap.overview}
              onClick={() => setActiveTab('performance')}
            />

            <MetricCard
              title="Escalations Count"
              value={overviewData?.escalatedTickets}
              subtext="Active Tier-2/Tier-3 cases"
              delta={2.1}
              deltaPositiveIsGood={false}
              icon={ShieldAlert}
              accentColor="#F59E0B"
              isLoading={loadingMap.overview}
              error={errorMap.overview}
              onClick={() => setActiveTab('escalations')}
            />
          </div>

          {/* Volume Trend & Open/Closed Breakdown in Overview */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '20px' }}>
            <TicketVolumeChart
              data={volumeData}
              isLoading={loadingMap.volume}
              error={errorMap.volume}
              timeRange={filters.timeRange}
            />

            <OpenClosedBreakdown
              overviewData={overviewData}
              priorityData={priorityData}
              isLoading={loadingMap.overview || loadingMap.priority}
              error={errorMap.overview || errorMap.priority}
            />
          </div>

          {/* Priority & Category Side-by-Side in Overview */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px' }}>
            <PriorityDistributionChart
              data={priorityData}
              isLoading={loadingMap.priority}
              error={errorMap.priority}
            />
            <CategoryDistributionChart
              data={categoryData}
              isLoading={loadingMap.category}
              error={errorMap.category}
            />
          </div>
        </div>
      )}

      {/* TAB 2: TICKET VOLUME (4.1, 4.2, 4.3) */}
      {activeTab === 'volume' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <TicketVolumeChart
            data={volumeData}
            isLoading={loadingMap.volume}
            error={errorMap.volume}
            timeRange={filters.timeRange}
          />
          <OpenClosedBreakdown
            overviewData={overviewData}
            priorityData={priorityData}
            isLoading={loadingMap.overview || loadingMap.priority}
            error={errorMap.overview || errorMap.priority}
          />
        </div>
      )}

      {/* TAB 3: TICKET AGING (4.4) */}
      {activeTab === 'aging' && (
        <TicketAgingChart
          data={agingData}
          isLoading={loadingMap.aging}
          error={errorMap.aging}
        />
      )}

      {/* TAB 4: PRIORITY & CATEGORY (4.5 & 4.6) */}
      {activeTab === 'priority_category' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '20px' }}>
          <PriorityDistributionChart
            data={priorityData}
            isLoading={loadingMap.priority}
            error={errorMap.priority}
          />
          <CategoryDistributionChart
            data={categoryData}
            isLoading={loadingMap.category}
            error={errorMap.category}
          />
        </div>
      )}

      {/* TAB 5: TECHNICIAN WORKLOAD (4.7) */}
      {activeTab === 'technicians' && (
        <TechnicianWorkloadChart
          data={techniciansData}
          isLoading={loadingMap.technicians}
          error={errorMap.technicians}
        />
      )}

      {/* TAB 6: SLA ANALYTICS (4.8) */}
      {activeTab === 'sla' && (
        <SlaComplianceChart
          data={slaData}
          isLoading={loadingMap.sla}
          error={errorMap.sla}
        />
      )}

      {/* TAB 7: RESPONSE & RESOLUTION TIMES (4.9 & 4.10) */}
      {activeTab === 'performance' && (
        <ResponseResolutionTimeChart
          data={performanceData}
          isLoading={loadingMap.performance}
          error={errorMap.performance}
        />
      )}

      {/* TAB 8: ESCALATIONS (4.11) */}
      {activeTab === 'escalations' && (
        <EscalationAnalyticsChart
          data={escalationsData}
          isLoading={loadingMap.escalations}
          error={errorMap.escalations}
        />
      )}

      {/* TAB 9: MEMBER 3 API CONTRACTS & SCHEMA INSPECTOR (Section 8) */}
      {activeTab === 'api_contract' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div
            style={{
              padding: '18px 22px',
              background: '#14243A',
              border: '1px solid #24364D',
              borderRadius: '10px'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
              <FileCode size={20} color="#00D6D0" />
              <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#F1F5F9', margin: 0 }}>
                Member 3 Backend API Contract Specifications
              </h2>
            </div>
            <p style={{ fontSize: '0.8rem', color: '#94A3B8', margin: 0 }}>
              Official specifications for all 10 endpoints required to fulfill Phase 3 Service Desk Observability.
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {Object.entries(SERVICE_DESK_API_CONTRACTS).map(([key, c]) => (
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
                    <span style={{ color: '#64748B' }}>Supported Query Params: </span>
                    <code style={{ color: '#38BDF8' }}>{c.queryParams.join(', ')}</code>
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
    </div>
  );
}
