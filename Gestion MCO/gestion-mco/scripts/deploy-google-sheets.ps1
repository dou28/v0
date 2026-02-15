# =============================================
# Script de Déploiement Edge Function: google-sheets
# Description: Déploie l'Edge Function et désactive automatiquement "Verify JWT with legacy secret"
# Usage: .\scripts\deploy-google-sheets.ps1
# =============================================

Write-Host ""
Write-Host "================================================" -ForegroundColor Cyan
Write-Host "  DEPLOIEMENT EDGE FUNCTION: google-sheets" -ForegroundColor Cyan
Write-Host "================================================" -ForegroundColor Cyan
Write-Host ""

# Vérifier que nous sommes dans le bon répertoire
if (-not (Test-Path "supabase/functions/google-sheets/index.ts")) {
    Write-Host "[ERREUR] supabase/functions/google-sheets/index.ts introuvable" -ForegroundColor Red
    Write-Host "   Executez ce script depuis le dossier gestion-mco" -ForegroundColor Yellow
    exit 1
}

# Vérifier que Supabase CLI est installé
$supabaseVersion = supabase --version 2>&1
if ($LASTEXITCODE -ne 0) {
    Write-Host "[ERREUR] Supabase CLI n'est pas installé" -ForegroundColor Red
    Write-Host "   Installez-le avec: npm install -g supabase" -ForegroundColor Yellow
    exit 1
}
Write-Host "[OK] Supabase CLI détecté: $supabaseVersion" -ForegroundColor Green
Write-Host ""

# Étape 1: Déployer l'Edge Function
Write-Host "[DEPLOIEMENT] Déploiement de l'Edge Function google-sheets..." -ForegroundColor Cyan
Write-Host "   Cela peut prendre quelques secondes..." -ForegroundColor Gray
Write-Host ""

$deployOutput = supabase functions deploy google-sheets 2>&1
$deploySuccess = $LASTEXITCODE -eq 0

if ($deploySuccess) {
    Write-Host "[OK] Edge Function déployée avec succès" -ForegroundColor Green
    Write-Host ""
} else {
    Write-Host "[ERREUR] Échec du déploiement" -ForegroundColor Red
    Write-Host $deployOutput -ForegroundColor Red
    exit 1
}

# Étape 2: Désactiver "Verify JWT with legacy secret"
Write-Host "[CONFIGURATION] Désactivation de 'Verify JWT with legacy secret'..." -ForegroundColor Cyan
Write-Host "   (Cette option se réactive automatiquement à chaque déploiement)" -ForegroundColor Gray
Write-Host ""

# Vérifier si SUPABASE_ACCESS_TOKEN est défini
$ACCESS_TOKEN = $env:SUPABASE_ACCESS_TOKEN
$PROJECT_REF = "pqfatdcrzmvqlolnmxkb"
$FUNCTION_NAME = "google-sheets"

if (!$ACCESS_TOKEN) {
    Write-Host "[ATTENTION] SUPABASE_ACCESS_TOKEN non défini" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "   Pour obtenir un token:" -ForegroundColor White
    Write-Host "   1. Allez sur https://supabase.com/dashboard/account/tokens" -ForegroundColor Cyan
    Write-Host "   2. Créez un nouveau token (Personal Access Token)" -ForegroundColor Cyan
    Write-Host "   3. Ajoutez-le dans votre environnement:" -ForegroundColor Cyan
    Write-Host "      `$env:SUPABASE_ACCESS_TOKEN = 'votre-token-ici'" -ForegroundColor Gray
    Write-Host ""
    Write-Host "   OU désactivez manuellement dans le Dashboard:" -ForegroundColor Yellow
    Write-Host "   https://supabase.com/dashboard/project/$PROJECT_REF/functions/$FUNCTION_NAME" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "[INFO] Le déploiement est terminé, mais JWT verification reste activée" -ForegroundColor Yellow
    Write-Host "   Vous devez la désactiver manuellement pour éviter les erreurs CORS" -ForegroundColor Yellow
    Write-Host ""
    exit 0
}

$headers = @{
    "Authorization" = "Bearer $ACCESS_TOKEN"
    "Content-Type" = "application/json"
}

$body = @{
    verify_jwt = $false
} | ConvertTo-Json

$url = "https://api.supabase.com/v1/projects/$PROJECT_REF/functions/$FUNCTION_NAME"

try {
    $response = Invoke-RestMethod -Uri $url -Method PATCH -Headers $headers -Body $body -ErrorAction Stop
    Write-Host "[OK] JWT verification désactivée avec succès!" -ForegroundColor Green
    Write-Host "   Fonction: $FUNCTION_NAME" -ForegroundColor Gray
    Write-Host "   Projet: $PROJECT_REF" -ForegroundColor Gray
    Write-Host ""
} catch {
    Write-Host "[ATTENTION] Impossible de désactiver automatiquement JWT verification" -ForegroundColor Yellow
    Write-Host "   Erreur: $($_.Exception.Message)" -ForegroundColor Red
    Write-Host ""
    Write-Host "   Désactivez manuellement dans le Dashboard:" -ForegroundColor Yellow
    Write-Host "   https://supabase.com/dashboard/project/$PROJECT_REF/functions/$FUNCTION_NAME" -ForegroundColor Cyan
    Write-Host "   → Onglet 'Details' → Section 'Function configuration'" -ForegroundColor Gray
    Write-Host "   → Désactivez 'Verify JWT with legacy secret' (OFF)" -ForegroundColor Gray
    Write-Host "   → Cliquez sur 'Save changes'" -ForegroundColor Gray
    Write-Host ""
}

Write-Host "================================================" -ForegroundColor Green
Write-Host "  [OK] DÉPLOIEMENT TERMINÉ" -ForegroundColor Green
Write-Host "================================================" -ForegroundColor Green
Write-Host ""
Write-Host "[LIENS] Liens utiles:" -ForegroundColor Cyan
Write-Host "   - Dashboard: https://supabase.com/dashboard/project/$PROJECT_REF/functions/$FUNCTION_NAME" -ForegroundColor White
Write-Host "   - Logs: https://supabase.com/dashboard/project/$PROJECT_REF/logs/edge-functions" -ForegroundColor White
Write-Host ""
