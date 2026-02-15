const { contextBridge, ipcRenderer } = require('electron');

// Exposer des APIs securisees au renderer process
contextBridge.exposeInMainWorld('electron', {
  // Version de l'application
  getAppVersion: () => ipcRenderer.sendSync('app-version'),
  
  // Verifier si on est en mode Electron
  isElectron: true,
  
  // Plateforme
  platform: process.platform,
  
  // Ouvrir Quartix dans une nouvelle fenetre
  openQuartix: (credentials) => {
    ipcRenderer.send('open-quartix', credentials);
  },
  
  // Notifications (optionnel, pour futures fonctionnalites)
  sendNotification: (title, body) => {
    return new Notification(title, { body });
  },
  
  // Verifier les mises a jour
  checkForUpdates: () => {
    ipcRenderer.send('check-for-updates');
  },
  
  // Installer la mise a jour
  quitAndInstall: () => {
    ipcRenderer.send('quit-and-install');
  },
  
  // Ecouter les evenements de mise a jour
  onUpdateAvailable: (callback) => {
    ipcRenderer.on('update-available', callback);
    return () => {
      ipcRenderer.removeAllListeners('update-available');
    };
  },
  
  onUpdateDownloaded: (callback) => {
    ipcRenderer.on('update-downloaded', callback);
    return () => {
      ipcRenderer.removeAllListeners('update-downloaded');
    };
  },
  
  onUpdateError: (callback) => {
    ipcRenderer.on('update-error', callback);
    return () => {
      ipcRenderer.removeAllListeners('update-error');
    };
  },
});

// Logs pour debugging
console.log('========================================');
console.log('PRELOAD SCRIPT CHARGE AVEC SUCCES !');
console.log('========================================');
console.log('Running in Electron:', true);
console.log('Platform:', process.platform);
console.log('Electron version:', process.versions.electron);

// Tester si contextBridge fonctionne
try {
  console.log('contextBridge.exposeInMainWorld reussi');
} catch (error) {
  console.error('Erreur contextBridge:', error);
}