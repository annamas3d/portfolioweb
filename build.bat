@echo off
cd /d "%~dp0"
echo Building annamaslenko.com from the project folders...
call npm run build
pause
