# =============================================
# Script de Configuration Supabase
# Description: Configure les credentials Supabase dans le code
# Usage: .\configure-supabase.ps1
# =============================================

Write-Host ""
Write-Host "========================================================" -ForegroundColor Cyan
Write-Host "  CONFIGURATION SUPABASE" -ForegroundColor Cyan
Write-Host "========================================================" -ForegroundColor Cyan
Write-Host ""

Write-Host "Pour trouver vos credentials Supabase:" -ForegroundColor Yellow
Write-Host "1. Allez sur: https://supabase.com/dashboard" -ForegroundColor White
Write-Host "2. Selectionnez votre projet" -ForegroundColor White
Write-Host "3. Menu Settings -> API" -ForegroundColor White
Write-Host "4. Copiez Project URL et anon/public key" -ForegroundColor White
Write-Host ""

# Demander l'URL Supabase
$supabaseUrl = Read-Host "Entrez votre URL Supabase (ex: https://xxxxx.supabase.co)"
if ([string]::IsNullOrWhiteSpace($supabaseUrl)) {
    Write-Host "[ERREUR] URL obligatoire" -ForegroundColor Red
    exit 1
}

# Demander la clé anon
$anonKey = Read-Host "Entrez votre cle anon/public (commence par eyJh...)"
if ([string]::IsNullOrWhiteSpace($anonKey)) {
    Write-Host "[ERREUR] Cle anon obligatoire" -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "[INFO] Configuration en cours..." -ForegroundColor Cyan

# Créer le fichier .env
$envContent = @"
# Configuration Supabase
VITE_SUPABASE_URL=$supabaseUrl
VITE_SUPABASE_ANON_KEY=$anonKey

# Google OAuth
VITE_GOOGLE_CLIENT_ID=933607812850-fhlombafsoelnihi48g0c3i27ep5neu1.apps.googleusercontent.com
"@

$envContent | Out-File -FilePath ".env" -Encoding UTF8
Write-Host "[OK] Fichier .env cree" -ForegroundColor Green

Write-Host ""
Write-Host "========================================================" -ForegroundColor Green
Write-Host "  CONFIGURATION TERMINEE" -ForegroundColor Green
Write-Host "========================================================" -ForegroundColor Green
Write-Host ""
Write-Host "PROCHAINES ETAPES:" -ForegroundColor Cyan
Write-Host "1. Recompilez l'application: npm run dist:win" -ForegroundColor White
Write-Host "2. Reinstallez la nouvelle version" -ForegroundColor White
Write-Host ""
