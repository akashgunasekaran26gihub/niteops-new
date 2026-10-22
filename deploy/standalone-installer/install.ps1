# 1-Click Client Installer for Partum Solutions Windows Monitoring Agent
# Self-contained: No .NET runtime installation required.

param(
    [string]$InstallDir = "C:\Program Files\PartumSolutions\MonitoringAgent",
    [int]$Port = 9182,
    [string]$ServiceName = "NitechSparkMonitoringAgent",
    [string]$DisplayName = "Partum Solutions Windows Monitoring Agent"
)

# Auto-elevate to Administrator
if (-not ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
    Write-Host "[*] Requesting Administrator privileges..." -ForegroundColor Yellow
    Start-Process powershell.exe -Verb RunAs -ArgumentList "-NoProfile -ExecutionPolicy Bypass -File `"$PSCommandPath`""
    exit
}

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host " Partum Solutions Windows Monitoring Agent Installer       " -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

# 1. Stop service if already running
$existingService = Get-Service -Name $ServiceName -ErrorAction SilentlyContinue
if ($existingService) {
    Write-Host "[*] Stopping existing service..." -ForegroundColor Yellow
    Stop-Service -Name $ServiceName -Force -ErrorAction SilentlyContinue
    Start-Sleep -Seconds 2
}

# 2. Create Target Directory & Copy Files
Write-Host "[*] Installing to: $InstallDir" -ForegroundColor White
if (-not (Test-Path $InstallDir)) {
    New-Item -Path $InstallDir -ItemType Directory -Force | Out-Null
}

$sourceAgentDir = Join-Path $PSScriptRoot "agent"
if (-not (Test-Path "$sourceAgentDir\NitechSpark.MonitoringAgent.exe")) {
    $sourceAgentDir = $PSScriptRoot
}

Copy-Item -Path "$sourceAgentDir\*" -Destination $InstallDir -Recurse -Force
Write-Host "[+] Agent binaries copied successfully." -ForegroundColor Green

# 3. Configure Windows Firewall Inbound Rule
$firewallRule = "Partum_MonitoringAgent_9182"
Get-NetFirewallRule -Name $firewallRule -ErrorAction SilentlyContinue | Remove-NetFirewallRule -ErrorAction SilentlyContinue
New-NetFirewallRule -Name $firewallRule `
    -DisplayName "Partum Monitoring Agent (Prometheus Scraping)" `
    -Direction Inbound `
    -Protocol TCP `
    -LocalPort $Port `
    -Action Allow `
    -Profile Any `
    -Description "Inbound scrape rule for Partum Solutions Prometheus monitoring server." | Out-Null
Write-Host "[+] Windows Firewall rule configured for Port $Port." -ForegroundColor Green

# 4. Register Windows Service
$binaryPath = "`"$InstallDir\NitechSpark.MonitoringAgent.exe`""
if ($existingService) {
    Write-Host "[*] Updating service configuration..." -ForegroundColor Yellow
    & sc.exe config $ServiceName binPath= $binaryPath start= auto | Out-Null
} else {
    Write-Host "[*] Registering Windows Service ($ServiceName)..." -ForegroundColor Yellow
    & sc.exe create $ServiceName binPath= $binaryPath start= auto obj= "NT AUTHORITY\SYSTEM" DisplayName= $DisplayName | Out-Null
}

# Configure auto-restart on crash
& sc.exe failure $ServiceName reset= 0 actions= restart/5000/restart/10000/restart/30000 | Out-Null

# 5. Start Service
Write-Host "[*] Starting $DisplayName..." -ForegroundColor Yellow
Start-Service -Name $ServiceName
Start-Sleep -Seconds 2

$svcCheck = Get-Service -Name $ServiceName
if ($svcCheck.Status -eq 'Running') {
    Write-Host ""
    Write-Host "==========================================================" -ForegroundColor Green
    Write-Host " [SUCCESS] Agent is RUNNING as a background Windows Service!" -ForegroundColor Green
    Write-Host " - Hostname: $env:COMPUTERNAME" -ForegroundColor White
    Write-Host " - Prometheus Scrape Port: http://0.0.0.0:$Port/metrics" -ForegroundColor White
    Write-Host " - Discovery Server: http://192.168.1.101:8088/api/register" -ForegroundColor White
    Write-Host "==========================================================" -ForegroundColor Green
} else {
    Write-Host "[!] Warning: Service status is $($svcCheck.Status). Check event logs." -ForegroundColor Red
}

Write-Host "`nPress any key to close this installer..."
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
