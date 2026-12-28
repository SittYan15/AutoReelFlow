@echo off
cd /d "%~dp0"
docker compose up --build -d --wait
if errorlevel 1 (
  echo Check Docker Desktop and try again.
  pause
  exit /b 1
)
powershell.exe -NoProfile -Command "if (-not (Get-Command codex.exe -ErrorAction SilentlyContinue)) { $pkg=Get-AppxPackage -Name OpenAI.Codex; if ($pkg) { $env:Path=(Join-Path $pkg.InstallLocation 'app\resources') + ';' + $env:Path } }; Start-Process -FilePath node.exe -ArgumentList 'studio-engine/worker.mjs' -WorkingDirectory (Get-Location).Path -WindowStyle Hidden"
start "" http://127.0.0.1:8787
