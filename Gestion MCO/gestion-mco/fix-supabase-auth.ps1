# 🔧 Script de Correction de l'Authentification Supabase CLI
# Ce script nettoie la configuration Supabase CLI et permet de se reconnecter

Write-Host "🔧 Nettoyage de la configuration Supabase CLI..." -ForegroundColor Yellow

# 1. Supprimer la variable d'environnement de session
if ($env:SUPABASE_ACCESS_TOKEN) {
    Write-Host "❌ Variable d'environnement SUPABASE_ACCESS_TOKEN trouvée: $($env:SUPABASE_ACCESS_TOKEN.Substring(0, [Math]::Min(20, $env:SUPABASE_ACCESS_TOKEN.Length)))..." -ForegroundColor Red
    Remove-Item Env:\SUPABASE_ACCESS_TOKEN -ErrorAction SilentlyContinue
    $env:SUPABASE_ACCESS_TOKEN = $null
    Write-Host "✅ Variable d'environnement de session supprimée" -ForegroundColor Green
}

# 2. Vérifier les variables d'environnement système
$userToken = [System.Environment]::GetEnvironmentVariable("SUPABASE_ACCESS_TOKEN", "User")
$machineToken = [System.Environment]::GetEnvironmentVariable("SUPABASE_ACCESS_TOKEN", "Machine")

if ($userToken) {
    Write-Host "⚠️  Variable d'environnement USER trouvée: $($userToken.Substring(0, [Math]::Min(20, $userToken.Length)))..." -ForegroundColor Yellow
    Write-Host "   Pour la supprimer, exécutez:" -ForegroundColor Yellow
    Write-Host "   [System.Environment]::SetEnvironmentVariable('SUPABASE_ACCESS_TOKEN', `$null, 'User')" -ForegroundColor Cyan
}

if ($machineToken) {
    Write-Host "⚠️  Variable d'environnement MACHINE trouvée" -ForegroundColor Yellow
}

# 3. Instructions pour obtenir un nouveau token
Write-Host "`n📋 ÉTAPES POUR SE RECONNECTER:" -ForegroundColor Cyan
Write-Host "1. Allez sur: https://supabase.com/dashboard/account/tokens" -ForegroundColor White
Write-Host "2. Connectez-vous à votre compte Supabase" -ForegroundColor White
Write-Host "3. Créez un nouveau token (format sbp_...)" -ForegroundColor White
Write-Host "4. Exécutez ensuite:" -ForegroundColor White
Write-Host "   supabase login" -ForegroundColor Green
Write-Host "`n   OU si vous avez le token:" -ForegroundColor Yellow
Write-Host "   `$env:SUPABASE_ACCESS_TOKEN = 'sbp_votre_token_ici'" -ForegroundColor Green
Write-Host "   supabase login" -ForegroundColor Green

Write-Host "`n✅ Nettoyage terminé!" -ForegroundColor Green
