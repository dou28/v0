# 📁 Intégration Google Drive - Guide Complet

> **Date:** 9 janvier 2026  
> **Status:** ✅ Configuration requise

---

## 🎯 Vue d'ensemble

Cette application supporte désormais **deux systèmes de stockage** pour les documents :

1. **Cloudflare R2** (S3-compatible) - Stockage existant
2. **Google Drive API** - Nouveau système de stockage

Les utilisateurs peuvent choisir où stocker leurs fichiers lors de l'upload.

---

## ⚠️ Sécurité - IMPORTANT

### ❌ NE JAMAIS faire ceci :
- **Ne JAMAIS commit** le fichier `marchand-gestions-715c9bed5927.json` sur GitHub
- **Ne JAMAIS exposer** les credentials côté client
- **Ne JAMAIS mettre** la clé privée dans `.env` côté client

### ✅ Architecture sécurisée :
```
Client (React)
    ↓ Upload fichier
Edge Function Supabase (sécurisée)
    ↓ Utilise credentials stockés en secret
Google Drive API
```

---

## 🔧 Configuration étape par étape

### Étape 1 : Exécuter les scripts SQL

Dans votre dashboard Supabase, exécutez les scripts suivants dans cet ordre :

```bash
# 1. Ajouter les colonnes Google Drive
supabase-scripts/add-google-drive-storage-columns.sql
```

Ce script ajoute :
- `google_drive_file_id` : ID du fichier sur Google Drive
- `google_drive_folder_id` : ID du dossier parent
- `storage_provider` : Type de stockage (r2, google_drive, local)

---

### Étape 2 : Configurer le projet Google Cloud

#### 2.1 Activer l'API Google Drive

1. Allez sur https://console.cloud.google.com/
2. Sélectionnez votre projet **marchand-gestions**
3. Menu → **APIs & Services** → **Library**
4. Recherchez **Google Drive API**
5. Cliquez sur **Enable**

#### 2.2 Vérifier le Service Account

Vous avez déjà un Service Account configuré :
- **Email:** `admin-949@marchand-gestions.iam.gserviceaccount.com`
- **Project ID:** `marchand-gestions`

#### 2.3 Créer un dossier Google Drive

1. Ouvrez Google Drive : https://drive.google.com/
2. Créez un nouveau dossier (ex: "Documents MCO")
3. Clic droit sur le dossier → **Partager**
4. Ajoutez l'email du service account : `admin-949@marchand-gestions.iam.gserviceaccount.com`
5. Donnez-lui les droits **Éditeur**
6. Copiez l'ID du dossier depuis l'URL :
   ```
   https://drive.google.com/drive/folders/1ABC...XYZ
                                            ↑
                                    C'est l'ID du dossier
   ```

---

### Étape 3 : Déployer l'Edge Function Supabase

#### 3.1 Installer Supabase CLI

```bash
npm install -g supabase
```

#### 3.2 Se connecter à votre projet

```bash
supabase login
supabase link --project-ref YOUR_PROJECT_REF
```

#### 3.3 Stocker les credentials en secret

**⚠️ CRITICAL:** Ne JAMAIS mettre les credentials dans le code !

```bash
# Lire le contenu du fichier JSON
$credentials = Get-Content "e:\Users\dunca\Downloads\marchand-gestions-715c9bed5927.json" -Raw

# Créer le secret Supabase (une seule ligne, sans retours à la ligne)
supabase secrets set GOOGLE_DRIVE_CREDENTIALS="$($credentials -replace '\r?\n', '')"
```

#### 3.4 Déployer la fonction

```bash
cd "Gestion MCO/gestion-mco"
supabase functions deploy google-drive-upload
```

#### 3.5 Récupérer l'URL de la fonction

Après le déploiement, notez l'URL :
```
https://YOUR_PROJECT.supabase.co/functions/v1/google-drive-upload
```

---

### Étape 4 : Configurer les variables d'environnement

Créez/modifiez le fichier `.env` dans `Gestion MCO/gestion-mco/` :

```env
# Supabase
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_ANON_KEY

# Google Drive
VITE_GOOGLE_DRIVE_UPLOAD_URL=https://YOUR_PROJECT.supabase.co/functions/v1/google-drive-upload
VITE_GOOGLE_DRIVE_DEFAULT_FOLDER_ID=1ABC...XYZ
```

**Remplacez :**
- `YOUR_PROJECT` par votre ID de projet Supabase
- `YOUR_ANON_KEY` par votre clé anonyme Supabase
- `1ABC...XYZ` par l'ID du dossier Google Drive que vous avez créé

---

### Étape 5 : Sécuriser le fichier de credentials

**⚠️ TRÈS IMPORTANT :**

1. **Déplacez** le fichier JSON dans un endroit sécurisé :
   ```bash
   mkdir C:\Secrets
   Move-Item "e:\Users\dunca\Downloads\marchand-gestions-715c9bed5927.json" "C:\Secrets\"
   ```

2. **Supprimez** les copies :
   ```bash
   Remove-Item "e:\Users\dunca\Downloads\marchand-gestions-715c9bed5927.json" -ErrorAction SilentlyContinue
   ```

3. **Ajoutez** à `.gitignore` :
   ```gitignore
   # Credentials
   *.json
   *credentials*.json
   marchand-gestions-*.json
   ```

---

## 🚀 Utilisation

### Upload d'un document

1. Cliquez sur **"Ajouter un document"**
2. Choisissez le **stockage** :
   - 📁 **Google Drive** (recommandé pour la collaboration)
   - ☁️ **Cloudflare R2** (plus rapide pour fichiers volumineux)
3. Remplissez les champs :
   - Nom du document
   - Catégorie
   - Fichier à uploader
   - (Optionnel) ID du dossier Google Drive spécifique
