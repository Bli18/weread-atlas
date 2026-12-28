@echo off
cd /d "%~dp0"
py -3 weread.py
if errorlevel 1 python weread.py
pause
