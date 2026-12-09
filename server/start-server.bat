@echo off
title Shadow Note Server
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 goto nonode

if exist "node_modules\ws\package.json" goto run
echo.
echo   Installing for the first time, please wait...
echo.
call npm install --omit=dev
if not exist "node_modules\ws\package.json" goto installfail

:run
node shadow-sync.js
echo.
echo   ------------------------------------------------------------
echo   The server stopped. Take a screenshot of this window.
echo   ------------------------------------------------------------
pause
exit /b

:nonode
echo.
echo   Node.js was not found on this computer.
echo   1. Install it from https://nodejs.org  - the LTS button.
echo   2. Restart the computer.
echo   3. Double-click start-server.bat again.
echo.
pause
exit /b

:installfail
echo.
echo   The first-time install failed. Check the internet connection
echo   and double-click start-server.bat again.
echo   If it fails again, take a screenshot of this window.
echo.
pause
exit /b
