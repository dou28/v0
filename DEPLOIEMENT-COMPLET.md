# 🚀 GUIDE DE DÉPLOIEMENT COMPLET

> **Date:** 25 janvier 2026  
> **Status:** ✅ Prêt pour déploiement

---

## 📋 Checklist Pré-Déploiement

### ✅ 1. Vérifications Locales

```bash
# 1. Tester le build localement
cd "Gestion MCO/gestion-mco"
npm run build

# 2. Vérifier qu'il n'y a pas d'erreurs TypeScript
npm run type-check  # Si disponible

# 3. Tester avec Playwright (optionnel)
npm run test:audit
```

### ✅ 2. Scripts SQL à Exécuter dans Supabase

**⚠️ IMPORTANT:** Exécutez ces scripts dans l'ordre dans Supabase SQL Editor :

1. **Fix RLS Vehicles UPDATE** (si pas déjà fait)
   ```sql
   -- Fichier: supabase-scripts/FIX-RLS-VEHICLES-UPDATE.sql
   ```

2. **Vérifier les politiques RLS**
   ```sql
   -- Lister toutes les politiques
   SELECT tablename, policyname, cmd 
   FROM pg_policies 
   WHERE schemaname = 'public'
   ORDER BY tablename, cmd;
   ```

---

## 🌐 Déploiement Web (Vercel)

### Étape 1 : Configuration Vercel

1. **Connecter le projet à Vercel**
   ```bash
   # Installer Vercel CLI
   npm i -g vercel
   
   # Se connecter
   vercel login
   
   # Lier le projet
   cd "Gestion MCO/gestion-mco"
   vercel link
   ```

2. **Vérifier `vercel.json`**
   - Le fichier doit pointer vers le bon dossier de build
   - Vérifier les variables d'environnement

### Étape 2 : Variables d'Environnement Vercel

Dans le dashboard Vercel, ajoutez ces variables :

```env
# Supabase
VITE_SUPABASE_URL=https://pqfatdcrzmvqlolnmxkb.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBxZmF0ZGNyem12cWxvbG5teGtiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjczNzM2OTcsImV4cCI6MjA4Mjk0OTY5N30.IE2tKnJ9PJLXY60BuRL59uuMwyaesY2SQbE_2oGC2gg

# Google Drive (si utilisé)
VITE_GOOGLE_DRIVE_UPLOAD_URL=https://pqfatdcrzmvqlolnmxkb.supabase.co/functions/v1/google-drive-upload
VITE_GOOGLE_DRIVE_DEFAULT_FOLDER_ID=VOTRE_FOLDER_ID

# R2 (si utilisé)
VITE_R2_ACCESS_KEY_ID=VOTRE_KEY
VITE_R2_SECRET_ACCESS_KEY=VOTRE_SECRET
VITE_R2_BUCKET_NAME=VOTRE_BUCKET
VITE_R2_ENDPOINT=VOTRE_ENDPOINT
```

### Étape 3 : Déployer

```bash
# Déploiement en production
cd "Gestion MCO/gestion-mco"
vercel --prod

# Ou via Git (recommandé)
git push origin main  # Vercel déploiera automatiquement
```

---

## 📱 Déploiement Desktop (Electron)

### Étape 1 : Build Electron

```bash
cd "Gestion MCO/gestion-mco"

# 1. Installer Electron (si pas déjà fait)
npm install --save-dev electron electron-builder

# 2. Build l'application
npm run build

# 3. Compiler en .exe
npm run build:electron  # Si le script existe
# OU
npx electron-builder --win --x64
```

### Étape 2 : Configuration Electron

Vérifier que `electron.js` existe et pointe vers :
- **Dev:** `http://localhost:5173`
- **Prod:** `./dist/index.html`

---

## 🔧 Déploiement Supabase (Edge Functions)

### Étape 1 : Installer Supabase CLI

```bash
npm install -g supabase
```

### Étape 2 : Se Connecter

```bash
supabase login
supabase link --project-ref pqfatdcrzmvqlolnmxkb
```

### Étape 3 : Déployer les Edge Functions

```bash
# Si vous avez des Edge Functions
cd "Gestion MCO/gestion-mco"
supabase functions deploy google-drive-upload  # Exemple
```

### Étape 4 : Vérifier les Secrets

```bash
# Lister les secrets
supabase secrets list

# Ajouter un secret si nécessaire
supabase secrets set GOOGLE_DRIVE_CREDENTIALS="..."
```

---

## 📦 Déploiement Mobile (PWA/Capacitor)

### Étape 1 : Build PWA

```bash
cd "Gestion MCO/gestion-mco"
npm run build

# Le build PWA est dans dist/
```

### Étape 2 : Tester PWA

```bash
npm run preview
# Ouvrir http://localhost:4173
# Tester "Ajouter à l'écran d'accueil"
```

### Étape 3 : Build Android (si Capacitor installé)

```bash
npx cap sync
npx cap open android
# Compiler dans Android Studio
```

---

## ✅ Vérifications Post-Déploiement

### 1. Tests Fonctionnels

- [ ] Connexion utilisateur fonctionne
- [ ] Sélection d'organisation fonctionne
- [ ] CRUD véhicules fonctionne
- [ ] CRUD chauffeurs fonctionne
- [ ] Diagnostic Center s'ouvre et fonctionne
- [ ] Les 4 tests du Diagnostic passent

### 2. Tests de Performance

- [ ] Temps de chargement < 3 secondes
- [ ] Pas d'erreurs dans la console (F12)
- [ ] Les requêtes Supabase répondent rapidement

### 3. Tests de Sécurité

- [ ] Les variables d'environnement ne sont pas exposées
- [ ] Les politiques RLS fonctionnent
- [ ] Les tokens JWT sont valides

---

## 🔄 Déploiement Automatique (CI/CD)

### GitHub Actions

Le fichier `.github/workflows/build-release.yml` devrait :
1. Build l'application
2. Lancer les tests Playwright
3. Déployer sur Vercel (si configuré)

### Vérifier le Workflow

```bash
# Voir les workflows
cat .github/workflows/build-release.yml
```

---

## 🐛 Dépannage

### Erreur : "Build failed"

```bash
# Vérifier les erreurs TypeScript
cd "Gestion MCO/gestion-mco"
npm run type-check

# Vérifier les imports
npm run build 2>&1 | grep -i error
```

### Erreur : "Variables d'environnement manquantes"

- Vérifier que toutes les variables `VITE_*` sont définies
- Vérifier que `.env` existe (local) ou variables Vercel (prod)

### Erreur : "Supabase connection failed"

- Vérifier `VITE_SUPABASE_URL`
- Vérifier `VITE_SUPABASE_ANON_KEY`
- Tester la connexion dans le Diagnostic Center

---

## 📝 Checklist Finale

- [ ] Build local réussi
- [ ] Scripts SQL exécutés dans Supabase
- [ ] Variables d'environnement configurées
- [ ] Déploiement Vercel réussi
- [ ] Tests fonctionnels passent
- [ ] Diagnostic Center fonctionne
- [ ] Pas d'erreurs dans la console
- [ ] Performance acceptable

---

## 🎯 Commandes Rapides

```bash
# Build complet
npm run build

# Déployer sur Vercel
vercel --prod

# Déployer Edge Functions
supabase functions deploy [nom-fonction]

# Tester localement
npm run preview

# Lancer les tests
npm run test:audit
```

---

**✅ Prêt pour le déploiement !**
