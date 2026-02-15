# 🔑 Configuration du Token Supabase pour Automatisation

## Pourquoi ce token ?

Le script `deploy-google-sheets.ps1` peut automatiquement désactiver "Verify JWT with legacy secret" après chaque déploiement, mais il nécessite un **Personal Access Token** de Supabase.

## ⚠️ IMPORTANT : Ne pas utiliser le Legacy JWT Secret

Le **Legacy JWT Secret** (`xb5UosqOcVIiyNrYqEik6qrgRoPQe3QfXxuY7jABPEAXlcgxBdWVSCY6zjFrnZtzOLgfq04n+a2x4Idfjmcu6w==`) est une information **très sensible** qui ne doit **JAMAIS** être :
- Stockée dans des fichiers de code
- Commitée dans Git
- Utilisée dans des scripts
- Partagée publiquement

## ✅ Solution : Personal Access Token

### Étape 1 : Créer un Personal Access Token

1. Allez sur : https://supabase.com/dashboard/account/tokens
2. Cliquez sur **"Generate new token"**
3. Donnez-lui un nom (ex: "Auto-disable JWT verification")
4. Sélectionnez les permissions nécessaires :
   - `functions:write` (pour modifier les fonctions Edge)
5. Cliquez sur **"Generate token"**
6. **Copiez le token immédiatement** (il ne sera affiché qu'une seule fois)

### Étape 2 : Configurer le token dans PowerShell

**Option A : Pour la session actuelle uniquement**
```powershell
$env:SUPABASE_ACCESS_TOKEN = 'votre-personal-access-token-ici'
```

**Option B : Permanent (recommandé pour le développement)**

1. Ouvrez PowerShell en tant qu'administrateur
2. Exécutez :
```powershell
[System.Environment]::SetEnvironmentVariable('SUPABASE_ACCESS_TOKEN', 'votre-personal-access-token-ici', 'User')
```

3. Redémarrez PowerShell pour que la variable soit disponible

**Option C : Via un fichier `.env.local` (à ne PAS commiter)**

Créez un fichier `.env.local` à la racine du projet :
```
SUPABASE_ACCESS_TOKEN=votre-personal-access-token-ici
```

Puis modifiez le script pour charger ce fichier :
```powershell
# Au début de deploy-google-sheets.ps1
if (Test-Path ".env.local") {
    Get-Content ".env.local" | ForEach-Object {
        if ($_ -match "^([^=]+)=(.*)$") {
            [System.Environment]::SetEnvironmentVariable($matches[1], $matches[2], "Process")
        }
    }
}
```

### Étape 3 : Vérifier que le token fonctionne

```powershell
# Vérifier que la variable est définie
echo $env:SUPABASE_ACCESS_TOKEN

# Tester le script
cd "Gestion MCO/gestion-mco"
.\scripts\deploy-google-sheets.ps1
```

## 🔒 Sécurité

- ✅ Le Personal Access Token peut être révoqué à tout moment
- ✅ Il a des permissions limitées (uniquement ce que vous autorisez)
- ✅ Il est différent du Legacy JWT Secret (plus sûr)
- ❌ Ne commitez JAMAIS le token dans Git
- ❌ Ne partagez JAMAIS le token publiquement

## 📝 Alternative : Désactivation manuelle

Si vous préférez ne pas utiliser de token, vous pouvez toujours désactiver manuellement "Verify JWT with legacy secret" après chaque déploiement :

1. https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/functions/google-sheets
2. Onglet "Details" → Section "Function configuration"
3. Désactivez "Verify JWT with legacy secret" (OFF)
4. Cliquez sur "Save changes"

## 🔄 Workflow recommandé

Une fois le token configuré :

```powershell
# 1. Déployer la fonction (désactive automatiquement JWT verification)
.\scripts\deploy-google-sheets.ps1

# C'est tout ! Plus besoin de désactiver manuellement.
```
