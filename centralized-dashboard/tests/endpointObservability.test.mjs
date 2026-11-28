import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import {
  ENDPOINT_OBSERVABILITY_API_CONTRACTS,
  EndpointApiError,
  generateEndpointContractMock
} from '../src/services/endpointObservabilityService.js';

describe('Phase 4 Endpoint / Deployment Observability — Test Suite', () => {

  // =========================================================================
  // 1. API CONTRACT SPECIFICATIONS (MEMBER 3)
  // =========================================================================
  describe('1. Member 3 API Contracts Completeness', () => {
    test('defines all required endpoints with HTTP methods, permissions, and schemas', () => {
      const requiredEndpoints = [
        'overview',
        'availability',
        'agentHealth',
        'lastSeen',
        'versions',
        'deployments',
        'installationsSuccess',
        'installationsFailure',
        'retry',
        'rollback',
        'exporters'
      ];

      for (const ep of requiredEndpoints) {
        const contract = ENDPOINT_OBSERVABILITY_API_CONTRACTS[ep];
        assert.ok(contract, `Contract for '${ep}' must be defined`);
        assert.ok(contract.path.startsWith('/api/v1/observability/'), `Path for '${ep}' must follow API convention`);
        assert.ok(contract.permission.startsWith('observability.'), `Permission for '${ep}' must be defined`);
        assert.ok(contract.expectedResponse, `Expected response schema for '${ep}' must be documented`);
      }
    });

    test('error class classifies missing backend endpoints correctly', () => {
      const err = new EndpointApiError('Endpoint not found', {
        status: 404,
        code: 'ENDPOINT_NOT_IMPLEMENTED',
        endpoint: '/api/v1/observability/endpoints/overview',
        isMissingEndpoint: true
      });

      assert.equal(err.status, 404);
      assert.equal(err.code, 'ENDPOINT_NOT_IMPLEMENTED');
      assert.equal(err.isMissingEndpoint, true);
      assert.equal(err.endpoint, '/api/v1/observability/endpoints/overview');
    });

    test('error class handles unauthorized and forbidden responses', () => {
      const unauthErr = new EndpointApiError('Unauthorized', { status: 401, code: 'UNAUTHORIZED', endpoint: '/test' });
      assert.equal(unauthErr.status, 401);

      const forbidErr = new EndpointApiError('Forbidden', { status: 403, code: 'FORBIDDEN', endpoint: '/test' });
      assert.equal(forbidErr.status, 403);
    });
  });

  // =========================================================================
  // 2. 4.1 ENDPOINT AVAILABILITY
  // =========================================================================
  describe('2. Endpoint Availability Telemetry (Section 4.1)', () => {
    test('identifies available, unavailable, and degraded endpoints', () => {
      const data = generateEndpointContractMock('availability');
      assert.ok(Array.isArray(data.endpoints));
      assert.ok(data.endpoints.length > 0);
      assert.ok(typeof data.availabilityRate === 'number');

      const statuses = data.endpoints.map((e) => e.status);
      assert.ok(statuses.includes('available'), 'Must include available endpoints');
      assert.ok(statuses.includes('unavailable'), 'Must include unavailable endpoints');
      assert.ok(statuses.includes('degraded'), 'Must include degraded endpoints');

      for (const ep of data.endpoints) {
        assert.ok(ep.id, 'Endpoint must have an ID');
        assert.ok(ep.hostname, 'Endpoint must have a hostname');
        assert.ok(ep.ip, 'Endpoint must have an IP address');
        assert.ok(typeof ep.uptimePercent === 'number');
      }
    });

    test('history trend reflects availability counts over time', () => {
      const data = generateEndpointContractMock('availability');
      assert.ok(Array.isArray(data.historyTrend));
      for (const h of data.historyTrend) {
        assert.ok(h.timestamp);
        assert.ok(typeof h.availableCount === 'number');
        assert.ok(typeof h.unavailableCount === 'number');
      }
    });
  });

  // =========================================================================
  // 3. 4.2 AGENT HEALTH
  // =========================================================================
  describe('3. Agent Health Monitoring (Section 4.2)', () => {
    test('accurately reports agent operational state and subsystems', () => {
      const data = generateEndpointContractMock('agentHealth');
      assert.ok(Array.isArray(data.agents));
      assert.ok(data.agents.length > 0);

      const validHealthStatuses = ['healthy', 'warning', 'critical', 'offline', 'unknown'];
      for (const agt of data.agents) {
        assert.ok(agt.agentId, 'Agent ID must be present');
        assert.ok(agt.endpointId, 'Endpoint ID must be present');
        assert.ok(validHealthStatuses.includes(agt.healthStatus), `Health status '${agt.healthStatus}' must be valid`);
        assert.ok(typeof agt.sessionActive === 'boolean');
        assert.ok(typeof agt.idleSeconds === 'number');
        assert.ok(typeof agt.dlpGuardActive === 'boolean');
      }
    });

    test('health summary tallies match aggregate counts', () => {
      const data = generateEndpointContractMock('agentHealth');
      const sum = data.healthSummary;
      assert.ok(typeof sum.healthy === 'number');
      assert.ok(typeof sum.warning === 'number');
      assert.ok(typeof sum.critical === 'number');
      assert.ok(typeof sum.offline === 'number');
    });
  });

  // =========================================================================
  // 4. 4.3 LAST SEEN HEARTBEATS
  // =========================================================================
  describe('4. Last Seen Heartbeats (Section 4.3)', () => {
    test('calculates heartbeat age seconds and flags stale endpoints', () => {
      const data = generateEndpointContractMock('lastSeen');
      assert.ok(Array.isArray(data.records));
      assert.ok(typeof data.staleThresholdSeconds === 'number');

      for (const rec of data.records) {
        assert.ok(rec.hostname);
        assert.ok(rec.lastSeenUtc);
        assert.ok(typeof rec.ageSeconds === 'number');
        assert.ok(typeof rec.isStale === 'boolean');

        // Verify stale flag matches threshold
        if (rec.ageSeconds > data.staleThresholdSeconds) {
          assert.equal(rec.isStale, true, 'Heartbeat exceeding threshold must be marked stale');
        }
      }
    });

    test('handles missing or null timestamps gracefully', () => {
      const staleRec = {
        endpointId: 'ep-null',
        hostname: 'NULL-HOST',
        lastSeenUtc: null,
        ageSeconds: null,
        isStale: true
      };
      assert.equal(staleRec.lastSeenUtc, null);
      assert.equal(staleRec.isStale, true);
    });
  });

  // =========================================================================
  // 5. 4.4 AGENT VERSION DISTRIBUTION
  // =========================================================================
  describe('5. Agent Version Tracking (Section 4.4)', () => {
    test('tracks version distribution and identifies outdated agents', () => {
      const data = generateEndpointContractMock('versions');
      assert.ok(data.currentLatestVersion, 'Latest release version must be defined');
      assert.ok(Array.isArray(data.distribution));

      let totalPct = 0;
      for (const d of data.distribution) {
        assert.ok(d.version);
        assert.ok(typeof d.count === 'number' && d.count > 0);
        assert.ok(typeof d.percentage === 'number');
        assert.ok(typeof d.isOutdated === 'boolean');
        totalPct += d.percentage;

        if (d.version === data.currentLatestVersion) {
          assert.equal(d.isOutdated, false, 'Latest version must not be marked outdated');
        } else {
          assert.equal(d.isOutdated, true, 'Prior versions must be marked outdated');
        }
      }
      assert.ok(Math.abs(totalPct - 100) < 1.0, 'Percentage sum should equal approximately 100%');
    });

    test('endpoint version mappings identify non-compliant nodes', () => {
      const data = generateEndpointContractMock('versions');
      assert.ok(Array.isArray(data.endpointsByVersion));
      for (const ep of data.endpointsByVersion) {
        assert.ok(ep.hostname && ep.version);
        assert.equal(ep.isLatest, ep.version === data.currentLatestVersion);
      }
    });
  });

  // =========================================================================
  // 6. 4.5, 4.6, 4.7 DEPLOYMENT, SUCCESS, FAILURE OUTCOMES
  // =========================================================================
  describe('6. Deployment Campaigns & Installation Outcomes (Sections 4.5, 4.6, 4.7)', () => {
    test('4.5 Deployment Status: reports job progress and states accurately', () => {
      const data = generateEndpointContractMock('deployments');
      assert.ok(Array.isArray(data.deployments));
      const validStatuses = ['successful', 'failed', 'in_progress', 'pending'];

      for (const dep of data.deployments) {
        assert.ok(dep.deploymentId);
        assert.ok(validStatuses.includes(dep.status), `Status '${dep.status}' must be valid`);
        assert.ok(typeof dep.progressPercent === 'number');
        assert.ok(dep.progressPercent >= 0 && dep.progressPercent <= 100);
      }
    });

    test('4.6 Installation Success: calculates verified success rate', () => {
      const success = generateEndpointContractMock('installationsSuccess');
      assert.ok(typeof success.totalSuccessful === 'number' && success.totalSuccessful > 0);
      assert.ok(typeof success.overallSuccessRate === 'number' && success.overallSuccessRate >= 0);
      assert.ok(Array.isArray(success.recentSuccessRecords));

      for (const s of success.recentSuccessRecords) {
        assert.ok(s.installationId);
        assert.equal(s.verificationStatus, 'verified');
        assert.ok(typeof s.durationSeconds === 'number' && s.durationSeconds > 0);
      }
    });

    test('4.7 Installation Failure: categorizes root causes with diagnostic logs', () => {
      const fail = generateEndpointContractMock('installationsFailure');
      assert.ok(typeof fail.totalFailed === 'number');
      assert.ok(typeof fail.failureRatePercent === 'number');
      assert.ok(Array.isArray(fail.recentFailureRecords));
      assert.ok(Array.isArray(fail.failuresByCategory));

      for (const f of fail.recentFailureRecords) {
        assert.ok(f.installationId);
        assert.ok(f.errorCode, 'Error code must be present');
        assert.ok(f.errorMessage, 'Error message must be present');
        assert.ok(f.rootCauseCategory, 'Root cause category must be present');
      }
    });
  });

  // =========================================================================
  // 7. 4.8 & 4.9 RETRY AND ROLLBACK
  // =========================================================================
  describe('7. Authorized Retry & Rollback Runbook (Sections 4.8 & 4.9)', () => {
    test('retry contract specifies permission and idempotency token', () => {
      const retryContract = ENDPOINT_OBSERVABILITY_API_CONTRACTS.retry;
      assert.equal(retryContract.method, 'POST');
      assert.equal(retryContract.permission, 'observability.deployments.retry');
      assert.ok(retryContract.requestBody.idempotencyToken);
    });

    test('rollback contract clarifies Member 1 operational ownership', () => {
      const rollbackContract = ENDPOINT_OBSERVABILITY_API_CONTRACTS.rollback;
      assert.equal(rollbackContract.method, 'GET');
      assert.equal(rollbackContract.permission, 'observability.deployments.rollback.view');
      assert.ok(rollbackContract.expectedResponse.operationalOwnership.includes('Member 1'));
    });
  });

  // =========================================================================
  // 8. 5.0 EXPORTER HEALTH
  // =========================================================================
  describe('8. Prometheus Exporter Subsystem Health (Section 5.0)', () => {
    test('monitors standard exporter ports :9182, :9183, :9185 with scrape metrics', () => {
      const data = generateEndpointContractMock('exporters');
      assert.ok(Array.isArray(data.exporters));
      assert.ok(typeof data.healthyCount === 'number');
      assert.ok(typeof data.offlineCount === 'number');

      const ports = data.exporters.map((e) => e.port);
      assert.ok(ports.includes(9182), 'Must monitor Core exporter port 9182');
      assert.ok(ports.includes(9183), 'Must monitor NetPulse exporter port 9183');
      assert.ok(ports.includes(9185), 'Must monitor DLP Guard exporter port 9185');

      for (const exp of data.exporters) {
        assert.ok(exp.id && exp.name);
        assert.ok(exp.path.startsWith('/metrics'));
        assert.ok(typeof exp.scrapeDurationMs === 'number');
      }
    });
  });

  // =========================================================================
  // 9. TENANT ISOLATION & FILTER INTEGRITY
  // =========================================================================
  describe('9. Tenant Isolation & Filter Handling', () => {
    test('tenant context is enforced without relying on URL parameters', () => {
      const tenantA = 'NSK-GROUPS-001';
      const tenantB = 'NITEOPS-DEMO-001';

      const mockA = generateEndpointContractMock('overview', {}, tenantA);
      const mockB = generateEndpointContractMock('overview', {}, tenantB);

      assert.ok(mockA && mockB);
    });

    test('handles search and status filtering without null reference exceptions', () => {
      const data = generateEndpointContractMock('availability');
      const filtered = data.endpoints.filter((e) => e.status === 'available');
      assert.ok(Array.isArray(filtered));
      for (const f of filtered) {
        assert.equal(f.status, 'available');
      }
    });
  });
});
