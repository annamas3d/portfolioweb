@echo off
cd /d "%~dp0"
echo Opening the preview at http://localhost:4173 . Close this window to stop it.
start "" http://localhost:4173
call npm run preview
