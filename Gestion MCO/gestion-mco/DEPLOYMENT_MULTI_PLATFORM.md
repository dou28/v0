# 🚀 DÉPLOIEMENT MULTI-PLATEFORMES

**Date** : 7 Février 2026, 00:12  
**Application** : Gestion MCO - Fleet Management Dashboard  
**Plateformes** : Vercel, Cloudflare Pages, Electron, Android APK, GitHub Pages

---

## 📋 RÉSUMÉ DES PLATEFORMES

| Plateforme | Type | Commande | Temps |
|---|---|---|---|
| **Vercel** | Web | `vercel --prod` | ~2 min |
| **Cloudflare Pages** | Web | `wrangler pages deploy dist` | ~2 min |
| **Electron** | Desktop Windows | `npm run dist:win` | ~5 min |
| **Android APK** | Mobile | `npm run capacitor:build:android` | ~10 min |
| **GitHub Pages** | Web | `git push` + GitHub Actions | ~3 min |

---

## 1️⃣ VERCEL (Web - Déjà configuré ✅)

### Configuration existante
✅ `vercel.json` déjà présent avec configuration optimale

### Déploiement

```bash
# Installer Vercel CLI (si pas déjà fait)
npm install -g vercel

# Se connecter
vercel login

# Déployer en production
vercel --prod
```

### Variables d'environnement
Dans Vercel Dashboard → **Settings** → **Environment Variables** :
```env
VITE_SUPABASE_URL=https://pqfatdcrzmvqlolnmxkb.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
VITE_GROQ_API_KEY=gsk_...
VITE_GOOGLE_CLIENT_ID=...
```

### Après déploiement
- URL : `https://gestion-mco.vercel.app` (ou domaine personnalisé)
- Configurer Supabase : Ajouter l'URL Vercel dans **Authentication** → **Redirect URLs**

---

## 2️⃣ CLOUDFLARE PAGES (Web)

### Installation Wrangler CLI

```bash
npm install -g wrangler
```

### Se connecter à Cloudflare

```bash
wrangler login
```

### Créer le projet (première fois)

```bash
# Build l'application
npm run build

# Créer le projet Cloudflare Pages
wrangler pages project create gestion-mco-fleet

# Déployer
wrangler pages deploy dist --project-name=gestion-mco-fleet
```

### Déploiements futurs

```bash
npm run build
wrangler pages deploy dist --project-name=gestion-mco-fleet
```

### Variables d'environnement
Dans Cloudflare Dashboard → **Pages** → **Settings** → **Environment variables** :
```env
VITE_SUPABASE_URL=https://pqfatdcrzmvqlolnmxkb.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
VITE_GROQ_API_KEY=gsk_...
VITE_GOOGLE_CLIENT_ID=...
```

### Configuration automatique via Git

Créer `.github/workflows/cloudflare-pages.yml` :
```yaml
name: Deploy to Cloudflare Pages

on:
  push:
    branches:
      - main

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '20'
      - run: npm install
      - run: npm run build
      - uses: cloudflare/pages-action@v1
        with:
          apiToken: ${{ secrets.CLOUDFLARE_API_TOKEN }}
          accountId: ${{ secrets.CLOUDFLARE_ACCOUNT_ID }}
          projectName: gestion-mco-fleet
          directory: dist
```

---

## 3️⃣ ELECTRON (Desktop Windows .exe)

### Prérequis
✅ Configuration Electron déjà présente dans `package.json`

### Build Windows (.exe)

```bash
# Build complet (crée l'installeur .exe)
npm run dist:win
```

**Résultat** : Fichier `.exe` dans `release/`

### Build autres plateformes

```bash
# macOS
npm run dist:mac

# Linux
npm run dist:linux

# Toutes les plateformes
npm run dist
```

### Fichiers générés

```
release/
├── Gestion D'entreprises Setup 0.1.65.exe  ← Installeur Windows
├── win-unpacked/                            ← Version portable
└── latest.yml                               ← Métadonnées auto-update
```

### Distribution

**Option 1 : Partage direct**
- Partager le fichier `.exe` via Google Drive, Dropbox, etc.

**Option 2 : GitHub Releases**
```bash
# Créer une release sur GitHub
git tag v0.1.65
git push origin v0.1.65

# Uploader le .exe dans GitHub Releases
```

