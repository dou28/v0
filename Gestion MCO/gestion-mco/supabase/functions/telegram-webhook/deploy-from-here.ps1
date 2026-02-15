# Deploie telegram-webhook depuis la racine du projet (obligatoire pour Supabase CLI).
# Usage : depuis ce dossier (telegram-webhook), lancez : .\deploy-from-here.ps1

$projectRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..\..")).Path
Write-Host "[INFO] Deploiement depuis la racine : $projectRoot" -ForegroundColor Cyan
Push-Location $projectRoot
try {
    npx supabase functions deploy telegram-webhook --no-verify-jwt
    exit $LASTEXITCODE
} finally {
    Pop-Location
}
