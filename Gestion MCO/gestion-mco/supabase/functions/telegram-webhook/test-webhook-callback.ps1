# Envoie une requete POST simulant un callback_query Telegram vers le webhook.
# Permet de verifier si Supabase repond 200 ou 401 (sans passer par Telegram).
# Usage: .\test-webhook-callback.ps1

$webhookUrl = "https://pqfatdcrzmvqlolnmxkb.supabase.co/functions/v1/telegram-webhook"

# Payload minimal : un callback_query "menu:org:xxx" comme quand on clique sur une org
$body = @{
    update_id = 999999
    callback_query = @{
        id = "test-callback-id"
        from = @{ id = 12345 }
        message = @{ chat = @{ id = 12345 }; message_id = 1 }
        data = "menu:org:00000000-0000-0000-0000-000000000001"
    }
} | ConvertTo-Json -Depth 5

Write-Host "POST $webhookUrl (simulation clic organisation)..." -ForegroundColor Cyan
try {
    $r = Invoke-WebRequest -Uri $webhookUrl -Method Post -Body $body -ContentType "application/json" -UseBasicParsing
    Write-Host "Status: $($r.StatusCode)" -ForegroundColor $(if ($r.StatusCode -eq 200) { "Green" } else { "Yellow" })
    if ($r.StatusCode -eq 200) { Write-Host "Le webhook accepte les requetes (pas de 401)." -ForegroundColor Green }
} catch {
    $code = $_.Exception.Response.StatusCode.value__
    Write-Host "Status: $code" -ForegroundColor Red
    if ($code -eq 401) { Write-Host "401 Unauthorized = Supabase bloque encore (JWT ou autre)." -ForegroundColor Red }
    exit 1
}
