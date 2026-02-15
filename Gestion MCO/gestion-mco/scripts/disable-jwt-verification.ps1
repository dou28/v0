# Script pour désactiver "Verify JWT with legacy secret" après déploiement
# Usage: .\scripts\disable-jwt-verification.ps1

$PROJECT_REF = "pqfatdcrzmvqlolnmxkb"
$FUNCTION_NAME = "google-sheets"
$ACCESS_TOKEN = $env:SUPABASE_ACCESS_TOKEN

if (!$ACCESS_TOKEN) {
    Write-Host "❌ SUPABASE_ACCESS_TOKEN non défini" -ForegroundColor Red
    Write-Host ""
    Write-Host "Pour obtenir un token:" -ForegroundColor Yellow
    Write-Host "1. Allez sur https://supabase.com/dashboard/account/tokens" -ForegroundColor Yellow
    Write-Host "2. Créez un nouveau token (Personal Access Token)" -ForegroundColor Yellow
    Write-Host "3. Ajoutez-le dans votre environnement:" -ForegroundColor Yellow
    Write-Host "   `$env:SUPABASE_ACCESS_TOKEN = 'votre-token-ici'" -ForegroundColor Cyan
    Write-Host ""
    exit 1
}

$headers = @{
    "Authorization" = "Bearer $ACCESS_TOKEN"
    "Content-Type" = "application/json"
}

$body = @{
    verify_jwt = $false
} | ConvertTo-Json

$url = "https://api.supabase.com/v1/projects/$PROJECT_REF/functions/$FUNCTION_NAME"

Write-Host "🔄 Désactivation de 'Verify JWT with legacy secret' pour $FUNCTION_NAME..." -ForegroundColor Yellow

try {
    $response = Invoke-RestMethod -Uri $url -Method PATCH -Headers $headers -Body $body
    Write-Host "✅ JWT verification désactivée avec succès!" -ForegroundColor Green
    Write-Host "   Fonction: $FUNCTION_NAME" -ForegroundColor Gray
    Write-Host "   Projet: $PROJECT_REF" -ForegroundColor Gray
} catch {
    Write-Host "❌ Erreur lors de la désactivation:" -ForegroundColor Red
    Write-Host $_.Exception.Message -ForegroundColor Red
    
    if ($_.Exception.Response) {
        $reader = New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream())
        $responseBody = $reader.ReadToEnd()
        Write-Host "Réponse du serveur: $responseBody" -ForegroundColor Red
    }
    
    Write-Host ""
    Write-Host "💡 Solution alternative: Désactivez manuellement dans le Dashboard Supabase" -ForegroundColor Yellow
    Write-Host "   https://supabase.com/dashboard/project/$PROJECT_REF/functions/$FUNCTION_NAME" -ForegroundColor Cyan
    exit 1
}
