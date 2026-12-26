$ErrorActionPreference = "Stop"

$RepoRoot = Split-Path -Parent $PSScriptRoot
$VenvPython = Join-Path $RepoRoot ".venv\Scripts\python.exe"
$OpaBin = "D:\DevTools\bin\opa.exe"
$NodeDir = "D:\DevTools\node"
$NpmCmd = Join-Path $NodeDir "npm.cmd"

$env:PIP_CACHE_DIR = "D:\DevCache\pip"
$env:npm_config_cache = "D:\DevCache\npm"
$env:AWS_ENDPOINT_URL = if ($env:AWS_ENDPOINT_URL) { $env:AWS_ENDPOINT_URL } else { "http://127.0.0.1:5050" }
$env:AWS_DEFAULT_REGION = if ($env:AWS_DEFAULT_REGION) { $env:AWS_DEFAULT_REGION } else { "us-east-1" }
$env:AWS_ACCESS_KEY_ID = if ($env:AWS_ACCESS_KEY_ID) { $env:AWS_ACCESS_KEY_ID } else { "testing" }
$env:AWS_SECRET_ACCESS_KEY = if ($env:AWS_SECRET_ACCESS_KEY) { $env:AWS_SECRET_ACCESS_KEY } else { "testing" }
$env:OPA_BIN = $OpaBin
$env:DB_PATH = Join-Path $RepoRoot "data\stratacspm.db"
$env:PATH = "D:\DevTools\bin;$NodeDir;$env:PATH"

if (-not (Test-Path $VenvPython)) {
    throw "Python venv not found at $VenvPython"
}
if (-not (Test-Path $OpaBin)) {
    throw "OPA binary not found at $OpaBin"
}
if (-not (Test-Path $NpmCmd)) {
    throw "npm not found at $NpmCmd"
}

Write-Host "Starting StrataCSPM local stack from $RepoRoot ..."

$motoProc = Start-Process -FilePath $VenvPython -ArgumentList "-m moto.server -H 127.0.0.1 -p 5050" -PassThru -WindowStyle Minimized
$apiProc = Start-Process -FilePath $VenvPython -ArgumentList "-m uvicorn app.main:app --host 127.0.0.1 --port 8000" -WorkingDirectory (Join-Path $RepoRoot "backend") -PassThru -WindowStyle Minimized
$uiProc = Start-Process -FilePath $NpmCmd -ArgumentList "run dev" -WorkingDirectory (Join-Path $RepoRoot "frontend") -PassThru -WindowStyle Minimized

Write-Host "Moto AWS API : http://127.0.0.1:5050 (PID $($motoProc.Id))"
Write-Host "FastAPI CSPM : http://127.0.0.1:8000 (PID $($apiProc.Id))"
Write-Host "Console UI   : http://127.0.0.1:5173 (PID $($uiProc.Id))"
Write-Host "Press Ctrl+C to stop all services."

try {
    while ($true) {
        Start-Sleep -Seconds 2
    }
} finally {
    foreach ($p in @($uiProc, $apiProc, $motoProc)) {
        if ($p -and -not $p.HasExited) {
            Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue
        }
    }
    Write-Host "Stopped StrataCSPM local stack."
}
