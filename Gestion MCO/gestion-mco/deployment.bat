@echo off
REM =============================================
REM Script de Déploiement Complet
REM Description: Déploie sur GitHub/Vercel (PWA pour Android et iOS)
REM Usage: deployment.bat
REM =============================================

echo.
echo ================================================
echo  DEPLOIEMENT - GESTION D'ENTREPRISES
echo ================================================
echo.

REM Vérifier qu'on est dans le bon répertoire
if not exist "package.json" (
    echo [ERREUR] package.json introuvable
    echo Exécutez ce script depuis le dossier gestion-mco
    pause
    exit /b 1
)

REM Étape 1: Déploiement GitHub/Vercel via PowerShell
echo [ETAPE 1/2] Déploiement sur GitHub/Vercel...
echo.

REM Exécuter le script PowerShell de déploiement
REM Note: deploy.ps1 contient une pause à la fin, donc vous verrez toujours les erreurs
powershell.exe -ExecutionPolicy Bypass -NoProfile -File ".\deploy.ps1"

REM Si erreur, deployment.bat affichera aussi un message après la pause de deploy.ps1
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo [ATTENTION] Le déploiement a terminé avec un code d'erreur: %ERRORLEVEL%
    echo.
)

echo.
echo [OK] Déploiement GitHub/Vercel terminé
echo.

REM Attendre un peu pour laisser le temps au commit/tag d'être poussé
timeout /t 3 /nobreak >nul

REM Étape 2: Build Android
echo [ETAPE 2/2] Build de l'application Android...
echo.

REM Vérifier que Capacitor est installé
if not exist "node_modules\@capacitor\cli" (
    echo [ATTENTION] Capacitor CLI non trouvé, installation...
    call npm install
    if %ERRORLEVEL% NEQ 0 (
        echo [ERREUR] Erreur lors de l'installation des dépendances
        pause
        exit /b 1
    )
)

REM Build Vite
echo [BUILD] Build de l'application React...
call npm run build
if %ERRORLEVEL% NEQ 0 (
    echo [ERREUR] Erreur lors du build React
    pause
    exit /b 1
)

REM Sync Capacitor (met à jour les fichiers Android)
echo [SYNC] Synchronisation Capacitor...
call npx cap sync
if %ERRORLEVEL% NEQ 0 (
    echo [ERREUR] Erreur lors de la synchronisation Capacitor
    pause
    exit /b 1
)

REM Vérifier que le dossier Android existe
if not exist "android" (
    echo [ATTENTION] Le dossier android n'existe pas
    echo Tentative d'ajout de la plateforme Android...
    call npx cap add android
    if %ERRORLEVEL% NEQ 0 (
        echo [ERREUR] Erreur lors de l'ajout de la plateforme Android
        pause
        exit /b 1
    )
)

REM Build Android APK
echo [BUILD] Compilation de l'APK Android...
echo Cela peut prendre 5-10 minutes...
echo.

REM Nettoyer le cache Gradle pour éviter les warnings flatDir
echo [CLEAN] Nettoyage du cache Gradle...
cd android
call gradlew.bat clean >nul 2>&1
echo.

REM Build de l'APK en mode release
echo [BUILD] Lancement de la compilation...
call gradlew.bat assembleRelease --stacktrace
if %ERRORLEVEL% NEQ 0 (
    echo [ATTENTION] Build Gradle a échoué
    echo.
    echo [INFO] Options pour build Android:
    echo   1. Ouvrir Android Studio: npx cap open android
    echo   2. Build via Android Studio: Build -^> Build Bundle(s) / APK(s) -^> Build APK(s)
    echo   3. Vérifier les logs ci-dessus pour plus de détails
    echo.
    cd ..
    pause
    exit /b 1
)

cd ..

REM Chercher l'APK généré
if exist "android\app\build\outputs\apk\release\app-release.apk" (
    echo.
    echo [OK] APK Android généré avec succès !
    echo.
    echo [FICHIER] android\app\build\outputs\apk\release\app-release.apk
    echo.
) else (
    echo [ATTENTION] APK non trouvé dans android\app\build\outputs\apk\release\
    echo Vérifiez que le build s'est terminé correctement
)

echo.
echo ================================================
echo  DEPLOIEMENT COMPLET TERMINE
echo ================================================
echo.
echo [RESUME]
echo   - Version publiée sur GitHub/Vercel
echo   - Release GitHub créée avec le .exe Windows (via GitHub Actions)
echo   - APK Android généré
echo   - Application disponible comme PWA (Progressive Web App)
echo.
echo [TELECHARGEMENTS]
echo   Windows (.exe):
echo   - La release GitHub est créée automatiquement par GitHub Actions
echo   - Téléchargez le .exe depuis: https://github.com/dou28/Gestion-Marchand-CO-Final/releases
echo.
echo   Android (.apk):
echo   - Fichier généré: android\app\build\outputs\apk\release\app-release.apk
echo   - Vous pouvez le publier manuellement sur GitHub Releases si souhaité
echo.
echo [INSTALLATION PWA]
echo   iOS:
echo   1. Ouvrez le site web dans Safari (pas Chrome)
echo   2. Appuyez sur Partager puis "Sur l'écran d'accueil"
echo   3. L'application sera installée et accessible depuis l'écran d'accueil
echo.
echo [LIENS UTILES]
echo   - Vercel: https://vercel.com/dou28/gestion-marchand-co-final
echo   - Releases GitHub: https://github.com/dou28/Gestion-Marchand-CO-Final/releases
echo   - Workflow GitHub Actions: https://github.com/dou28/Gestion-Marchand-CO-Final/actions
echo   - Site web: https://gestion-marchand-co-final.vercel.app
echo.

pause
