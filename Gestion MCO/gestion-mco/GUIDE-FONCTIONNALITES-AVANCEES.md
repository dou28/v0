# 🚀 GUIDE COMPLET - FONCTIONNALITÉS AVANCÉES

**Application:** Gestion D'entreprises  
**Date:** 12/01/2026  
**Version:** 0.1.0+

---

## 📋 Table des matières

1. [Google Drive - Liaison de fichiers](#google-drive)
2. [Auto-Update via GitHub](#auto-update)
3. [Configuration des credentials](#configuration)
4. [Déploiement automatique](#deploiement)
5. [Dépannage](#depannage)

---

## 🔵 Google Drive - Liaison de fichiers {#google-drive}

### Description

Permettez aux utilisateurs de lier leurs fichiers Google Drive directement à leur compte dans l'application.

### Fonctionnalités

- ✅ Authentification OAuth2 Google
- ✅ Navigation dans le Drive de l'utilisateur
- ✅ Sélection de fichiers avec prévisualisation
- ✅ Stockage des liens dans Supabase
- ✅ Affichage et gestion des fichiers liés
- ✅ Ouverture des fichiers en un clic

### Configuration

#### Étape 1: Créer un projet Google Cloud

1. Allez sur [Google Cloud Console](https://console.cloud.google.com/)
2. Créez un nouveau projet ou sélectionnez-en un existant
3. Activez l'API Google Drive:
   - Menu: **APIs & Services** > **Library**
   - Cherchez "Google Drive API"
   - Cliquez sur **Enable**

#### Étape 2: Créer des credentials OAuth2

1. Menu: **APIs & Services** > **Credentials**
2. Cliquez sur **Create Credentials** > **OAuth client ID**
3. Type d'application: **Web application**
4. Nom: "Gestion D'entreprises"
5. **Authorized JavaScript origins**:
   ```
   http://localhost:5173
   http://localhost
   ```
6. **Authorized redirect URIs**:
   ```
   http://localhost:5173
   http://localhost
   ```
7. Cliquez sur **Create**
8. Copiez le **Client ID** (format: `xxx.apps.googleusercontent.com`)

#### Étape 3: Configurer l'application

1. Créez un fichier `.env` à la racine de `gestion-mco/`:
   ```bash
   # Google OAuth
   VITE_GOOGLE_CLIENT_ID=votre-client-id.apps.googleusercontent.com
   ```

2. Ou modifiez directement `src/config/google.ts`:
   ```typescript
   export const GOOGLE_CLIENT_ID = 'votre-client-id.apps.googleusercontent.com';
   ```

#### Étape 4: Créer la table Supabase

1. Ouvrez le **SQL Editor** dans Supabase
2. Exécutez le script: `supabase-scripts/create-drive-documents-table.sql`
3. Vérifiez la création:
   ```sql
   SELECT * FROM drive_documents;
   ```

### Utilisation

1. **Connexion**:
   - Allez dans **Mon Compte**
   - Section "Google Drive"
   - Cliquez sur **"Lier un fichier Drive"**

2. **Authentification**:
   - Une fenêtre popup Google s'ouvre
   - Connectez-vous avec votre compte Google
   - Autorisez l'accès à vos fichiers Drive

3. **Sélection**:
   - Parcourez vos fichiers Drive
   - Cliquez sur un fichier pour le sélectionner
   - Cliquez sur **"Lier ce fichier"**

4. **Gestion**:
   - Vos fichiers liés s'affichent dans "Mon Compte"
   - **Ouvrir**: Ouvre le fichier dans Google Drive
   - **Supprimer**: Retire le lien (ne supprime PAS le fichier)

### Architecture technique

```
┌─────────────┐      OAuth2      ┌──────────────┐
│   MyAccount │ ◄────────────────► │ Google OAuth │
│  Component  │                    └──────────────┘
└──────┬──────┘                            │
       │                                   │ Token
       │ Access Token                      │
       ▼                                   ▼
┌─────────────┐   Drive API   ┌──────────────────┐
│ DrivePicker │ ◄────────────► │  Google Drive    │
│  Component  │                │     Files        │
└──────┬──────┘                └──────────────────┘
       │
       │ File metadata
       ▼
┌─────────────────┐
│    Supabase     │
│ drive_documents │
│     Table       │
└─────────────────┘
```

### Sécurité

- ✅ OAuth2 avec `contextIsolation: true`
- ✅ Tokens non stockés côté serveur
- ✅ Row Level Security (RLS) sur Supabase
- ✅ Seul l'utilisateur voit ses propres fichiers
- ✅ Popup OAuth isolée via Electron

---

## 🔄 Auto-Update via GitHub {#auto-update}

### Description

Système de mise à jour automatique utilisant `electron-updater` et GitHub Releases (dépôt privé).

### Fonctionnalités

- ✅ Vérification automatique au démarrage
- ✅ Téléchargement en arrière-plan
- ✅ Installation automatique à la fermeture
- ✅ Notifications de progression
- ✅ Support des releases privées GitHub
- ✅ Rollback si erreur

### Configuration

#### Étape 1: Créer un token GitHub

1. Allez sur [GitHub Settings > Tokens](https://github.com/settings/tokens)
2. Cliquez sur **Generate new token** > **Classic**
3. Nom: "Gestion Entreprises Auto-Update"
4. Permissions:
   - ✅ `repo` (all)
   - ✅ `write:packages`
5. Cliquez sur **Generate token**
6. **Copiez le token** (format: `ghp_xxxxx`)

#### Étape 2: Configurer le token localement

**PowerShell:**
```powershell
# Pour la session actuelle
$env:GH_TOKEN = "ghp_votre_token"

# Permanent (dans votre profil PowerShell)
[System.Environment]::SetEnvironmentVariable('GH_TOKEN', 'ghp_votre_token', 'User')
```

**Vérification:**
```powershell
echo $env:GH_TOKEN
```

#### Étape 3: Vérifier la configuration package.json

Le fichier `package.json` doit contenir:

```json
{
  "build": {
    "publish": {
      "provider": "github",
      "owner": "dou28",
      "repo": "Gestion-Marchand-CO-Final",
      "private": true,
      "releaseType": "release"
    }
  }
}
```

### Déploiement {#deploiement}

#### Méthode 1: Script automatique (recommandé)

```powershell
# Incrémentation patch (0.1.0 → 0.1.1)
.\deploy.ps1

# Incrémentation minor (0.1.0 → 0.2.0)
.\deploy.ps1 minor

# Incrémentation major (0.1.0 → 1.0.0)
.\deploy.ps1 major
```

**Le script fait automatiquement:**
1. ✅ Vérifie le token GH_TOKEN
2. ✅ Incrémente la version
3. ✅ Nettoie les builds précédents
4. ✅ Compile l'application React
5. ✅ Crée l'installeur Windows
6. ✅ Publie sur GitHub Releases
7. ✅ Crée le fichier `.blockmap` (pour delta updates)

#### Méthode 2: Manuelle

```powershell
# 1. Incrémenter manuellement la version dans package.json
# 2. Build et publication
npm run build
npm run dist -- -p always
```

### Workflow de mise à jour

```
┌─────────────────────┐
│  Application démarre │
└──────────┬──────────┘
           │
           ▼
    ┌──────────────┐
    │ Vérification │ ◄─── electron-updater
    │  (3 secondes)│
    └──────┬───────┘
           │
           ▼
   ┌───────────────┐
   │ Mise à jour ?  │
   └───┬───────┬───┘
       │       │
    NON│       │OUI
       │       │
       │       ▼
       │  ┌──────────────────┐
       │  │  Téléchargement   │
       │  │   (arrière-plan)  │
       │  └────────┬─────────┘
       │           │
       │           ▼
       │  ┌──────────────────┐
       │  │   Installation    │
       │  │ (au prochain quit)│
       │  └──────────────────┘
       │
       ▼
┌──────────────┐
│ App à jour ✅ │
└──────────────┘
```

### Événements IPC disponibles

L'application frontend peut écouter ces événements:

```typescript
// Dans un composant React (exemple UpdateNotification.tsx)
import { useEffect } from 'react';

useEffect(() => {
  // Mise à jour disponible
  window.electron?.on('update-available', (info) => {
    console.log('Mise à jour disponible:', info.version);
  });

  // Progression du téléchargement
  window.electron?.on('download-progress', (progress) => {
    console.log('Téléchargement:', progress.percent + '%');
  });

  // Mise à jour téléchargée
  window.electron?.on('update-downloaded', (info) => {
    console.log('Prêt à installer:', info.version);
    // Proposer à l'utilisateur de redémarrer
  });
}, []);
```

### Structure des releases GitHub

```
Gestion-Marchand-CO-Final/
└── releases/
    └── v0.1.1/
        ├── Gestion D'entreprises-0.1.1-Setup.exe
        ├── Gestion D'entreprises-0.1.1-Setup.exe.blockmap
        └── latest.yml (métadonnées pour electron-updater)
```

---

## ⚙️ Configuration complète {#configuration}

### Variables d'environnement

Créez un fichier `.env` dans `gestion-mco/`:

```bash
# Supabase
VITE_SUPABASE_URL=https://votre-projet.supabase.co
VITE_SUPABASE_ANON_KEY=votre-cle-anon

# Google OAuth
VITE_GOOGLE_CLIENT_ID=xxx.apps.googleusercontent.com

# GitHub (pour déploiement)
GH_TOKEN=ghp_votre_token
```

### Fichiers de configuration

| Fichier | Description |
|---------|-------------|
| `package.json` | Métadonnées app, config electron-builder |
| `electron-main.js` | Process principal Electron, auto-updater |
| `src/config/google.ts` | Configuration Google OAuth |
| `deploy.ps1` | Script de déploiement automatique |
| `supabase-scripts/*.sql` | Scripts de création tables |

---

## 🛠️ Dépannage {#depannage}

### Google Drive

#### Erreur: "OAuth popup bloquée"

**Solution:**
- Vérifiez que `electron-main.js` autorise `accounts.google.com`
- Vérifiez les URLs autorisées dans Google Cloud Console

#### Erreur: "Invalid client"

**Solution:**
- Vérifiez que `VITE_GOOGLE_CLIENT_ID` est correct
- Vérifiez que le Client ID existe dans Google Cloud Console

#### Les fichiers ne s'affichent pas

**Solution:**
```sql
-- Vérifier la table
SELECT * FROM drive_documents WHERE user_id = 'votre-user-id';

-- Vérifier les policies RLS
SELECT * FROM pg_policies WHERE tablename = 'drive_documents';
```

### Auto-Update

#### Erreur: "No published version"

**Solution:**
- Vérifiez que la release existe sur GitHub
- Vérifiez le format du tag: `v0.1.0` (avec le `v`)
- Vérifiez que la release est publique ou que GH_TOKEN est valide

#### Erreur: "EACCES: permission denied"

**Solution:**
```powershell
# Fermer toutes les instances de l'app
taskkill /F /IM "Gestion D'entreprises.exe"

# Réessayer le déploiement
.\deploy.ps1
```

#### L'update ne se déclenche pas

**Solution:**
- Vérifiez que vous êtes en **production** (pas en mode dev)
- Vérifiez les logs: `%APPDATA%\gestion-entreprises\logs\`
- Testez manuellement:
  ```javascript
  // Dans DevTools
  require('electron').ipcRenderer.send('check-for-updates');
  ```

#### Erreur: "Bad credentials"

**Solution:**
- Le token GitHub a expiré ou est invalide
- Régénérez un nouveau token avec les bonnes permissions
- Redéfinissez `$env:GH_TOKEN`

---

## 📊 Architecture globale

```
┌──────────────────────────────────────────────────┐
│             GESTION D'ENTREPRISES                │
│                  (Electron App)                  │
└──────────────┬────────────────────┬──────────────┘
               │                    │
               │                    │
       ┌───────▼─────────┐  ┌───────▼──────────┐
       │  Google Drive   │  │  GitHub Releases │
       │   (OAuth2 +     │  │  (Auto-Update)   │
       │    Drive API)   │  │                  │
       └────────┬────────┘  └────────┬─────────┘
                │                    │
                │                    │
                ▼                    ▼
       ┌─────────────────────────────────────┐
       │           Supabase Backend          │
       │  • Auth (existing)                  │
       │  • drive_documents (new)            │
       │  • organizations, vehicles, etc.    │
       └─────────────────────────────────────┘
```

---

## 📝 Checklist de mise en production

### Avant le premier déploiement

- [ ] Google Client ID configuré dans `.env` ou `google.ts`
- [ ] Token GitHub créé et configuré (`$env:GH_TOKEN`)
- [ ] Table `drive_documents` créée dans Supabase
- [ ] Dépôt GitHub créé: `dou28/Gestion-Marchand-CO-Final`
- [ ] `package.json` contient la bonne config `publish`
- [ ] Icône `build/icon.ico` valide (multi-tailles)
- [ ] Version initiale: `0.1.0`

### À chaque déploiement

- [ ] Code committé et pushé sur Git
- [ ] Tests fonctionnels effectués
- [ ] Token `GH_TOKEN` toujours valide
- [ ] Lancer `.\deploy.ps1`
- [ ] Vérifier la release sur GitHub
- [ ] Tester l'installeur généré
- [ ] Vérifier l'auto-update sur une vieille version

---

## 🎯 Résumé des commandes

```powershell
# Configuration initiale
npm install
$env:GH_TOKEN = "ghp_xxx"

# Développement
npm run dev                    # Mode dev React
npm run electron:dev           # Mode dev Electron

# Build local (sans publication)
npm run dist:win              # Juste compiler

# Déploiement complet (avec publication)
.\deploy.ps1                  # Patch version
.\deploy.ps1 minor            # Minor version
.\deploy.ps1 major            # Major version

# Tests
npm run build                 # Build React seul
npm run electron             # Lancer l'app en local
```

---

## 🌟 Fonctionnalités bonus

### Notifications de mise à jour (à implémenter)

Créez un composant `UpdateNotification.tsx`:

```tsx
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

export function UpdateNotification() {
  useEffect(() => {
    if (!window.electron) return;

    window.electron.on('update-downloaded', (info) => {
      toast.success(
        `Mise à jour v${info.version} prête !`,
        {
          description: 'Redémarrez l\'application pour installer',
          action: {
            label: 'Redémarrer',
            onClick: () => {
              window.electron.send('quit-and-install');
            }
          },
          duration: Infinity,
        }
      );
    });
  }, []);

  return null;
}
```

### Statistiques d'utilisation Drive (à implémenter)

```sql
-- Requête pour voir les fichiers les plus liés
SELECT 
  file_name,
  COUNT(*) as nb_utilisateurs
FROM drive_documents
GROUP BY file_name
ORDER BY nb_utilisateurs DESC
LIMIT 10;
```

---

## 📚 Ressources

- [Google OAuth Documentation](https://developers.google.com/identity/protocols/oauth2)
- [Google Drive API](https://developers.google.com/drive/api/guides/about-sdk)
- [electron-updater Guide](https://www.electron.build/auto-update)
- [GitHub Releases API](https://docs.github.com/en/rest/releases)
- [Supabase RLS](https://supabase.com/docs/guides/auth/row-level-security)

---

## ✅ Tests de validation

### Test 1: Google Drive

1. [ ] Se connecter à l'application
2. [ ] Aller dans "Mon Compte"
3. [ ] Cliquer sur "Lier un fichier Drive"
4. [ ] S'authentifier avec Google
5. [ ] Sélectionner un fichier
6. [ ] Vérifier qu'il apparaît dans la liste
7. [ ] Cliquer sur "Ouvrir" → le fichier s'ouvre dans Drive
8. [ ] Cliquer sur "Supprimer" → le fichier disparaît de la liste

### Test 2: Auto-Update

1. [ ] Compiler et publier la version 0.1.0
2. [ ] Installer l'application
3. [ ] Compiler et publier la version 0.1.1
4. [ ] Lancer l'app en version 0.1.0
5. [ ] Vérifier les logs: "Mise à jour disponible"
6. [ ] Attendre le téléchargement
7. [ ] Fermer et relancer l'app
8. [ ] Vérifier: version = 0.1.1

---

**🎉 Félicitations ! Vos fonctionnalités avancées sont opérationnelles !**

Pour toute question, consultez les logs dans:
- Application: `%APPDATA%\gestion-entreprises\logs\`
- Electron: Activer DevTools avec `mainWindow.webContents.openDevTools()`
