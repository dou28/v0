# Configure le webhook Telegram pour l'Edge Function telegram-webhook
# Usage : .\set-telegram-webhook.ps1
# Ou    : .\set-telegram-webhook.ps1 -Token "123:ABC..." -WebhookUrl "https://xxx.supabase.co/functions/v1/telegram-webhook"

param(
    [string]$Token = $env:TELEGRAM_BOT_TOKEN,
    [string]$WebhookUrl = $env:TELEGRAM_WEBHOOK_URL
)

if (-not $Token) {
    Write-Host "Indiquez le token du bot (BotFather) :" -ForegroundColor Yellow
    $Token = Read-Host
}
if (-not $WebhookUrl) {
    Write-Host "Indiquez l'URL de la fonction (ex: https://pqfatdcrzmvqlolnmxkb.supabase.co/functions/v1/telegram-webhook) :" -ForegroundColor Yellow
    $WebhookUrl = Read-Host
}

$uri = "https://api.telegram.org/bot$Token/setWebhook"
$body = @{ url = $WebhookUrl } | ConvertTo-Json

try {
    $result = Invoke-RestMethod -Uri $uri -Method Post -ContentType "application/json" -Body $body
    Write-Host "Webhook configuré :" -ForegroundColor Green
    $result | ConvertTo-Json
} catch {
    Write-Host "Erreur : $_" -ForegroundColor Red
    exit 1
}
