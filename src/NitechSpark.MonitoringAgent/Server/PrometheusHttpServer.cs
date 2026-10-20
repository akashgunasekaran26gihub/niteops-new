using System.Net;
using System.Text;
using System.Text.Json;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using NitechSpark.MonitoringAgent.Configuration;
using NitechSpark.MonitoringAgent.Metrics;

namespace NitechSpark.MonitoringAgent.Server;

public class PrometheusHttpServer : IDisposable
{
    private readonly ILogger<PrometheusHttpServer> _logger;
    private readonly AgentOptions _options;
    private readonly PrometheusMetricsRegistry _registry;
    private HttpListener? _listener;
    private CancellationTokenSource? _cts;
    private Task? _listenerTask;

    public PrometheusHttpServer(
        ILogger<PrometheusHttpServer> logger,
        IOptions<AgentOptions> options,
        PrometheusMetricsRegistry registry)
    {
        _logger = logger;
        _options = options.Value;
        _registry = registry;
    }

    public void Start()
    {
        if (_listener != null && _listener.IsListening) return;

        _listener = new HttpListener();
        string binding = string.IsNullOrWhiteSpace(_options.HostBinding) ? "*" : _options.HostBinding;
        
        // Register prefixes
        string prefix = $"http://{binding}:{_options.Port}/";
        _listener.Prefixes.Add(prefix);

        try
        {
            _listener.Start();
            _logger.LogInformation("Prometheus HTTP metrics server started on {Prefix}", prefix);
        }
        catch (HttpListenerException ex) when (ex.ErrorCode == 5) // Access Denied
        {
            _logger.LogWarning("Access denied binding to wildcard prefix {Prefix}. Falling back to localhost.", prefix);
            _listener.Close();
            _listener = new HttpListener();
            _listener.Prefixes.Add($"http://localhost:{_options.Port}/");
            _listener.Prefixes.Add($"http://127.0.0.1:{_options.Port}/");
            _listener.Start();
            _logger.LogInformation("Prometheus HTTP metrics server started on fallback localhost:{Port}", _options.Port);
        }

        _cts = new CancellationTokenSource();
        _listenerTask = Task.Run(() => ListenLoopAsync(_cts.Token));
    }

    private async Task ListenLoopAsync(CancellationToken ct)
    {
        while (!ct.IsCancellationRequested && _listener != null && _listener.IsListening)
        {
            try
            {
                var context = await _listener.GetContextAsync();
                _ = ProcessRequestAsync(context);
            }
            catch (HttpListenerException) when (ct.IsCancellationRequested)
            {
                break;
            }
            catch (Exception ex)
            {
                if (!ct.IsCancellationRequested)
                {
                    _logger.LogError(ex, "Error accepting HTTP connection.");
                }
            }
        }
    }

    private async Task ProcessRequestAsync(HttpListenerContext context)
    {
        var response = context.Response;
        try
        {
            var remoteEndpoint = context.Request.RemoteEndPoint;

            // Security: Enforce IP Allowlist
            if (_options.EnforceIpAllowlist && !IsClientAuthorized(remoteEndpoint?.Address))
            {
                _logger.LogWarning("Blocked unauthorized metrics scrape attempt from {IpAddress}", remoteEndpoint?.Address);
                response.StatusCode = (int)HttpStatusCode.Forbidden;
                byte[] forbiddenBytes = Encoding.UTF8.GetBytes("403 Forbidden: Remote address not authorized.");
                await response.OutputStream.WriteAsync(forbiddenBytes);
                response.Close();
                return;
            }

            string rawPath = context.Request.Url?.AbsolutePath ?? "/";

            if (rawPath.Equals("/metrics", StringComparison.OrdinalIgnoreCase))
            {
                string metricsText = _registry.GeneratePrometheusExposition();
                byte[] buffer = Encoding.UTF8.GetBytes(metricsText);
                response.ContentType = "text/plain; version=0.0.4; charset=utf-8";
                response.StatusCode = (int)HttpStatusCode.OK;
                response.ContentLength64 = buffer.Length;
                await response.OutputStream.WriteAsync(buffer);
            }
            else if (rawPath.Equals("/health", StringComparison.OrdinalIgnoreCase) ||
                     rawPath.Equals("/", StringComparison.OrdinalIgnoreCase))
            {
                var health = new
                {
                    status = "healthy",
                    service = "Partum Solutions Windows Monitoring Agent",
                    version = "1.0.0",
                    host = Environment.MachineName,
                    environment = _options.EnvironmentName,
                    sessionActive = _registry.UltraViewerSessionActive == 1.0,
                    idleAlertFiring = _registry.AlertIdleDuringSessionFiring == 1.0,
                    timestamp = DateTimeOffset.UtcNow
                };

                byte[] buffer = JsonSerializer.SerializeToUtf8Bytes(health);
                response.ContentType = "application/json; charset=utf-8";
                response.StatusCode = (int)HttpStatusCode.OK;
                response.ContentLength64 = buffer.Length;
                await response.OutputStream.WriteAsync(buffer);
            }
            else
            {
                response.StatusCode = (int)HttpStatusCode.NotFound;
                byte[] notFound = Encoding.UTF8.GetBytes("404 Not Found");
                await response.OutputStream.WriteAsync(notFound);
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error handling HTTP request.");
            try
            {
                response.StatusCode = (int)HttpStatusCode.InternalServerError;
            }
            catch { }
        }
        finally
        {
            try { response.Close(); } catch { }
        }
    }

    public bool IsClientAuthorized(IPAddress? clientIp)
    {
        if (clientIp == null) return false;

        // Convert IPv4-mapped IPv6 addresses (e.g. ::ffff:192.168.1.5) to IPv4
        if (clientIp.IsIPv4MappedToIPv6)
        {
            clientIp = clientIp.MapToIPv4();
        }

        // Loopback always authorized
        if (IPAddress.IsLoopback(clientIp)) return true;

        foreach (string subnet in _options.AllowedSubnets)
        {
            if (IsIpInSubnet(clientIp, subnet)) return true;
        }

        return false;
    }

    private static bool IsIpInSubnet(IPAddress ip, string subnetCidr)
    {
        try
        {
            string[] parts = subnetCidr.Split('/');
            var networkIp = IPAddress.Parse(parts[0]);

            if (parts.Length == 1)
            {
                return ip.Equals(networkIp);
            }

            int prefixLength = int.Parse(parts[1]);
            byte[] ipBytes = ip.GetAddressBytes();
            byte[] netBytes = networkIp.GetAddressBytes();

            if (ipBytes.Length != netBytes.Length) return false;

            int fullBytes = prefixLength / 8;
            int remainingBits = prefixLength % 8;

            for (int i = 0; i < fullBytes; i++)
            {
                if (ipBytes[i] != netBytes[i]) return false;
            }

            if (remainingBits > 0 && fullBytes < ipBytes.Length)
            {
                byte mask = (byte)(0xFF << (8 - remainingBits));
                if ((ipBytes[fullBytes] & mask) != (netBytes[fullBytes] & mask)) return false;
            }

            return true;
        }
        catch
        {
            return false;
        }
    }

    public void Stop()
    {
        try
        {
            _cts?.Cancel();
            _listener?.Stop();
            _listenerTask?.Wait(2000);
            _logger.LogInformation("Prometheus HTTP server stopped.");
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error stopping Prometheus HTTP server.");
        }
    }

    public void Dispose()
    {
        Stop();
        _cts?.Dispose();
        _listener?.Close();
    }
}
