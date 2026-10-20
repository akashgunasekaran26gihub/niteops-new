# Security and Privacy Policy Documentation

**Project:** Partum Solutions Windows Monitoring Agent  
**Compliance Standard:** Corporate Endpoint Governance, Privacy by Design, and GDPR/CCPA Employee Privacy Principles  

---

## 1. Security Architecture & Controls

### 1.1 Least-Privilege Execution Model
- **Service Identity:** Runs as `NT AUTHORITY\SYSTEM` (or a dedicated gMSA / Virtual Service Account `NT SERVICE\NitechSparkMonitoringAgent`).
- **File System Permissions:** The installation directory (`C:\Program Files\PartumSolutions\MonitoringAgent`) has inheritance disabled. Only `BUILTIN\Administrators` and `NT AUTHORITY\SYSTEM` possess Full Control. Standard domain users and interactive users have no write or execute alteration permissions.
- **Service Security Descriptor:** Configured via `sc.exe` to prevent unprivileged users from pausing, reconfiguring, or stopping the service.

### 1.2 Network Security & Attack Surface Minimization
- **No Remote Command Execution (RCE):** The agent does **not** implement any command execution, RPC, shell, or remote management API. It is strictly a read-only metric telemetry exporter.
- **No Dynamic Code Loading or Auto-Updates:** The agent does not download, evaluate, or execute external scripts, packages, or binaries. Upgrades are handled strictly via enterprise configuration management (SCCM, Intune, or Group Policy).
- **IP / Subnet Restriction:** The embedded HTTP listener enforces strict IP allowlisting (`AllowedSubnets`). Scrape requests originating outside authorized monitoring subnets receive `403 Forbidden` and are logged as security audit events.
- **Windows Firewall Hardening:** Inbound firewall rules restrict port `9182` strictly to the `Domain` and `Private` network profiles.

### 1.3 Credential Safety
- Zero credentials (passwords, tokens, database secrets, or API keys) are stored in source code, repository commits, or configuration files (`appsettings.json`).

---

## 2. Employee Privacy Compliance

Partum Solutions enforces strict employee privacy boundaries. Monitoring agents deployed on company workstations must never infringe upon personal privacy or collect sensitive user data.

### 2.1 Prohibited Data Collections (Strictly Enforced)

| Telemetry Type | Status | Implementation Guarantee |
| :--- | :--- | :--- |
| **Keystroke Logging** | **PROHIBITED** | The agent never inspects keyboard scan codes or character streams. `GetLastInputInfo` returns only the system timestamp of the last activity event. |
| **Screen Capture / Screenshots** | **PROHIBITED** | Zero GDI, DirectX, or screen-scraping APIs are invoked. No image files or video streams are captured or stored. |
| **Clipboard Inspection** | **PROHIBITED** | The Windows clipboard API (`GetClipboardData`) is completely unreferenced. |
| **Passwords / Passphrases** | **PROHIBITED** | The agent does not read form inputs, credential vaults, or browser memory. |
| **Private Messages & Email** | **PROHIBITED** | Chat text and messaging applications are not inspected. |
| **Web Browsing Activity** | **PROHIBITED** | URL histories, DNS caches, and browser profiles are never touched. |

### 2.2 Approved Telemetry Collected
The agent collects **only** the following operational signals:
1. UltraViewer process presence (`UltraViewer_Desktop.exe`, `UltraViewer_Service.exe`, `uv_x64.exe`).
2. Confirmed remote session state (active, inactive, or unknown) via multi-signal network socket and window handle analysis.
3. Elapsed duration of active remote sessions.
4. Seconds since last input (mouse movement or keypress) to detect idle state.
5. Standard host resource usage (CPU%, RAM bytes, disk free space).
6. Agent uptime and telemetry freshness timestamps.

---

## 3. Employee Notification Guidelines

In accordance with corporate governance and applicable privacy laws, employees must be notified prior to agent deployment on their endpoints:

> **Notice to Employees:**  
> *"Partum Solutions endpoints are equipped with an automated operational telemetry agent that monitors workstation availability and remote support tool activity (UltraViewer). The agent tracks whether remote assistance sessions are active and measures workstation idle time during sessions to ensure support security. This agent DOES NOT record keystrokes, capture screen images, inspect clipboard contents, or track web browsing."*
