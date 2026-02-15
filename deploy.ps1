# Script de Deploiement COMPLET
# Deploie sur : GitHub (Vercel auto), APK (Android), .exe (Windows)

param(
    [switch]$SkipBuild,
    [switch]$SkipSQL,
    [switch]$SkipGitHub,
    [switch]$SkipAPK,
    [switch]$SkipEXE,
    [switch]$SkipTests,
    [string]$GitCommitMessage = ""
)

$ErrorActionPreference = "Stop"
$script:AppDir = "Gestion MCO\gestion-mco"
$script:NewVersion = $null

Write-Host "DEPLOIEMENT COMPLET - TOUTES PLATEFORMES" -ForegroundColor Cyan
Write-Host "===========================================" -ForegroundColor Cyan
Write-Host ""

# Fonction helper pour executer des commandes
function Invoke-Step {
    param(
        [string]$Name,
        [scriptblock]$Action,
        [switch]$Required = $true
    )
    
    Write-Host "$Name..." -ForegroundColor Yellow
    try {
        & $Action
        if ($LASTEXITCODE -ne 0 -and $LASTEXITCODE -ne $null) {
            if ($Required) {
                throw "Etape echouee avec code $LASTEXITCODE"
            } else {
                Write-Host "$Name echoue (continuons)..." -ForegroundColor Yellow
            }
        } else {
            Write-Host "$Name reussi !" -ForegroundColor Green
        }
    } catch {
        if ($Required) {
            Write-Host "Erreur lors de $Name : $_" -ForegroundColor Red
            exit 1
        } else {
            Write-Host "Erreur lors de $Name : $_ (continuons)..." -ForegroundColor Yellow
        }
    }
    Write-Host ""
}

# 0. Incrementer la version automatiquement
if (-not $SkipBuild) {
    Invoke-Step "Increment de version" {
        Set-Location $script:AppDir
        
        # Lire le package.json
        $packageJsonPath = "package.json"
        $packageJsonContent = Get-Content $packageJsonPath -Raw
        $packageJson = $packageJsonContent | ConvertFrom-Json
        
        # Extraire la version actuelle (ex: "0.1.49")
        $currentVersion = $packageJson.version
        Write-Host "Version actuelle : $currentVersion" -ForegroundColor Cyan
        
        # Incrementer le dernier chiffre (patch version)
        $versionParts = $currentVersion.Split('.')
        if ($versionParts.Length -ge 3) {
            $major = $versionParts[0]
            $minor = $versionParts[1]
            $patch = [int]$versionParts[2]
            $patch++
            $newVersion = "$major.$minor.$patch"
            
            # Mettre a jour le package.json (preserver le format exact avec regex)
            $packageJsonContent = $packageJsonContent -replace "(`"version`":\s*)`"$currentVersion`"", "`$1`"$newVersion`""
            $packageJsonContent | Set-Content $packageJsonPath -NoNewline
            
            Write-Host "Nouvelle version : $newVersion" -ForegroundColor Green
            $script:NewVersion = $newVersion
        } else {
            Write-Host "Format de version invalide, skip de l'increment" -ForegroundColor Yellow
            $script:NewVersion = $currentVersion
        }
        
        Set-Location ..\..
    }
}

# 1. Build de l'application
if (-not $SkipBuild) {
    Invoke-Step "Build de l'application" {
        Set-Location $script:AppDir
        npm run build
        Set-Location ..\..
    }
}

# 2. Tests (optionnel)
if (-not $SkipTests) {
    Invoke-Step "Tests Playwright" -Required:$false {
        npm run test:audit 2>&1 | Out-Null
    }
}

# 3. Scripts SQL (rappel)
if (-not $SkipSQL) {
    Write-Host "Scripts SQL a executer dans Supabase" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "IMPORTANT : Executez ces scripts dans Supabase SQL Editor :" -ForegroundColor Yellow
    Write-Host "   1. supabase-scripts/FIX-RLS-VEHICLES-UPDATE.sql" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "Appuyez sur Entree une fois les scripts executes..." -ForegroundColor Yellow
    Read-Host
    Write-Host ""
}

