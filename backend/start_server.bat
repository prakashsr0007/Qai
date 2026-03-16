@echo off
echo ============================================
echo   QAi Stock Dashboard - Backend Server
echo ============================================
echo.
echo Starting Flask backend on http://localhost:5001
echo Press Ctrl+C to stop the server.
echo.

cd /d "%~dp0"
python server.py

echo.
echo [Server stopped. Press any key to exit]
pause
