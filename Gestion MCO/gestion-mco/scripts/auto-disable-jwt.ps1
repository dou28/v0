# =============================================
# Script Automatique: Desactivation JWT Verification
# Description: Desactive "Verify JWT with legacy secret" pour google-sheets
# Usage: .\scripts\auto-disable-jwt.ps1
# Peut etre execute manuellement ou via une tache planifiee
# =============================================

$PROJECT_REF = "pqfatdcrzmvqlolnmxkb"
$FUNCTION_NAME = "google-sheets"
$ACCESS_TOKEN = $env:SUPABASE_ACCESS_TOKEN

if (!$ACCESS_TOKEN) {
    Write-Host "[ERREUR] SUPABASE_ACCESS_TOKEN non defini" -ForegroundColor Red
    Write-Host ""
    Write-Host "Pour obtenir un token:" -ForegroundColor Yellow
    Write-Host "1. Allez sur https://supabase.com/dashboard/account/tokens" -ForegroundColor Yellow
    Write-Host "2. Creez un nouveau token (Personal Access Token)" -ForegroundColor Yellow
    Write-Host "3. Ajoutez-le dans votre environnement:" -ForegroundColor Yellow
    Write-Host "   `$env:SUPABASE_ACCESS_TOKEN = 'votre-token-ici'" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "   OU ajoutez-le de maniere permanente dans votre profil PowerShell:" -ForegroundColor Yellow
    Write-Host "   [System.Environment]::SetEnvironmentVariable('SUPABASE_ACCESS_TOKEN', 'votre-token', 'User')" -ForegroundColor Cyan
    Write-Host ""
    exit 1
}

$headers = @{
    "Authorization" = "Bearer $ACCESS_TOKEN"
    "Content-Type" = "application/json"
}

# D'abord, verifier l'etat actuel
$url = "https://api.supabase.com/v1/projects/$PROJECT_REF/functions/$FUNCTION_NAME"

Write-Host ""
Write-Host "[VERIFICATION] Verification de l'etat actuel de JWT verification..." -ForegroundColor Cyan

try {
    $currentState = Invoke-RestMethod -Uri $url -Method GET -Headers $headers -ErrorAction Stop
    
    if ($currentState.verify_jwt -eq $false) {
        Write-Host "[OK] JWT verification est deja desactivee (verify_jwt = false)" -ForegroundColor Green
        Write-Host "   Aucune action necessaire." -ForegroundColor Gray
        exit 0
    }
    
    Write-Host "[ATTENTION] JWT verification est actuellement ACTIVEE (verify_jwt = true)" -ForegroundColor Yellow
    Write-Host "   Desactivation en cours..." -ForegroundColor Cyan
} catch {
    Write-Host "[ATTENTION] Impossible de verifier l'etat actuel" -ForegroundColor Yellow
    Write-Host "   Erreur: $($_.Exception.Message)" -ForegroundColor Red
    Write-Host "   Tentative de desactivation quand meme..." -ForegroundColor Cyan
}

# Desactiver JWT verification
$body = @{
    verify_jwt = $false
} | ConvertTo-Json

Write-Host ""
Write-Host "[DESACTIVATION] Desactivation de 'Verify JWT with legacy secret'..." -ForegroundColor Cyan

try {
    $response = Invoke-RestMethod -Uri $url -Method PATCH -Headers $headers -Body $body -ErrorAction Stop
    Write-Host ""
    Write-Host "[OK] JWT verification desactivee avec succes!" -ForegroundColor Green
    Write-Host "   Fonction: $FUNCTION_NAME" -ForegroundColor Gray
    Write-Host "   Projet: $PROJECT_REF" -ForegroundColor Gray
    Write-Host "   verify_jwt: $($response.verify_jwt)" -ForegroundColor Gray
    Write-Host ""
    
    # Verifier a nouveau pour confirmer
    Start-Sleep -Seconds 1
    $verifyState = Invoke-RestMethod -Uri $url -Method GET -Headers $headers -ErrorAction Stop
    if ($verifyState.verify_jwt -eq $false) {
        Write-Host "[OK] Confirmation: JWT verification est bien desactivee" -ForegroundColor Green
    } else {
        Write-Host "[ATTENTION] La verification indique que JWT est toujours active" -ForegroundColor Yellow
        Write-Host "   Il se peut que l'API ait un delai de propagation" -ForegroundColor Gray
    }
    
} catch {
    Write-Host ""
    Write-Host "[ERREUR] Erreur lors de la desactivation:" -ForegroundColor Red
    Write-Host "   $($_.Exception.Message)" -ForegroundColor Red
    
    if ($_.Exception.Response) {
        try {
            $reader = New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream())
            $responseBody = $reader.ReadToEnd()
            Write-Host "   Reponse du serveur: $responseBody" -ForegroundColor Red
        } catch {
            # Ignorer si on ne peut pas lire la reponse
        }
    }
    
    Write-Host ""
    Write-Host "[INFO] Solution alternative: Desactivez manuellement dans le Dashboard Supabase" -ForegroundColor Yellow
    Write-Host "   https://supabase.com/dashboard/project/$PROJECT_REF/functions/$FUNCTION_NAME" -ForegroundColor Cyan
    Write-Host "   -> Section Settings -> Decochez Verify JWT with legacy secret" -ForegroundColor Gray
    Write-Host "   -> Cliquez sur Save changes" -ForegroundColor Gray
    Write-Host ""
    exit 1
}

Write-Host ""
Write-Host "================================================" -ForegroundColor Green
Write-Host "  [OK] OPERATION TERMINEE" -ForegroundColor Green
Write-Host "================================================" -ForegroundColor Green
Write-Host ""
