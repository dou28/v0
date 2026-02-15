# 🚀 INSTRUCTIONS DÉPLOIEMENT MANUEL

**Problème** : Les commandes automatiques ont échoué  
**Solution** : Déploiement manuel étape par étape

---

## ⚡ DÉPLOIEMENT RAPIDE (Script automatique)

### Option 1 : Utiliser le script batch

```bash
# Double-cliquer sur le fichier ou lancer dans le terminal :
deploy-all.bat
```

Ce script va :
1. ✅ Nettoyer les anciens builds
2. ✅ Builder l'application
3. ✅ Déployer sur Vercel
4. ✅ Déployer sur Cloudflare
5. ✅ Push sur GitHub
6. ✅ Builder Electron Windows

---

## 📋 DÉPLOIEMENT MANUEL (Étape par étape)

### 1️⃣ NETTOYER ET BUILDER

```bash
# Nettoyer
npm run clean

# Builder
npm run build
```

**Vérification** : Le dossier `dist/` doit être créé avec `index.html` dedans
```bash
dir dist\index.html
```

---

### 2️⃣ VERCEL

```bash
# Se connecter (première fois seulement)
vercel login

# Déployer
vercel --prod
```

**Vérification** :
- URL affichée dans le terminal (ex: `https://gestion-mco.vercel.app`)
- Ou vérifier sur https://vercel.com/dashboard

**Si erreur** :
```bash
# Voir les logs
vercel logs

# Réessayer
vercel --prod --force
```

---

### 3️⃣ CLOUDFLARE PAGES

```bash
# Installer Wrangler (première fois seulement)
npm install -g wrangler

# Se connecter (première fois seulement)
wrangler login

# Déployer
wrangler pages deploy dist --project-name=gestion-mco-fleet
```

**Vérification** :
- URL affichée dans le terminal
- Ou vérifier sur https://dash.cloudflare.com/

**Si erreur "project not found"** :
```bash
# Créer le projet d'abord
wrangler pages project create gestion-mco-fleet

# Puis déployer
wrangler pages deploy dist --project-name=gestion-mco-fleet
```

---

### 4️⃣ GITHUB + GITHUB PAGES

```bash
# Ajouter les fichiers
git add .

# Commit
git commit -m "deploy: Multi-platform deployment"

# Push
git push origin main
```

**Vérification** :
- Aller sur GitHub → Onglet "Actions"
- Vérifier que le workflow "Deploy to GitHub Pages" est en cours
- URL : `https://[username].github.io/[repo-name]/`

**Si erreur push** :
```bash
# Forcer le push
git push origin main --force
```

---

### 5️⃣ ELECTRON WINDOWS (.exe)

```bash
# Build Windows
npm run dist:win
```

**Temps** : ~5-10 minutes

**Vérification** :
```bash
# Vérifier le fichier .exe
dir release\*.exe
```

**Fichier généré** : `release/Gestion D'entreprises Setup 0.1.65.exe`

**Si erreur** :
```bash
# Nettoyer et réessayer
npm run clean
npm run build
npm run dist:win
```

---

### 6️⃣ ANDROID APK

```bash
# Synchroniser avec Android
npm run capacitor:sync

# Ouvrir Android Studio
npm run capacitor:open:android
```

**Dans Android Studio** :
1. Attendre que Gradle finisse de synchroniser
2. **Build** → **Build Bundle(s) / APK(s)** → **Build APK(s)**
3. Attendre ~10 minutes
4. APK dans : `android/app/build/outputs/apk/debug/app-debug.apk`

---

## 🔍 VÉRIFICATIONS POST-DÉPLOIEMENT

### Vercel
```bash
# Lister les déploiements
vercel ls

# Voir les logs
vercel logs

# Ouvrir dans le navigateur
vercel open
```

### Cloudflare
```bash
# Lister les déploiements
wrangler pages deployment list --project-name=gestion-mco-fleet
```

### GitHub
- Aller sur https://github.com/[username]/[repo]/actions
- Vérifier le workflow "Deploy to GitHub Pages"

### Electron
```bash
# Vérifier le fichier
dir release\*.exe

# Tester l'installation
start release\Gestion*.exe
```

---

## 🐛 DÉPANNAGE

### Erreur : "Build failed"
```bash
# Nettoyer complètement
npm run clean
rmdir /s /q node_modules
npm install
npm run build
```

### Erreur : "Vercel not found"
```bash
# Installer Vercel CLI
npm install -g vercel

# Vérifier l'installation
vercel --version
```

### Erreur : "Wrangler not found"
```bash
# Installer Wrangler
npm install -g wrangler

# Vérifier l'installation
wrangler --version
```

### Erreur : "Git push rejected"
```bash
# Vérifier le statut
git status

# Forcer le push (attention !)
git push origin main --force
```

### Erreur : "Electron build failed"
```bash
# Vérifier Node.js version (doit être 20+)
node --version

# Nettoyer et réessayer
npm run clean
npm install
npm run dist:win
```

---

## 📊 CHECKLIST COMPLÈTE

### Avant de déployer
- [ ] ✅ Node.js 20+ installé
- [ ] ✅ Git configuré
- [ ] ✅ Vercel CLI installé (`npm install -g vercel`)
- [ ] ✅ Wrangler CLI installé (`npm install -g wrangler`)
- [ ] ✅ Variables d'environnement configurées sur chaque plateforme

### Déploiements
- [ ] ✅ Build réussi (`npm run build`)
- [ ] ✅ Vercel déployé (`vercel --prod`)
- [ ] ✅ Cloudflare déployé (`wrangler pages deploy`)
- [ ] ✅ GitHub push réussi (`git push`)
- [ ] ✅ Electron .exe créé (`npm run dist:win`)
- [ ] ✅ Android APK créé (Android Studio)

### Vérifications
- [ ] ✅ URL Vercel accessible
- [ ] ✅ URL Cloudflare accessible
- [ ] ✅ URL GitHub Pages accessible
- [ ] ✅ Fichier .exe fonctionne
- [ ] ✅ APK s'installe sur Android

---

## 🎯 ORDRE RECOMMANDÉ

1. **Build** → `npm run build`
2. **Vercel** → `vercel --prod`
3. **Cloudflare** → `wrangler pages deploy`
4. **GitHub** → `git push origin main`
5. **Electron** → `npm run dist:win` (en parallèle)
6. **Android** → Android Studio (en parallèle)

---

## 🔐 VARIABLES D'ENVIRONNEMENT

À configurer sur **chaque plateforme** :

### Vercel
Dashboard → Settings → Environment Variables

### Cloudflare
Dashboard → Pages → Settings → Environment variables

### GitHub
Repository → Settings → Secrets and variables → Actions

**Variables à ajouter** :
```env
VITE_SUPABASE_URL=https://pqfatdcrzmvqlolnmxkb.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
VITE_GROQ_API_KEY=gsk_...
VITE_GOOGLE_CLIENT_ID=...
VITE_COPILOTKIT_ENABLED=false
```

---

## 📝 COMMANDES RAPIDES

```bash
# Tout en une fois (utiliser le script)
deploy-all.bat

# Ou manuellement :
npm run clean && npm run build
vercel --prod
wrangler pages deploy dist --project-name=gestion-mco-fleet
git add . && git commit -m "deploy" && git push origin main
npm run dist:win
```

---

**🎉 PRÊT POUR LE DÉPLOIEMENT !**

Utilise le script `deploy-all.bat` ou suis les étapes manuelles ci-dessus. 🚀

**Temps estimé total** : 10-15 minutes pour tout déployer