4. Cliquez sur **"Ajouter"**

### Visualisation

- **Badge "Google Drive"** (bleu) ou **"R2"** (orange) indique le stockage
- **Bouton "↗"** ouvre le fichier directement dans Google Drive
- **Bouton "👁"** affiche le fichier dans l'application (R2) ou ouvre Google Drive

### Suppression

La suppression supprime automatiquement le fichier du stockage correspondant.

---

## 📊 Base de données

### Structure de la table `documents`

```sql
CREATE TABLE documents (
  id UUID PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  type TEXT NOT NULL,
  size TEXT NOT NULL,
  
  -- R2 (Cloudflare)
  file_key TEXT,
  signed_url TEXT,
  
  -- Google Drive
  google_drive_file_id TEXT,
  google_drive_folder_id TEXT,
  google_drive_url TEXT,  -- Lien de référence additionnel
  
  -- Méta
  storage_provider TEXT DEFAULT 'r2' CHECK (storage_provider IN ('r2', 'google_drive', 'local')),
  organization_id UUID REFERENCES organizations(id),
  uploaded_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

---

## 🔌 API de l'Edge Function

### POST `/upload`

Upload un fichier vers Google Drive.

**Request:**
```typescript
FormData {
  file: File,
  folderId: string,
  fileName?: string
}
```

**Response:**
```json
{
  "success": true,
  "fileId": "1ABC...XYZ",
  "webViewLink": "https://drive.google.com/file/d/1ABC...XYZ/view"
}
```

### DELETE `/delete/:fileId`

Supprime un fichier de Google Drive.

**Response:**
```json
{
  "success": true
}
```

### GET `/download/:fileId`

Obtient un lien de téléchargement.

**Response:**
```json
{
  "success": true,
  "downloadLink": "https://..."
}
```

---

## 🧪 Test de l'intégration

### 1. Vérifier la configuration

```typescript
import { isGoogleDriveConfigured } from '@/services/googleDrive';

console.log('Google Drive configuré:', isGoogleDriveConfigured());
```

### 2. Tester l'upload

1. Ouvrez l'application
2. Allez dans **Documents**
3. Cliquez sur **"Ajouter un document"**
4. Sélectionnez **"Google Drive"** dans le menu déroulant
5. Uploadez un fichier de test
6. Vérifiez que :
   - Le fichier apparaît dans la liste avec le badge "Google Drive"
   - Le bouton "↗" ouvre le fichier dans Google Drive
   - Le fichier est visible dans votre dossier Drive

### 3. Tester la suppression

1. Cliquez sur le bouton "🗑️" d'un fichier Google Drive
2. Confirmez la suppression
3. Vérifiez que :
   - Le fichier disparaît de la liste
   - Le fichier n'est plus dans Google Drive

---

## 🐛 Dépannage

### Erreur: "Google Drive credentials not configured"

**Cause:** Le secret n'est pas défini dans Supabase.

**Solution:**
```bash
supabase secrets set GOOGLE_DRIVE_CREDENTIALS="$(Get-Content credentials.json -Raw)"
```

### Erreur: "Failed to upload file to Google Drive"

**Causes possibles:**
1. Le Service Account n'a pas accès au dossier
2. L'API Google Drive n'est pas activée
3. L'ID du dossier est incorrect

**Solutions:**
1. Vérifiez que le Service Account est partagé sur le dossier
2. Activez l'API dans Google Cloud Console
3. Vérifiez l'ID du dossier dans l'URL Google Drive

### Erreur: "No folderId provided"

**Cause:** Aucun dossier par défaut n'est configuré.

**Solution:** Ajoutez `VITE_GOOGLE_DRIVE_DEFAULT_FOLDER_ID` dans `.env`

### Les fichiers ne s'affichent pas

**Cause:** Le fichier n'est pas partagé publiquement.

**Solution:** Les fichiers uploadés par le Service Account sont privés par défaut. C'est normal. Utilisez le bouton "↗" pour y accéder.

---

## 📈 Avantages de Google Drive

### ✅ Avantages
- **Collaboration** : Partage facile avec d'autres utilisateurs
- **Versioning** : Google Drive garde l'historique des versions
- **Recherche** : Moteur de recherche puissant
- **Intégration** : Compatible avec Google Workspace
- **Gratuit** : 15 GB gratuits par compte

### ⚠️ Limitations
- **Quotas** : 10,000 requêtes/min maximum
- **Taille** : 5 TB max par fichier
- **Performance** : Légèrement plus lent que R2 pour gros fichiers

---

## 🔐 Sécurité - Checklist finale

- [ ] Le fichier JSON de credentials est dans un endroit sécurisé (hors du projet)
- [ ] Le fichier JSON n'est PAS commité sur Git
- [ ] Les credentials sont stockés comme secret Supabase
- [ ] Le `.gitignore` exclut tous les fichiers `*.json` sensibles
- [ ] L'Edge Function utilise les credentials depuis les secrets
- [ ] Les variables d'environnement client ne contiennent PAS de credentials

---

## 📚 Ressources

- [Google Drive API Documentation](https://developers.google.com/drive/api/v3/about-sdk)
- [Supabase Edge Functions](https://supabase.com/docs/guides/functions)
- [Service Accounts](https://cloud.google.com/iam/docs/service-accounts)

---

## 🆘 Support

En cas de problème :

1. Consultez les logs de l'Edge Function :
   ```bash
   supabase functions logs google-drive-upload
   ```

2. Vérifiez la console du navigateur (F12)

3. Vérifiez que le Service Account a bien accès au dossier Drive

---

**Date de création:** 9 janvier 2026  
**Dernière mise à jour:** 9 janvier 2026  
**Version:** 1.0.0
