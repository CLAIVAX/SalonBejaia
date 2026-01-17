@echo off
setlocal

:: Check if Node.js is installed
where node >nul 2>&1
if %ERRORLEVEL% equ 0 (
    echo Starting server with Node.js...
    start "" "http://localhost:8080/maplibre_preview.html"
    npx serve -l 8080 --no-clipboard .
    goto end
)

:: Check if Python is installed
where python >nul 2>&1
if %ERRORLEVEL% equ 0 (
    echo Starting server with Python...
    start "" "http://localhost:8000/maplibre_preview.html"
    python -m http.server 8000
    goto end
)

echo Error: Neither Node.js nor Python was found.
echo Please install one of them to run the local server.
pause

:end
endlocal
