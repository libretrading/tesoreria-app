@echo off
title Tesoreria
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js non trovato. Installalo con: winget install OpenJS.NodeJS.LTS
  pause
  exit /b 1
)

if not exist node_modules (
  echo Prima esecuzione: installo le dipendenze...
  call npm install || goto :errore
)

if not exist .env (
  echo DATABASE_URL="file:./dev.db"> .env
)

if not exist dev.db (
  echo Creo il database...
  call npx prisma migrate deploy || goto :errore
  call npx prisma generate || goto :errore
)

if not exist app\generated\prisma\client.ts (
  call npx prisma generate || goto :errore
)

if /i "%~1"=="ricompila" (
  if exist .next rmdir /s /q .next
)

if not exist .next\BUILD_ID (
  echo Compilo l'applicazione, puo' richiedere un paio di minuti...
  call npm run build || goto :errore
)

REM Se il server e' gia' acceso apro solo il browser
netstat -ano | findstr /R /C:":3000 *0.0.0.0:0" /C:":3000 *\[::\]:0" >nul
if not errorlevel 1 (
  start "" http://localhost:3000
  exit /b 0
)

start "" cmd /c "timeout /t 4 /nobreak >nul & start http://localhost:3000"
echo Tesoreria avviata su http://localhost:3000
echo Lascia aperta questa finestra: chiudendola l'app si spegne.
call npm run start
goto :eof

:errore
echo.
echo Si e' verificato un errore. Leggi i messaggi sopra.
pause
exit /b 1
