@echo off
setlocal
cd /d "%~dp0"
echo Installing the YouTube skills into this workspace...
python3.14 install-youtube.py
set "skills=%errorlevel%"
echo Rebuilding the studio with the current data folder...
docker compose up --build -d --wait studio
if errorlevel 1 goto failed
echo Checking the local video workflow and stopping only the old AutoReelFlow Ollama service...
node verify-setup.mjs
if errorlevel 1 goto failed
start "" http://127.0.0.1:8787
if not "%skills%"=="0" (
  echo Video workflow passed, but the YouTube skill installation needs attention.
  goto failed
)
echo Setup passed. Open a new Codex turn for skill discovery.
pause
exit /b 0
:failed
echo Setup incomplete. Review the error above.
pause
exit /b 1
