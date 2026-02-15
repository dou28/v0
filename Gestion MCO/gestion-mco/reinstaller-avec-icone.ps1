# =============================================
# Script de Reinstallation Complete avec Icone
# Description: Desinstalle, vide les caches et reinstalle
# Usage: .\reinstaller-avec-icone.ps1
# =============================================

Write-Host ""
Write-Host "========================================================" -ForegroundColor Cyan
Write-Host "  REINSTALLATION COMPLETE - AVEC ICONE DU TAXI" -ForegroundColor Cyan
Write-Host "========================================================" -ForegroundColor Cyan
Write-Host ""

# Etape 1: Fermer toutes les instances de l'application
Write-Host "[ETAPE 1/6] Fermeture de l'application..." -ForegroundColor Cyan
Stop-Process -Name "Gestion D'entreprises" -Force -ErrorAction SilentlyContinue
Write-Host "[OK] Application fermee" -ForegroundColor Green
Write-Host ""

# Etape 2: Desinstaller l'ancienne version
Write-Host "[ETAPE 2/6] Desinstallation de l'ancienne version..." -ForegroundColor Cyan
Write-Host "Recherche de l'application..." -ForegroundColor Gray

$uninstallPath = Get-ChildItem "HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall" -ErrorAction SilentlyContinue |
    Get-ItemProperty |
    Where-Object { $_.DisplayName -like "*Gestion D'entreprises*" } |
    Select-Object -First 1

if ($uninstallPath -and $uninstallPath.UninstallString) {
    Write-Host "Application trouvee, desinstallation..." -ForegroundColor Yellow
    $uninstaller = $uninstallPath.UninstallString -replace '"', ''
    Start-Process $uninstaller -ArgumentList "/S" -Wait -ErrorAction SilentlyContinue
    Write-Host "[OK] Ancienne version desinstallee" -ForegroundColor Green
} else {
    Write-Host "[INFO] Aucune version installee trouvee" -ForegroundColor Yellow
}
Write-Host ""

# Etape 3: Supprimer le raccourci Bureau
Write-Host "[ETAPE 3/6] Nettoyage du raccourci Bureau..." -ForegroundColor Cyan
$desktopPath = [Environment]::GetFolderPath("Desktop")
$shortcut = Join-Path $desktopPath "Gestion D'entreprises.lnk"
if (Test-Path $shortcut) {
    Remove-Item $shortcut -Force
    Write-Host "[OK] Raccourci supprime" -ForegroundColor Green
} else {
    Write-Host "[INFO] Pas de raccourci trouve" -ForegroundColor Yellow
}
Write-Host ""

# Etape 4: Vider TOUS les caches d'icones Windows
Write-Host "[ETAPE 4/6] Vidage agressif du cache d'icones..." -ForegroundColor Cyan

# Cache IconCache.db
$iconcacheFiles = @(
    "$env:LOCALAPPDATA\IconCache.db",
    "$env:LOCALAPPDATA\Microsoft\Windows\Explorer\iconcache_*.db"
)

foreach ($file in $iconcacheFiles) {
    if (Test-Path $file) {
        Remove-Item $file -Force -ErrorAction SilentlyContinue
    }
}

# Vider le cache thumbnail
Remove-Item "$env:LOCALAPPDATA\Microsoft\Windows\Explorer\thumbcache_*.db" -Force -ErrorAction SilentlyContinue

Write-Host "[OK] Caches vides" -ForegroundColor Green
Write-Host ""

# Etape 5: Redemarrer l'Explorateur Windows
Write-Host "[ETAPE 5/6] Redemarrage de l'Explorateur Windows..." -ForegroundColor Cyan
taskkill /F /IM explorer.exe | Out-Null
Start-Sleep -Seconds 2
Start-Process explorer.exe
Start-Sleep -Seconds 2
Write-Host "[OK] Explorateur redemarre" -ForegroundColor Green
Write-Host ""

# Etape 6: Installer la nouvelle version
Write-Host "[ETAPE 6/6] Installation de la nouvelle version..." -ForegroundColor Cyan

if (-not (Test-Path "release")) {
    Write-Host "[ERREUR] Dossier release introuvable" -ForegroundColor Red
    Write-Host "Compilez d'abord avec: npm run dist:win" -ForegroundColor Yellow
    exit 1
}

$installer = Get-ChildItem "release\*.exe" | Where-Object { $_.Name -like "*Setup.exe" } | Sort-Object LastWriteTime -Descending | Select-Object -First 1

if (-not $installer) {
    Write-Host "[ERREUR] Installeur introuvable dans release/" -ForegroundColor Red
    exit 1
}

Write-Host "Lancement de: $($installer.Name)" -ForegroundColor White
Start-Process $installer.FullName -Wait

Write-Host ""
Write-Host "========================================================" -ForegroundColor Green
Write-Host "  INSTALLATION TERMINEE !" -ForegroundColor Green
Write-Host "========================================================" -ForegroundColor Green
Write-Host ""
Write-Host "L'icone du taxi devrait maintenant s'afficher sur:" -ForegroundColor Cyan
Write-Host "  - Le raccourci Bureau" -ForegroundColor White
Write-Host "  - Le Menu Demarrer" -ForegroundColor White
Write-Host "  - La barre des taches (quand l'app est lancee)" -ForegroundColor White
Write-Host ""
Write-Host "Si l'icone ne s'affiche toujours pas:" -ForegroundColor Yellow
Write-Host "1. Redemarrez completement Windows" -ForegroundColor White
Write-Host "2. Verifiez que build\icon.ico contient 6 images" -ForegroundColor White
Write-Host ""
