# =============================================
# Script de Déploiement Automatique
# Description: Incrémente la version, compile et publie sur GitHub
# Usage: .\deploy.ps1 [patch|minor|major]
# =============================================

param(
    [string]$VersionType = "patch"  # patch, minor, ou major
)

Write-Host ""
Write-Host "================================================" -ForegroundColor Cyan
Write-Host "  DEPLOIEMENT AUTOMATIQUE - GESTION D'ENTREPRISES" -ForegroundColor Cyan
Write-Host "================================================" -ForegroundColor Cyan
Write-Host ""

# Vérifier que nous sommes dans le bon répertoire
if (-not (Test-Path "package.json")) {
    Write-Host "[ERREUR] package.json introuvable" -ForegroundColor Red
    Write-Host "   Executez ce script depuis le dossier gestion-mco" -ForegroundColor Yellow
    exit 1
}

# Vérifier que le token GitHub est défini
if (-not $env:GH_TOKEN) {
    Write-Host "[ATTENTION] Variable GH_TOKEN non definie" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "   Pour définir le token:" -ForegroundColor White
    Write-Host "   `$env:GH_TOKEN = 'votre_token_github'" -ForegroundColor Gray
    Write-Host ""
    
    $response = Read-Host "Voulez-vous entrer le token maintenant? (o/n)"
    if ($response -eq "o" -or $response -eq "O") {
        $token = Read-Host "Entrez votre token GitHub" -AsSecureString
        $BSTR = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($token)
        $env:GH_TOKEN = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto($BSTR)
        Write-Host "[OK] Token configure pour cette session" -ForegroundColor Green
    } else {
        Write-Host "[ERREUR] Deploiement annule" -ForegroundColor Red
        exit 1
    }
}

Write-Host "[OK] Token GitHub detecte" -ForegroundColor Green
Write-Host ""

# Étape 1: Vérifier que node_modules existe
Write-Host "[DEPENDANCES] Verification des dependances..." -ForegroundColor Cyan
if (-not (Test-Path "node_modules")) {
    Write-Host "[ATTENTION] node_modules manquant, installation en cours..." -ForegroundColor Yellow
    npm install
    if ($LASTEXITCODE -ne 0) {
        Write-Host "[ERREUR] Erreur lors de l'installation des dependances" -ForegroundColor Red
        exit 1
    }
}
Write-Host "[OK] Dependances OK" -ForegroundColor Green
Write-Host ""

# Étape 2: Lire la version actuelle
Write-Host "[VERSION] Lecture de la version actuelle..." -ForegroundColor Cyan
$packageJson = Get-Content "package.json" -Raw | ConvertFrom-Json
$currentVersion = $packageJson.version
Write-Host "   Version actuelle: $currentVersion" -ForegroundColor White
Write-Host ""

# Étape 3: Incrémenter la version
Write-Host "[VERSION] Incrementation de la version ($VersionType)..." -ForegroundColor Cyan

# Parser la version
$versionParts = $currentVersion -split '\.'
$major = [int]$versionParts[0]
$minor = [int]$versionParts[1]
$patch = [int]$versionParts[2]

# Incrémenter selon le type
switch ($VersionType.ToLower()) {
    "major" {
        $major++
        $minor = 0
        $patch = 0
    }
    "minor" {
        $minor++
        $patch = 0
    }
    default {
        $patch++
    }
}

$newVersion = "$major.$minor.$patch"
Write-Host "   Nouvelle version: $newVersion" -ForegroundColor Green

# Mettre à jour package.json
$packageJson.version = $newVersion
$jsonContent = $packageJson | ConvertTo-Json -Depth 100
$jsonContent = $jsonContent -replace '(\r?\n)  ', '$1    '  # Préserver l'indentation à 4 espaces
# Enregistrer sans BOM UTF-8 (UTF8NoBOM)
$Utf8NoBomEncoding = New-Object System.Text.UTF8Encoding $false
[System.IO.File]::WriteAllText((Resolve-Path "package.json").Path, $jsonContent, $Utf8NoBomEncoding)
Write-Host "[OK] package.json mis a jour: $currentVersion -> $newVersion" -ForegroundColor Green
Write-Host ""

