using NitechSpark.MonitoringAgent;
using NitechSpark.MonitoringAgent.Configuration;
using NitechSpark.MonitoringAgent.Metrics;
using NitechSpark.MonitoringAgent.Sensors;
using NitechSpark.MonitoringAgent.Server;
using NitechSpark.MonitoringAgent.Services;

var builder = Host.CreateApplicationBuilder(args);

// Enable Windows Service lifecycle management
builder.Services.AddWindowsService(options =>
{
    options.ServiceName = "NitechSparkMonitoringAgent";
});

// Bind configuration
builder.Services.Configure<AgentOptions>(
    builder.Configuration.GetSection(AgentOptions.SectionName));

// Validate configuration early
var agentConfig = builder.Configuration
    .GetSection(AgentOptions.SectionName)
    .Get<AgentOptions>() ?? new AgentOptions();

if (agentConfig.IdleThresholdSeconds <= 0)
{
    throw new InvalidOperationException("IdleThresholdSeconds must be greater than 0.");
}

if (agentConfig.Port is < 1 or > 65535)
{
    throw new InvalidOperationException($"Invalid port {agentConfig.Port}. Must be between 1 and 65535.");
}

// Register Sensors and Services
builder.Services.AddSingleton<IIdleSensor, Win32IdleSensor>();
builder.Services.AddSingleton<IUltraViewerSensor, UltraViewerSensor>();
builder.Services.AddSingleton<AlertLogicEvaluator>();
builder.Services.AddSingleton<PrometheusMetricsRegistry>();
builder.Services.AddSingleton<PrometheusHttpServer>();

// Register Worker and Background Services
builder.Services.AddHostedService<Worker>();
builder.Services.AddHostedService<AutoRegistrationService>();

var host = builder.Build();
host.Run();
