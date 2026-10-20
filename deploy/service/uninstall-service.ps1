<#
.SYNOPSIS
    Uninstalls Partum Solutions Windows Monitoring Agent, removes firewall rules, and cleans directory.
#>
param(
    [string]$InstallDir = "C:\Program Files\PartumSolutions\MonitoringAgent",
    [string]$ServiceName = "NitechSparkMonitoringAgent",
    [string]$FirewallRuleName = "Partum_MonitoringAgent_Prometheus_9182"
)

if (-not ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
    Write-Error "Elevated Administrator permissions required."
    exit 1
}

Write-Host "=== Uninstalling Partum Solutions Monitoring Agent ===" -ForegroundColor Yellow

# 1. Stop and Delete Service
$service = Get-Service -Name $ServiceName -ErrorAction SilentlyContinue
if ($service) {
    Write-Host "[*] Stopping service $ServiceName..."
    Stop-Service -Name $ServiceName -Force -ErrorAction SilentlyContinue
    Start-Sleep -Seconds 2

    Write-Host "[*] Deleting service registration..."
    & sc.exe delete $ServiceName | Out-Null
    Write-Host "[+] Service removed from Service Control Manager." -ForegroundColor Green
}

# 2. Remove Firewall Rule
Write-Host "[*] Removing Windows Firewall rule..."
Get-NetFirewallRule -Name $FirewallRuleName -ErrorAction SilentlyContinue | Remove-NetFirewallRule
Write-Host "[+] Firewall rule removed." -ForegroundColor Green

# 3. Clean Files (optional backup of logs)
if (Test-Path $InstallDir) {
    Write-Host "[*] Removing installation folder $InstallDir..."
    Remove-Item -Path $InstallDir -Recurse -Force -ErrorAction SilentlyContinue
    Write-Host "[+] Installation files removed." -ForegroundColor Green
}

Write-Host "[SUCCESS] Uninstallation complete." -ForegroundColor Green
