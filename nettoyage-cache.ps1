# 🧹 SCRIPT DE NETTOYAGE CACHE - GESTION MCO

Write-Host "🧹 NETTOYAGE DU CACHE VITE ET BUILD" -ForegroundColor Cyan
Write-Host "=====================================" -ForegroundColor Cyan
Write-Host ""

# Chemin du projet
$projectPath = "Gestion MCO\gestion-mco"

# Aller dans le dossier du projet
Set-Location -Path $projectPath

Write-Host "📂 Dossier actuel: $(Get-Location)" -ForegroundColor Yellow
Write-Host ""

# 1. Nettoyer le cache Vite
Write-Host "🗑️  Suppression du cache Vite..." -ForegroundColor Green
if (Test-Path "node_modules\.vite") {
    Remove-Item -Recurse -Force "node_modules\.vite"
    Write-Host "✅ Cache Vite supprimé" -ForegroundColor Green
} else {
    Write-Host "ℹ️  Pas de cache Vite trouvé" -ForegroundColor Gray
}
Write-Host ""

# 2. Nettoyer le dossier dist
Write-Host "🗑️  Suppression du dossier dist..." -ForegroundColor Green
if (Test-Path "dist") {
    Remove-Item -Recurse -Force "dist"
    Write-Host "✅ Dossier dist supprimé" -ForegroundColor Green
} else {
    Write-Host "ℹ️  Pas de dossier dist trouvé" -ForegroundColor Gray
}
Write-Host ""

# 3. Vérifier qu'il n'y a qu'un seul CompanyAccessManager.tsx
Write-Host "🔍 Recherche de fichiers CompanyAccessManager.tsx..." -ForegroundColor Green
$files = Get-ChildItem -Recurse -Filter "CompanyAccessManager.tsx" | Where-Object { $_.FullName -notmatch "node_modules" }
Write-Host "Fichiers trouvés:" -ForegroundColor Yellow
$files | ForEach-Object { Write-Host "  - $($_.FullName)" -ForegroundColor White }
Write-Host ""

# 4. Vérifier qu'il n'y a pas de fetch() dans CompanyAccessManager.tsx
Write-Host "🔍 Vérification de fetch() dans CompanyAccessManager.tsx..." -ForegroundColor Green
$content = Get-Content "src\components\CompanyAccessManager.tsx" -Raw
if ($content -match "fetch\(") {
    Write-Host "❌ ATTENTION: fetch() trouvé dans le fichier!" -ForegroundColor Red
    Write-Host "   Lignes concernées:" -ForegroundColor Red
    $lines = Get-Content "src\components\CompanyAccessManager.tsx"
    for ($i = 0; $i -lt $lines.Count; $i++) {
        if ($lines[$i] -match "fetch\(") {
            Write-Host "   Ligne $($i + 1): $($lines[$i].Trim())" -ForegroundColor Red
        }
    }
} else {
    Write-Host "✅ Aucun fetch() trouvé - Le fichier est propre!" -ForegroundColor Green
}
Write-Host ""

# 5. Redémarrer le serveur de développement
Write-Host "🚀 Prêt à redémarrer le serveur..." -ForegroundColor Cyan
Write-Host "   Exécutez maintenant: npm run dev" -ForegroundColor Yellow
Write-Host ""

Write-Host "✅ NETTOYAGE TERMINÉ!" -ForegroundColor Green
Write-Host ""
Write-Host "📝 ÉTAPES SUIVANTES:" -ForegroundColor Cyan
Write-Host "   1. Exécutez: npm run dev" -ForegroundColor White
Write-Host "   2. Videz le cache de votre navigateur (Ctrl+Shift+Delete)" -ForegroundColor White
Write-Host "   3. Ouvrez l'application en mode Incognito (Ctrl+Shift+N)" -ForegroundColor White
Write-Host "   4. Testez la fonctionnalité 'Gérer les accès'" -ForegroundColor White
Write-Host ""
