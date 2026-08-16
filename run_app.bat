@echo off
echo ===================================================
echo   Starting StudyPilot AI (Adaptive Study Planner)
echo ===================================================

:: Ensure user node and python paths are in current session
set "PATH=%LOCALAPPDATA%\Programs\Python311;%LOCALAPPDATA%\Programs\Python311\Scripts;%LOCALAPPDATA%\Programs\NodeJS;%PATH%"
set "PYTHONPATH=%~dp0"

echo [1/2] Launching Python FastAPI Backend on http://localhost:8000 ...
start "StudyPilot AI - Backend" cmd /k "cd /d %~dp0 && python -m uvicorn backend.app.main:app --host 0.0.0.0 --port 8000 --reload"

echo [2/2] Launching React Vite Frontend on http://localhost:5173 ...
start "StudyPilot AI - Frontend" cmd /k "cd /d %~dp0frontend && npm run dev"

echo.
echo ===================================================
echo   StudyPilot AI is launching!
echo   Open your browser at: http://localhost:5173
echo ===================================================
timeout /t 5
start http://localhost:5173
