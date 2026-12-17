@echo off
setlocal
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%~dp0Start-SM-Server.ps1" %*
if errorlevel 1 pause
