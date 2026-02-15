# Script PowerShell pour exécuter le SQL directement via Supabase CLI
# Met à jour automatiquement la fonction RPC cleanup_test_data()

$ErrorActionPreference = "Stop"

Write-Host ""
Write-Host "🚀 MISE À JOUR DE LA FONCTION RPC VIA SUPABASE CLI" -ForegroundColor Cyan
Write-Host "=" * 70 -ForegroundColor Gray
Write-Host ""

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$sqlFile = Join-Path $scriptDir "cleanup-test-data-rpc.sql"

if (-not (Test-Path $sqlFile)) {
    Write-Host "❌ Erreur: Fichier SQL introuvable: $sqlFile" -ForegroundColor Red
    exit 1
}

# Vérifier si Supabase CLI est installé
if (-not (Get-Command supabase -ErrorAction SilentlyContinue)) {
    Write-Host "❌ Supabase CLI n'est pas installé" -ForegroundColor Red
    Write-Host ""
    Write-Host "📋 INSTALLATION MANUELLE REQUISE:" -ForegroundColor Yellow
    Write-Host "1. Allez sur: https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/sql/new" -ForegroundColor White
    Write-Host "2. Ouvrez le fichier: $sqlFile" -ForegroundColor White
    Write-Host "3. Copiez TOUT le contenu (Ctrl+A, Ctrl+C)" -ForegroundColor White
    Write-Host "4. Collez dans l'éditeur SQL du dashboard (Ctrl+V)" -ForegroundColor White
    Write-Host "5. Cliquez sur 'Run'" -ForegroundColor White
    Write-Host ""
    exit 1
}

Write-Host "✅ Supabase CLI détecté" -ForegroundColor Green
Write-Host ""

# Vérifier si on est dans un projet Supabase
$projectDir = Split-Path -Parent (Split-Path -Parent $scriptDir)
Push-Location $projectDir

if (-not (Test-Path "supabase\config.toml")) {
    Write-Host "⚠️  Fichier supabase/config.toml introuvable" -ForegroundColor Yellow
    Write-Host "   Le projet n'est pas initialisé avec Supabase CLI" -ForegroundColor Gray
    Write-Host ""
    Write-Host "📋 INSTALLATION MANUELLE REQUISE:" -ForegroundColor Yellow
    Write-Host "1. Allez sur: https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/sql/new" -ForegroundColor White
    Write-Host "2. Ouvrez le fichier: $sqlFile" -ForegroundColor White
    Write-Host "3. Copiez TOUT le contenu (Ctrl+A, Ctrl+C)" -ForegroundColor White
    Write-Host "4. Collez dans l'éditeur SQL du dashboard (Ctrl+V)" -ForegroundColor White
    Write-Host "5. Cliquez sur 'Run'" -ForegroundColor White
    Write-Host ""
    Pop-Location
    exit 1
}

Write-Host "📤 Exécution du SQL via Supabase CLI..." -ForegroundColor Cyan
Write-Host ""

try {
    # Exécuter le SQL via Supabase CLI
    $result = supabase db execute -f $sqlFile 2>&1
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host ""
        Write-Host "✅ FONCTION RPC MISE À JOUR AVEC SUCCÈS!" -ForegroundColor Green
        Write-Host ""
        Write-Host "La fonction cleanup_test_data() a été mise à jour." -ForegroundColor Gray
        Write-Host "Elle supprimera maintenant aussi l'organisation 'test' (minuscules)." -ForegroundColor Gray
        Write-Host ""
        Write-Host "📋 Pour tester, exécutez:" -ForegroundColor Cyan
        Write-Host "   node supabase-scripts/executer-sql-direct.js" -ForegroundColor White
        Write-Host ""
        
        Pop-Location
        exit 0
    } else {
        Write-Host "⚠️  Supabase CLI a retourné une erreur:" -ForegroundColor Yellow
        Write-Host $result -ForegroundColor Gray
        Write-Host ""
    }
} catch {
    Write-Host "⚠️  Erreur lors de l'exécution:" -ForegroundColor Yellow
    Write-Host $_.Exception.Message -ForegroundColor Gray
    Write-Host ""
}

Pop-Location

# Fallback: Instructions manuelles
Write-Host "📋 INSTALLATION MANUELLE (Alternative):" -ForegroundColor Cyan
Write-Host "1. Allez sur: https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/sql/new" -ForegroundColor White
Write-Host "2. Ouvrez le fichier: $sqlFile" -ForegroundColor White
Write-Host "3. Copiez TOUT le contenu (Ctrl+A, Ctrl+C)" -ForegroundColor White
Write-Host "4. Collez dans l'éditeur SQL du dashboard (Ctrl+V)" -ForegroundColor White
Write-Host "5. Cliquez sur 'Run'" -ForegroundColor White
Write-Host ""
