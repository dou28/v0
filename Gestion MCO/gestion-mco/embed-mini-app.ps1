# Regénère miniAppHtml.ts (Mini App Telegram) puis rappelle la commande de déploiement.
# À lancer depuis le dossier gestion-mco (racine du projet).
# Usage : .\embed-mini-app.ps1

$webhookDir = Join-Path $PSScriptRoot "supabase\functions\telegram-webhook"
if (-not (Test-Path (Join-Path $webhookDir "embed-html.js"))) {
    Write-Host "[ERREUR] embed-html.js introuvable dans : $webhookDir" -ForegroundColor Red
    exit 1
}
Push-Location $webhookDir
try {
    node embed-html.js
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
} finally {
    Pop-Location
}
Write-Host ""
Write-Host "Pour deployer, restez dans ce dossier (gestion-mco) et lancez :" -ForegroundColor Cyan
Write-Host "  npx supabase functions deploy telegram-webhook --no-verify-jwt" -ForegroundColor White