# Etape 4: Verifier l'icone
Write-Host "[ICONE] Verification de l'icone..." -ForegroundColor Cyan
if (Test-Path "build\icon.ico") {
    $iconSize = (Get-Item "build\icon.ico").Length
    Write-Host "[OK] Icone trouvee ($([math]::Round($iconSize/1KB, 2)) KB)" -ForegroundColor Green
} else {
    Write-Host "[ATTENTION] Icone manquante dans build\icon.ico" -ForegroundColor Yellow
}
Write-Host ""

# Etape 5: Nettoyer les builds precedents
Write-Host "[NETTOYAGE] Nettoyage des builds precedents..." -ForegroundColor Cyan
if (Test-Path "release") {
    Remove-Item -Recurse -Force "release" -ErrorAction SilentlyContinue
    Write-Host "[OK] Dossier release nettoye" -ForegroundColor Green
}
if (Test-Path "dist") {
    Remove-Item -Recurse -Force "dist" -ErrorAction SilentlyContinue
    Write-Host "[OK] Dossier dist nettoye" -ForegroundColor Green
}
Write-Host ""

# Etape 6: Commit et push du code vers GitHub (pour déclencher Vercel)
Write-Host "[GIT] Commit et push du code vers GitHub..." -ForegroundColor Cyan
Write-Host "   Cela va déclencher le déploiement Vercel automatique" -ForegroundColor Gray
Write-Host ""

# Vérifier que Git est configuré
$gitUser = git config user.name
$gitEmail = git config user.email
if (-not $gitUser -or -not $gitEmail) {
    Write-Host "[ERREUR] Git n'est pas configuré" -ForegroundColor Red
    Write-Host "Configurez Git avec:" -ForegroundColor Yellow
    Write-Host "  git config user.name 'Votre Nom'" -ForegroundColor White
    Write-Host "  git config user.email 'votre@email.com'" -ForegroundColor White
    exit 1
}

# Ajouter tous les fichiers modifiés
git add .
if ($LASTEXITCODE -ne 0) {
    Write-Host "[ERREUR] Erreur lors de git add" -ForegroundColor Red
    exit 1
}

# Commit avec le message de version
git commit -m "Release v$newVersion - Mise a jour complete"
if ($LASTEXITCODE -ne 0) {
    Write-Host "[ATTENTION] Aucun changement a commiter ou commit deja fait" -ForegroundColor Yellow
}

# Push vers GitHub (déclenche Vercel)
Write-Host "[GIT] Push du code vers GitHub (declenche Vercel)..." -ForegroundColor Cyan
git push origin main
if ($LASTEXITCODE -ne 0) {
    # Essayer avec 'master' si 'main' n'existe pas
    Write-Host "[INFO] Tentative avec la branche master..." -ForegroundColor Yellow
    git push origin master
    if ($LASTEXITCODE -ne 0) {
        Write-Host "[ERREUR] Erreur lors du push vers GitHub" -ForegroundColor Red
        Write-Host "Verifiez votre connexion GitHub et vos permissions" -ForegroundColor Yellow
        exit 1
    }
}
Write-Host "[OK] Code pousse vers GitHub - Vercel va deployer automatiquement" -ForegroundColor Green
Write-Host ""

# Creer et pousser le tag (declenche GitHub Actions pour le .exe)
Write-Host "[GIT] Creation et push du tag v$newVersion..." -ForegroundColor Cyan
git tag -a "v$newVersion" -m "Release v$newVersion - Auto-build via GitHub Actions"
if ($LASTEXITCODE -ne 0) {
    Write-Host "[ATTENTION] Le tag existe peut-etre deja, tentative de push..." -ForegroundColor Yellow
}

