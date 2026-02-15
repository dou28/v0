# Script pour nettoyer le cache Vite
$ErrorActionPreference = "Continue"

Write-Host "Nettoyage du cache Vite..." -ForegroundColor Yellow

$viteCachePath = Join-Path $PSScriptRoot "node_modules\.vite"
if (Test-Path $viteCachePath) {
    Remove-Item -Recurse -Force $viteCachePath -ErrorAction SilentlyContinue
    Write-Host "✓ Cache Vite supprimé" -ForegroundColor Green
} else {
    Write-Host "✓ Aucun cache Vite trouvé" -ForegroundColor Green
}

Write-Host "`nVous pouvez maintenant redémarrer le serveur avec: npm run dev" -ForegroundColor Cyan
