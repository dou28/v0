# 🔄 Désactivation Automatique de JWT Verification

## 🎯 Problème

L'option **"Verify JWT with legacy secret"** dans Supabase se réactive automatiquement après chaque déploiement de l'Edge Function `google-sheets`, causant des erreurs `401 Invalid JWT`.

## ✅ Solutions

### Solution 1 : Script Manuel (Rapide)

Exécutez simplement :

```powershell
npm run disable-jwt
```

Ou directement :

```powershell
.\scripts\auto-disable-jwt.ps1
```

### Solution 2 : Déploiement Automatique

Le script `deploy-google-sheets.ps1` désactive automatiquement JWT verification après chaque déploiement :

```powershell
npm run deploy:google-sheets
```

### Solution 3 : Tâche Planifiée Windows (Recommandé)

Pour désactiver automatiquement JWT verification **toutes les heures** (au cas où elle se réactiverait) :

#### Étape 1 : Configurer le Token Supabase

```powershell
# Dans PowerShell (en tant qu'administrateur)
[System.Environment]::SetEnvironmentVariable('SUPABASE_ACCESS_TOKEN', 'votre-token-ici', 'User')
```

**Pour obtenir un token :**
1. Allez sur https://supabase.com/dashboard/account/tokens
2. Créez un nouveau token (Personal Access Token)
3. Copiez-le et utilisez-le dans la commande ci-dessus

#### Étape 2 : Créer la Tâche Planifiée

```powershell
# Ouvrir PowerShell en tant qu'administrateur
$action = New-ScheduledTaskAction -Execute "powershell.exe" -Argument "-ExecutionPolicy Bypass -File `"$PWD\scripts\auto-disable-jwt.ps1`""
$trigger = New-ScheduledTaskTrigger -Once -At (Get-Date) -RepetitionInterval (New-TimeSpan -Hours 1) -RepetitionDuration (New-TimeSpan -Days 365)
$principal = New-ScheduledTaskPrincipal -UserId $env:USERNAME -LogonType Interactive
$settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable

Register-ScheduledTask -TaskName "Disable-JWT-Verification" -Action $action -Trigger $trigger -Principal $principal -Settings $settings -Description "Désactive automatiquement JWT verification pour google-sheets toutes les heures"
```

#### Étape 3 : Vérifier la Tâche

```powershell
Get-ScheduledTask -TaskName "Disable-JWT-Verification"
```

#### Étape 4 : Supprimer la Tâche (si nécessaire)

```powershell
Unregister-ScheduledTask -TaskName "Disable-JWT-Verification" -Confirm:$false
```

## 📋 Scripts Disponibles

| Script | Commande | Description |
|--------|----------|-------------|
| `auto-disable-jwt.ps1` | `npm run disable-jwt` | Désactive JWT verification (vérifie d'abord l'état) |
| `deploy-google-sheets.ps1` | `npm run deploy:google-sheets` | Déploie l'Edge Function + désactive JWT |
| `disable-jwt-verification.ps1` | `.\scripts\disable-jwt-verification.ps1` | Version simple (sans vérification) |

## 🔍 Vérification

Pour vérifier manuellement si JWT verification est activée :

1. Allez sur : https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/functions/google-sheets
2. Section "Settings" → "Function configuration"
3. Vérifiez l'état de "Verify JWT with legacy secret"

## 💡 Notes

- Le script `auto-disable-jwt.ps1` vérifie d'abord l'état actuel avant de désactiver (évite les appels API inutiles)
- Si JWT verification est déjà désactivée, le script s'arrête immédiatement
- Le script affiche des messages clairs pour chaque étape

## 🚨 Dépannage

### Erreur : "SUPABASE_ACCESS_TOKEN non défini"

**Solution :** Configurez la variable d'environnement (voir Solution 3, Étape 1)

### Erreur : "401 Unauthorized" lors de l'appel API

**Solution :** Vérifiez que votre token Supabase est valide et n'a pas expiré

### La tâche planifiée ne s'exécute pas

**Solution :** 
1. Vérifiez que PowerShell peut exécuter des scripts : `Get-ExecutionPolicy`
2. Si nécessaire : `Set-ExecutionPolicy RemoteSigned -Scope CurrentUser`
3. Vérifiez les logs de la tâche : `Get-ScheduledTask -TaskName "Disable-JWT-Verification" | Get-ScheduledTaskInfo`