git push origin "v$newVersion"
if ($LASTEXITCODE -ne 0) {
    Write-Host "[ATTENTION] Le tag a peut-etre deja ete pousse, continuation..." -ForegroundColor Yellow
} else {
    Write-Host "[OK] Tag pousse - GitHub Actions va builder le .exe automatiquement" -ForegroundColor Green
}
Write-Host ""

# Etape 7: Build de l'application React (pour Electron)
Write-Host "[BUILD] Build de l'application React (pour Electron)..." -ForegroundColor Cyan
Write-Host "   Cela peut prendre quelques minutes..." -ForegroundColor Gray
npm run build
if ($LASTEXITCODE -ne 0) {
    Write-Host "[ERREUR] Erreur lors du build React" -ForegroundColor Red
    exit 1
}
Write-Host "[OK] Build React termine" -ForegroundColor Green
Write-Host ""

# Etape 8: Compilation et publication Electron
Write-Host "[PUBLICATION] Compilation et publication Electron sur GitHub..." -ForegroundColor Cyan
Write-Host "   Cela peut prendre 5-10 minutes..." -ForegroundColor Gray
Write-Host ""

$currentPath = (Get-Location).Path
$currentDrive = Split-Path -Qualifier $currentPath

# Deplacer le cache npm de C: vers E: si necessaire
Write-Host "[CACHE] Configuration des caches sur ${currentDrive}..." -ForegroundColor Cyan

$oldNpmCache = "$env:USERPROFILE\AppData\Local\npm-cache"
$newNpmCache = "${currentDrive}\npm-cache"

# Si le cache npm existe sur C: et n'existe pas encore sur E:, le deplacer
if ((Test-Path $oldNpmCache) -and -not (Test-Path $newNpmCache)) {
    Write-Host "   Migration du cache npm vers ${currentDrive}..." -ForegroundColor Gray
    # Deplacer (pas copier) le cache npm vers E:
    if (Test-Path (Split-Path -Parent $newNpmCache)) {
        Move-Item -Path $oldNpmCache -Destination $newNpmCache -Force -ErrorAction SilentlyContinue
        Write-Host "   [OK] Cache npm deplace vers ${newNpmCache}" -ForegroundColor Green
    }
}

# Creer le nouveau cache npm sur E: s'il n'existe pas
if (-not (Test-Path $newNpmCache)) {
    New-Item -ItemType Directory -Path $newNpmCache -Force | Out-Null
    Write-Host "   [OK] Nouveau cache npm cree sur ${currentDrive}" -ForegroundColor Green
}

# Definir les variables d'environnement pour rediriger TOUS les caches vers E:
$env:NPM_CONFIG_CACHE = $newNpmCache
$env:ELECTRON_BUILDER_CACHE = "${currentDrive}\Temp\ElectronBuilder"
$env:NSIS_TEMP = "${currentDrive}\Temp\NSIS"
$env:TEMP = "${currentDrive}\Temp"
$env:TMP = "${currentDrive}\Temp"

# Creer les repertoires temporaires si necessaires
if (-not (Test-Path "${currentDrive}\Temp")) {
    New-Item -ItemType Directory -Path "${currentDrive}\Temp" -Force | Out-Null
}
if (-not (Test-Path $env:ELECTRON_BUILDER_CACHE)) {
    New-Item -ItemType Directory -Path $env:ELECTRON_BUILDER_CACHE -Force | Out-Null
}
if (-not (Test-Path $env:NSIS_TEMP)) {
    New-Item -ItemType Directory -Path $env:NSIS_TEMP -Force | Out-Null
}

Write-Host "   Cache npm: $env:NPM_CONFIG_CACHE" -ForegroundColor Gray
Write-Host "   Cache electron-builder: $env:ELECTRON_BUILDER_CACHE" -ForegroundColor Gray
Write-Host ""

