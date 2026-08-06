@echo off
REM start.bat
REM -----------------------------------------------------------------------
REM Launches the backend and frontend dev servers, each in its own new
REM terminal window, so you don't have to open two terminals and type
REM "npm run dev" in each one manually every time.
REM -----------------------------------------------------------------------

echo Starting backend server (new window)...
start "RealTime-App Backend" cmd /k "cd server && npm run dev"

timeout /t 2 /nobreak >nul

echo Starting frontend server (new window)...
start "RealTime-App Frontend" cmd /k "cd client && npm run dev"

echo.
echo Both servers are starting in separate windows.
echo Backend:  http://localhost:5000/api/health
echo Frontend: http://localhost:5173
