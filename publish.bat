@echo off
cd /d "%~dp0"
echo Building the site from your project folders...
call npm run build
if errorlevel 1 (
  echo.
  echo The build stopped, so nothing was published. Read the message above, fix it, and run publish.bat again.
  pause
  exit /b 1
)
echo.
echo Saving this version...
git add -A docs builder package.json package-lock.json DESIGN.md README.md
git diff --cached --quiet
if errorlevel 1 git commit -q -m "Publish %date%"
echo.
echo Uploading to GitHub. The first time, a browser window asks you to sign in to GitHub.
git push origin main
if errorlevel 1 (
  echo.
  echo The upload did not finish. Check your internet connection and your GitHub sign-in, then run publish.bat again.
  pause
  exit /b 1
)
echo.
echo Done. annamaslenko.com shows the new version within a few minutes.
pause
