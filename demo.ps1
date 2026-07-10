# EVIDENCE OS — One-Command Recruiter Demo Launcher Script
# Run this script in PowerShell to launch the local offline SQLite recruiter demo.

$ErrorActionPreference = "Stop"
Write-Host "==========================================" -ForegroundColor Indigo
Write-Host "    EVIDENCE OS - RECRUITER DEMO LAUNCHER" -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Indigo

# 1. Verify python environment
Write-Host "[*] Verifying Python development environment..." -ForegroundColor DarkYellow
$VenvPython = "python-engine\.venv-verify\Scripts\python.exe"
if (-not (Test-Path $VenvPython)) {
    $VenvPython = ".venv-verify\Scripts\python.exe"
    if (-not (Test-Path $VenvPython)) {
        Write-Error "Could not locate virtual python executable at python-engine\.venv-verify or .venv-verify. Please run setup first!"
    }
}
Write-Host "[+] Python virtual environment verified: $VenvPython" -ForegroundColor Green

# 2. Set environment variables for Offline Demo Mode
$env:EVIDENCEOS_MODE = "local_demo"
$env:PORT = "8000"

# 3. Seed Case Zero SQLite database
Write-Host "[*] Initializing and seeding local SQLite demo database..." -ForegroundColor DarkYellow
& $VenvPython python-engine/scripts/seed_case_zero.py --mode local
Write-Host "[+] Local database seeded successfully!" -ForegroundColor Green

# 4. Start FastAPI Backend Engine in background
Write-Host "[*] Starting FastAPI Backend on http://127.0.0.1:8000..." -ForegroundColor DarkYellow
$BackendProcess = Start-Process -FilePath $VenvPython -ArgumentList "-m uvicorn app.main:app --host 127.0.0.1 --port 8000" -WorkingDirectory "python-engine" -PassThru -NoNewWindow

# 5. Start Frontend Dev Server
Write-Host "[*] Starting Frontend Client Dev Server..." -ForegroundColor DarkYellow
$FrontendProcess = Start-Process -FilePath "npm" -ArgumentList "run dev" -PassThru -NoNewWindow

Write-Host "`n[EVIDENCE OS] >>> DEMO SERVICES ACTIVE <<<" -ForegroundColor Green
Write-Host "  * Backend API: http://127.0.0.1:8000" -ForegroundColor DarkCyan
Write-Host "  * Frontend UI: http://localhost:8080" -ForegroundColor DarkCyan
Write-Host "`nPress Ctrl+C in this terminal window to stop all local demo services.`n" -ForegroundColor Yellow

# Loop to keep script running and handle teardown on Ctrl+C
try {
    while ($true) {
        Start-Sleep -Seconds 1
        if ($BackendProcess.HasExited) {
            Write-Host "[!] Backend process exited unexpectedly!" -ForegroundColor Red
            break
        }
        if ($FrontendProcess.HasExited) {
            Write-Host "[!] Frontend process exited unexpectedly!" -ForegroundColor Red
            break
        }
    }
}
finally {
    Write-Host "`n[*] Terminating all running demo services..." -ForegroundColor DarkYellow
    if ($BackendProcess -and -not $BackendProcess.HasExited) {
        Stop-Process -Id $BackendProcess.Id -Force
        Write-Host "  [-] Terminated FastAPI Backend (PID: $($BackendProcess.Id))" -ForegroundColor Gray
    }
    if ($FrontendProcess -and -not $FrontendProcess.HasExited) {
        Stop-Process -Id $FrontendProcess.Id -Force
        Write-Host "  [-] Terminated Frontend Client (PID: $($FrontendProcess.Id))" -ForegroundColor Gray
    }
    Write-Host "[+] All services clean shut down." -ForegroundColor Green
}
