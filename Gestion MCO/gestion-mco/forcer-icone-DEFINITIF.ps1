# =============================================
# SCRIPT ULTRA-AGRESSIF - FORCER L'ICONE DU TAXI
# Description: Force Windows a afficher l'icone du taxi
# Usage: .\forcer-icone-DEFINITIF.ps1
# ATTENTION: Demande un redemarrage de Windows
# =============================================

Write-Host ""
Write-Host "==========================================================" -ForegroundColor Red
Write-Host "  FORCAGE ULTRA-AGRESSIF DE L'ICONE DU TAXI" -ForegroundColor Red
Write-Host "==========================================================" -ForegroundColor Red
Write-Host ""
Write-Host "ATTENTION: Ce script va:" -ForegroundColor Yellow
Write-Host "1. Desinstaller completement l'application" -ForegroundColor White
Write-Host "2. Supprimer TOUS les caches d'icones Windows" -ForegroundColor White
Write-Host "3. Supprimer les raccourcis existants" -ForegroundColor White
Write-Host "4. Nettoyer la base de registre" -ForegroundColor White
Write-Host "5. Redemarrer l'Explorateur" -ForegroundColor White
Write-Host "6. Reinstaller avec l'icone" -ForegroundColor White
Write-Host "7. FORCER un redemarrage de Windows" -ForegroundColor White
Write-Host ""

$continue = Read-Host "Continuer? (O/N)"
if ($continue -ne "O" -and $continue -ne "o") {
    Write-Host "Operation annulee." -ForegroundColor Yellow
    exit 0
}

Write-Host ""
Write-Host "[ETAPE 1/10] Fermeture de toutes les instances..." -ForegroundColor Cyan
Stop-Process -Name "Gestion D'entreprises" -Force -ErrorAction SilentlyContinue
Stop-Process -Name "electron" -Force -ErrorAction SilentlyContinue
Start-Sleep -Seconds 2
Write-Host "[OK] Applications fermees" -ForegroundColor Green
Write-Host ""

# Etape 2: Desinstaller TOUTES les versions
Write-Host "[ETAPE 2/10] Desinstallation de TOUTES les versions..." -ForegroundColor Cyan

# Chercher dans HKCU
$uninstallPaths = Get-ChildItem "HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall" -ErrorAction SilentlyContinue |
    Get-ItemProperty |
    Where-Object { $_.DisplayName -like "*Gestion*" }

foreach ($app in $uninstallPaths) {
    Write-Host "Desinstallation: $($app.DisplayName)" -ForegroundColor Yellow
    if ($app.UninstallString) {
        $uninstaller = $app.UninstallString -replace '"', ''
        Start-Process $uninstaller -ArgumentList "/S" -Wait -ErrorAction SilentlyContinue
    }
}

Write-Host "[OK] Desinstallation terminee" -ForegroundColor Green
Write-Host ""

# Etape 3: Supprimer TOUS les raccourcis
Write-Host "[ETAPE 3/10] Suppression de TOUS les raccourcis..." -ForegroundColor Cyan

$desktopPath = [Environment]::GetFolderPath("Desktop")
$startMenuPath = "$env:APPDATA\Microsoft\Windows\Start Menu\Programs"
$publicDesktop = [Environment]::GetFolderPath("CommonDesktopDirectory")

$shortcuts = @(
    "$desktopPath\Gestion D'entreprises.lnk",
    "$desktopPath\Gestion Entreprises.lnk",
    "$startMenuPath\Gestion D'entreprises.lnk",
    "$startMenuPath\Gestion D'entreprises\*",
    "$publicDesktop\Gestion D'entreprises.lnk"
)

foreach ($shortcut in $shortcuts) {
    if (Test-Path $shortcut) {
        Remove-Item $shortcut -Force -Recurse -ErrorAction SilentlyContinue
        Write-Host "Supprime: $shortcut" -ForegroundColor Gray
    }
}

Write-Host "[OK] Raccourcis supprimes" -ForegroundColor Green
Write-Host ""

# Etape 4: Supprimer le dossier d'installation
Write-Host "[ETAPE 4/10] Suppression du dossier d'installation..." -ForegroundColor Cyan

$installPaths = @(
    "$env:LOCALAPPDATA\Programs\gestion-entreprises",
    "$env:LOCALAPPDATA\Programs\Gestion D'entreprises",
    "$env:APPDATA\gestion-entreprises",
    "$env:APPDATA\Gestion D'entreprises"
)

foreach ($path in $installPaths) {
    if (Test-Path $path) {
        Remove-Item $path -Force -Recurse -ErrorAction SilentlyContinue
        Write-Host "Supprime: $path" -ForegroundColor Gray
    }
}

Write-Host "[OK] Dossiers d'installation supprimes" -ForegroundColor Green
Write-Host ""

# Etape 5: Nettoyer le registre
Write-Host "[ETAPE 5/10] Nettoyage du registre..." -ForegroundColor Cyan

$registryPaths = @(
    "HKCU:\Software\gestion-entreprises",
    "HKCU:\Software\Gestion D'entreprises",
    "HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*gestion*"
)

foreach ($regPath in $registryPaths) {
    if (Test-Path $regPath) {
        Remove-Item $regPath -Force -Recurse -ErrorAction SilentlyContinue
        Write-Host "Nettoye: $regPath" -ForegroundColor Gray
    }
}

Write-Host "[OK] Registre nettoye" -ForegroundColor Green
Write-Host ""

# Etape 6: SUPER NETTOYAGE du cache d'icones
Write-Host "[ETAPE 6/10] SUPER NETTOYAGE du cache d'icones..." -ForegroundColor Cyan

