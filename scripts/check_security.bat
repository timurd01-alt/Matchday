@echo off
cd /d "%~dp0.."
python pipeline\security_check.py
pause
