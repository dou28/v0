# 🚀 DÉPLOIEMENT TOUTES PLATEFORMES

> **Déploie automatiquement sur : GitHub (→ Vercel auto), APK, .exe**

---

## ⚡ Déploiement Rapide (Tout en une commande)

```powershell
.\deploy.ps1
```

Cette commande va :
1. ✅ Build l'application
2. ✅ Commit et push sur GitHub (Vercel déploie automatiquement)
3. ✅ Compiler le .exe Windows
4. ✅ Préparer l'APK Android

**Note :** Vercel est lié à GitHub et se déploie automatiquement à chaque push.

---

## 🎯 Options Disponibles

### Déploiement Sélectif

```powershell
# Uniquement GitHub (Vercel auto)
.\deploy.ps1 -SkipAPK -SkipEXE

# Uniquement .exe
.\deploy.ps1 -SkipGitHub -SkipAPK

# Uniquement APK
.\deploy.ps1 -SkipGitHub -SkipEXE

# Sauter les tests
.\deploy.ps1 -SkipTests

# Message de commit personnalisé
.\deploy.ps1 -GitCommitMessage "Fix: Correction bug véhicules"
```

---

## 📋 Prérequis par Plateforme

### GitHub
- ✅ Git installé
- ✅ Repository GitHub créé
- ✅ Remote configuré : `git remote add origin https://github.com/USER/REPO.git`

### Vercel (Automatique via GitHub)
- ✅ Compte Vercel
- ✅ Projet Vercel lié à votre repository GitHub
- ✅ Variables d'environnement configurées dans Vercel Dashboard
- ⚠️ **Pas besoin de Vercel CLI** - Le déploiement se fait automatiquement via GitHub

### .exe (Windows)
- ✅ Node.js 20+
- ✅ Electron Builder installé (automatique via script)
- ⚠️ **Temps de compilation : 2-5 minutes**

### APK (Android)
- ✅ Android Studio installé
- ✅ Capacitor configuré (automatique via script)
- ⚠️ **Compilation finale dans Android Studio**

---

## 🔧 Configuration Initiale

### 1. GitHub

```powershell
# Si pas encore fait
git init
git branch -M main
git remote add origin https://github.com/VOTRE_USER/VOTRE_REPO.git
```

### 2. Vercel (Configuration via Dashboard)

1. Allez sur https://vercel.com
2. Importez votre repository GitHub
3. Configurez les variables d'environnement dans le Dashboard Vercel

### 3. Variables d'Environnement Vercel

Dans Vercel Dashboard → Settings → Environment Variables :

```env
VITE_SUPABASE_URL=https://pqfatdcrzmvqlolnmxkb.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### 4. Android Studio (pour APK)

1. Installer Android Studio : https://developer.android.com/studio
2. Configurer le SDK Android
3. Le script ouvrira automatiquement Android Studio

---

## 📦 Résultats

### GitHub
- ✅ Code poussé sur `main`
- ✅ Historique des commits disponible
- ✅ **Vercel déploie automatiquement** à chaque push

### Vercel (Automatique)
- ✅ Application web accessible : `https://votre-app.vercel.app`
- ✅ Déploiement automatique déclenché par le push GitHub

### .exe
- ✅ Fichier : `Gestion MCO/gestion-mco/release/Gestion D'entreprises Setup.exe`
- ✅ Version portable : `release/win-unpacked/Gestion D'entreprises.exe`

### APK
- ✅ Projet Android dans : `Gestion MCO/gestion-mco/android/`
- ✅ Compiler dans Android Studio : Build > Build APK(s)
- ✅ APK généré : `android/app/build/outputs/apk/debug/app-debug.apk`

---

## 🐛 Dépannage

### Erreur : "Git remote not configured"
```powershell
git remote add origin https://github.com/VOTRE_USER/VOTRE_REPO.git
```

### Erreur : "Vercel deployment failed"
- Vérifiez que votre projet GitHub est bien lié à Vercel
- Vérifiez les variables d'environnement dans Vercel Dashboard
- Le déploiement se fait automatiquement, pas besoin de CLI

### Erreur : "Electron Builder failed"
```powershell
cd "Gestion MCO\gestion-mco"
npm install --save-dev electron electron-builder
```

### Erreur : "Capacitor not found"
```powershell
cd "Gestion MCO\gestion-mco"
npm install @capacitor/core @capacitor/cli
npx cap init
```

---

## ✅ Checklist Post-Déploiement

- [ ] **GitHub** : Code visible sur le repository
- [ ] **Vercel** : Application web accessible (déployée automatiquement)
- [ ] **.exe** : Installateur testé sur Windows
- [ ] **APK** : APK compilé et testé sur Android
- [ ] **Diagnostic Center** : Fonctionne sur toutes les plateformes
- [ ] **Tests CRUD** : Passent sur toutes les plateformes

---

## 🎯 Commandes Rapides

```powershell
# Déploiement complet
.\deploy.ps1

# Uniquement web (GitHub → Vercel auto)
.\deploy.ps1 -SkipAPK -SkipEXE

# Uniquement desktop (.exe)
.\deploy.ps1 -SkipGitHub -SkipAPK

# Uniquement mobile (APK)
.\deploy.ps1 -SkipGitHub -SkipEXE
```

---

**✅ Prêt à déployer partout !** 🚀
