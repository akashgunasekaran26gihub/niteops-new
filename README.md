# Partum Solutions: Windows Idle & UltraViewer Session Monitoring Agent

A lightweight, enterprise-grade Windows monitoring agent that collects endpoint activity signals and UltraViewer remote-access session telemetry, exposes Prometheus metrics, and enables Grafana operational dashboards and administrator alerts.

---

## 1. Architecture

```
Windows Endpoint (Worker Service) ──> Prometheus (:9182/metrics) ──> Grafana ──> Administrator Alerts
```

- **Service Lifecycle:** Built with universal multi-target C# (.NET 8 and .NET Framework 4.8/4.7.2/4.6.2) running as a native Windows Service with auto-restart recovery on Windows 7, Windows 10, and Windows 11 (x86 & x64).
- **Resource Footprint:** Minimal CPU (< 0.1%), low RAM (~15MB), zero invasive background polling.
- **Multi-Signal UltraViewer Detector:** Distinguishes confirmed active sessions from process presence using socket analysis, helper process detection (`uv_x64.exe`), and viewport window handles.
- **Privacy by Design:** Collects only operational metrics. Zero keylogging, zero screen scraping, zero clipboard inspection, zero browsing history.

---

## 2. Deliverables Directory Structure

```
Ideal_windows_Agent/
├── src/
│   └── NitechSpark.MonitoringAgent/        # Complete C# .NET 8 Windows Service Source Code
│       ├── Configuration/AgentOptions.cs   # Configuration schema & validation
│       ├── Metrics/PrometheusMetricsRegistry.cs # Prometheus 0.0.4 text exposition engine
│       ├── Sensors/Win32IdleSensor.cs      # Native Win32 GetLastInputInfo idle detector
│       ├── Sensors/UltraViewerSensor.cs   # Multi-signal UltraViewer session detector
│       ├── Server/PrometheusHttpServer.cs  # High-performance HTTP server with CIDR allowlist
│       ├── Services/AlertLogicEvaluator.cs # Alert evaluation with cooldown & deduplication
│       ├── Worker.cs                       # BackgroundService orchestration loop
│       ├── Program.cs                      # Service bootstrap & DI container
│       └── appsettings.json                # Production configuration settings
├── tests/
│   └── NitechSpark.MonitoringAgent.Tests/  # Comprehensive Unit & Integration Test Suite (xUnit)
│       ├── AlertLogicEvaluatorTests.cs     # Tests for all 5 alert states, cooldowns
│       ├── PrometheusMetricsRegistryTests.cs # Metric schema & numeric boolean tests
│       └── PrometheusHttpServerSecurityTests.cs # Security & CIDR allowlist tests
├── deploy/
│   ├── service/
│   │   ├── install-service.ps1             # Automated service installation with ACL & firewall
│   │   └── uninstall-service.ps1           # Safe uninstallation and cleanup script
│   ├── prometheus/
│   │   ├── prometheus.yml                  # Prometheus scrape configuration
│   │   └── alerts.yml                      # Production Prometheus alert rules
│   └── grafana/
│       ├── dashboard.json                  # Ready-to-import Grafana dashboard
│       └── email_notification_setup.md     # Admin email alert notification setup
├── docs/
│   ├── TECHNICAL_LIMITATIONS_REPORT.md     # Technical limitations report on UltraViewer
│   ├── SECURITY_AND_PRIVACY.md             # Security architecture & employee privacy compliance
│   ├── TROUBLESHOOTING_GUIDE.md            # Diagnostic checklist & troubleshooting steps
│   └── DEPLOYMENT_AND_ROLLBACK.md          # Enterprise deployment, upgrade, and rollback
├── NitechSpark.Monitoring.sln              # Master Visual Studio / .NET Solution
└── README.md                               # Project documentation
```

---

## 3. Build & Dependency Instructions

### Supported Operating Systems
- Windows 7 SP1 (x86 & x64) with .NET Framework 4.6.2+
- Windows 10 (all editions, x86 & x64)
- Windows 11 (all editions, x64)
- Windows Server 2008 R2, 2012, 2016, 2019, 2022

### Developer Prerequisites (for building from source)
- .NET 8.0 SDK (x64)

### Build the Solution
```powershell
dotnet build NitechSpark.Monitoring.sln
```

### Run Tests
```powershell
dotnet test NitechSpark.Monitoring.sln
```

### Publish Release Package
```powershell
dotnet publish src/NitechSpark.MonitoringAgent/NitechSpark.MonitoringAgent.csproj -c Release -o deploy/publish
```

---

## 4. Installation & Service Management

### Quick Installation (PowerShell Administrator)
```powershell
cd deploy\service
.\install-service.ps1
```

### Verify Local Agent Health & Metrics
```powershell
# Health check
Invoke-RestMethod -Uri "http://localhost:9182/health"

# Prometheus metrics
curl.exe http://localhost:9182/metrics
```

### Uninstall
```powershell
cd deploy\service
.\uninstall-service.ps1
```

---

## 5. Metric Reference

| Metric | Type | Values | Description |
| :--- | :--- | :--- | :--- |
| `nitechspark_ultraviewer_process_running` | Gauge | `0` or `1` | UltraViewer process presence |
| `nitechspark_ultraviewer_session_active` | Gauge | `0`, `1`, `2` | `0` = Inactive, `1` = Confirmed Active, `2` = Detection Unknown |
| `nitechspark_ultraviewer_session_duration_seconds` | Gauge | `seconds` | Elapsed duration of currently active session |
| `nitechspark_ultraviewer_session_type` | Gauge | `0`, `1`, `2` | `0` = None, `1` = Inbound, `2` = Outbound |
| `nitechspark_endpoint_idle_seconds` | Gauge | `seconds` | System-wide idle duration from `GetLastInputInfo` |
| `nitechspark_monitor_agent_up` | Gauge | `1` or `0` | Agent service availability |
| `nitechspark_monitor_last_success_timestamp_seconds`| Gauge | `epoch` | Freshness timestamp of last sensor evaluation |
| `nitechspark_alert_idle_during_session_firing` | Gauge | `0` or `1` | `1` when active session idle exceeds threshold |
| `nitechspark_session_detection_status` | Gauge | `1` | Status label (`valid` or `unknown`) |
