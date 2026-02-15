# 🚀 Guide de Compilation .EXE - Gestion MCO

> **Version:** 1.0.0  
> **Date:** 9 janvier 2026

---

## 📋 Prérequis

- ✅ Node.js 20+ installé
- ✅ npm 10+ installé
- ✅ Compte Supabase configuré
- ✅ Tous les scripts SQL exécutés

---

## 🔧 Étape 1 : Vérification finale

### 1.1 Exécuter les derniers scripts SQL

```bash
# Dans votre dashboard Supabase, exécutez :
supabase-scripts/add-user-profile-fields.sql
```

### 1.2 Vérifier le fichier .env

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_ANON_KEY
```

---

## 📦 Étape 2 : Installer Electron

```bash
cd "Gestion MCO/gestion-mco"
npm install --save-dev electron electron-builder
```

---

## ⚙️ Étape 3 : Créer electron.js

Créez le fichier `Gestion MCO/gestion-mco/electron.js` :

```javascript
const { app, BrowserWindow } = require('electron');
const path = require('path');
const isDev = !app.isPackaged;

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1024,
    minHeight: 768,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      webSecurity: true,
    },
    frame: true,
    backgroundColor: '#0f172a',
    show: false,
    icon: path.join(__dirname, 'public/icon.png')
  });

  // Afficher la fenêtre quand elle est prête
  win.once('ready-to-show', () => {
    win.show();
  });

  // Charger l'application
  if (isDev) {
    win.loadURL('http://localhost:5173');
    win.webContents.openDevTools();
  } else {
    win.loadFile(path.join(__dirname, 'dist/index.html'));
  }

  // Empêcher l'ouverture de nouvelles fenêtres
  win.webContents.setWindowOpenHandler(({ url }) => {
    require('electron').shell.openExternal(url);
    return { action: 'deny' };
  });
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// Gérer les erreurs non capturées
process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
});
```

---

## 📝 Étape 4 : Modifier package.json

Modifiez `Gestion MCO/gestion-mco/package.json` :

```json
{
  "name": "gestion-mco",
  "version": "1.0.0",
  "main": "electron.js",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview",
    "electron:dev": "concurrently \"npm run dev\" \"wait-on http://localhost:5173 && electron .\"",
    "electron:build": "npm run build && electron-builder",
    "postinstall": "electron-builder install-app-deps"
  },
  "build": {
    "appId": "com.marchand.gestion-mco",
    "productName": "Gestion MCO",
    "directories": {
      "buildResources": "public",
      "output": "release"
    },
    "files": [
      "dist/**/*",
      "electron.js",
      "package.json",
      "node_modules/**/*"
    ],
    "win": {
      "target": [
        {
          "target": "nsis",
          "arch": ["x64"]
        }
      ],
      "icon": "public/icon.png"
    },
    "nsis": {
      "oneClick": false,
      "allowToChangeInstallationDirectory": true,
      "createDesktopShortcut": true,
      "createStartMenuShortcut": true,
      "shortcutName": "Gestion MCO"
    }
  },
  "devDependencies": {
    "@types/node": "^20.10.0",
    "@types/react": "^19.2.7",
    "@types/react-dom": "^19.2.3",
    "@vitejs/plugin-react-swc": "^3.10.2",
    "autoprefixer": "^10.4.23",
    "concurrently": "^8.2.2",
    "electron": "^28.0.0",
    "electron-builder": "^24.9.1",
    "postcss": "^8.5.6",
    "tailwindcss": "^4.1.18",
    "typescript": "^5.9.3",
    "vite": "6.3.5",
    "wait-on": "^7.2.0"
  }
}
```

---

## 🖼️ Étape 5 : Créer une icône

Placez une icône PNG dans `Gestion MCO/gestion-mco/public/icon.png`

**Dimensions recommandées:** 512x512 pixels

---

## 🧪 Étape 6 : Tester en développement

```bash
cd "Gestion MCO/gestion-mco"
npm install concurrently wait-on
npm run electron:dev
```

Vérifiez que :
- [ ] L'application s'ouvre dans une fenêtre Electron
- [ ] La connexion fonctionne
- [ ] Les données se chargent depuis Supabase
- [ ] Toutes les fonctionnalités marchent

---

## 🏗️ Étape 7 : Build de production

```bash
npm run electron:build
```

**Durée:** 2-5 minutes selon votre machine

**Output:** `Gestion MCO/gestion-mco/release/Gestion MCO Setup.exe`

---

## 📦 Résultat

```
release/
├── Gestion MCO Setup.exe        ← Installateur
├── win-unpacked/                ← Version portable
│   └── Gestion MCO.exe
└── builder-debug.yml
```

---

## 🎯 Installation

### Sur votre machine
Double-cliquez sur `Gestion MCO Setup.exe`

### Sur d'autres machines
1. Copiez `Gestion MCO Setup.exe`
2. Installez sur chaque poste
3. ⚠️ **Chaque utilisateur doit avoir accès à Internet** pour se connecter à Supabase

---

## 🔐 Sécurité

### ✅ Bonnes pratiques appliquées

1. **Credentials Supabase** : Stockées dans l'app, protégées par Electron
2. **HTTPS** : Toutes les communications avec Supabase sont chiffrées
3. **RLS Supabase** : Chaque utilisateur ne voit que ses données
4. **Sessions** : Gérées de manière sécurisée par Supabase Auth

### ⚠️ Limitations

- L'application nécessite une connexion Internet
- Les credentials ANON sont dans le build (normal, c'est un client public)
- La sécurité repose sur les politiques RLS Supabase

---

## 🐛 Dépannage

### Erreur : "Electron not found"

```bash
npm install --save-dev electron
```

### Erreur : "Cannot find module electron-builder"

```bash
npm install --save-dev electron-builder
```

### L'application ne se lance pas

1. Vérifiez que le build Vite est complet : `npm run build`
2. Vérifiez que `dist/` contient bien `index.html`
3. Vérifiez les chemins dans `electron.js`

### Erreur de connexion à Supabase

1. Vérifiez le `.env`
2. Vérifiez que l'URL Supabase est correcte
3. Vérifiez que la clé ANON est valide

---

## 📊 Taille du fichier

**Installateur:** ~120-150 MB (inclut Electron + votre app)  
**Installation:** ~300-400 MB sur le disque

---

## 🚀 Distribution

### Option 1 : Partage direct
Partagez `Gestion MCO Setup.exe` via :
- Clé USB
- Réseau local
- Cloud (Google Drive, Dropbox, etc.)

### Option 2 : Serveur de fichiers
Hébergez l'installateur sur :
- Votre serveur web
- GitHub Releases (si projet open source)
- AWS S3 / Cloudflare R2

---

## ✅ Checklist finale

Avant de distribuer, vérifiez :

- [ ] L'application compile sans erreur
- [ ] L'installateur s'exécute correctement
- [ ] La connexion Supabase fonctionne
- [ ] Les dashboards affichent les bonnes données
- [ ] Les formulaires sauvegardent dans Supabase
- [ ] Le changement de mot de passe fonctionne
- [ ] Les thèmes fonctionnent
- [ ] L'icône s'affiche correctement
- [ ] Le raccourci bureau est créé
- [ ] L'entrée dans le menu Démarrer existe

---

## 🎉 Félicitations !

Votre application est maintenant prête à être distribuée en tant qu'application Windows !

**Prochaines étapes :**
1. Testez sur plusieurs machines
2. Recueillez les retours utilisateurs
3. Améliorez selon les besoins

---

## 📞 Support

En cas de problème :
1. Vérifiez les logs de la console DevTools (F12 dans Electron)
2. Vérifiez les logs Supabase
3. Consultez `docs/VERIFICATION-FINALE-EXE.md`

---

**Version:** 1.0.0  
**Build avec ❤️ par Duncan Cordier**