# Arreter l'Explorateur
Write-Host "Arret de l'Explorateur Windows..." -ForegroundColor Yellow
taskkill /F /IM explorer.exe | Out-Null
Start-Sleep -Seconds 3

# Supprimer TOUS les caches d'icones
$cachePaths = @(
    "$env:LOCALAPPDATA\IconCache.db",
    "$env:LOCALAPPDATA\Microsoft\Windows\Explorer\iconcache*.db",
    "$env:LOCALAPPDATA\Microsoft\Windows\Explorer\thumbcache*.db",
    "$env:LOCALAPPDATA\Microsoft\Windows\Caches\*",
    "$env:TEMP\IconCache.db"
)

foreach ($cache in $cachePaths) {
    Remove-Item $cache -Force -Recurse -ErrorAction SilentlyContinue
}

Write-Host "[OK] Tous les caches supprimes" -ForegroundColor Green
Write-Host ""

# Etape 7: Vider les caches système
Write-Host "[ETAPE 7/10] Vidage des caches systeme..." -ForegroundColor Cyan

# Vider le cache DNS
ipconfig /flushdns | Out-Null

# Vider les caches de miniatures
Remove-Item "$env:LOCALAPPDATA\Microsoft\Windows\Explorer\*.db" -Force -ErrorAction SilentlyContinue

Write-Host "[OK] Caches systeme vides" -ForegroundColor Green
Write-Host ""

# Etape 8: Redemarrer l'Explorateur
Write-Host "[ETAPE 8/10] Redemarrage de l'Explorateur..." -ForegroundColor Cyan
Start-Process explorer.exe
Start-Sleep -Seconds 3
Write-Host "[OK] Explorateur redemarre" -ForegroundColor Green
Write-Host ""

# Etape 9: Reinstaller
Write-Host "[ETAPE 9/10] Reinstallation avec l'icone du taxi..." -ForegroundColor Cyan

if (-not (Test-Path "release")) {
    Write-Host "[ERREUR] Dossier release introuvable!" -ForegroundColor Red
    Write-Host "Compilez d'abord avec: npm run dist:win" -ForegroundColor Yellow
    exit 1
}

# Verifier que l'icone existe
if (-not (Test-Path "build\icon.ico")) {
    Write-Host "[ERREUR] Fichier build\icon.ico introuvable!" -ForegroundColor Red
    Write-Host "L'icone du taxi doit etre presente dans build\icon.ico" -ForegroundColor Yellow
    exit 1
}

$iconSize = (Get-Item "build\icon.ico").Length
Write-Host "Icone trouvee: $iconSize octets" -ForegroundColor White

$installer = Get-ChildItem "release\*.exe" | Where-Object { $_.Name -like "*Setup.exe" } | Sort-Object LastWriteTime -Descending | Select-Object -First 1

if (-not $installer) {
    Write-Host "[ERREUR] Installeur introuvable!" -ForegroundColor Red
    exit 1
}

Write-Host "Installation en cours: $($installer.Name)" -ForegroundColor White
Start-Process $installer.FullName -Wait

Write-Host "[OK] Installation terminee" -ForegroundColor Green
Write-Host ""

# Etape 10: Forcer la reconstruction du cache
Write-Host "[ETAPE 10/10] Forcage de la reconstruction du cache..." -ForegroundColor Cyan

# Commande Windows pour forcer la reconstruction
ie4uinit.exe -show | Out-Null
Start-Sleep -Seconds 2

Write-Host "[OK] Cache force" -ForegroundColor Green
Write-Host ""

# Message final
Write-Host "==========================================================" -ForegroundColor Green
Write-Host "  INSTALLATION TERMINEE !" -ForegroundColor Green
Write-Host "==========================================================" -ForegroundColor Green
Write-Host ""
Write-Host "IMPORTANT:" -ForegroundColor Yellow
Write-Host "Windows a besoin d'un REDEMARRAGE COMPLET pour appliquer" -ForegroundColor White
Write-Host "definitivement le changement d'icone." -ForegroundColor White
Write-Host ""
Write-Host "Que voulez-vous faire?" -ForegroundColor Cyan
Write-Host "1. Redemarrer MAINTENANT (recommande)" -ForegroundColor White
Write-Host "2. Redemarrer plus tard (l'icone pourrait ne pas s'afficher)" -ForegroundColor White
Write-Host ""

$choice = Read-Host "Votre choix (1 ou 2)"

if ($choice -eq "1") {
    Write-Host ""
    Write-Host "Windows va redemarrer dans 30 secondes..." -ForegroundColor Yellow
    Write-Host "Fermez vos documents ouverts !" -ForegroundColor Red
    Write-Host ""
    Write-Host "Pour annuler: shutdown /a" -ForegroundColor Gray
    Write-Host ""
    
    shutdown /r /t 30 /c "Redemarrage pour appliquer l'icone du taxi"
    
    Write-Host "[OK] Redemarrage programme dans 30 secondes" -ForegroundColor Green
} else {
    Write-Host ""
    Write-Host "[INFO] Redemarrage annule" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Pour voir l'icone du taxi, vous DEVEZ:" -ForegroundColor Yellow
    Write-Host "1. Fermer toutes vos applications" -ForegroundColor White
    Write-Host "2. Redemarrer Windows manuellement" -ForegroundColor White
    Write-Host "3. Apres le redemarrage, l'icone devrait s'afficher" -ForegroundColor White
}

Write-Host ""
Write-Host "Script termine !" -ForegroundColor Green
Write-Host ""
