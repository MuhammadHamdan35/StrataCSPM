$ErrorActionPreference = "Stop"

$RepoRoot = Split-Path -Parent $PSScriptRoot
$VenvPython = Join-Path $RepoRoot ".venv\Scripts\python.exe"
$PythonBin = if (Test-Path $VenvPython) {
    $VenvPython
} else {
    (Get-Command python -ErrorAction SilentlyContinue).Source
}
$OpaBin = if ($env:OPA_BIN) {
    $env:OPA_BIN
} else {
    (Get-Command opa -ErrorAction SilentlyContinue).Source
}
$NpmCmd = (Get-Command npm.cmd, npm -ErrorAction SilentlyContinue | Select-Object -First 1).Source

if (-not $PythonBin -or -not (Test-Path $PythonBin)) {
    throw "Python not found. Create a virtual environment at .venv or add python to PATH."
}
if (-not $OpaBin -or -not (Test-Path $OpaBin)) {
    throw "OPA binary not found. Set OPA_BIN or add opa to PATH."
}
if (-not $NpmCmd -or -not (Test-Path $NpmCmd)) {
    throw "npm not found. Install Node.js 20+ and add npm to PATH."
}

$env:AWS_ENDPOINT_URL = if ($env:AWS_ENDPOINT_URL) { $env:AWS_ENDPOINT_URL } else { "http://127.0.0.1:5050" }
$env:AWS_DEFAULT_REGION = if ($env:AWS_DEFAULT_REGION) { $env:AWS_DEFAULT_REGION } else { "us-east-1" }
$env:AWS_ACCESS_KEY_ID = if ($env:AWS_ACCESS_KEY_ID) { $env:AWS_ACCESS_KEY_ID } else { "testing" }
$env:AWS_SECRET_ACCESS_KEY = if ($env:AWS_SECRET_ACCESS_KEY) { $env:AWS_SECRET_ACCESS_KEY } else { "testing" }
$env:OPA_BIN = $OpaBin
$env:STRATACSPM_DB_PATH = if ($env:STRATACSPM_DB_PATH) { $env:STRATACSPM_DB_PATH } else { Join-Path $RepoRoot "data\stratacspm.db" }

function Stop-ProcessTree {
    param([int]$ProcessId)
    if ($ProcessId -gt 0) {
        & taskkill.exe /PID $ProcessId /T /F 2>$null | Out-Null
    }
}

function Wait-HttpReady {
    param(
        [string]$Label,
        [string]$Url,
        [int]$TimeoutSeconds = 30
    )
    $deadline = (Get-Date).AddSeconds($TimeoutSeconds)
    while ((Get-Date) -lt $deadline) {
        try {
            $resp = Invoke-WebRequest -Uri $Url -UseBasicParsing -TimeoutSec 2
            if ($resp.StatusCode -ge 200 -and $resp.StatusCode -lt 300) {
                Write-Host "[OK]   $Label -> $Url (HTTP $($resp.StatusCode))"
                return $true
            }
        } catch {
            Start-Sleep -Milliseconds 400
        }
    }
    Write-Host "[FAIL] $Label did not respond within ${TimeoutSeconds}s -> $Url"
    return $false
}

$TargetPorts = @(5050, 8000, 5173)
$existing = Get-NetTCPConnection -State Listen -ErrorAction SilentlyContinue |
    Where-Object { $TargetPorts -contains $_.LocalPort } |
    Select-Object -ExpandProperty OwningProcess -Unique
foreach ($stalePid in $existing) {
    Write-Host "Stopping existing process on StrataCSPM port (PID $stalePid)..."
    Stop-ProcessTree -ProcessId $stalePid
}
if ($existing) {
    Start-Sleep -Milliseconds 500
}

Write-Host "Starting StrataCSPM local stack from $RepoRoot ..."

$motoProc = Start-Process -FilePath $PythonBin -ArgumentList "-m moto.server -H 127.0.0.1 -p 5050" -PassThru -WindowStyle Minimized
$apiProc = Start-Process -FilePath $PythonBin -ArgumentList "-m uvicorn app.main:app --host 127.0.0.1 --port 8000" -WorkingDirectory (Join-Path $RepoRoot "backend") -PassThru -WindowStyle Minimized
$uiProc = Start-Process -FilePath $NpmCmd -ArgumentList "run dev" -WorkingDirectory (Join-Path $RepoRoot "frontend") -PassThru -WindowStyle Minimized

$allReady = $false
try {
    $motoOk = Wait-HttpReady -Label "Moto AWS API" -Url "http://127.0.0.1:5050/moto-api/data.json" -TimeoutSeconds 30
    $apiOk  = Wait-HttpReady -Label "FastAPI CSPM" -Url "http://127.0.0.1:8000/api/health" -TimeoutSeconds 30
    $uiOk   = Wait-HttpReady -Label "Console UI"   -Url "http://127.0.0.1:5173/" -TimeoutSeconds 30

    if (-not ($motoOk -and $apiOk -and $uiOk)) {
        throw "One or more StrataCSPM services failed to become ready."
    }

    $allReady = $true
    Write-Host ""
    Write-Host "StrataCSPM is live at http://127.0.0.1:5173"
    Write-Host "  Moto AWS API : http://127.0.0.1:5050 (PID $($motoProc.Id))"
    Write-Host "  FastAPI CSPM : http://127.0.0.1:8000 (PID $($apiProc.Id))"
    Write-Host "  Console UI   : http://127.0.0.1:5173 (PID $($uiProc.Id))"
    Write-Host "Press Ctrl+C to stop all services."

    Start-Process "http://127.0.0.1:5173"

    while ($true) {
        Start-Sleep -Seconds 2
    }
} finally {
    foreach ($p in @($uiProc, $apiProc, $motoProc)) {
        if ($p) {
            Stop-ProcessTree -ProcessId $p.Id
        }
    }
    Write-Host "Stopped StrataCSPM local stack."
    if (-not $allReady) {
        exit 1
    }
}
