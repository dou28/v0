# Desactive "Verify JWT with legacy secret" pour telegram-webhook (obligatoire pour le webhook Telegram).
# Usage: .\disable-jwt.ps1
# Prealable: $env:SUPABASE_ACCESS_TOKEN = "votre-token" (https://supabase.com/dashboard/account/tokens)

$PROJECT_REF = "pqfatdcrzmvqlolnmxkb"
$FUNCTION_NAME = "telegram-webhook"
$ACCESS_TOKEN = $env:SUPABASE_ACCESS_TOKEN

if (!$ACCESS_TOKEN) {
    Write-Host "SUPABASE_ACCESS_TOKEN non defini." -ForegroundColor Red
    Write-Host "1. Allez sur https://supabase.com/dashboard/account/tokens" -ForegroundColor Yellow
    Write-Host "2. Creez un token puis: `$env:SUPABASE_ACCESS_TOKEN = 'votre-token'" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Alternative: desactivez manuellement dans le Dashboard:" -ForegroundColor Cyan
    Write-Host "  https://supabase.com/dashboard/project/$PROJECT_REF/functions/$FUNCTION_NAME" -ForegroundColor Cyan
    Write-Host "  Onglet Details -> Function configuration -> Verify JWT with legacy secret = OFF -> Save" -ForegroundColor Cyan
    exit 1
}

$headers = @{
    "Authorization" = "Bearer $ACCESS_TOKEN"
    "Content-Type"  = "application/json"
}
$body = @{ verify_jwt = $false } | ConvertTo-Json
$url = "https://api.supabase.com/v1/projects/$PROJECT_REF/functions/$FUNCTION_NAME"

Write-Host "Desactivation de Verify JWT pour telegram-webhook..." -ForegroundColor Yellow
try {
    Invoke-RestMethod -Uri $url -Method PATCH -Headers $headers -Body $body | Out-Null
    Write-Host "OK. JWT desactive pour telegram-webhook." -ForegroundColor Green
} catch {
    Write-Host "Erreur: $($_.Exception.Message)" -ForegroundColor Red
    Write-Host "Desactivez manuellement: https://supabase.com/dashboard/project/$PROJECT_REF/functions/$FUNCTION_NAME" -ForegroundColor Cyan
    exit 1
}
