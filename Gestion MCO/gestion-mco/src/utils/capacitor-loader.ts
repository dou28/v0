/**
 * Helper pour charger les modules Capacitor de manière vraiment dynamique
 * Évite que Vite essaie de résoudre les imports au build time
 * Règle 900 : Imports dynamiques pour éviter les erreurs sur Web
 */

/**
 * Charge le module @capacitor/app de manière dynamique
 * Retourne null si le module n'est pas disponible (mode Web)
 */
export async function loadCapacitorApp() {
  try {
    // Utiliser une variable dynamique pour éviter que Vite analyse le code
    const moduleName = '@capacitor/app';
    // eslint-disable-next-line @typescript-eslint/no-implied-eval
    const loadModule = new Function('moduleName', 'return import(moduleName)');
    return await loadModule(moduleName);
  } catch (error) {
    return null;
  }
}

/**
 * Charge le module @capacitor/haptics de manière dynamique
 * Retourne null si le module n'est pas disponible (mode Web)
 */
export async function loadCapacitorHaptics() {
  try {
    // Utiliser une variable dynamique pour éviter que Vite analyse le code
    const moduleName = '@capacitor/haptics';
    // eslint-disable-next-line @typescript-eslint/no-implied-eval
    const loadModule = new Function('moduleName', 'return import(moduleName)');
    return await loadModule(moduleName);
  } catch (error) {
    return null;
  }
}
