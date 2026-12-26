@echo off
title RetroPlay Server
cd /d "%~dp0"
echo ============================================
echo   RetroPlay - starting local server...
echo ============================================
start "" http://localhost:8000
python server.py
pause
