@echo off
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0Patch-AtomicRTL.ps1" -Restore %*
pause
