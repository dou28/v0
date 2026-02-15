# 🔧 Désactiver "Verify JWT with legacy secret" après déploiement

## Problème
Le paramètre "Verify JWT with legacy secret" se réactive automatiquement à chaque redéploiement de l'Edge Function `google-sheets`, causant des erreurs CORS.

## ✅ Solution Automatique (Recommandée)

Utilisez le script de déploiement qui désactive automatiquement cette option :

```powershell
.\scripts\deploy-google-sheets.ps1
```

Ce script :
1. Déploie l'Edge Function `google-sheets`
2. Désactive automatiquement "Verify JWT with legacy secret" via l'API Supabase

**Prérequis** : Définissez `SUPABASE_ACCESS_TOKEN` dans votre environnement :
```powershell
$env:SUPABASE_ACCESS_TOKEN = 'votre-token-ici'
# Obtenez-le sur: https://supabase.com/dashboard/account/tokens
```

## Solution Manuelle (Alternative)

Après **chaque** `supabase functions deploy google-sheets`, suivez ces étapes :

1. Allez sur https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/functions/google-sheets
2. Onglet **"Details"**
3. Section **"Function configuration"**
4. Désactivez **"Verify JWT with legacy secret"** (OFF)
5. Cliquez sur **"Save changes"**

## Solution Automatique (Via API Supabase Management)

### Prérequis
Installez l'extension Supabase CLI pour la gestion des fonctions :
```bash
supabase functions list
```

### Script PowerShell (Windows)
Créez `disable-jwt-verification.ps1` :

```powershell
# Nécessite SUPABASE_ACCESS_TOKEN dans les variables d'environnement
$PROJECT_REF = "pqfatdcrzmvqlolnmxkb"
$FUNCTION_NAME = "google-sheets"
$ACCESS_TOKEN = $env:SUPABASE_ACCESS_TOKEN

if (!$ACCESS_TOKEN) {
    Write-Host "❌ SUPABASE_ACCESS_TOKEN non défini"
    Write-Host "Récupérez-le depuis: https://supabase.com/dashboard/account/tokens"
    exit 1
}

$headers = @{
    "Authorization" = "Bearer $ACCESS_TOKEN"
    "Content-Type" = "application/json"
}

$body = @{
    verify_jwt = $false
} | ConvertTo-Json

$url = "https://api.supabase.com/v1/projects/$PROJECT_REF/functions/$FUNCTION_NAME"

try {
    $response = Invoke-RestMethod -Uri $url -Method PATCH -Headers $headers -Body $body
    Write-Host "✅ JWT verification désactivée pour $FUNCTION_NAME"
} catch {
    Write-Host "❌ Erreur: $_"
}
```

### Utilisation
```powershell
# 1. Déployez la fonction
supabase functions deploy google-sheets

# 2. Désactivez JWT verification
.\scripts\disable-jwt-verification.ps1
```

## Pourquoi cette option cause des problèmes

- **"Verify JWT with legacy secret" ON** : Supabase vérifie le JWT **AVANT** que votre code ne s'exécute
- Les requêtes **OPTIONS** (preflight CORS) n'ont pas de JWT valide
- Supabase bloque la requête → Erreur CORS

- **"Verify JWT with legacy secret" OFF** : Votre code s'exécute d'abord
- La fonction gère elle-même l'authentification via `SUPABASE_SERVICE_ROLE_KEY`
- Les requêtes OPTIONS passent → Pas d'erreur CORS

## Alternative : Modifier le code pour supporter JWT verification

Si vous voulez garder cette option activée, il faudrait :
1. Ajouter un JWT valide dans les requêtes OPTIONS (complexe)
2. Utiliser un endpoint séparé pour les requêtes OPTIONS (non recommandé)

**Recommandation** : Gardez cette option **OFF** et désactivez-la après chaque déploiement.
