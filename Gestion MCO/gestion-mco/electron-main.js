const { app, BrowserWindow, ipcMain } = require('electron');
const { autoUpdater } = require('electron-updater');
const path = require('path');
const isDev = process.env.NODE_ENV === 'development';

let mainWindow;
let quartixWindow = null;

// Configuration de l'auto-updater - Mise à jour silencieuse
autoUpdater.autoDownload = true;
autoUpdater.autoInstallOnAppQuit = false; // Ne pas installer automatiquement pour éviter les boucles de redémarrage

// Désactiver les logs pour rester discret
autoUpdater.logger = require('electron-log');
autoUpdater.logger.transports.file.level = 'error'; // Seulement les erreurs
autoUpdater.logger.transports.console.level = false; // Pas de logs console

function createWindow() {
  // Le preload est TOUJOURS dans __dirname car il est packagé avec l'app
  let preloadPath = path.join(__dirname, 'preload.js');
  
  console.log('[INFO] Preload path:', preloadPath);
  console.log('[INFO] __dirname:', __dirname);
  
  // Vérifier si le fichier existe
  const fs = require('fs');
  let preloadExists = fs.existsSync(preloadPath);
  console.log('[INFO] Preload exists?', preloadExists);
  
  if (!preloadExists) {
    console.error('[ERREUR] PRELOAD.JS INTROUVABLE !');
    console.error('[ERREUR] Chemin teste:', preloadPath);
    // Essayer un chemin alternatif
    const altPreloadPath = path.join(__dirname, '..', 'preload.js');
    if (fs.existsSync(altPreloadPath)) {
      console.log('[INFO] Preload trouve au chemin alternatif:', altPreloadPath);
      preloadPath = altPreloadPath;
      preloadExists = true;
    } else {
      console.error('[ERREUR] Preload introuvable meme au chemin alternatif');
      // Continuer sans preload (l'application peut fonctionner sans)
      preloadPath = undefined;
    }
  }

  // Chercher l'icône (peut être dans build ou à la racine)
  let iconPath = path.join(__dirname, 'build', 'icon.ico');
  if (!fs.existsSync(iconPath)) {
    // Essayer un chemin alternatif
    const altIconPath = path.join(__dirname, '..', 'build', 'icon.ico');
    if (fs.existsSync(altIconPath)) {
      iconPath = altIconPath;
    } else {
      console.log('[ATTENTION] Icone introuvable, utilisation de l\'icone par defaut');
      iconPath = null; // Utiliser l'icône par défaut
    }
  }

  mainWindow = new BrowserWindow({
    width: 1920,
    height: 1080,
    minWidth: 1280,
    minHeight: 720,
    backgroundColor: '#2e1065', // Couleur du gradient violet
    icon: iconPath,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      enableRemoteModule: false,
      preload: preloadExists ? preloadPath : undefined,
      // Permettre les requêtes externes (Supabase)
      webSecurity: true,
      allowRunningInsecureContent: false,
      // Activer les webviews pour QUARTIX
      webviewTag: true,
    },
    frame: true,
    titleBarStyle: 'hidden', // CACHÉE LA BARRE DE TITRE
    titleBarOverlay: {
      color: 'rgba(0, 0, 0, 0)', // Transparent
      symbolColor: '#ffffff', // Boutons blancs
      height: 40
    },
    autoHideMenuBar: true, // MASQUER LA BARRE DE MENU
    show: false, // Ne pas montrer jusqu'à ce que ready-to-show
  });

  // Charger l'application
  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    const distPath = path.join(__dirname, 'dist', 'index.html');
    console.log('[INFO] Chargement de:', distPath);
    
    // Vérifier que le fichier existe
    const fs = require('fs');
    if (!fs.existsSync(distPath)) {
      console.error('[ERREUR] Fichier dist/index.html introuvable !');
      console.error('[ERREUR] Chemin teste:', distPath);
      console.error('[ERREUR] __dirname:', __dirname);
      console.error('[ERREUR] Contenu de __dirname:', fs.readdirSync(__dirname));
      
      // Essayer un chemin alternatif
      const altDistPath = path.join(__dirname, '..', 'dist', 'index.html');
      if (fs.existsSync(altDistPath)) {
        console.log('[INFO] Fichier trouve au chemin alternatif:', altDistPath);
        mainWindow.loadFile(altDistPath);
      } else {
        console.error('[ERREUR] Aucun fichier index.html trouve !');
        mainWindow.loadURL('data:text/html,<h1>Erreur: Fichier dist/index.html introuvable</h1><p>Le build a peut-etre echoue.</p>');
      }
    } else {
      mainWindow.loadFile(distPath);
    }
  }

  // Afficher la fenêtre quand elle est prête
  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
    mainWindow.maximize();
  });

  // Gérer la fermeture de la fenêtre
  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  // Empêcher l'ouverture de nouvelles fenêtres (sauf OAuth)
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    // Permettre les URLs de Supabase, Google OAuth et l'application en dev
    if (
      url.includes('supabase.co') || 
      url.includes('accounts.google.com') ||
      url.includes('googleapis.com') ||
      url.startsWith('http://localhost')
    ) {
      return { 
        action: 'allow',
        overrideBrowserWindowOptions: {
          width: 600,
          height: 700,
          webPreferences: {
            contextIsolation: true,
            nodeIntegration: false,
          }
        }
      };
    }
    return { action: 'deny' };
  });

  // Gérer les erreurs de chargement
  mainWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription, validatedURL) => {
    console.error('[ERREUR] Echec du chargement:', errorCode, errorDescription);
    console.error('[ERREUR] URL:', validatedURL);
    console.error('[ERREUR] __dirname:', __dirname);
    
    // Afficher une page d'erreur
    mainWindow.loadURL('data:text/html,<h1>Erreur de chargement</h1><p>Code: ' + errorCode + '</p><p>Description: ' + errorDescription + '</p><p>Verifiez que le build a reussi.</p>');
  });
  
  // Gérer les erreurs de console
  mainWindow.webContents.on('console-message', (event, level, message) => {
    if (level === 3) { // Error level
      console.error('[RENDERER ERROR]', message);
    }
  });
}

