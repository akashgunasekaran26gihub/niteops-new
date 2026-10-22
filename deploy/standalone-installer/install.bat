@echo off
setlocal
cd /d "%~dp0"
echo ========================================================
echo  Partum Solutions Windows Monitoring Agent Installer
echo ========================================================
echo [*] Launching automated installer with Administrator rights...
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0install.ps1"
