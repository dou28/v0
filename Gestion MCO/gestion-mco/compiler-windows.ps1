# 🖥️ SCRIPT DE COMPILATION WINDOWS
# Gestion Marchand & CO - Conversion en .exe

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "   COMPILATION APPLICATION WINDOWS" -ForegroundColor Cyan
Write-Host "   Gestion Marchand & CO" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Vérifier Node.js
Write-Host "1/6 Vérification de Node.js..." -ForegroundColor Yellow
$nodeVersion = node --version
if ($LASTEXITCODE -eq 0) {
    Write-Host "   ✓ Node.js installé : $nodeVersion" -ForegroundColor Green
} else {
    Write-Host "   ✗ Node.js non trouvé ! Installez-le depuis https://nodejs.org" -ForegroundColor Red
    exit 1
}

# Vérifier npm
Write-Host "2/6 Vérification de npm..." -ForegroundColor Yellow
$npmVersion = npm --version
if ($LASTEXITCODE -eq 0) {
    Write-Host "   ✓ npm installé : $npmVersion" -ForegroundColor Green
} else {
    Write-Host "   ✗ npm non trouvé !" -ForegroundColor Red
    exit 1
}

# Vérifier les dépendances
Write-Host "3/6 Vérification des dépendances..." -ForegroundColor Yellow
if (Test-Path "node_modules") {
    Write-Host "   ✓ node_modules présent" -ForegroundColor Green
} else {
    Write-Host "   ⚠ node_modules absent, installation..." -ForegroundColor Yellow
    npm install
    if ($LASTEXITCODE -ne 0) {
        Write-Host "   ✗ Erreur lors de l'installation !" -ForegroundColor Red
        exit 1
    }
    Write-Host "   ✓ Dépendances installées" -ForegroundColor Green
}

# Vérifier l'icône
Write-Host "4/6 Vérification de l'icône..." -ForegroundColor Yellow
if (Test-Path "build/icon.png") {
    Write-Host "   ✓ Icône trouvée : build/icon.png" -ForegroundColor Green
} else {
    Write-Host "   ⚠ Aucune icône trouvée (build/icon.png)" -ForegroundColor Yellow
    Write-Host "     L'application utilisera l'icône par défaut" -ForegroundColor Yellow
}

# Nettoyer les anciens builds
Write-Host "5/6 Nettoyage des anciens builds..." -ForegroundColor Yellow
if (Test-Path "release") {
    Remove-Item -Recurse -Force "release"
    Write-Host "   ✓ Dossier release nettoyé" -ForegroundColor Green
}
if (Test-Path "dist") {
    Remove-Item -Recurse -Force "dist"
    Write-Host "   ✓ Dossier dist nettoyé" -ForegroundColor Green
}

# Compilation
Write-Host "6/6 Compilation en cours..." -ForegroundColor Yellow
Write-Host "   Cette étape peut prendre plusieurs minutes..." -ForegroundColor Cyan
Write-Host ""

npm run dist:win

if ($LASTEXITCODE -eq 0) {
    Write-Host ""
    Write-Host "========================================" -ForegroundColor Green
    Write-Host "   ✓ COMPILATION RÉUSSIE !" -ForegroundColor Green
    Write-Host "========================================" -ForegroundColor Green
    Write-Host ""
    Write-Host "📦 Fichier généré :" -ForegroundColor Cyan
    
    # Trouver le fichier .exe
    $exeFiles = Get-ChildItem -Path "release" -Filter "*.exe" -Recurse
    foreach ($file in $exeFiles) {
        $sizeInMB = [math]::Round($file.Length / 1MB, 2)
        Write-Host "   → $($file.FullName)" -ForegroundColor White
        Write-Host "     Taille : $sizeInMB MB" -ForegroundColor Gray
    }
    
    Write-Host ""
    Write-Host "🎯 Prochaines étapes :" -ForegroundColor Cyan
    Write-Host "   1. Testez l'installateur sur une machine Windows" -ForegroundColor White
    Write-Host "   2. Vérifiez que Supabase fonctionne correctement" -ForegroundColor White
    Write-Host "   3. Distribuez le fichier .exe à vos utilisateurs" -ForegroundColor White
    Write-Host ""
    
    # Ouvrir le dossier release
    Write-Host "Voulez-vous ouvrir le dossier release ? (O/N) " -NoNewline -ForegroundColor Yellow
    $response = Read-Host
    if ($response -eq "O" -or $response -eq "o") {
        Invoke-Item "release"
    }
    
} else {
    Write-Host ""
    Write-Host "========================================" -ForegroundColor Red
    Write-Host "   ✗ ERREUR DE COMPILATION" -ForegroundColor Red
    Write-Host "========================================" -ForegroundColor Red
    Write-Host ""
    Write-Host "Consultez les erreurs ci-dessus pour plus de détails." -ForegroundColor Yellow
    Write-Host "Voir GUIDE-COMPILATION-EXE.md pour l'aide au dépannage." -ForegroundColor Yellow
    Write-Host ""
    exit 1
}
