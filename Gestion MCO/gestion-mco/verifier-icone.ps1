# Script de vérification de l'icône .ico

Write-Host "`n🔍 DIAGNOSTIC DE L'ICÔNE" -ForegroundColor Cyan
Write-Host "=" * 50 -ForegroundColor Cyan

# Vérifier si le fichier existe
$iconPath = "$PSScriptRoot\build\icon.ico"

if (Test-Path $iconPath) {
    Write-Host "✅ Fichier icon.ico trouvé" -ForegroundColor Green
    
    # Taille du fichier
    $size = (Get-Item $iconPath).Length
    Write-Host "📦 Taille: $size octets ($([math]::Round($size/1KB, 2)) KB)" -ForegroundColor White
    
    # Lire les premiers octets (signature ICO)
    $bytes = [System.IO.File]::ReadAllBytes($iconPath)[0..5]
    $signature = $bytes -join ','
    
    Write-Host "🔢 Signature: $signature" -ForegroundColor White
    
    # Vérifier la signature ICO (doit commencer par 00 00 01 00)
    if ($bytes[0] -eq 0 -and $bytes[1] -eq 0 -and $bytes[2] -eq 1 -and $bytes[3] -eq 0) {
        Write-Host "✅ Format ICO valide détecté" -ForegroundColor Green
        
        # Nombre d'images dans l'icône
        $nbImages = $bytes[4]
        Write-Host "🖼️  Nombre d'images incluses: $nbImages" -ForegroundColor White
        
        if ($nbImages -ge 4) {
            Write-Host "✅ Fichier multi-tailles (recommandé)" -ForegroundColor Green
        } elseif ($nbImages -ge 1) {
            Write-Host "⚠️  Fichier mono-taille (pas idéal)" -ForegroundColor Yellow
        } else {
            Write-Host "❌ Fichier ICO invalide (0 images)" -ForegroundColor Red
        }
    } else {
        Write-Host "❌ ERREUR: Ce n'est PAS un fichier ICO valide !" -ForegroundColor Red
        Write-Host "   La signature devrait être '0,0,1,0,...' mais est '$signature'" -ForegroundColor Red
        Write-Host "`n💡 SOLUTION:" -ForegroundColor Yellow
        Write-Host "   1. Allez sur https://convertio.co/fr/png-ico/" -ForegroundColor Cyan
        Write-Host "   2. Uploadez votre image" -ForegroundColor Cyan
        Write-Host "   3. Sélectionnez 'Multiple sizes'" -ForegroundColor Cyan
        Write-Host "   4. Téléchargez et remplacez build\icon.ico" -ForegroundColor Cyan
    }
} else {
    Write-Host "❌ Fichier icon.ico introuvable !" -ForegroundColor Red
    Write-Host "   Chemin recherché: $iconPath" -ForegroundColor Yellow
}

Write-Host "`n" -NoNewline
Write-Host "=" * 50 -ForegroundColor Cyan

# Vérifier si le .exe a été compilé
$exePath = "$PSScriptRoot\release\win-unpacked\Gestion D'entreprises.exe"

if (Test-Path $exePath) {
    Write-Host "✅ Application compilée trouvée" -ForegroundColor Green
    $exeSize = (Get-Item $exePath).Length
    Write-Host "📦 Taille EXE: $([math]::Round($exeSize/1MB, 2)) MB" -ForegroundColor White
} else {
    Write-Host "❌ Application non compilée" -ForegroundColor Red
    Write-Host "   Exécutez: npm run dist:win" -ForegroundColor Yellow
}

Write-Host "`n"