**Option 3 : Auto-update**
- Configurer `electron-updater` pour télécharger automatiquement les mises à jour depuis GitHub Releases

---

## 4️⃣ ANDROID APK (Mobile)

### Prérequis

1. **Android Studio** installé
2. **Java JDK 17+** installé
3. **Capacitor** configuré

### Initialisation Capacitor (première fois)

```bash
# Initialiser Capacitor
npm run capacitor:init

# Ajouter la plateforme Android
npm run capacitor:add:android
```

### Build APK

```bash
# 1. Build web
npm run build

# 2. Synchroniser avec Android
npm run capacitor:sync

# 3. Ouvrir Android Studio
npm run capacitor:open:android
```

### Dans Android Studio

1. **Build** → **Build Bundle(s) / APK(s)** → **Build APK(s)**
2. Attendre la compilation (~5-10 min)
3. APK généré dans : `android/app/build/outputs/apk/debug/app-debug.apk`

### Build APK signé (Production)

1. Créer un keystore :
```bash
keytool -genkey -v -keystore gestion-mco.keystore -alias gestion-mco -keyalg RSA -keysize 2048 -validity 10000
```

2. Dans Android Studio :
   - **Build** → **Generate Signed Bundle / APK**
   - Sélectionner le keystore
   - Choisir **release**

3. APK signé dans : `android/app/build/outputs/apk/release/app-release.apk`

### Distribution APK

**Option 1 : Partage direct**
- Partager le fichier `.apk` via Google Drive, Telegram, etc.
- Utilisateurs doivent activer "Sources inconnues" sur Android

**Option 2 : Google Play Store**
1. Créer un compte développeur Google Play (25$ one-time)
2. Créer une application
3. Uploader l'APK signé
4. Publier

**Option 3 : F-Droid / APKPure**
- Plateformes alternatives pour distribuer des APK

---

## 5️⃣ GITHUB PAGES (Web)

### Configuration GitHub Actions

Créer `.github/workflows/deploy-github-pages.yml` :

```yaml
name: Deploy to GitHub Pages

on:
  push:
    branches:
      - main

permissions:
  contents: read
  pages: write
  id-token: write

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node
        uses: actions/setup-node@v3
        with:
          node-version: '20'
      
      - name: Install dependencies
        run: npm install
      
      - name: Build
        run: npm run build
        env:
          VITE_SUPABASE_URL: ${{ secrets.VITE_SUPABASE_URL }}
          VITE_SUPABASE_ANON_KEY: ${{ secrets.VITE_SUPABASE_ANON_KEY }}
          VITE_GROQ_API_KEY: ${{ secrets.VITE_GROQ_API_KEY }}
          VITE_GOOGLE_CLIENT_ID: ${{ secrets.VITE_GOOGLE_CLIENT_ID }}
      
      - name: Setup Pages
        uses: actions/configure-pages@v3
      
      - name: Upload artifact
        uses: actions/upload-pages-artifact@v2
        with:
          path: './dist'
      
      - name: Deploy to GitHub Pages
        id: deployment
        uses: actions/deploy-pages@v2
```

### Configuration GitHub Repository

1. **Settings** → **Pages**
2. **Source** : GitHub Actions
3. **Ajouter les secrets** dans **Settings** → **Secrets and variables** → **Actions** :
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_GROQ_API_KEY`
   - `VITE_GOOGLE_CLIENT_ID`

### Déploiement

```bash
git add .
git commit -m "feat: Deploy to GitHub Pages"
git push origin main
```

**URL** : `https://[username].github.io/[repo-name]/`

### Configuration base path (si nécessaire)

Si l'app est dans un sous-dossier, modifier `vite.config.ts` :
```typescript
export default defineConfig({
  base: '/gestion-mco/',
  // ...
})
```

---

## 🔐 VARIABLES D'ENVIRONNEMENT (Toutes plateformes)

À configurer sur **chaque plateforme** :

```env
# Supabase
VITE_SUPABASE_URL=https://pqfatdcrzmvqlolnmxkb.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# Groq AI
VITE_GROQ_API_KEY=gsk_...

# Google OAuth
VITE_GOOGLE_CLIENT_ID=...

# Autres
VITE_COPILOTKIT_ENABLED=false
```

---

## 📊 COMPARAISON DES PLATEFORMES

### Web (Vercel / Cloudflare / GitHub Pages)

