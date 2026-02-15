@echo off
chcp 65001 >nul
echo ========================================
echo   DEPLOIEMENT AUTOMATIQUE
echo ========================================
echo.

cd /d "%~dp0"

echo [1/5] Nettoyage...
if exist dist rmdir /s /q dist 2>nul
if exist build rmdir /s /q build 2>nul
echo OK
echo.

echo [2/5] Build (peut prendre 2-3 minutes)...
call npx vite build
if errorlevel 1 (
    echo ERREUR Build - Verifiez les erreurs ci-dessus
    pause
    exit /b 1
)
echo OK - Dossier dist cree
echo.

echo [3/5] Vercel...
call vercel --prod --yes
if errorlevel 1 (
    echo ATTENTION: Vercel a echoue
    echo Installez: npm install -g vercel
    echo Puis: vercel login
) else (
    echo OK - Deploye sur Vercel
)
echo.

echo [4/5] GitHub...
git add .
git commit -m "deploy: %date% %time%"
git push origin main
if errorlevel 1 (
    echo ATTENTION: Git push a echoue
) else (
    echo OK - Pousse sur GitHub
)
echo.

echo [5/5] Cloudflare Pages (optionnel)...
call wrangler pages deploy dist --project-name=gestion-mco
if errorlevel 1 (
    echo ATTENTION: Cloudflare a echoue
    echo Installez: npm install -g wrangler
    echo Puis: wrangler login
) else (
    echo OK - Deploye sur Cloudflare
)
echo.

echo ========================================
echo   DEPLOIEMENT TERMINE
echo ========================================
echo.
echo Verifications:
echo - Vercel: vercel ls
echo - GitHub: git log --oneline -1
echo - Cloudflare: wrangler pages deployment list
echo.
echo Pour Electron Windows: npm run dist:win
echo Pour Android APK: npm run capacitor:build:android
echo.
pause
