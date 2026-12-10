@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Instala Node.js para iniciar Fishy.
  pause
  exit /b 1
)
echo Deja esta ventana abierta mientras juegas.
node server.mjs --open
pause