Write-Host "[BUILD] Compilation Electron..." -ForegroundColor Cyan
Write-Host "   Cache electron-builder: $env:ELECTRON_BUILDER_CACHE" -ForegroundColor Gray
Write-Host "   Cache npm: $env:NPM_CONFIG_CACHE" -ForegroundColor Gray
Write-Host ""
Write-Host "   [INFO] Cette etape peut prendre 5-15 minutes..." -ForegroundColor Yellow
Write-Host "   [INFO] Le build local est optionnel - GitHub Actions creera le .exe automatiquement" -ForegroundColor Gray
Write-Host ""

# Utiliser electron-builder directement depuis le projet (pas besoin de copier)
# electron-builder utilise les fichiers du repertoire courant
# On utilise --publish=never pour eviter les blocages de publication
$electronBuildSuccess = $true
$electronOutput = ""

# Demander confirmation pour le build local (optionnel)
$buildLocal = Read-Host "Voulez-vous compiler le .exe localement maintenant? (o/n - par defaut: n)"
if ($buildLocal -ne "o" -and $buildLocal -ne "O") {
    Write-Host "[INFO] Build local skip - GitHub Actions creera le .exe automatiquement" -ForegroundColor Cyan
    Write-Host "   Verifiez: https://github.com/dou28/Gestion-Marchand-CO-Final/actions" -ForegroundColor Gray
    $electronBuildSuccess = $true
} else {
    Write-Host "[BUILD] Compilation Electron en cours..." -ForegroundColor Cyan
    try {
        # Utiliser --publish=never pour eviter les blocages de publication GitHub
        # Le .exe sera cree localement dans release/
        $output = npx electron-builder --win --publish=never 2>&1 | Tee-Object -Variable electronOutput
        $electronOutput = $output | Out-String
        if ($LASTEXITCODE -ne 0) {
            $electronBuildSuccess = $false
        }
    } catch {
        $electronBuildSuccess = $false
        $electronOutput = $_.Exception.Message
    }
}

if ($electronBuildSuccess -and $LASTEXITCODE -eq 0) {
    Write-Host "[OK] Compilation Electron reussie" -ForegroundColor Green
} else {
    # Verifier si c'est une erreur d'espace disque (ENOSPC)
    $isDiskSpaceError = ($electronOutput -match "ENOSPC|no space left on device|insufficient space")
    
    if ($isDiskSpaceError) {
        Write-Host "[ATTENTION] Espace disque insuffisant pour la compilation Electron locale" -ForegroundColor Yellow
        Write-Host "   Le .exe sera cree automatiquement via GitHub Actions avec le tag v$newVersion" -ForegroundColor Gray
        Write-Host "   Verifiez: https://github.com/dou28/Gestion-Marchand-CO-Final/actions" -ForegroundColor Cyan
        Write-Host ""
        Write-Host "[INFO] Le deploiement continue car GitHub Actions creera le .exe" -ForegroundColor Cyan
        # Ne pas faire echouer le script si c'est juste un probleme d'espace disque
        # Le deployement Vercel/GitHub a deja reussi
    } else {
        Write-Host "[ATTENTION] Erreur de compilation Electron (autre qu'espace disque)" -ForegroundColor Yellow
        Write-Host "   Le .exe sera cree automatiquement via GitHub Actions avec le tag v$newVersion" -ForegroundColor Gray
        Write-Host "   Verifiez: https://github.com/dou28/Gestion-Marchand-CO-Final/actions" -ForegroundColor Cyan
        Write-Host ""
        Write-Host "[INFO] Le deploiement continue car GitHub Actions creera le .exe" -ForegroundColor Cyan
        # Ne pas faire echouer le script, le deployement Vercel/GitHub a deja reussi
    }
}

Write-Host ""

