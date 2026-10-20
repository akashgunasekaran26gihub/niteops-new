<#
.SYNOPSIS
    Starts the Monitoring Agent interactively in the current console for rapid testing with VirtualBox.
#>
param(
    [int]$IdleThresholdSeconds = 60 # Set to 60s for rapid testing during evaluation
)

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "  Partum Solutions - Monitoring Agent Interactive Test   " -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

# Detect Host IPs
Write-Host "`n[1] Detecting Laptop IP addresses for VirtualBox scraping:" -ForegroundColor Yellow
$ips = Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.InterfaceAlias -notlike "*Loopback*" -and $_.IPAddress -notlike "169.254*" }
foreach ($ip in $ips) {
    Write-Host "    -> $($ip.InterfaceAlias): $($ip.IPAddress):9182" -ForegroundColor Green
}

Write-Host "`n[2] In your VirtualBox VM, add this to /etc/prometheus/prometheus.yml:" -ForegroundColor Yellow
$primaryIp = ($ips | Select-Object -First 1).IPAddress
Write-Host @"
  - job_name: 'partum_windows_laptop'
    metrics_path: '/metrics'
    static_configs:
      - targets: ['$primaryIp:9182']
"@ -ForegroundColor Gray

Write-Host "`n[3] Testing Idle Threshold configured to: $IdleThresholdSeconds seconds (for fast verification)" -ForegroundColor Yellow
Write-Host "    Press Ctrl+C at any time to stop testing.`n" -ForegroundColor DarkGray

# Update appsettings.json temporarily for fast testing if requested
$configPath = "$PSScriptRoot\deploy\publish\appsettings.json"
if (Test-Path $configPath) {
    $json = Get-Content $configPath -Raw | ConvertFrom-Json
    $json.MonitoringAgent.IdleThresholdSeconds = $IdleThresholdSeconds
    $json | ConvertTo-Json -Depth 5 | Set-Content $configPath
}

# Run the published agent
$exePath = "$PSScriptRoot\deploy\publish\NitechSpark.MonitoringAgent.exe"
& $exePath
