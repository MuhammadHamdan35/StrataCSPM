@echo off
setlocal
title StrataCSPM Local Stack

set "SCRIPT_DIR=%~dp0"
set "PS_SCRIPT=%SCRIPT_DIR%scripts\run_local.ps1"

if not exist "%PS_SCRIPT%" (
    echo [ERROR] Launcher script not found: "%PS_SCRIPT%"
    pause
    exit /b 1
)

echo Starting StrataCSPM via scripts\run_local.ps1 ...
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%PS_SCRIPT%"
set "EXIT_CODE=%ERRORLEVEL%"

if not "%EXIT_CODE%"=="0" (
    echo.
    echo [ERROR] StrataCSPM exited with code %EXIT_CODE%.
    pause
)

exit /b %EXIT_CODE%
