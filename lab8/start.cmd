@echo off
cd /d "%~dp0"
where py >nul 2>&1
if not errorlevel 1 (
    start "" /b powershell -NoProfile -Command "Start-Sleep -Seconds 2; Start-Process http://127.0.0.1:8177/"
    py -3 -m http.server 8177 --bind 127.0.0.1
) else (
    start "" "index.html"
)
