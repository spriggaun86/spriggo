@echo off
setlocal
cd /d "%~dp0"
title Spriggo - Setup and Launch

echo ======================================
echo          SPRIGGO PLAYTEST
 echo ======================================
echo.
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is missing. Install the LTS version from https://nodejs.org
  echo Then double-click this file again.
  start "" "https://nodejs.org"
  pause
  exit /b 1
)

if not exist .env (
  copy .env.example .env >nul
  echo Created .env. Multiplayer needs your Supabase URL and public anon key in that file.
)

echo Installing project packages (first run may take a few minutes)...
call npm install
if errorlevel 1 (
  echo.
  echo Installation failed. Check your internet connection and Node.js installation.
  pause
  exit /b 1
)

echo.
echo Starting Spriggo. Keep this window open while playing.
echo Open http://localhost:5173 in your browser.
call npm run dev
pause
