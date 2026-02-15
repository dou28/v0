# Script PowerShell pour installer automatiquement la fonction RPC cleanup_test_data()
# Utilise le Supabase CLI ou fournit des instructions claires

param(
    [switch]$Force = $false
)

$ErrorActionPreference = "Stop"

Write-Host ""
Write-Host "🚀 INSTALLATION AUTOMATIQUE DE LA FONCTION RPC cleanup_test_data()" -ForegroundColor Cyan
Write-Host "=" * 70 -ForegroundColor Gray
Write-Host ""

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$sqlFile = Join-Path $scriptDir "cleanup-test-data-rpc.sql"

if (-not (Test-Path $sqlFile)) {
    Write-Host "❌ Erreur: Fichier SQL introuvable: $sqlFile" -ForegroundColor Red
    exit 1
}

# Lire le contenu SQL
$sqlContent = Get-Content $sqlFile -Raw -Encoding UTF8

Write-Host "📋 Fichier SQL trouvé: $sqlFile" -ForegroundColor Green
Write-Host ""

# Méthode 1: Essayer avec Supabase CLI
Write-Host "🔄 Tentative d'installation via Supabase CLI..." -ForegroundColor Yellow
Write-Host ""

if (Get-Command supabase -ErrorAction SilentlyContinue) {
    try {
        $projectDir = Split-Path -Parent (Split-Path -Parent $scriptDir)
        Push-Location $projectDir
        
        # Vérifier si on est dans un projet Supabase
        if (Test-Path "supabase\config.toml") {
            Write-Host "✅ Projet Supabase détecté" -ForegroundColor Green
            
            # Créer un fichier temporaire avec le SQL
            $tempSqlFile = Join-Path $env:TEMP "cleanup-rpc-$(Get-Date -Format 'yyyyMMddHHmmss').sql"
            $sqlContent | Out-File -FilePath $tempSqlFile -Encoding UTF8 -NoNewline
            
            Write-Host "📤 Exécution du SQL via Supabase CLI..." -ForegroundColor Cyan
            
            # Exécuter via Supabase CLI
            $result = supabase db execute -f $tempSqlFile 2>&1
            
            if ($LASTEXITCODE -eq 0) {
                Write-Host ""
                Write-Host "✅ FONCTION RPC INSTALLÉE AVEC SUCCÈS!" -ForegroundColor Green
                Write-Host ""
                Write-Host "La fonction cleanup_test_data() est maintenant disponible." -ForegroundColor Gray
                Write-Host "Vous pouvez utiliser 'Réparation Magique' dans l'application." -ForegroundColor Gray
                
                # Nettoyer le fichier temporaire
                Remove-Item $tempSqlFile -ErrorAction SilentlyContinue
                Pop-Location
                exit 0
            } else {
                Write-Host "⚠️  Supabase CLI a retourné une erreur:" -ForegroundColor Yellow
                Write-Host $result -ForegroundColor Gray
                Write-Host ""
            }
            
            # Nettoyer le fichier temporaire
            Remove-Item $tempSqlFile -ErrorAction SilentlyContinue
            Pop-Location
        } else {
            Write-Host "⚠️  Fichier supabase/config.toml introuvable" -ForegroundColor Yellow
            Write-Host "   Le projet n'est pas initialisé avec Supabase CLI" -ForegroundColor Gray
            Write-Host ""
        }
    } catch {
        Write-Host "⚠️  Erreur lors de l'exécution via Supabase CLI:" -ForegroundColor Yellow
        Write-Host $_.Exception.Message -ForegroundColor Gray
        Write-Host ""
    }
} else {
    Write-Host "⚠️  Supabase CLI n'est pas installé" -ForegroundColor Yellow
    Write-Host ""
}

# Méthode 2: Instructions manuelles
Write-Host "📝 INSTALLATION MANUELLE (Recommandée si CLI échoue)" -ForegroundColor Cyan
Write-Host "=" * 70 -ForegroundColor Gray
Write-Host ""
Write-Host "1️⃣  Ouvrez votre navigateur et allez sur:" -ForegroundColor White
Write-Host "   https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/sql/new" -ForegroundColor Cyan
Write-Host ""
Write-Host "2️⃣  Le fichier SQL sera ouvert automatiquement dans votre éditeur par défaut" -ForegroundColor White
Write-Host "   Fichier: $sqlFile" -ForegroundColor Gray
Write-Host ""
Write-Host "3️⃣  Copiez TOUT le contenu (Ctrl+A, puis Ctrl+C)" -ForegroundColor White
Write-Host ""
Write-Host "4️⃣  Collez dans l'éditeur SQL du dashboard Supabase (Ctrl+V)" -ForegroundColor White
Write-Host ""
Write-Host "5️⃣  Cliquez sur le bouton 'Run' (ou appuyez sur Ctrl+Enter)" -ForegroundColor White
Write-Host ""
Write-Host "6️⃣  Attendez le message: 'Success. No rows returned'" -ForegroundColor White
Write-Host ""
Write-Host "✅ Une fois installée, la fonction sera automatiquement utilisée par 'Réparation Magique'" -ForegroundColor Green
Write-Host ""

# Ouvrir le fichier SQL dans l'éditeur par défaut
if (-not $Force) {
    $response = Read-Host "Voulez-vous ouvrir le fichier SQL maintenant? (O/N)"
    if ($response -eq 'O' -or $response -eq 'o' -or $response -eq 'Y' -or $response -eq 'y') {
        Start-Process $sqlFile
        Write-Host ""
        Write-Host "📂 Fichier SQL ouvert dans votre éditeur" -ForegroundColor Green
    }
} else {
    Start-Process $sqlFile
    Write-Host "📂 Fichier SQL ouvert automatiquement" -ForegroundColor Green
}

Write-Host ""
Write-Host "💡 ASTUCE: Vous pouvez aussi copier ce chemin et l'ouvrir manuellement:" -ForegroundColor Yellow
Write-Host "   $sqlFile" -ForegroundColor Gray
Write-Host ""
