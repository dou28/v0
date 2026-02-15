# 🚀 Guide de Déploiement des Edge Functions

## ⚠️ Problème : Token d'accès invalide

Si vous voyez l'erreur :
```
Invalid access token format. Must be like `sbp_0102...1920`.
```

Cela signifie que le Supabase CLI n'est pas authentifié correctement.

---

## ✅ Solution : Configuration du Token d'Accès

### Étape 1 : Obtenir un Personal Access Token

1. **Allez sur** : https://supabase.com/dashboard/account/tokens
2. **Connectez-vous** à votre compte Supabase
3. **Créez un nouveau token** :
   - Cliquez sur "Generate new token"
   - Donnez-lui un nom (ex: "CLI Deployment")
   - Copiez le token (format `sbp_...`)
   - ⚠️ **IMPORTANT** : Le token n'est affiché qu'une seule fois, sauvegardez-le !

### Étape 2 : Se connecter avec le CLI

**Option A : Connexion interactive (recommandé)**

```powershell
cd "Gestion MCO/gestion-mco"
supabase login
```

Le CLI va :
- Ouvrir votre navigateur
- Vous demander de vous connecter
- Authentifier automatiquement le CLI

**Option B : Connexion avec token (si Option A ne fonctionne pas)**

```powershell
# Définir le token temporairement
$env:SUPABASE_ACCESS_TOKEN = "sbp_votre_token_ici"

# Se connecter
supabase login
```

**Option C : Configuration permanente (Windows)**

```powershell
# Définir le token de manière permanente
[System.Environment]::SetEnvironmentVariable('SUPABASE_ACCESS_TOKEN', 'sbp_votre_token_ici', 'User')

# Redémarrer le terminal puis :
supabase login
```

### Étape 3 : Lier le projet

```powershell
cd "Gestion MCO/gestion-mco"
supabase link --project-ref pqfatdcrzmvqlolnmxkb
```

---

## 📦 Déploiement des Edge Functions

Une fois authentifié, déployez les fonctions :

```powershell
# Déployer la fonction pour les Sheets individuels par véhicule
supabase functions deploy vehicle-history-sheet

# Déployer la fonction pour l'upload des factures
supabase functions deploy vehicle-folder-upload
```

---

## 🔍 Vérification

### Vérifier que vous êtes connecté

```powershell
supabase projects list
```

Vous devriez voir la liste de vos projets Supabase.

### Vérifier le statut du projet

```powershell
supabase status
```

---

## 🐛 Dépannage

### Erreur : "Invalid access token format"

**Solution** :
1. Vérifiez que le token commence bien par `sbp_`
2. Vérifiez que le token n'a pas expiré
3. Générez un nouveau token si nécessaire

### Erreur : "Project not found"

**Solution** :
```powershell
# Vérifier que le project-ref est correct
supabase link --project-ref pqfatdcrzmvqlolnmxkb
```

### Erreur : "Not authenticated"

**Solution** :
```powershell
# Se reconnecter
supabase login
```

---

## 📝 Notes Importantes

- Le token d'accès est stocké dans le **credentials manager** de Windows
- Vous n'avez besoin de vous connecter qu'**une seule fois** par machine
- Si vous changez de machine, vous devrez vous reconnecter
- Les tokens ont une **date d'expiration**, régénérez-les si nécessaire

---

## 🔗 Liens Utiles

- **Dashboard Supabase** : https://supabase.com/dashboard
- **Tokens d'accès** : https://supabase.com/dashboard/account/tokens
- **Documentation CLI** : https://supabase.com/docs/reference/cli
