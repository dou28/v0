# 🔑 Obtenir un Token d'Accès Supabase Valide

## ⚠️ Problème Actuel

Votre variable d'environnement `SUPABASE_ACCESS_TOKEN` contient un placeholder (`votre-token-ici`) au lieu d'un vrai token.

## ✅ Solution : Obtenir un Vrai Token

### Étape 1 : Aller sur le Dashboard Supabase

1. **Ouvrez** : https://supabase.com/dashboard/account/tokens
2. **Connectez-vous** à votre compte Supabase

### Étape 2 : Créer un Nouveau Token

1. Cliquez sur **"Generate new token"** ou **"Create new token"**
2. Donnez-lui un nom descriptif : `CLI Deployment - Gestion MCO`
3. Cliquez sur **"Generate token"**
4. **⚠️ IMPORTANT** : Copiez immédiatement le token (format `sbp_...`)
   - Le token ne sera affiché qu'**une seule fois**
   - Il ressemble à : `sbp_0102030405060708091011121314151617181920`

### Étape 3 : Configurer le Token dans PowerShell

**Option A : Configuration Temporaire (pour cette session)**

```powershell
# Remplacez sbp_... par votre vrai token
$env:SUPABASE_ACCESS_TOKEN = "sbp_votre_vrai_token_ici"
```

**Option B : Configuration Permanente (recommandé)**

```powershell
# Remplacez sbp_... par votre vrai token
[System.Environment]::SetEnvironmentVariable('SUPABASE_ACCESS_TOKEN', 'sbp_votre_vrai_token_ici', 'User')
```

**⚠️ IMPORTANT** : Après avoir défini le token, **fermez et rouvrez PowerShell** pour que la variable soit prise en compte.

### Étape 4 : Vérifier la Configuration

```powershell
# Vérifier que le token est bien défini
$env:SUPABASE_ACCESS_TOKEN

# Devrait afficher votre token (commence par sbp_)
```

### Étape 5 : Se Connecter au CLI

```powershell
cd "Gestion MCO/gestion-mco"
supabase login
```

Si le token est valide, vous devriez voir un message de succès.

### Étape 6 : Déployer les Fonctions

```powershell
# Déployer la fonction pour les Sheets
supabase functions deploy vehicle-history-sheet

# Déployer la fonction pour l'upload
supabase functions deploy vehicle-folder-upload
```

---

## 🔍 Format du Token

Un token Supabase valide :
- Commence par `sbp_`
- Fait environ 20-30 caractères après `sbp_`
- Exemple : `sbp_0102030405060708091011121314151617181920`

---

## 🐛 Si le Token Ne Fonctionne Pas

1. **Vérifiez le format** : Doit commencer par `sbp_`
2. **Vérifiez l'expiration** : Les tokens peuvent expirer, créez-en un nouveau
3. **Vérifiez les permissions** : Le token doit avoir les permissions pour déployer des fonctions
4. **Essayez de vous déconnecter puis reconnecter** :
   ```powershell
   supabase logout
   supabase login
   ```

---

## 📝 Alternative : Connexion Interactive

Si vous préférez ne pas utiliser de token manuel :

```powershell
# Supprimer le token invalide
[System.Environment]::SetEnvironmentVariable('SUPABASE_ACCESS_TOKEN', $null, 'User')

# Fermer et rouvrir PowerShell, puis :
supabase login
```

Le CLI ouvrira votre navigateur pour vous connecter automatiquement.
