# 🚀 INSTRUCTIONS DE DÉPLOIEMENT

**Date** : 7 Février 2026, 00:10  
**Application** : Gestion MCO - Fleet Management Dashboard

---

## ✅ PRÉPARATION COMPLÉTÉE

### Fichiers créés
1. ✅ `netlify.toml` - Configuration Netlify
2. ✅ Build réussi (`npm run build`)

### Configuration Netlify (`netlify.toml`)
```toml
[build]
  command = "npm run build"
  publish = "dist"

[build.environment]
  NODE_VERSION = "20"

[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200
```

---

## 📋 MÉTHODES DE DÉPLOIEMENT

### Option 1 : Netlify CLI (Recommandé)

#### 1. Installer Netlify CLI
```bash
npm install -g netlify-cli
```

#### 2. Se connecter à Netlify
```bash
netlify login
```

#### 3. Initialiser le site (première fois)
```bash
netlify init
```

Répondre aux questions :
- **What would you like to do?** → Create & configure a new site
- **Team** → Choisir ton équipe Netlify
- **Site name** → `gestion-mco-fleet` (ou autre nom unique)
- **Build command** → `npm run build`
- **Publish directory** → `dist`

#### 4. Déployer en production
```bash
netlify deploy --prod
```

---

### Option 2 : Netlify Dashboard (Interface Web)

#### 1. Aller sur Netlify
https://app.netlify.com/

#### 2. Créer un nouveau site
- Cliquer sur **"Add new site"** → **"Deploy manually"**

#### 3. Glisser-déposer le dossier `dist`
- Aller dans le dossier du projet
- Glisser le dossier `dist` dans la zone de dépôt Netlify

#### 4. Configurer les variables d'environnement
- Aller dans **Site settings** → **Environment variables**
- Ajouter toutes les variables nécessaires :
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_ANON_KEY`
  - `VITE_GROQ_API_KEY`
  - `VITE_GOOGLE_CLIENT_ID`
  - Etc.

---

### Option 3 : Git + Netlify (Déploiement Continu)

#### 1. Pousser le code sur GitHub/GitLab
```bash
git add .
git commit -m "feat: Add deployment config and all features"
git push origin main
```

#### 2. Connecter à Netlify
- Aller sur https://app.netlify.com/
- Cliquer sur **"Add new site"** → **"Import an existing project"**
- Choisir **GitHub** ou **GitLab**
- Sélectionner le repository
- Configurer :
  - **Build command** : `npm run build`
  - **Publish directory** : `dist`
  - **Node version** : `20`

#### 3. Ajouter les variables d'environnement
- Dans **Site settings** → **Environment variables**
- Ajouter toutes les variables `.env`

---

## 🔐 VARIABLES D'ENVIRONNEMENT REQUISES

Copier depuis ton fichier `.env` local :

```env
# Supabase
VITE_SUPABASE_URL=https://pqfatdcrzmvqlolnmxkb.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# Groq AI
VITE_GROQ_API_KEY=gsk_...

# Google OAuth
VITE_GOOGLE_CLIENT_ID=...

# Autres (si nécessaire)
VITE_COPILOTKIT_ENABLED=false
```

**⚠️ IMPORTANT** : Ne jamais commiter le fichier `.env` dans Git !

---

## 🧪 VÉRIFICATIONS AVANT DÉPLOIEMENT

### 1. Build local réussi
```bash
npm run build
```
✅ Doit créer le dossier `dist` sans erreurs

### 2. Preview local
```bash
npm run preview
```
✅ Doit ouvrir l'app sur http://localhost:4173

### 3. Variables d'environnement
✅ Vérifier que toutes les variables sont définies

### 4. Supabase accessible
✅ Vérifier que l'URL Supabase est accessible depuis internet

---

## 📊 APRÈS LE DÉPLOIEMENT

### 1. Tester l'application
- Ouvrir l'URL Netlify (ex: https://gestion-mco-fleet.netlify.app)
- Tester la connexion
- Tester les fonctionnalités principales :
  - ✅ Connexion utilisateur
  - ✅ Affichage véhicules
  - ✅ Scanner de Santé IA
  - ✅ Google Sheets sync
  - ✅ Telegram Bot (si activé)

### 2. Configurer le domaine personnalisé (optionnel)
- Dans Netlify : **Domain settings** → **Add custom domain**
- Ajouter ton domaine (ex: `fleet.marchand-co.fr`)
- Configurer les DNS selon les instructions Netlify

### 3. Activer HTTPS
✅ Netlify active automatiquement HTTPS avec Let's Encrypt

### 4. Configurer les redirections Supabase
- Dans Supabase Dashboard → **Authentication** → **URL Configuration**
- Ajouter l'URL Netlify dans **Site URL** et **Redirect URLs**

---

## 🔄 DÉPLOIEMENTS FUTURS

### Déploiement automatique (si Git connecté)
```bash
git add .
git commit -m "feat: New feature"
git push origin main
```
→ Netlify déploie automatiquement !

### Déploiement manuel
```bash
npm run build
netlify deploy --prod
```

---

## 🐛 DÉPANNAGE

### Erreur : "Command failed"
- Vérifier que `npm run build` fonctionne localement
- Vérifier les variables d'environnement

### Erreur : "Page not found"
- Vérifier que `netlify.toml` contient les redirections
- Vérifier que `publish = "dist"` est correct

### Erreur : "Supabase connection failed"
- Vérifier que `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY` sont définis
- Vérifier que Supabase est accessible depuis internet

### Erreur : "Build timeout"
- Augmenter le timeout dans Netlify settings
- Optimiser le build (supprimer dépendances inutiles)

---

## 📝 COMMANDES UTILES

```bash
# Build local
npm run build

# Preview local
npm run preview

# Déployer sur Netlify (draft)
netlify deploy

# Déployer sur Netlify (production)
netlify deploy --prod

# Voir les logs de build
netlify logs

# Ouvrir le dashboard Netlify
netlify open

# Lister les sites
netlify sites:list
```

---

## 🎯 CHECKLIST FINALE

Avant de déployer en production :

- [ ] ✅ Build local réussi (`npm run build`)
- [ ] ✅ Preview local testé (`npm run preview`)
- [ ] ✅ Variables d'environnement configurées
- [ ] ✅ `netlify.toml` créé
- [ ] ✅ Supabase accessible
- [ ] ✅ Groq API key valide
- [ ] ✅ Google OAuth configuré
- [ ] ✅ Scripts SQL exécutés sur Supabase
- [ ] ✅ Toutes les fonctionnalités testées localement

---

**🚀 PRÊT POUR LE DÉPLOIEMENT !**

Choisis une méthode ci-dessus et lance le déploiement. Toutes les corrections (dates 1905, texte invisible, erreurs React) sont déjà appliquées et prêtes pour la production ! 🎉
