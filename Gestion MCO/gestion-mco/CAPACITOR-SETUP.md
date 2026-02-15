# 📱 Guide d'installation et configuration Capacitor

Ce guide explique comment utiliser Capacitor pour créer des applications mobiles Android et iOS à partir de votre application web.

## 🚀 Installation

### 1. Installer les dépendances

```bash
npm install
```

Les dépendances Capacitor sont déjà dans `package.json` :
- `@capacitor/cli` : Outil en ligne de commande
- `@capacitor/core` : Bibliothèque principale

### 2. Initialiser Capacitor (si pas déjà fait)

```bash
npm run capacitor:init
```

Cette commande vous demandera :
- **App name** : FleetManager Pro
- **App ID** : com.gestion.entreprises (déjà configuré dans `capacitor.config.ts`)

## 📱 Préparer la version Android

### 1. Ajouter la plateforme Android

```bash
npm run capacitor:add:android
```

### 2. Synchroniser les fichiers web avec Android

```bash
npm run capacitor:sync
```

Cette commande :
- Copie les fichiers de `dist/` vers `android/app/src/main/assets/public/`
- Met à jour la configuration Android

### 3. Ouvrir le projet dans Android Studio

```bash
npm run capacitor:open:android
```

### 4. Build et déploiement Android

Dans Android Studio :
1. Connecter un appareil Android ou lancer un émulateur
2. Cliquer sur "Run" (▶️) pour builder et installer l'app

**Ou depuis la ligne de commande :**
```bash
cd android
./gradlew assembleDebug  # Build debug
./gradlew assembleRelease # Build release (nécessite signature)
```

## 🍎 Préparer la version iOS (macOS requis)

### 1. Ajouter la plateforme iOS

```bash
npm run capacitor:add:ios
```

### 2. Synchroniser les fichiers web avec iOS

```bash
npm run capacitor:sync
```

### 3. Ouvrir le projet dans Xcode

```bash
npm run capacitor:open:ios
```

### 4. Build et déploiement iOS

Dans Xcode :
1. Sélectionner un simulateur ou appareil iOS
2. Cliquer sur "Run" (▶️)

## 🔄 Workflow de développement

### Après chaque modification du code web

```bash
# 1. Builder l'application web
npm run build

# 2. Synchroniser avec les plateformes natives
npm run capacitor:sync

# 3. Ouvrir dans Android Studio ou Xcode pour tester
npm run capacitor:open:android
# ou
npm run capacitor:open:ios
```

### Commandes rapides

- `npm run capacitor:sync` : Synchronise `dist/` vers Android/iOS
- `npm run capacitor:copy` : Copie uniquement les fichiers (sans mise à jour native)
- `npm run capacitor:update` : Met à jour les dépendances Capacitor natives
- `npm run capacitor:build:android` : Build + Sync + Open Android Studio
- `npm run capacitor:build:ios` : Build + Sync + Open Xcode

## ⚙️ Configuration

Le fichier `capacitor.config.ts` contient toute la configuration :

- **appId** : `com.gestion.entreprises`
- **appName** : `FleetManager Pro`
- **webDir** : `dist` (dossier de build Vite)
- **server** : Configuration du serveur (développement/production)

## 📝 Notes importantes

1. **Base path** : Pour Capacitor, Vite doit utiliser `base: './'` (pas `/`). Le build pour Capacitor se fait automatiquement avec cette base.

2. **Icons** : Les icônes PWA (`icon-192.png`, `icon-512.png`) seront utilisées pour l'app mobile. Assurez-vous qu'elles existent dans `public/`.

3. **Service Worker** : Le service worker PWA (`sw.js`) fonctionne aussi dans Capacitor.

4. **Permissions** : Pour accéder à des fonctionnalités natives (caméra, GPS, etc.), vous devrez ajouter les plugins Capacitor correspondants :
   ```bash
   npm install @capacitor/camera
   npm install @capacitor/geolocation
   npx cap sync
   ```

## 🐛 Dépannage

### Erreur "webDir does not exist"
```bash
npm run build
npm run capacitor:sync
```

### Les modifications web ne s'affichent pas
```bash
npm run build
npm run capacitor:sync
# Puis re-build dans Android Studio / Xcode
```

### Plugin Capacitor non reconnu
```bash
npm run capacitor:sync
```
