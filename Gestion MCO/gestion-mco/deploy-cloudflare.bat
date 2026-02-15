@echo off
chcp 65001 >nul
echo ========================================
echo   DEPLOIEMENT CLOUDFLARE PAGES
echo ========================================
echo.

cd /d "%~dp0"

echo [1/3] Nettoyage...
if exist dist rmdir /s /q dist 2>nul
echo OK
echo.

echo [2/3] Build (15-20 secondes)...
call npx vite build
if errorlevel 1 (
    echo ERREUR Build
    pause
    exit /b 1
)
echo OK
echo.

echo [3/3] Deploiement Cloudflare Pages...
call wrangler pages deploy dist --project-name=gestion-mco
if errorlevel 1 (
    echo ERREUR Cloudflare
    pause
    exit /b 1
)
echo.

echo ========================================
echo   DEPLOIEMENT TERMINE
echo ========================================
echo.
echo URL: https://gestion-mco.pages.dev
echo Dashboard: https://dash.cloudflare.com/
echo.
echo Pour configurer les variables d'environnement:
echo 1. Aller sur https://dash.cloudflare.com/
echo 2. Pages ^> gestion-mco ^> Settings ^> Environment variables
echo 3. Ajouter les variables de .env
echo.
pause
