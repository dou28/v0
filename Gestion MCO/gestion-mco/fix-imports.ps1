$srcPath = "E:\Users\dunca\Desktop\Plannings CLIC RDV\Marchand_CO\Appli\gestions flotte\Figma et TRAE\Gestion MCO\gestion-mco\src"

Get-ChildItem -Path $srcPath -Recurse -Filter *.tsx | ForEach-Object {
    $content = Get-Content $_.FullName -Raw
    if ($content -match 'from "sonner@2\.0\.3"') {
        $newContent = $content -replace 'from "sonner@2\.0\.3"', 'from "sonner"'
        Set-Content -Path $_.FullName -Value $newContent -NoNewline
        Write-Host "Fixed: $($_.FullName)"
    }
}

Write-Host "Done!"
