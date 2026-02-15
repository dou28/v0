# 🔧 Correction Build Vercel - Electron

**Date** : 21 janvier 2026  
**Problème** : Build Vercel échoue à cause d'Electron

---

## ✅ **VÉRIFICATION ACTUELLE**

### **package.json**

✅ **Electron est déjà dans `devDependencies`** (ligne 83) :
```json
"devDependencies": {
  "electron": "^39.2.7",
  "electron-builder": "^26.4.0",
  ...
}
```

✅ **Electron-log et electron-updater sont dans `dependencies`** (lignes 46-47) :
```json
"dependencies": {
  "electron-log": "^5.4.3",
  "electron-updater": "^6.7.3",
  ...
}
```

---

## ⚠️ **PROBLÈME POTENTIEL**

Les packages `electron-log` et `electron-updater` sont dans `dependencies` au lieu de `devDependencies`. Sur Vercel (serveur Linux), ces packages peuvent causer des problèmes car ils dépendent de `electron`.

---

## 🔧 **CORRECTION RECOMMANDÉE**

### **Option 1 : Déplacer vers devDependencies (recommandé)**

Déplacez `electron-log` et `electron-updater` vers `devDependencies` :

```json
{
  "dependencies": {
    // ... autres dépendances (sans electron-log et electron-updater)
  },
  "devDependencies": {
    "electron": "^39.2.7",
    "electron-builder": "^26.4.0",
    "electron-log": "^5.4.3",
    "electron-updater": "^6.7.3",
    // ... autres devDependencies
  }
}
```

### **Option 2 : Ajouter une condition dans le code**

Si vous devez garder ces packages dans `dependencies`, ajoutez des vérifications dans le code :

```typescript
// Dans votre code Electron
if (typeof window !== 'undefined' && (window as any).electron) {
  // Utiliser electron-log et electron-updater
}
```

---

## 📋 **VÉRIFICATION VERCEL**

### **Scripts de build**

Votre `package.json` a déjà un script spécifique pour Vercel :

```json
"scripts": {
  "build:vercel": "npm run clean:vercel && npm run build",
  "clean:vercel": "rm -rf dist node_modules/.vite"
}
```

✅ **C'est correct** - Vercel utilisera `npm run build` qui ne dépend pas d'Electron.

### **vite.config.ts**

Votre configuration Vite est correcte :

```typescript
base: process.env.VERCEL ? '/' : './',
```

✅ **C'est correct** - Le base path s'adapte automatiquement.

---

## 🚀 **ACTIONS À EFFECTUER**

### **1. Déplacer electron-log et electron-updater (si nécessaire)**

Si Vercel échoue encore, déplacez ces packages vers `devDependencies`.

### **2. Vérifier les imports conditionnels**

Assurez-vous que le code Electron n'est pas importé côté serveur :

```typescript
// ✅ BON
if (typeof window !== 'undefined' && (window as any).electron) {
  const { electron } = window as any;
  // Utiliser electron
}

// ❌ MAUVAIS (sera importé côté serveur)
import { app } from 'electron';
```

### **3. Vérifier les fichiers Electron**

Assurez-vous que `electron-main.js` et `preload.js` ne sont pas inclus dans le build Vercel :

```json
"build": {
  "files": [
    "dist/**/*",
    "electron-main.js",  // ⚠️ Ne doit pas être dans le build Vercel
    "preload.js"         // ⚠️ Ne doit pas être dans le build Vercel
  ]
}
```

Vercel ne devrait pas inclure ces fichiers car il ne build que `dist/**/*`.

---

## ✅ **RÉSUMÉ**

- ✅ `electron` est déjà en `devDependencies` (correct)
- ✅ Scripts de build Vercel sont corrects
- ⚠️ `electron-log` et `electron-updater` sont en `dependencies` (à déplacer si problème)
- ✅ Configuration Vite est correcte

**Si le build Vercel échoue encore**, déplacez `electron-log` et `electron-updater` vers `devDependencies`.