| Critère | Vercel | Cloudflare Pages | GitHub Pages |
|---|---|---|---|
| **Vitesse** | ⚡⚡⚡ | ⚡⚡⚡ | ⚡⚡ |
| **CDN Global** | ✅ | ✅ | ✅ |
| **HTTPS Auto** | ✅ | ✅ | ✅ |
| **Domaine custom** | ✅ | ✅ | ✅ |
| **Gratuit** | ✅ (limite) | ✅ (illimité) | ✅ |
| **Build time** | ~2 min | ~2 min | ~3 min |

**Recommandation** : **Cloudflare Pages** (gratuit illimité, très rapide)

### Desktop (Electron)

**Avantages** :
- ✅ Fonctionne offline
- ✅ Accès système de fichiers
- ✅ Pas besoin de navigateur
- ✅ Auto-update possible

**Inconvénients** :
- ❌ Fichier volumineux (~150 MB)
- ❌ Nécessite installation

### Mobile (Android APK)

**Avantages** :
- ✅ Application native
- ✅ Notifications push
- ✅ Accès caméra/GPS
- ✅ Icône sur écran d'accueil

**Inconvénients** :
- ❌ Nécessite Android Studio
- ❌ Build time long (~10 min)
- ❌ Signature requise pour production

---

## 🚀 DÉPLOIEMENT RAPIDE (Toutes plateformes)

### Script de déploiement automatique

Créer `deploy-all.sh` :

```bash
#!/bin/bash

echo "🚀 Déploiement multi-plateformes"

# 1. Build
echo "📦 Build..."
npm run build

# 2. Vercel
echo "🔷 Déploiement Vercel..."
vercel --prod

# 3. Cloudflare Pages
echo "☁️ Déploiement Cloudflare..."
wrangler pages deploy dist --project-name=gestion-mco-fleet

# 4. GitHub (push)
echo "🐙 Push GitHub..."
git add .
git commit -m "deploy: Multi-platform deployment"
git push origin main

echo "✅ Déploiement terminé !"
echo "📱 Web: Vercel + Cloudflare + GitHub Pages"
echo "💻 Desktop: npm run dist:win"
echo "📱 Mobile: npm run capacitor:build:android"
```

### Utilisation

```bash
chmod +x deploy-all.sh
./deploy-all.sh
```

---

## 🧪 TESTS POST-DÉPLOIEMENT

### Checklist Web (Vercel/Cloudflare/GitHub)

- [ ] ✅ URL accessible
- [ ] ✅ Connexion fonctionne
- [ ] ✅ Véhicules s'affichent
- [ ] ✅ Scanner de Santé IA fonctionne
- [ ] ✅ Google Sheets sync fonctionne
- [ ] ✅ HTTPS activé
- [ ] ✅ Responsive (mobile/tablet)

### Checklist Desktop (Electron)

- [ ] ✅ `.exe` s'installe correctement
- [ ] ✅ Application se lance
- [ ] ✅ Connexion fonctionne
- [ ] ✅ Toutes les fonctionnalités marchent
- [ ] ✅ Icône et nom corrects

### Checklist Mobile (Android)

- [ ] ✅ `.apk` s'installe
- [ ] ✅ Application se lance
- [ ] ✅ Connexion fonctionne
- [ ] ✅ Interface responsive
- [ ] ✅ Caméra/GPS fonctionnent (si utilisés)

---

## 🎯 RECOMMANDATIONS

### Pour le Web
**Déployer sur les 3 plateformes** pour redondance :
1. **Vercel** (principal)
2. **Cloudflare Pages** (backup)
3. **GitHub Pages** (backup)

### Pour Desktop
**Electron** pour Windows, macOS, Linux

### Pour Mobile
**Android APK** + **PWA** (Progressive Web App)

---

## 📝 COMMANDES RÉCAPITULATIVES

```bash
# Web - Vercel
vercel --prod

# Web - Cloudflare Pages
npm run build && wrangler pages deploy dist --project-name=gestion-mco-fleet

# Web - GitHub Pages
git push origin main

# Desktop - Windows
npm run dist:win

# Desktop - macOS
npm run dist:mac

# Desktop - Linux
npm run dist:linux

# Mobile - Android
npm run capacitor:build:android
```

---

**🎉 TOUT EST PRÊT POUR LE DÉPLOIEMENT MULTI-PLATEFORMES !**

Choisis les plateformes que tu veux et lance les commandes correspondantes ! 🚀
