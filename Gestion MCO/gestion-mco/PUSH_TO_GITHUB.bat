@echo off
echo ========================================
echo Push vers GitHub pour Vercel
echo ========================================
echo.

cd /d "%~dp0"

echo [1/3] Ajout des fichiers modifies...
git add vercel.json

echo.
echo [2/3] Creation du commit...
git commit -m "perf: Optimize Vercel build - prevent timeout + add Telegram headers"

echo.
echo [3/3] Push vers GitHub...
git push origin main

echo.
echo ========================================
echo Push termine ! Vercel va redéployer automatiquement.
echo Attends 2-3 minutes puis teste la Mini App dans Telegram.
echo ========================================
pause