// Événements de l'auto-updater - Mode silencieux (pas de notifications utilisateur)
autoUpdater.on('checking-for-update', () => {
  // Silencieux - pas de log
});

autoUpdater.on('update-available', (info) => {
  // Mise à jour disponible - téléchargement automatique en arrière-plan
  // Envoyer un événement IPC pour notifier le renderer
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('update-available', info);
  }
});

autoUpdater.on('update-not-available', (info) => {
  // Application à jour - silencieux
});

autoUpdater.on('error', (err) => {
  // Seulement les erreurs critiques sont loggées
  console.error('[ERREUR] Erreur mise a jour:', err);
  // Envoyer un événement IPC pour notifier le renderer
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('update-error', err.message);
  }
});

autoUpdater.on('download-progress', (progressObj) => {
  // Téléchargement en arrière-plan - pas de notification
  // L'utilisateur ne voit rien
});

autoUpdater.on('update-downloaded', (info) => {
  // Mise à jour téléchargée - installation au prochain redémarrage MANUEL
  // On n'installe pas automatiquement pour éviter les boucles de redémarrage
  // L'utilisateur devra fermer et rouvrir l'application manuellement pour appliquer la mise à jour
  console.log('[INFO] Mise à jour téléchargée, sera installée au prochain redémarrage manuel');
  // Envoyer un événement IPC pour notifier le renderer
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('update-downloaded', info);
  }
});

// Fonction pour ouvrir Quartix dans une nouvelle fenêtre
function openQuartixWindow(credentials) {
  if (quartixWindow && !quartixWindow.isDestroyed()) {
    quartixWindow.focus();
    return;
  }

  quartixWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    title: 'QUARTIX - Suivi GPS',
    icon: path.join(__dirname, 'build', 'icon.ico'),
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      webSecurity: false, // Désactiver pour permettre l'injection
    },
  });

  quartixWindow.loadURL('https://trackingfr.quartix.com/');

  // Injection des credentials après le chargement
  quartixWindow.webContents.on('did-finish-load', () => {
    console.log('📡 Page Quartix chargée');
    
    if (credentials && credentials.clientId && credentials.username && credentials.password) {
      // Attendre 4 secondes pour que la page soit complètement chargée
      setTimeout(() => {
        const script = `
          (function() {
            console.log('🔍 Début injection Quartix...');
            
            try {
              // Chercher tous les champs input
              const allInputs = document.querySelectorAll('input');
              console.log('Total inputs trouvés:', allInputs.length);
              
              // Filtrer les champs texte et password
              const textInputs = Array.from(allInputs).filter(input => 
                input.type === 'text' || input.type === 'password' || !input.type
              );
              
              console.log('Champs texte/password:', textInputs.length);
              
              if (textInputs.length >= 3) {
                console.log('✅ 3 champs trouvés, injection...');
                
                // Remplir les champs
                textInputs[0].value = '${credentials.clientId}';
                textInputs[1].value = '${credentials.username}';
                textInputs[2].value = '${credentials.password}';
                
                console.log('Champ 1 (ID Client):', textInputs[0].name || textInputs[0].id);
                console.log('Champ 2 (Username):', textInputs[1].name || textInputs[1].id);
                console.log('Champ 3 (Password):', textInputs[2].name || textInputs[2].id);
                
                // Déclencher tous les événements possibles
                textInputs.forEach((field, index) => {
                  field.focus();
                  field.dispatchEvent(new Event('input', { bubbles: true }));
                  field.dispatchEvent(new Event('change', { bubbles: true }));
                  field.dispatchEvent(new Event('blur', { bubbles: true }));
                  field.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true }));
                  console.log('✅ Champ', index + 1, 'rempli et événements déclenchés');
                });
                
                console.log('🎉 INJECTION TERMINÉE !');
              } else {
                console.warn('⚠️ Pas assez de champs trouvés (besoin de 3, trouvé', textInputs.length, ')');
                console.log('Inputs disponibles:', allInputs);
              }
            } catch (error) {
              console.error('❌ Erreur injection:', error);
            }
          })();
        `;
        
        quartixWindow.webContents.executeJavaScript(script)
          .then(() => console.log('✅ Script d\'injection exécuté'))
          .catch(err => console.error('❌ Erreur exécution script:', err));
      }, 4000); // Augmenté à 4 secondes
    }
  });

  quartixWindow.on('closed', () => {
    quartixWindow = null;
  });
}

