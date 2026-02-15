# Push vers GitHub (utilise le token dans "Token github auto update.txt" si present)
# Usage: .\push-github.ps1

$ErrorActionPreference = "Stop"
$root = $PSScriptRoot
$tokenFile = Join-Path $root "Token github auto update.txt"
$remote = "https://github.com/dou28/Gestion-Marchand-CO-Final.git"

# Config propre pour ce repo (une seule valeur)
git config --replace-all user.email "duncan.cordier1@gmail.com"
git config --replace-all user.name "dou28"

if (Test-Path $tokenFile) {
    $token = (Get-Content $tokenFile -Raw).Trim()
    if ($token) {
        $urlWithAuth = "https://dou28:$token@github.com/dou28/Gestion-Marchand-CO-Final.git"
        Write-Host "Push vers origin (main) avec token..." -ForegroundColor Cyan
        git push $urlWithAuth main --force
        if ($LASTEXITCODE -eq 0) {
            Write-Host "OK. Vercel deployera automatiquement." -ForegroundColor Green
            exit 0
        }
    }
}

Write-Host "Push sans token (peut demander identifiants)..." -ForegroundColor Yellow
git push origin main --force
exit $LASTEXITCODE
