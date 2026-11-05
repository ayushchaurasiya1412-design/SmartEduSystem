@echo off
title SmartEdu System Starter
color 0b

echo ===================================================
echo        SmartEdu System - Auto Startup Script
echo ===================================================
echo.

:: 1. Start FastAPI Backend in a new terminal window
echo [~] Starting FastAPI Backend on port 8000...
start "SmartEdu Backend Server (DO NOT CLOSE)" cmd /k "cd /d %~dp0backend && echo Starting Uvicorn Server... && python -m uvicorn main:app --reload --host 127.0.0.1 --port 8000"

:: Wait for backend to initialize
timeout /t 3 /nobreak >nul

:: 2. Start React + Vite Frontend Server in a new terminal window
echo [~] Starting React + Vite Frontend on port 5173...
start "SmartEdu React Frontend (DO NOT CLOSE)" cmd /k "cd /d %~dp0frontend && echo Starting Vite Dev Server... && npm run dev"

:: Wait for frontend to initialize
timeout /t 3 /nobreak >nul

:: 3. Open Browser
echo [~] Opening SmartEdu System in your default browser...
start http://localhost:5173

echo.
echo ===================================================
echo   System is now running! 
echo   - Frontend: http://localhost:5173
echo   - Backend:  http://127.0.0.1:8000
echo   - API Docs: http://127.0.0.1:8000/docs
echo   NOTE: Please keep the terminal windows open.
echo ===================================================
echo.
pause
