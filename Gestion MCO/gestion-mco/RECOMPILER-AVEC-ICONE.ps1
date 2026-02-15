# =============================================
# RECOMPILATION COMPLETE AVEC ICONE
# Description: Recompile tout en forcant l'icone
# Usage: .\RECOMPILER-AVEC-ICONE.ps1
# =============================================

Write-Host ""
Write-Host "========================================================" -ForegroundColor Cyan
Write-Host "  RECOMPILATION AVEC ICONE DU TAXI" -ForegroundColor Cyan
Write-Host "========================================================" -ForegroundColor Cyan
Write-Host ""

# Verification que l'icone existe
Write-Host "[ETAPE 1/6] Verification de l'icone..." -ForegroundColor Cyan
if (-not (Test-Path "build\icon.ico")) {
    Write-Host "[ERREUR] Fichier build\icon.ico introuvable!" -ForegroundColor Red
    Write-Host "Placez votre icone dans build\icon.ico" -ForegroundColor Yellow
    exit 1
}

$iconSize = (Get-Item "build\icon.ico").Length
Write-Host "[OK] Icone trouvee: $iconSize octets" -ForegroundColor Green
Write-Host ""

# Nettoyage complet
Write-Host "[ETAPE 2/6] Nettoyage complet..." -ForegroundColor Cyan
if (Test-Path "dist") {
    Remove-Item "dist" -Recurse -Force
    Write-Host "Supprime: dist/" -ForegroundColor Gray
}
if (Test-Path "release") {
    Remove-Item "release" -Recurse -Force
    Write-Host "Supprime: release/" -ForegroundColor Gray
}
if (Test-Path "node_modules\.cache") {
    Remove-Item "node_modules\.cache" -Recurse -Force
    Write-Host "Supprime: node_modules\.cache/" -ForegroundColor Gray
}
Write-Host "[OK] Nettoyage termine" -ForegroundColor Green
Write-Host ""

# Build React
Write-Host "[ETAPE 3/6] Build React..." -ForegroundColor Cyan
npm run build
if ($LASTEXITCODE -ne 0) {
    Write-Host "[ERREUR] Build React echoue!" -ForegroundColor Red
    exit 1
}
Write-Host "[OK] Build React termine" -ForegroundColor Green
Write-Host ""

# Copie FORCEE de l'icone
Write-Host "[ETAPE 4/6] Copie FORCEE de l'icone..." -ForegroundColor Cyan
Copy-Item "build\icon.ico" "dist\icon.ico" -Force
Write-Host "[OK] Icone copiee dans dist/" -ForegroundColor Green
Write-Host ""

# Build Electron
Write-Host "[ETAPE 5/6] Build Electron..." -ForegroundColor Cyan
npx electron-builder --win --config
if ($LASTEXITCODE -ne 0) {
    Write-Host "[ERREUR] Build Electron echoue!" -ForegroundColor Red
    exit 1
}
Write-Host "[OK] Build Electron termine" -ForegroundColor Green
Write-Host ""

# Verification finale
Write-Host "[ETAPE 6/6] Verification de l'icone dans le .exe..." -ForegroundColor Cyan
if (Test-Path "release\win-unpacked\Gestion D'entreprises.exe") {
    Write-Host "[OK] Fichier .exe cree" -ForegroundColor Green
    Write-Host ""
    Write-Host "========================================================" -ForegroundColor Green
    Write-Host "  BUILD TERMINE !" -ForegroundColor Green
    Write-Host "========================================================" -ForegroundColor Green
    Write-Host ""
    Write-Host "VERIFICATION MANUELLE:" -ForegroundColor Yellow
    Write-Host "1. Ouvrez: release\win-unpacked\" -ForegroundColor White
    Write-Host "2. Clic droit sur: Gestion D'entreprises.exe" -ForegroundColor White
    Write-Host "3. Proprietes" -ForegroundColor White
    Write-Host "4. Regardez l'icone en haut" -ForegroundColor White
    Write-Host ""
    Write-Host "Si vous voyez le TAXI:" -ForegroundColor Cyan
    Write-Host "  -> L'icone est bien integree" -ForegroundColor Green
    Write-Host "  -> Installez avec: release\Gestion D'entreprises-0.1.6-Setup.exe" -ForegroundColor Green
    Write-Host "  -> Puis REDEMARREZ WINDOWS" -ForegroundColor Green
    Write-Host ""
    Write-Host "Si vous voyez l'ATOME Electron:" -ForegroundColor Cyan
    Write-Host "  -> Il y a un probleme avec le fichier icon.ico" -ForegroundColor Red
    Write-Host "  -> Verifiez que build\icon.ico contient plusieurs tailles" -ForegroundColor Red
    Write-Host ""
} else {
    Write-Host "[ERREUR] Fichier .exe introuvable!" -ForegroundColor Red
    exit 1
}
