# 📊 Configuration Google Sheets - Guide Complet

## 🎯 Objectif

Créer un Google Sheets par entreprise qui se met à jour automatiquement avec toutes les données (véhicules, chauffeurs, crédits).

## 📋 Prérequis

1. ✅ Google Drive API déjà configuré (voir `FIX-GOOGLE-DRIVE-REDIRECT-URI.md`)
2. ✅ Service Account Google configuré avec accès Drive
3. ✅ Supabase CLI installé

## 🔧 Étape 1 : Créer la table dans Supabase

1. Allez dans votre **Supabase Dashboard** → **SQL Editor**
2. Exécutez le script : `supabase-scripts/create-organization-sheets-table.sql`
3. Vérifiez que la table `organization_sheets` a été créée

## 🔧 Étape 2 : Déployer l'Edge Function

### 2.1 Installer Supabase CLI (si pas déjà fait)

```bash
npm install -g supabase
```

### 2.2 Se connecter à Supabase

```bash
supabase login
```

### 2.3 Lier votre projet

```bash
cd "Gestion MCO/gestion-mco"
supabase link --project-ref YOUR_PROJECT_REF
```

**Trouver votre PROJECT_REF :**
- Allez dans Supabase Dashboard → Settings → API
- Le PROJECT_REF est dans l'URL : `https://YOUR_PROJECT_REF.supabase.co`

### 2.4 Vérifier les secrets

Les secrets suivants doivent être configurés (normalement déjà faits pour Google Drive) :

```bash
# Vérifier que GOOGLE_DRIVE_CREDENTIALS existe
supabase secrets list
```

Si `GOOGLE_DRIVE_CREDENTIALS` n'existe pas, ajoutez-le :

```powershell
# Lire le fichier JSON (remplacez le chemin)
$credentials = Get-Content "chemin/vers/votre-credentials.json" -Raw

# Créer le secret (une seule ligne, sans retours)
supabase secrets set GOOGLE_DRIVE_CREDENTIALS="$($credentials -replace '\r?\n', '')"
```

### 2.5 Déployer la fonction

```bash
supabase functions deploy google-sheets
```

### 2.6 Récupérer l'URL de la fonction

Après le déploiement, notez l'URL affichée. Elle devrait ressembler à :
```
https://YOUR_PROJECT_REF.supabase.co/functions/v1/google-sheets
```

## 🔧 Étape 3 : Configurer les variables d'environnement

### 3.1 Fichier `.env`

Ajoutez dans votre fichier `.env` (à la racine de `gestion-mco/`) :

```env
# Google Sheets (utilise la même base que Google Drive)
VITE_GOOGLE_DRIVE_UPLOAD_URL=https://YOUR_PROJECT_REF.supabase.co/functions/v1/google-drive-upload
VITE_GOOGLE_SHEETS_API_URL=https://YOUR_PROJECT_REF.supabase.co/functions/v1/google-sheets
```

**⚠️ Remplacez `YOUR_PROJECT_REF` par votre vrai PROJECT_REF !**

### 3.2 Alternative : URL automatique

Si vous avez déjà `VITE_GOOGLE_DRIVE_UPLOAD_URL` configuré, le code utilisera automatiquement cette base pour construire l'URL des Sheets. Vous pouvez donc simplement ajouter :

```env
VITE_GOOGLE_DRIVE_UPLOAD_URL=https://YOUR_PROJECT_REF.supabase.co/functions/v1/google-drive-upload
```

Et l'URL des Sheets sera automatiquement : `https://YOUR_PROJECT_REF.supabase.co/functions/v1/google-sheets`

## 🧪 Étape 4 : Tester

1. **Redémarrez votre serveur de développement** :
   ```bash
   npm run dev
   ```

2. **Allez dans Documents** de votre entreprise

3. **Cliquez sur "Créer le Sheet"**

4. **Vérifiez** :
   - Un Google Sheets est créé dans votre Drive
   - Il contient 3 onglets : Véhicules, Chauffeurs, Crédits
   - Les données sont synchronisées

## 🔄 Synchronisation automatique

Le système synchronise automatiquement le Sheets :
- **Toutes les 5 minutes** (par défaut)
- **Immédiatement** quand vous modifiez un véhicule ou un chauffeur
- **Au clic sur "Synchroniser"** dans l'interface

## 📥 Téléchargement

Vous pouvez :
- **Ouvrir dans Google Sheets** : Cliquez sur "Ouvrir dans Google Sheets"
- **Télécharger en Excel** : Cliquez sur "Télécharger (Excel)"
  - Le fichier téléchargé se mettra à jour automatiquement si vous l'ouvrez avec Google Sheets Desktop Sync

## 🆘 Dépannage

### Erreur : "Google Sheets API URL not configured"

1. Vérifiez que `VITE_GOOGLE_DRIVE_UPLOAD_URL` est dans votre `.env`
2. Ou ajoutez explicitement `VITE_GOOGLE_SHEETS_API_URL`
3. Redémarrez le serveur de développement

### Erreur : "Failed to get or create sheet"

1. Vérifiez que l'Edge Function est déployée :
   ```bash
   supabase functions list
   ```

2. Vérifiez les logs :
   ```bash
   supabase functions logs google-sheets
   ```

3. Vérifiez que `GOOGLE_DRIVE_CREDENTIALS` est configuré :
   ```bash
   supabase secrets list
   ```

### Le Sheet ne se met pas à jour automatiquement

1. Vérifiez que Realtime est activé dans Supabase :
   - Dashboard → Database → Replication
   - Activez pour les tables `vehicles` et `drivers`

2. Vérifiez les logs du navigateur (F12) pour voir les messages de sync

## ✅ Checklist finale

- [ ] Table `organization_sheets` créée dans Supabase
- [ ] Edge Function `google-sheets` déployée
- [ ] Secret `GOOGLE_DRIVE_CREDENTIALS` configuré
- [ ] Variable `VITE_GOOGLE_DRIVE_UPLOAD_URL` dans `.env`
- [ ] Serveur redémarré
- [ ] Sheet créé avec succès
- [ ] Synchronisation automatique fonctionne
