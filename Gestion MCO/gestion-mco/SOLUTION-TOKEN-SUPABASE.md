# 🔧 Solution : Erreur "Invalid access token format"

## ❌ Problème

Vous voyez l'erreur :
```
Invalid access token format. Must be like `sbp_0102...1920`.
```

Cela signifie que la variable d'environnement `SUPABASE_ACCESS_TOKEN` contient un placeholder (`votre-token-ici`) au lieu d'un vrai token Supabase.

---

## ✅ Solution en 3 étapes

### Étape 1 : Obtenir un Personal Access Token

1. **Allez sur** : https://supabase.com/dashboard/account/tokens
2. **Connectez-vous** à votre compte Supabase
3. **Créez un nouveau token** :
   - Cliquez sur **"Generate new token"**
   - Donnez-lui un nom (ex: "CLI Deployment")
   - **Copiez le token** (il commence par `sbp_...`)
   - ⚠️ **IMPORTANT** : Le token n'est affiché qu'une seule fois, sauvegardez-le !

### Étape 2 : Configurer le token

**Option A : Variable d'environnement de session (temporaire)**

Dans PowerShell :
```powershell
cd "Gestion MCO/gestion-mco"
$env:SUPABASE_ACCESS_TOKEN = "sbp_votre_vrai_token_ici"
supabase login
```

**Option B : Variable d'environnement permanente (recommandé)**

Dans PowerShell (en tant qu'administrateur si nécessaire) :
```powershell
[System.Environment]::SetEnvironmentVariable('SUPABASE_ACCESS_TOKEN', 'sbp_votre_vrai_token_ici', 'User')
```

Puis **fermez et rouvrez** votre terminal, puis :
```powershell
cd "Gestion MCO/gestion-mco"
supabase login
```

### Étape 3 : Vérifier la connexion

```powershell
supabase projects list
```

Vous devriez voir la liste de vos projets Supabase.

---

## 🚀 Déployer les Edge Functions

Une fois authentifié, déployez les fonctions :

```powershell
cd "Gestion MCO/gestion-mco"

# Déployer la fonction pour les Sheets individuels par véhicule
supabase functions deploy vehicle-history-sheet

# Déployer la fonction pour l'upload des factures
supabase functions deploy vehicle-folder-upload
```

---

## 🐛 Dépannage

### Le token ne fonctionne toujours pas

1. Vérifiez que le token commence bien par `sbp_`
2. Vérifiez que le token n'a pas expiré (générez-en un nouveau si nécessaire)
3. Vérifiez qu'il n'y a pas d'espaces avant/après le token

### Vérifier quelle variable est définie

```powershell
# Variable de session
$env:SUPABASE_ACCESS_TOKEN

# Variable utilisateur
[System.Environment]::GetEnvironmentVariable("SUPABASE_ACCESS_TOKEN", "User")

# Variable machine
[System.Environment]::GetEnvironmentVariable("SUPABASE_ACCESS_TOKEN", "Machine")
```

### Supprimer une variable d'environnement

```powershell
# Supprimer la variable utilisateur
[System.Environment]::SetEnvironmentVariable('SUPABASE_ACCESS_TOKEN', $null, 'User')

# Supprimer la variable de session
Remove-Item Env:\SUPABASE_ACCESS_TOKEN
```

---

## 📝 Notes

- Le token est stocké dans le **credentials manager** de Windows après `supabase login`
- Vous n'avez besoin de vous connecter qu'**une seule fois** par machine
- Les tokens ont une **date d'expiration**, régénérez-les si nécessaire
- Ne partagez **JAMAIS** votre token d'accès

---

## 🔗 Liens Utiles

- **Dashboard Supabase** : https://supabase.com/dashboard
- **Tokens d'accès** : https://supabase.com/dashboard/account/tokens
- **Documentation CLI** : https://supabase.com/docs/reference/cli
