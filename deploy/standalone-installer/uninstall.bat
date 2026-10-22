@echo off
setlocal
cd /d "%~dp0"
powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "& { Stop-Service NitechSparkMonitoringAgent -Force -ErrorAction SilentlyContinue; sc.exe delete NitechSparkMonitoringAgent; Remove-Item -Path 'C:\Program Files\PartumSolutions\MonitoringAgent' -Recurse -Force -ErrorAction SilentlyContinue; Remove-NetFirewallRule -Name 'Partum_MonitoringAgent_9182' -ErrorAction SilentlyContinue; Write-Host '[+] Partum Monitoring Agent successfully uninstalled.' -ForegroundColor Green; pause }"