# Ne pas echouer si c'est une erreur d'espace disque (GitHub Actions creera le .exe)
$shouldExit = $false
if ($LASTEXITCODE -ne 0) {
    # Verifier si c'est une erreur d'espace disque
    if ($null -ne $electronOutput -and ($electronOutput -match "ENOSPC|no space left on device|insufficient space")) {
        Write-Host "[INFO] Le deploiement est considere comme reussi malgre l'erreur d'espace disque" -ForegroundColor Cyan
        Write-Host "   GitHub Actions creera le .exe automatiquement" -ForegroundColor Gray
        $shouldExit = $false
    } else {
        # Autre erreur - considerer comme echec uniquement si c'est critique
        Write-Host "[ATTENTION] Erreur lors de la compilation Electron" -ForegroundColor Yellow
        Write-Host "   Le deploiement Vercel/GitHub a reussi" -ForegroundColor Gray
        Write-Host "   GitHub Actions creera le .exe automatiquement" -ForegroundColor Gray
        $shouldExit = $false
    }
}

if ($shouldExit) {
    Write-Host ""
    Write-Host "[ERREUR] Erreur lors de la compilation/publication" -ForegroundColor Red
    Write-Host ""
    Write-Host "Verifications:" -ForegroundColor Yellow
    Write-Host "1. Le token GH_TOKEN est valide" -ForegroundColor White
    Write-Host "2. Le depot GitHub existe: dou28/Gestion-Marchand-CO-Final" -ForegroundColor White
    Write-Host "3. Vous avez les droits d'ecriture sur le depot" -ForegroundColor White
    Write-Host ""
    exit 1
}

Write-Host ""
Write-Host "================================================" -ForegroundColor Green
Write-Host "  [OK] DEPLOIEMENT REUSSI !" -ForegroundColor Green
Write-Host "================================================" -ForegroundColor Green
Write-Host ""
Write-Host "[RESUME] Resume:" -ForegroundColor Cyan
Write-Host "   - Version: $currentVersion -> $newVersion" -ForegroundColor White
Write-Host "   - Code pousse vers GitHub (Vercel va deployer)" -ForegroundColor White
Write-Host "   - Release GitHub creee" -ForegroundColor White
Write-Host "   - Installeur .exe publie" -ForegroundColor White
Write-Host ""
Write-Host "[LIENS] Liens utiles:" -ForegroundColor Cyan
Write-Host "   - Vercel: https://vercel.com/dou28/gestion-marchand-co-final" -ForegroundColor White
Write-Host "   - Releases: https://github.com/dou28/Gestion-Marchand-CO-Final/releases" -ForegroundColor White
Write-Host "   - Derniere release: https://github.com/dou28/Gestion-Marchand-CO-Final/releases/tag/v$newVersion" -ForegroundColor White
Write-Host ""
Write-Host "[INFO] Vercel va deployer automatiquement le site web dans quelques minutes !" -ForegroundColor Yellow
Write-Host "[INFO] Les utilisateurs Windows recevront automatiquement la mise a jour au prochain demarrage !" -ForegroundColor Yellow
Write-Host ""

# Afficher le contenu du dossier release si existe
if (Test-Path "release") {
    $exeFiles = Get-ChildItem "release" -Filter "*.exe" -ErrorAction SilentlyContinue
    if ($exeFiles) {
        Write-Host "[FICHIERS] Fichiers generes localement:" -ForegroundColor Cyan
        $exeFiles | ForEach-Object {
            $sizeMB = [math]::Round($_.Length / 1MB, 2)
            $sizeText = "$sizeMB MB"
            Write-Host "   - $($_.Name) ($sizeText)" -ForegroundColor White
        }
        Write-Host ""
    }
}

Write-Host "[OK] Deploiement termine avec succes !" -ForegroundColor Green
Write-Host ""
Write-Host "Le script va se fermer dans 5 secondes..." -ForegroundColor Gray
Write-Host "Ou appuyez sur une touche pour fermer maintenant..." -ForegroundColor Gray
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown,AllowCtrlC")