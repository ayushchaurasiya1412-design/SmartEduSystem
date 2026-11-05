@echo off
title SmartEdu System Starter (Legacy Static HTML)
color 0b

echo ===================================================
echo   SmartEdu System - Legacy Static HTML Startup
echo ===================================================
echo.

:: 1. Start FastAPI Backend in a new terminal window
echo [~] Starting FastAPI Backend on port 8000...
start "SmartEdu Backend Server (DO NOT CLOSE)" cmd /k "cd backend && echo Starting Uvicorn Server... && python -m uvicorn main:app --reload --host 127.0.0.1 --port 8000"

:: Wait for a second
timeout /t 2 /nobreak >nul

:: 2. Start Frontend Server in a new terminal window
echo [~] Starting Frontend Web Server on port 5500...
start "SmartEdu Frontend Server (DO NOT CLOSE)" cmd /k "echo Starting HTTP Server... && python -m http.server 5500 --bind 127.0.0.1"

:: Wait for servers to initialize
timeout /t 2 /nobreak >nul

:: 3. Open Browser
echo [~] Opening SmartEdu System in your default browser...
start http://127.0.0.1:5500/index.html

echo.
echo ===================================================
echo   System is now running! 
echo   - Backend is running on http://127.0.0.1:8000
echo   - Static Frontend is running on http://127.0.0.1:5500
echo   NOTE: Please keep the black terminal windows open.
echo ===================================================
echo.
pause

