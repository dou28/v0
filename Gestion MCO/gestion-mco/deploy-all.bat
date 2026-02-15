@echo off
echo ========================================
echo   DEPLOIEMENT MULTI-PLATEFORMES
echo ========================================
echo.

echo [1/6] Nettoyage...
if exist dist rmdir /s /q dist
if exist build rmdir /s /q build
if exist "node_modules\.vite" rmdir /s /q "node_modules\.vite"
echo Nettoyage OK!
echo.

echo [2/6] Build de l'application...
call npm run build
if errorlevel 1 (
    echo ERREUR: Build echoue
    pause
    exit /b 1
)
echo Build OK!
echo.

echo [3/6] Deploiement Vercel...
call vercel --prod
if errorlevel 1 (
    echo ATTENTION: Vercel a echoue
) else (
    echo Vercel OK!
)
echo.

echo [4/6] Deploiement Cloudflare Pages...
call wrangler pages deploy dist --project-name=gestion-mco
if errorlevel 1 (
    echo ATTENTION: Cloudflare a echoue (authentification requise?)
    echo Lancez: wrangler login
) else (
    echo Cloudflare OK!
)
echo.

echo [5/6] Push GitHub...
git add .
git commit -m "deploy: Multi-platform deployment %date% %time%"
git push origin main
if errorlevel 1 (
    echo ATTENTION: Git push a echoue
) else (
    echo GitHub OK!
)
echo.

echo [6/6] Build Electron Windows...
call npm run dist:win
if errorlevel 1 (
    echo ATTENTION: Electron build a echoue
) else (
    echo Electron OK! Fichier dans release/
)
echo.

echo ========================================
echo   DEPLOIEMENT TERMINE
echo ========================================
echo.
echo Verifications:
echo - Vercel: vercel ls
echo - Cloudflare: Voir dashboard Cloudflare
echo - GitHub: Voir Actions sur GitHub
echo - Electron: dir release\*.exe
echo.
pause