# 4. Deploiement GitHub
if (-not $SkipGitHub) {
    Invoke-Step "Deploiement GitHub (Commit + Push)" -Required:$false {
        # Verifier si Git est installe
        $gitInstalled = Get-Command git -ErrorAction SilentlyContinue
        if (-not $gitInstalled) {
            Write-Host "Git non installe. Installez Git depuis https://git-scm.com/" -ForegroundColor Yellow
            return
        }
        
        # Verifier/configurer l'identite Git
        $gitEmail = git config user.email -ErrorAction SilentlyContinue
        $gitName = git config user.name -ErrorAction SilentlyContinue
        
        if (-not $gitEmail -or -not $gitName) {
            Write-Host "Configuration Git manquante..." -ForegroundColor Yellow
            Write-Host "Configuration locale pour ce repo uniquement..." -ForegroundColor Cyan
            
            if (-not $gitEmail) {
                $email = Read-Host "Entrez votre email Git"
                if ($email) {
                    git config user.email $email
                } else {
                    Write-Host "Email non fourni, skip du commit" -ForegroundColor Yellow
                    return
                }
            }
            
            if (-not $gitName) {
                $name = Read-Host "Entrez votre nom Git"
                if ($name) {
                    git config user.name $name
                } else {
                    Write-Host "Nom non fourni, skip du commit" -ForegroundColor Yellow
                    return
                }
            }
        }
        
        # Verifier si Git est initialise
        if (-not (Test-Path ".git")) {
            Write-Host "Git non initialise, creation du repo..." -ForegroundColor Yellow
            git init
            git branch -M main
        }
        
        # Gérer le repo Git imbriqué dans gestion-mco
        $nestedGit = Test-Path "Gestion MCO\gestion-mco\.git"
        if ($nestedGit) {
            Write-Host "Repo Git imbriqué detecte dans gestion-mco. Ajout comme submodule ou exclusion..." -ForegroundColor Yellow
            # Exclure le repo imbriqué du commit principal
            if (-not (Test-Path ".gitignore")) {
                New-Item -ItemType File -Path ".gitignore" -Force | Out-Null
            }
            $gitignoreContent = Get-Content ".gitignore" -ErrorAction SilentlyContinue
            if ($gitignoreContent -notcontains "Gestion MCO/gestion-mco/.git") {
                Add-Content ".gitignore" "`n# Exclure le repo Git imbriqué`nGestion MCO/gestion-mco/.git"
            }
        }
        
        # Message de commit avec version
        if ([string]::IsNullOrEmpty($GitCommitMessage)) {
            $version = $script:NewVersion
            if (-not $version) {
                # Si pas de nouvelle version, lire depuis package.json
                Set-Location $script:AppDir
                $packageJson = Get-Content "package.json" | ConvertFrom-Json
                $version = $packageJson.version
                Set-Location ..\..
            }
            $GitCommitMessage = "Deploiement v$version - $(Get-Date -Format 'yyyy-MM-dd HH:mm')"
        }
        
        # Verifier les changements
        $changes = git status --porcelain 2>&1
        if ($LASTEXITCODE -eq 0 -and $changes) {
            Write-Host "Changements detectes, commit en cours..." -ForegroundColor Cyan
            Write-Host "Message : $GitCommitMessage" -ForegroundColor Gray
            git add .
            git commit -m $GitCommitMessage
            
            if ($LASTEXITCODE -eq 0) {
                # Push (si remote configure)
                $remote = git remote get-url origin 2>&1
                if ($LASTEXITCODE -eq 0 -and $remote) {
                    Write-Host "Push vers GitHub..." -ForegroundColor Cyan
                    git push origin main
                    
                    if ($LASTEXITCODE -eq 0) {
                        Write-Host "Vercel deployera automatiquement via GitHub..." -ForegroundColor Green
                    }
                } else {
                    Write-Host "Remote GitHub non configure. Configurez avec :" -ForegroundColor Yellow
                    Write-Host "   git remote add origin https://github.com/VOTRE_USER/VOTRE_REPO.git" -ForegroundColor Cyan
                    Write-Host "   Puis : git push -u origin main" -ForegroundColor Cyan
                }
            }
        } else {
            Write-Host "Aucun changement a commiter" -ForegroundColor Gray
        }
    }
}

# 5. Build .exe (Windows)
if (-not $SkipEXE) {
    Invoke-Step "Build .exe Windows" -Required:$false {
        Set-Location $script:AppDir
        
        # Verifier si Electron Builder est installe
        $electronBuilderInstalled = Test-Path "node_modules\electron-builder"
        if (-not $electronBuilderInstalled) {
            Write-Host "Electron Builder non installe. Installation..." -ForegroundColor Yellow
            npm install --save-dev electron electron-builder
        }
        
        Write-Host "Compilation .exe en cours (cela peut prendre plusieurs minutes)..." -ForegroundColor Cyan
        npm run dist:win
        
        Write-Host ".exe cree dans : $script:AppDir\release\" -ForegroundColor Green
        
        Set-Location ..\..
    }
}

# 6. Build APK (Android)
if (-not $SkipAPK) {
    Invoke-Step "Build APK Android" -Required:$false {
        Set-Location $script:AppDir
        
        # Verifier si Capacitor est configure
        $capacitorConfig = Test-Path "capacitor.config.ts"
        if (-not $capacitorConfig) {
            Write-Host "Capacitor non configure. Initialisation..." -ForegroundColor Yellow
            npx cap init
        }
        
        # Verifier si Android est ajoute
        $androidDir = Test-Path "android"
        if (-not $androidDir) {
            Write-Host "Android non ajoute. Ajout en cours..." -ForegroundColor Yellow
            npx cap add android
        }
        
        # Build et sync
        Write-Host "Build et sync Capacitor..." -ForegroundColor Cyan
        npm run build
        npx cap sync
        
        Write-Host "Ouverture d'Android Studio pour compiler l'APK..." -ForegroundColor Cyan
        Write-Host "   Dans Android Studio : Build > Build Bundle(s) / APK(s) > Build APK(s)" -ForegroundColor Yellow
        npx cap open android
        
        Set-Location ..\..
    }
}

Write-Host "DEPLOIEMENT TERMINE !" -ForegroundColor Green
Write-Host ""
Write-Host "Resume des deploiements :" -ForegroundColor Cyan
if (-not $SkipGitHub) {
    Write-Host "   GitHub : Code pousse (Vercel deploye automatiquement)" -ForegroundColor Green
}
if (-not $SkipEXE) {
    Write-Host "   .exe : Fichier dans release/" -ForegroundColor Green
}
if (-not $SkipAPK) {
    Write-Host "   APK : Android Studio ouvert (compiler manuellement)" -ForegroundColor Green
}
Write-Host ""
Write-Host "Checklist finale :" -ForegroundColor Cyan
Write-Host "   [ ] Scripts SQL executes dans Supabase" -ForegroundColor White
Write-Host "   [ ] Variables d'environnement configurees sur Vercel (via GitHub)" -ForegroundColor White
Write-Host "   [ ] Application web accessible sur Vercel (deploye automatiquement)" -ForegroundColor White
Write-Host "   [ ] .exe teste et fonctionnel" -ForegroundColor White
Write-Host "   [ ] APK compile et teste sur Android" -ForegroundColor White
Write-Host "   [ ] Diagnostic Center fonctionne partout" -ForegroundColor White
Write-Host ""
