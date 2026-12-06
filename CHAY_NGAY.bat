@echo off
chcp 65001 >nul
title HUYEN GIOI STUDIO - Tieu Thuyet Huyen Huyen ^& Manhua AI
cd /d "%~dp0"

echo ==========================================================
echo    KHOI DONG XUONG SANG TAC HUYEN GIOI (PORT 4688)
echo ==========================================================

where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [LOI] May chua cai dat Node.js hoac chua them vao PATH!
    pause
    exit /b 1
)

if not exist "node_modules\vite\dist\node\index.js" (
    echo [1/2] Dang cai dat day du thu vien, vui long doi giay lat...
    call npm.cmd install
    if %ERRORLEVEL% NEQ 0 (
        echo [LOI] Khong the cai dat thu vien npm!
        pause
        exit /b 1
    )
)

echo [OK] Dang mo may chu va tu dong bat trinh duyet...
node server/index.mjs --open

if %ERRORLEVEL% NEQ 0 (
    echo.
    echo [LOI] May chu da dung bat ngo. Xem chi tiet loi phia tren.
    pause
)
