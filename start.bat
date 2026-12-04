@echo off
cd /d "%~dp0"

echo Seeding database...
node seed.js
if errorlevel 1 (
    echo.
    echo Database seeding failed. Aborting server startup.
    pause
    exit /b 1
)

echo.
echo Starting server...
node server.js
pause
