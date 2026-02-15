@echo off
echo ============================================
echo DEPLOIEMENT BOT TELEGRAM AVEC IA GROQ
echo ============================================
echo.

cd /d "%~dp0"

echo Deploiement Edge Function...
supabase functions deploy telegram-webhook --no-verify-jwt --use-api

echo.
echo ============================================
echo DEPLOIEMENT TERMINE !
echo ============================================
echo.
echo Teste maintenant dans Telegram :
echo "quelle est l'immatriculation de la passat"
echo.
echo Verifie les logs sur :
echo https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/functions
echo.
pause
