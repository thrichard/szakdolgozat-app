@echo off
chcp 65001 >nul
title Szakdolgozat Portal - inditas
cd /d "%~dp0"

echo ==============================================
echo   Szakdolgozat Portal - inditas
echo ==============================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [HIBA] A Node.js nincs telepitve. Toltsd le: https://nodejs.org ^(legalabb 20.19-es verzio^)
  pause
  exit /b 1
)
for /f "delims=" %%v in ('node -v') do echo Node.js verzio: %%v

if not exist "server\.env" (
  echo [HIBA] Hianyzik a server\.env fajl.
  echo        Keszits masolatot a server\.env.example fajlrol .env neven, es toltsd ki ^(lasd TELEPITES.md^).
  pause
  exit /b 1
)

if not exist "server\node_modules" (
  echo Szerver fuggosegeinek telepitese...
  call npm install --prefix server
  if errorlevel 1 ( echo [HIBA] A szerver fuggosegeinek telepitese nem sikerult. & pause & exit /b 1 )
)
if not exist "client\node_modules" (
  echo Kliens fuggosegeinek telepitese...
  call npm install --prefix client
  if errorlevel 1 ( echo [HIBA] A kliens fuggosegeinek telepitese nem sikerult. & pause & exit /b 1 )
)

echo Szerver inditasa (kulon ablakban)...
start "Szakdolgozat Portal - SZERVER (localhost:5000)" /D "%~dp0server" cmd /k npm start

echo Kliens inditasa (kulon ablakban)...
start "Szakdolgozat Portal - KLIENS (localhost:5173)" /D "%~dp0client" cmd /k npm run dev

echo Bongeszo megnyitasa par masodperc mulva...
timeout /t 6 /nobreak >nul
start "" http://localhost:5173

echo.
echo A rendszer elindult. A leallitashoz zard be a SZERVER es a KLIENS ablakot.
echo Bemutato belepes:  tanar@demo.hu / Demo1234   vagy   diak@demo.hu / Demo1234
echo.
pause
