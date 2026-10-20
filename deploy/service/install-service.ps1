<#
.SYNOPSIS
    Installs Partum Solutions Windows Monitoring Agent as an automated Windows Service.
.DESCRIPTION
    Creates the service binary folder, sets NTFS ACL permissions (least privilege),
    configures Windows Firewall for Prometheus scraping port, and registers the service using sc.exe.
#>
param(
    [string]$InstallDir = "C:\Program Files\PartumSolutions\MonitoringAgent",
    [int]$Port = 9182,
    [string]$ServiceName = "NitechSparkMonitoringAgent",
    [string]$DisplayName = "Partum Solutions Windows Monitoring Agent"
)

# Enforce Administrator privileges
if (-not ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
    Write-Error "This script must be executed in an elevated (Administrator) PowerShell session."
    exit 1
}

Write-Host "=== Installing $DisplayName ===" -ForegroundColor Cyan

# 1. Ensure system-wide .NET runtime is available to LocalSystem
$systemDotnet = "$env:ProgramFiles\dotnet"
if (-not (Test-Path "$systemDotnet\dotnet.exe")) {
    $userDotnet = "$env:LocalAppData\Microsoft\dotnet"
    if (-not (Test-Path "$userDotnet\dotnet.exe")) {
        $userDotnet = "C:\Users\Nithyananthan\AppData\Local\Microsoft\dotnet"
    }
    if (Test-Path "$userDotnet\dotnet.exe") {
        Write-Host "[*] Provisioning .NET runtime to $systemDotnet for Windows Service..."
        New-Item -Path $systemDotnet -ItemType Directory -Force | Out-Null
        Copy-Item -Path "$userDotnet\*" -Destination $systemDotnet -Recurse -Force
        [Environment]::SetEnvironmentVariable("DOTNET_ROOT", $systemDotnet, [EnvironmentVariableTarget]::Machine)
        [Environment]::SetEnvironmentVariable("PATH", [Environment]::GetEnvironmentVariable("PATH", "Machine") + ";$systemDotnet", [EnvironmentVariableTarget]::Machine)
        Write-Host "[+] System-wide .NET runtime configured." -ForegroundColor Green
    }
}

# 2. Create directory structure
if (-not (Test-Path $InstallDir)) {
    New-Item -Path $InstallDir -ItemType Directory -Force | Out-Null
    Write-Host "[+] Created installation directory: $InstallDir" -ForegroundColor Green
}

# 2. Publish or copy binary
$sourceBinDir = "$PSScriptRoot\..\publish"
if (-not (Test-Path "$sourceBinDir\NitechSpark.MonitoringAgent.exe")) {
    $sourceBinDir = "$PSScriptRoot\..\..\src\NitechSpark.MonitoringAgent\bin\Debug\net8.0"
}

# 3. Stop existing service if running (to unlock files)
$existingService = Get-Service -Name $ServiceName -ErrorAction SilentlyContinue
if ($existingService) {
    Write-Host "[*] Stopping running service to update binaries..."
    Stop-Service -Name $ServiceName -Force -ErrorAction SilentlyContinue
    Start-Sleep -Seconds 2
}

Write-Host "[*] Copying agent files from: $sourceBinDir"
Copy-Item -Path "$sourceBinDir\*" -Destination $InstallDir -Recurse -Force

# 3. Secure File Permissions (Least Privilege ACLs)
Write-Host "[*] Applying secure ACLs (Local Administrators and SYSTEM Full Control only)..."
$acl = Get-Acl $InstallDir
$acl.SetAccessRuleProtection($true, $false) # Disable inheritance, remove existing rules

$adminRule = New-Object System.Security.AccessControl.FileSystemAccessRule(
    "BUILTIN\Administrators", "FullControl", "ContainerInherit,ObjectInherit", "None", "Allow")
$systemRule = New-Object System.Security.AccessControl.FileSystemAccessRule(
    "NT AUTHORITY\SYSTEM", "FullControl", "ContainerInherit,ObjectInherit", "None", "Allow")

$acl.AddAccessRule($adminRule)
$acl.AddAccessRule($systemRule)
Set-Acl -Path $InstallDir -AclObject $acl
Write-Host "[+] File ACL permissions restricted securely." -ForegroundColor Green

# 4. Configure Windows Firewall Rule
$firewallRuleName = "Partum_MonitoringAgent_Prometheus_9182"
Get-NetFirewallRule -Name $firewallRuleName -ErrorAction SilentlyContinue | Remove-NetFirewallRule
New-NetFirewallRule -Name $firewallRuleName `
    -DisplayName "Partum Monitoring Agent (Prometheus Scraping)" `
    -Direction Inbound `
    -Protocol TCP `
    -LocalPort $Port `
    -Action Allow `
    -Profile Any `
    -Description "Permits authorized monitoring servers to scrape Prometheus metrics from Partum Monitoring Agent." | Out-Null
Write-Host "[+] Windows Firewall inbound rule configured for port $Port (All profiles: Domain, Private, Public)." -ForegroundColor Green

# 5. Register Windows Service
$binaryPath = Join-Path $InstallDir "NitechSpark.MonitoringAgent.exe"
if (-not (Test-Path $binaryPath)) {
    Write-Error "Service executable not found at $binaryPath."
    exit 1
}

$existingService = Get-Service -Name $ServiceName -ErrorAction SilentlyContinue
if ($existingService) {
    Write-Host "[*] Stopping and removing previous service registration..."
    Stop-Service -Name $ServiceName -Force -ErrorAction SilentlyContinue
    & sc.exe delete $ServiceName | Out-Null
    Start-Sleep -Seconds 2
}

Write-Host "[*] Registering service with Service Control Manager (sc.exe)..."
& sc.exe create $ServiceName binPath= "`"$binaryPath`"" start= auto DisplayName= "`"$DisplayName`"" | Out-Null
& sc.exe description $ServiceName "Partum Solutions Windows Monitoring Agent collecting endpoint idle and UltraViewer session metrics for Prometheus." | Out-Null

# Configure failure recovery: restart after 10s on failure
& sc.exe failure $ServiceName reset= 86400 actions= restart/10000/restart/30000/restart/60000 | Out-Null

# 6. Start Service
Write-Host "[*] Starting service: $ServiceName..."
Start-Service -Name $ServiceName
Start-Sleep -Seconds 2

$status = (Get-Service -Name $ServiceName).Status
if ($status -eq "Running") {
    Write-Host "[SUCCESS] $DisplayName is successfully installed and RUNNING!" -ForegroundColor Green
    Write-Host "Scrape endpoint: http://localhost:$Port/metrics" -ForegroundColor Cyan
    Write-Host "Health check:    http://localhost:$Port/health" -ForegroundColor Cyan
} else {
    Write-Warning "Service status is $status. Check Windows Application Event Logs for details."
}
