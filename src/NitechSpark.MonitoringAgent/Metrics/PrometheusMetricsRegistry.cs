using System.Globalization;
using System.Text;
using Microsoft.Extensions.Options;
using NitechSpark.MonitoringAgent.Configuration;
using NitechSpark.MonitoringAgent.Sensors;

namespace NitechSpark.MonitoringAgent.Metrics;

public class PrometheusMetricsRegistry
{
    private readonly AgentOptions _options;
    private readonly string _hostLabel;
    private readonly string _envLabel;

    // Metric values (thread-safe atomic updates)
    public double UltraViewerProcessRunning { get; set; }
    public double UltraViewerSessionActive { get; set; } // 0=Inactive, 1=Active, 2=Unknown
    public double UltraViewerSessionDurationSeconds { get; set; }
    public double UltraViewerSessionType { get; set; } // 0=None, 1=Inbound, 2=Outbound, 3=Unknown
    public double EndpointIdleSeconds { get; set; }
    public double MonitorAgentUp { get; set; } = 1.0;
    public double MonitorLastSuccessTimestampSeconds { get; set; }
    public double AlertIdleDuringSessionFiring { get; set; }
    public string SessionDetectionStatus { get; set; } = "valid";

    // System resource metrics
    public double SystemCpuUsagePercent { get; set; }
    public double SystemMemoryUsedBytes { get; set; }
    public double SystemMemoryAvailableBytes { get; set; }
    public double SystemDiskFreeBytes { get; set; }

    public PrometheusMetricsRegistry(IOptions<AgentOptions> options)
    {
        _options = options.Value;
        _hostLabel = string.IsNullOrWhiteSpace(_options.HostIdentifier)
            ? Environment.MachineName
            : _options.HostIdentifier;
        _envLabel = _options.EnvironmentName;
    }

    public string GeneratePrometheusExposition()
    {
        var sb = new StringBuilder();
        string labels = $"host=\"{EscapeLabel(_hostLabel)}\",env=\"{EscapeLabel(_envLabel)}\"";

        // 1. Process Running
        AppendGauge(sb,
            "nitechspark_ultraviewer_process_running",
            "Indicates whether any UltraViewer process (desktop, service, or helper) is running (1=Running, 0=Stopped).",
            labels,
            UltraViewerProcessRunning);

        // 2. Session Active (0=Inactive, 1=Active, 2=Unknown)
        AppendGauge(sb,
            "nitechspark_ultraviewer_session_active",
            "Confirmed UltraViewer remote session state (0=Inactive, 1=Active, 2=Detection state unknown/invalid).",
            labels,
            UltraViewerSessionActive);

        // 3. Session Duration
        AppendGauge(sb,
            "nitechspark_ultraviewer_session_duration_seconds",
            "Duration of the currently confirmed remote session in seconds (0 if inactive).",
            labels,
            UltraViewerSessionDurationSeconds);

        // 4. Session Type
        AppendGauge(sb,
            "nitechspark_ultraviewer_session_type",
            "Type of remote session (0=None, 1=Inbound, 2=Outbound, 3=Unknown).",
            labels,
            UltraViewerSessionType);

        // 5. Endpoint Idle Duration
        AppendGauge(sb,
            "nitechspark_endpoint_idle_seconds",
            "Seconds elapsed since last system-wide user mouse or keyboard input.",
            labels,
            EndpointIdleSeconds);

        // 6. Agent Up
        AppendGauge(sb,
            "nitechspark_monitor_agent_up",
            "Status of Partum Solutions Windows Monitoring Agent service (1=Healthy, 0=Down).",
            labels,
            MonitorAgentUp);

        // 7. Last Success Timestamp
        AppendGauge(sb,
            "nitechspark_monitor_last_success_timestamp_seconds",
            "Unix epoch timestamp in seconds of the last successful agent monitoring cycle.",
            labels,
            MonitorLastSuccessTimestampSeconds);

        // 8. Idle Alert Firing
        AppendGauge(sb,
            "nitechspark_alert_idle_during_session_firing",
            "Active alert indicator: remote session is active and endpoint idle duration exceeds configured threshold (1=Alerting, 0=Normal).",
            labels,
            AlertIdleDuringSessionFiring);

        // 9. Session Detection Status Indicator
        sb.Append("# HELP nitechspark_session_detection_status Indicator of session state telemetry validity (1=Current status).\n");
        sb.Append("# TYPE nitechspark_session_detection_status gauge\n");
        sb.Append($"nitechspark_session_detection_status{{{labels},status=\"{EscapeLabel(SessionDetectionStatus)}\"}} 1\n");

        // 10. System metrics
        if (SystemCpuUsagePercent >= 0)
        {
            AppendGauge(sb,
                "nitechspark_system_cpu_usage_percent",
                "Host CPU utilization percentage.",
                labels,
                SystemCpuUsagePercent);
        }

        if (SystemMemoryAvailableBytes > 0)
        {
            AppendGauge(sb,
                "nitechspark_system_memory_available_bytes",
                "Host physical memory available in bytes.",
                labels,
                SystemMemoryAvailableBytes);
        }

        if (SystemMemoryUsedBytes > 0)
        {
            AppendGauge(sb,
                "nitechspark_system_memory_used_bytes",
                "Host physical memory used in bytes.",
                labels,
                SystemMemoryUsedBytes);
        }

        if (SystemDiskFreeBytes > 0)
        {
            AppendGauge(sb,
                "nitechspark_system_disk_free_bytes",
                "Host primary disk available free space in bytes.",
                labels,
                SystemDiskFreeBytes);
        }

        return sb.ToString().Replace("\r\n", "\n").TrimEnd('\n') + "\n";
    }

    private static void AppendGauge(StringBuilder sb, string name, string help, string labels, double value)
    {
        sb.Append($"# HELP {name} {help}\n");
        sb.Append($"# TYPE {name} gauge\n");
        sb.Append($"{name}{{{labels}}} {value.ToString("F3", CultureInfo.InvariantCulture)}\n");
    }

    private static string EscapeLabel(string val)
    {
        return val.Replace("\\", "\\\\").Replace("\"", "\\\"").Replace("\n", "\\n");
    }
}
