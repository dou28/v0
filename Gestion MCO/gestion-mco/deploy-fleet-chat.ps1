# Deploiement de l'Edge Function fleet-chat (Assistant IA) - SANS DOCKER
# Utilise npx via cmd pour eviter que les warnings npm (stderr) fassent planter PowerShell.
# Les secrets (GEMINI_API_KEY, etc.) se configurent dans le Dashboard Supabase.

Set-Location $PSScriptRoot

Write-Host "Deploiement fleet-chat (Assistant IA)..." -ForegroundColor Cyan
Write-Host "  - Pas de Docker requis (deploy vers le cloud Supabase)" -ForegroundColor Gray
Write-Host ""

if (-not (Test-Path "supabase\functions\fleet-chat\index.ts")) {
    Write-Host "Erreur: supabase\functions\fleet-chat\index.ts introuvable. Lancez le script depuis la racine du projet (gestion-mco)." -ForegroundColor Red
    exit 1
}

# Lancer npx via cmd (evite que les warnings npm fassent planter PowerShell)
function Invoke-SupabaseNpx {
    param([string]$SupabaseArgs)
    cmd /c "npx --yes supabase@latest $SupabaseArgs"
    return $LASTEXITCODE
}

Write-Host "Etape 1/2 : lien projet..." -ForegroundColor Yellow
$linkExit = Invoke-SupabaseNpx "link --project-ref pqfatdcrzmvqlolnmxkb"
if ($linkExit -ne 0) {
    Write-Host "Astuce: npx --yes supabase@latest login" -ForegroundColor Yellow
    Write-Host "       npx --yes supabase@latest link --project-ref pqfatdcrzmvqlolnmxkb" -ForegroundColor Gray
}
# On continue meme si link a retourne non-zero (projet peut deja etre lie)

Write-Host ""
Write-Host "Etape 2/2 : deploiement fleet-chat..." -ForegroundColor Yellow
$deployOut = cmd /c "npx --yes supabase@latest functions deploy fleet-chat 2>&1"
Write-Host $deployOut
# Le CLI peut retourner exit code non-zero a cause du "WARNING: Docker is not running" meme si le deploy reussit
$deployOk = $LASTEXITCODE -eq 0 -or $deployOut -match "Deployed\s+Functions|deployed\s+successfully"
if (-not $deployOk) {
    Write-Host ""
    Write-Host "Echec du deploiement." -ForegroundColor Red
    Write-Host "Commandes manuelles :" -ForegroundColor Cyan
    Write-Host '  cmd /c "npx --yes supabase@latest login"' -ForegroundColor White
    Write-Host '  cmd /c "npx --yes supabase@latest link --project-ref pqfatdcrzmvqlolnmxkb"' -ForegroundColor White
    Write-Host '  cmd /c "npx --yes supabase@latest functions deploy fleet-chat"' -ForegroundColor White
    Write-Host ""
    Write-Host "Secrets (Dashboard Supabase > Edge Functions > Secrets) :" -ForegroundColor Cyan
    Write-Host "  GEMINI_API_KEY  et  FLEET_CHAT_AI_PROVIDER=gemini" -ForegroundColor White
    exit 1
}

Write-Host ""
Write-Host "Deploiement reussi." -ForegroundColor Green
Write-Host "Configurez les secrets : https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/settings/functions" -ForegroundColor Cyan
