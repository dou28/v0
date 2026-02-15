# Wrapper pour deploy.ps1 - Capture toutes les sorties dans un log
# Usage: .\wrapper-deploy.ps1 [patch|minor|major]

param(
    [string]$VersionType = "patch"
)

$ErrorActionPreference = "Continue"

# Créer un fichier de log avec timestamp
$logFile = "deploy-$(Get-Date -Format 'yyyy-MM-dd_HH-mm-ss').log"
$logPath = Join-Path (Get-Location) $logFile

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  DEPLOIEMENT AVEC LOG COMPLET" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Fichier de log: $logPath" -ForegroundColor Gray
Write-Host ""

# Fonction pour logger
function Write-Log {
    param([string]$Message)
    $timestamp = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
    $logMessage = "[$timestamp] $Message"
    Add-Content -Path $logPath -Value $logMessage -ErrorAction SilentlyContinue
}

# Capturer toutes les sorties
$exitCode = 0
try {
    # Vérifier que deploy.ps1 existe
    if (-not (Test-Path ".\deploy.ps1")) {
        Write-Host "[ERREUR] deploy.ps1 introuvable dans le répertoire actuel" -ForegroundColor Red
        Write-Log "ERREUR: deploy.ps1 introuvable"
        $exitCode = 1
    } else {
        # Rediriger stdout et stderr vers le log ET la console
        $scriptPath = Join-Path (Get-Location) "deploy.ps1"
        
        # Appeler deploy.ps1 et capturer toutes les sorties
        $output = & $scriptPath -VersionType $VersionType *>&1 2>&1
        
        foreach ($line in $output) {
            $lineStr = $line.ToString()
            Write-Log $lineStr
            if ($lineStr -match "\[ERREUR\]") {
                Write-Host $lineStr -ForegroundColor Red
            } elseif ($lineStr -match "\[ATTENTION\]") {
                Write-Host $lineStr -ForegroundColor Yellow
            } elseif ($lineStr -match "\[OK\]") {
                Write-Host $lineStr -ForegroundColor Green
            } else {
                Write-Host $lineStr
            }
        }
        
        $exitCode = $LASTEXITCODE
        if ($exitCode -eq $null) { $exitCode = 0 }
    }
} catch {
    $errorMsg = $_.Exception.Message
    Write-Log "ERREUR FATALE: $errorMsg"
    Write-Log $_.ScriptStackTrace
    Write-Host "ERREUR FATALE: $errorMsg" -ForegroundColor Red
    $exitCode = 1
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
if ($exitCode -eq 0) {
    Write-Host "  DEPLOIEMENT TERMINE AVEC SUCCES" -ForegroundColor Green
} else {
    Write-Host "  DEPLOIEMENT TERMINE AVEC ERREUR" -ForegroundColor Red
    Write-Host "  Code de sortie: $exitCode" -ForegroundColor Yellow
}
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Le log complet est disponible dans:" -ForegroundColor Yellow
Write-Host "$logPath" -ForegroundColor Cyan
Write-Host ""
Write-Host "Appuyez sur une touche pour fermer..." -ForegroundColor Gray
try {
    $null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
} catch {
    Start-Sleep -Seconds 5
}

exit $exitCode
