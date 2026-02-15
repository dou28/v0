# Réinitialise le webhook Telegram (supprime puis reconfigure).
# Utile après une erreur 401 : Telegram peut garder l'erreur en cache jusqu'à ce qu'on reset.
# Usage : .\reset-webhook.ps1
# Ou    : .\reset-webhook.ps1 -Token "123:ABC..." -WebhookUrl "https://xxx.supabase.co/functions/v1/telegram-webhook"

param(
    [string]$Token = $env:TELEGRAM_BOT_TOKEN,
    [string]$WebhookUrl = "https://pqfatdcrzmvqlolnmxkb.supabase.co/functions/v1/telegram-webhook"
)

if (-not $Token) {
    Write-Host "Indiquez le token du bot (BotFather) :" -ForegroundColor Yellow
    $Token = Read-Host
}

$base = "https://api.telegram.org/bot$Token"

# 1. Supprimer le webhook (efface l'erreur 401 en cache côté Telegram)
Write-Host "Suppression du webhook..." -ForegroundColor Cyan
try {
    $del = Invoke-RestMethod -Uri "$base/deleteWebhook" -Method Post
    Write-Host "  deleteWebhook: $($del.ok)" -ForegroundColor Green
} catch {
    Write-Host "  Erreur deleteWebhook: $_" -ForegroundColor Red
}

# 2. Reconfigurer le webhook
Write-Host "Configuration du webhook vers $WebhookUrl ..." -ForegroundColor Cyan
$body = @{ url = $WebhookUrl } | ConvertTo-Json
try {
    $set = Invoke-RestMethod -Uri "$base/setWebhook" -Method Post -ContentType "application/json" -Body $body
    Write-Host "  setWebhook: $($set.ok)" -ForegroundColor Green
} catch {
    Write-Host "  Erreur setWebhook: $_" -ForegroundColor Red
    exit 1
}

# 3. Vérifier
$info = Invoke-RestMethod -Uri "$base/getWebhookInfo" -Method Get
Write-Host "`nWebhook actuel : $($info.result.url)" -ForegroundColor Green
if ($info.result.last_error_message) {
    Write-Host "Dernière erreur (peut disparaître au prochain message) : $($info.result.last_error_message)" -ForegroundColor Yellow
}
