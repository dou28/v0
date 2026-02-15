# Script PowerShell pour installer automatiquement la fonction RPC cleanup_test_data()
# Utilise l'API Supabase Management pour exécuter le SQL

param(
    [string]$SupabaseUrl = $env:VITE_SUPABASE_URL,
    [string]$ServiceRoleKey = $env:VITE_SUPABASE_SERVICE_ROLE_KEY
)

if (-not $SupabaseUrl) {
    Write-Host "❌ Erreur: VITE_SUPABASE_URL n'est pas défini" -ForegroundColor Red
    Write-Host "Définissez-le dans votre .env ou passez-le en paramètre" -ForegroundColor Yellow
    exit 1
}

if (-not $ServiceRoleKey) {
    Write-Host "❌ Erreur: VITE_SUPABASE_SERVICE_ROLE_KEY n'est pas défini" -ForegroundColor Red
    Write-Host "Définissez-le dans votre .env ou passez-le en paramètre" -ForegroundColor Yellow
    Write-Host "⚠️  Note: La clé service_role est nécessaire pour créer des fonctions SQL" -ForegroundColor Yellow
    exit 1
}

# Lire le fichier SQL
$sqlFile = Join-Path $PSScriptRoot "cleanup-test-data-rpc.sql"
if (-not (Test-Path $sqlFile)) {
    Write-Host "❌ Erreur: Fichier SQL introuvable: $sqlFile" -ForegroundColor Red
    exit 1
}

$sqlContent = Get-Content $sqlFile -Raw

Write-Host "📋 Installation de la fonction RPC cleanup_test_data()..." -ForegroundColor Cyan
Write-Host ""

# Extraire le project ID de l'URL Supabase
# Format: https://pqfatdcrzmvqlolnmxkb.supabase.co
$projectId = ($SupabaseUrl -split '//')[1] -split '\.' | Select-Object -First 1

if (-not $projectId) {
    Write-Host "❌ Erreur: Impossible d'extraire le project ID de l'URL Supabase" -ForegroundColor Red
    exit 1
}

Write-Host "🔗 Project ID: $projectId" -ForegroundColor Gray

# Utiliser l'API Supabase Management pour exécuter le SQL
# Note: Cette API nécessite des permissions spéciales et peut ne pas être accessible
# Alternative: Utiliser psql directement si disponible

Write-Host ""
Write-Host "⚠️  Note: L'API Supabase Management peut nécessiter des permissions spéciales." -ForegroundColor Yellow
Write-Host ""
Write-Host "📝 INSTRUCTIONS MANUELLES (Recommandé):" -ForegroundColor Cyan
Write-Host "1. Allez sur: https://supabase.com/dashboard/project/$projectId/sql/new" -ForegroundColor White
Write-Host "2. Ouvrez le fichier: $sqlFile" -ForegroundColor White
Write-Host "3. Copiez tout le contenu" -ForegroundColor White
Write-Host "4. Collez dans l'éditeur SQL du dashboard" -ForegroundColor White
Write-Host "5. Cliquez sur 'Run' pour exécuter" -ForegroundColor White
Write-Host ""
Write-Host "✅ Une fois installée, la fonction sera automatiquement utilisée par 'Réparation Magique'" -ForegroundColor Green

# Tentative d'exécution via API (si les permissions le permettent)
try {
    $headers = @{
        "apikey" = $ServiceRoleKey
        "Authorization" = "Bearer $ServiceRoleKey"
        "Content-Type" = "application/json"
    }

    $body = @{
        query = $sqlContent
    } | ConvertTo-Json

    $apiUrl = "https://api.supabase.com/v1/projects/$projectId/database/query"
    
    Write-Host ""
    Write-Host "🔄 Tentative d'installation automatique via API..." -ForegroundColor Cyan
    
    $response = Invoke-RestMethod -Uri $apiUrl -Method Post -Headers $headers -Body $body -ErrorAction Stop
    
    Write-Host "✅ Fonction RPC installée avec succès!" -ForegroundColor Green
    Write-Host "   Vous pouvez maintenant utiliser 'Réparation Magique' dans l'application" -ForegroundColor Gray
    
} catch {
    Write-Host ""
    Write-Host "⚠️  Installation automatique échouée (normal si vous n'avez pas les permissions API)" -ForegroundColor Yellow
    Write-Host "   Erreur: $($_.Exception.Message)" -ForegroundColor Gray
    Write-Host ""
    Write-Host "📋 Utilisez les instructions manuelles ci-dessus pour installer la fonction" -ForegroundColor Cyan
}
