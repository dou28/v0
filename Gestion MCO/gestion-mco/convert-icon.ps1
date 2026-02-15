# Script de conversion d'image en icône Windows (.ico)

Write-Host "🔄 Conversion de l'image en icône .ico..." -ForegroundColor Cyan

# Charger l'image
Add-Type -AssemblyName System.Drawing

try {
    # Charger l'image source
    $sourceImage = [System.Drawing.Image]::FromFile("$PSScriptRoot\build\icon.png")
    
    # Créer une icône 256x256
    $size = New-Object System.Drawing.Size(256, 256)
    $bitmap = New-Object System.Drawing.Bitmap($size.Width, $size.Height)
    $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
    $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $graphics.DrawImage($sourceImage, 0, 0, $size.Width, $size.Height)
    
    # Sauvegarder en ICO
    $iconPath = "$PSScriptRoot\build\icon.ico"
    $bitmap.Save($iconPath, [System.Drawing.Imaging.ImageFormat]::Icon)
    
    Write-Host "✅ Icône créée : build\icon.ico" -ForegroundColor Green
    
    # Cleanup
    $graphics.Dispose()
    $bitmap.Dispose()
    $sourceImage.Dispose()
    
} catch {
    Write-Host "❌ Erreur : $_" -ForegroundColor Red
    Write-Host ""
    Write-Host "⚠️ SOLUTION ALTERNATIVE :" -ForegroundColor Yellow
    Write-Host "1. Allez sur https://convertio.co/fr/png-ico/" -ForegroundColor Cyan
    Write-Host "2. Uploadez votre image 'build\icon.png'" -ForegroundColor Cyan
    Write-Host "3. Convertissez en .ico (256x256)" -ForegroundColor Cyan
    Write-Host "4. Téléchargez et renommez en 'icon.ico'" -ForegroundColor Cyan
    Write-Host "5. Placez le fichier dans 'build\'" -ForegroundColor Cyan
}
