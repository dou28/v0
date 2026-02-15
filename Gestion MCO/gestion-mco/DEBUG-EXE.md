# 🔍 Diagnostic - Fichier .exe ne s'ouvre pas

## Problèmes possibles

1. **Fichier dist/index.html manquant** - Le build Vite n'a pas créé le dossier dist
2. **Fichier preload.js manquant** - Le preload n'est pas inclus dans le package
3. **Erreur silencieuse** - L'application crash au démarrage sans message

## Solutions

### 1. Vérifier que le build a réussi

```powershell
cd "Gestion MCO\gestion-mco"
npm run build
```

Vérifiez que le dossier `dist` existe et contient `index.html`

### 2. Vérifier les logs Electron

Les logs sont dans :
- Windows : `%APPDATA%\Gestion D'entreprises\logs\`

Ouvrez le fichier de log le plus récent pour voir les erreurs.

### 3. Lancer l'exe avec la console

Créez un fichier `DEBUG-EXE.bat` dans le dossier DISTRIBUTION :

```batch
@echo off
cd /d "%~dp0"
"Gestion D'entreprises - Bureau.exe" --enable-logging
pause
```

Cela affichera les erreurs dans la console.

### 4. Vérifier les fichiers requis

Le fichier .exe a besoin de :
- `dist/index.html`
- `preload.js`
- `electron-main.js`
- `package.json`

Vérifiez qu'ils sont tous dans le package Electron.