// Créer la fenêtre quand Electron est prêt
app.whenReady().then(async () => {
  console.log('[INFO] Application Electron demarree');
  console.log('[INFO] Mode dev:', isDev);
  console.log('[INFO] App path:', app.getAppPath());
  console.log('[INFO] User data path:', app.getPath('userData'));
  console.log('[INFO] Resources path:', process.resourcesPath || 'non defini');
  
  // Fix pour l'erreur ICU - Vérifier que les fichiers sont accessibles
  if (process.platform === 'win32') {
    const fs = require('fs');
    const resourcesPath = process.resourcesPath || path.join(__dirname, '..', 'resources');
    const icuPath = path.join(resourcesPath, 'icudtl.dat');
    console.log('[INFO] Verification fichier ICU:', icuPath);
    if (fs.existsSync(icuPath)) {
      console.log('[OK] Fichier ICU trouve');
    } else {
      console.warn('[ATTENTION] Fichier ICU introuvable - cela peut causer des erreurs');
    }
  }
  
  // VIDER LE CACHE AU DÉMARRAGE (SANS TOUCHER AU LOCALSTORAGE)
  console.log('[INFO] Vidage du cache au demarrage...');
  try {
    const { session } = require('electron');
    // Vider seulement le cache, pas le localStorage (pour garder la session)
    await session.defaultSession.clearCache();
    await session.defaultSession.clearStorageData({
      storages: ['appcache', 'filesystem', 'shadercache', 'serviceworkers']
      // PAS 'localstorage' ni 'indexdb' pour garder la session utilisateur
    });
    console.log('[OK] Cache vide (session preservee) !');
  } catch (error) {
    console.error('[ERREUR] Erreur lors du vidage du cache:', error);
  }

  createWindow();

  // Vérifier les mises à jour en arrière-plan (seulement en production)
  // Mode silencieux - l'utilisateur ne voit rien
  if (!isDev) {
    setTimeout(() => {
      // Vérification silencieuse des mises à jour
      autoUpdater.checkForUpdatesAndNotify().catch(() => {
        // Erreur silencieuse - pas de notification à l'utilisateur
      });
    }, 30000); // Attendre 30 secondes après le démarrage pour éviter les conflits avec le déploiement
  }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

// Quitter quand toutes les fenêtres sont fermées (sauf sur macOS)
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// Gérer les événements IPC si nécessaire
ipcMain.on('app-version', (event) => {
  event.returnValue = app.getVersion();
});

// IPC pour forcer la vérification des mises à jour
ipcMain.on('check-for-updates', () => {
  // Vérifier les mises à jour (seulement en production)
  if (!isDev) {
    autoUpdater.checkForUpdatesAndNotify().catch((err) => {
      console.error('[ERREUR] Erreur lors de la vérification des mises à jour:', err);
    });
  }
});

// IPC pour installer la mise à jour maintenant
ipcMain.on('quit-and-install', () => {
  // Installer la mise à jour et quitter
  // L'utilisateur devra relancer l'application manuellement
  autoUpdater.quitAndInstall(false, true); // false = pas de mise à jour silencieuse, true = quitter après installation
});

// IPC pour ouvrir Quartix
ipcMain.on('open-quartix', (event, credentials) => {
  console.log('[INFO] Ouverture de Quartix...');
  openQuartixWindow(credentials);
});

// Logs pour debugging
console.log('Electron version:', process.versions.electron);
console.log('Chrome version:', process.versions.chrome);
console.log('Node version:', process.versions.node);
console.log('App path:', app.getAppPath());
console.log('User data path:', app.getPath('userData'));
