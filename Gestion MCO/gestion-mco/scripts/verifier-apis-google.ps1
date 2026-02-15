# Script PowerShell pour vérifier l'activation des APIs Google
# Ce script nécessite gcloud CLI installé

Write-Host "🔍 Vérification des APIs Google pour le projet marchand-gestions" -ForegroundColor Cyan
Write-Host ""

# Vérifier si gcloud est installé
try {
    $gcloudVersion = gcloud --version 2>&1 | Select-Object -First 1
    Write-Host "✅ gcloud CLI détecté: $gcloudVersion" -ForegroundColor Green
} catch {
    Write-Host "❌ gcloud CLI n'est pas installé" -ForegroundColor Red
    Write-Host "📥 Installez-le depuis: https://cloud.google.com/sdk/docs/install" -ForegroundColor Yellow
    exit 1
}

# Définir le projet
$PROJECT_ID = "marchand-gestions"
Write-Host "📋 Projet: $PROJECT_ID" -ForegroundColor Cyan
Write-Host ""

# Vérifier les APIs activées
Write-Host "🔍 Vérification des APIs activées..." -ForegroundColor Cyan
Write-Host ""

$APIS = @(
    "sheets.googleapis.com",
    "drive.googleapis.com"
)

$allActivated = $true

foreach ($api in $APIS) {
    Write-Host "Vérification de $api..." -NoNewline
    
    try {
        $result = gcloud services list --enabled --project=$PROJECT_ID --filter="name:$api" --format="value(name)" 2>&1
        
        if ($result -and $result.Contains($api)) {
            Write-Host " ✅ ACTIVÉE" -ForegroundColor Green
        } else {
            Write-Host " ❌ NON ACTIVÉE" -ForegroundColor Red
            Write-Host "   → Activez-la avec: gcloud services enable $api --project=$PROJECT_ID" -ForegroundColor Yellow
            $allActivated = $false
        }
    } catch {
        Write-Host " ❌ Erreur lors de la vérification" -ForegroundColor Red
        $allActivated = $false
    }
}

Write-Host ""

# Vérifier le Service Account
Write-Host "🔍 Vérification du Service Account..." -ForegroundColor Cyan
Write-Host ""

$SERVICE_ACCOUNT = "admin-949@marchand-gestions.iam.gserviceaccount.com"

try {
    $saInfo = gcloud iam service-accounts describe $SERVICE_ACCOUNT --project=$PROJECT_ID --format="json" 2>&1 | ConvertFrom-Json
    
    if ($saInfo) {
        Write-Host "✅ Service Account trouvé: $SERVICE_ACCOUNT" -ForegroundColor Green
        Write-Host "   Email: $($saInfo.email)" -ForegroundColor Gray
        Write-Host "   Display Name: $($saInfo.displayName)" -ForegroundColor Gray
    }
} catch {
    Write-Host "❌ Service Account non trouvé: $SERVICE_ACCOUNT" -ForegroundColor Red
    Write-Host "   → Vérifiez que le Service Account existe dans Google Cloud Console" -ForegroundColor Yellow
}

Write-Host ""

# Résumé
if ($allActivated) {
    Write-Host "✅ Toutes les APIs sont activées!" -ForegroundColor Green
    Write-Host ""
    Write-Host "📝 Prochaines étapes:" -ForegroundColor Cyan
    Write-Host "   1. Vérifiez que le Service Account a le rôle 'Editor' ou 'Owner'" -ForegroundColor Yellow
    Write-Host "   2. Testez la création du Google Sheet depuis l'application" -ForegroundColor Yellow
} else {
    Write-Host "❌ Certaines APIs ne sont pas activées" -ForegroundColor Red
    Write-Host ""
    Write-Host "📝 Actions requises:" -ForegroundColor Cyan
    Write-Host "   1. Activez les APIs manquantes (voir commandes ci-dessus)" -ForegroundColor Yellow
    Write-Host "   2. Attendez quelques secondes que l'activation soit terminée" -ForegroundColor Yellow
    Write-Host "   3. Redéployez l'Edge Function: supabase functions deploy google-sheets" -ForegroundColor Yellow
}

Write-Host ""
