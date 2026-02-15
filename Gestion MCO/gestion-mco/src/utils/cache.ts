/**
 * Système de cache simple avec TTL (Time To Live)
 * Utilise localStorage pour persister les données entre les sessions
 */

interface CacheEntry<T> {
  data: T;
  timestamp: number;
  ttl: number; // Time To Live en millisecondes
}

/**
 * Récupère une valeur du cache si elle existe et n'est pas expirée
 */
export function getCached<T>(key: string): T | null {
  try {
    const cached = localStorage.getItem(`cache_${key}`);
    if (!cached) return null;

    const entry: CacheEntry<T> = JSON.parse(cached);
    const now = Date.now();

    // Vérifier si le cache est expiré
    if (now - entry.timestamp > entry.ttl) {
      localStorage.removeItem(`cache_${key}`);
      return null;
    }

    return entry.data;
  } catch (error) {
    console.warn(`⚠️ Erreur lecture cache ${key}:`, error);
    return null;
  }
}

/**
 * Sauvegarde une valeur dans le cache avec un TTL
 */
export function setCached<T>(key: string, data: T, ttlMinutes: number = 5): void {
  try {
    const entry: CacheEntry<T> = {
      data,
      timestamp: Date.now(),
      ttl: ttlMinutes * 60 * 1000 // Convertir en millisecondes
    };
    localStorage.setItem(`cache_${key}`, JSON.stringify(entry));
  } catch (error) {
    console.warn(`⚠️ Erreur écriture cache ${key}:`, error);
  }
}

/**
 * Supprime une entrée du cache
 */
export function clearCache(key: string): void {
  localStorage.removeItem(`cache_${key}`);
}

/**
 * Supprime toutes les entrées du cache applicatif (localStorage cache_*).
 * @returns Nombre d'entrées supprimées (pour affichage utilisateur)
 */
export function clearAllCache(): number {
  const keys = Object.keys(localStorage).filter((k) => k.startsWith('cache_'));
  keys.forEach((key) => localStorage.removeItem(key));
  return keys.length;
}

/**
 * Vide le Cache storage du navigateur (Cache API) et désenregistre les Service Workers.
 * @returns Nombre de caches supprimés
 */
export async function clearBrowserCacheStorage(): Promise<number> {
  let deleted = 0;
  try {
    if ('caches' in window) {
      const names = await caches.keys();
      await Promise.all(names.map((n) => caches.delete(n)));
      deleted = names.length;
    }
    if ('serviceWorker' in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((r) => r.unregister()));
    }
  } catch (e) {
    console.warn('⚠️ Erreur vidage Cache storage / Service Workers:', e);
  }
  return deleted;
}

const COOKIE_EXPIRE = 'expires=Thu, 01 Jan 1970 00:00:00 GMT';

function clearAllCookies(): number {
  let n = 0;
  try {
    const list = document.cookie.split(';');
    const hostname = window.location.hostname;
    for (const part of list) {
      const name = part.split('=')[0].trim();
      if (!name) continue;
      document.cookie = `${name}=; path=/; ${COOKIE_EXPIRE}; max-age=0`;
      document.cookie = `${name}=; path=/; domain=${hostname}; ${COOKIE_EXPIRE}; max-age=0`;
      document.cookie = `${name}=; path=/; domain=.${hostname}; ${COOKIE_EXPIRE}; max-age=0`;
      n++;
    }
  } catch (e) {
    console.warn('⚠️ Erreur vidage cookies:', e);
  }
  return n;
}

/** Supprime toutes les bases IndexedDB de l'origine (si l'API est dispo). */
async function clearIndexedDB(): Promise<number> {
  let n = 0;
  try {
    const idb = typeof window !== 'undefined' ? (window as any).indexedDB : null;
    if (idb && typeof idb.databases === 'function') {
      const dbs = await idb.databases();
      for (const db of dbs) {
        if (db.name) {
          await new Promise<void>((resolve) => {
            const req = idb.deleteDatabase(db.name);
            req.onsuccess = () => { n++; resolve(); };
            req.onerror = () => resolve();
            req.onblocked = () => resolve();
          });
        }
      }
    }
  } catch (e) {
    console.warn('⚠️ Erreur vidage IndexedDB:', e);
  }
  return n;
}

/**
 * Vide uniquement le cache applicatif (clés cache_* dans localStorage).
 * Pour tout vider (Clear site data), utiliser clearSiteData().
 */
export function clearAppCacheOnly(): number {
  return clearAllCache();
}

/**
 * Équivalent à "Clear site data" des DevTools.
 * Ordre : Service Workers → Cache API → localStorage → sessionStorage → cookies → IndexedDB.
 * @returns Résumé pour affichage utilisateur
 */
export async function clearSiteData(): Promise<{ local: number; session: number; caches: number; cookies: number; indexedDb: number }> {
  let local = 0;
  let session = 0;
  let cachesCount = 0;
  let cookies = 0;
  let indexedDb = 0;

  // 1. Service Workers puis Cache API en premier (évite que le SW re-serve l’ancienne version)
  try {
    if ('serviceWorker' in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((r) => r.unregister()));
    }
  } catch (e) {
    console.warn('⚠️ Erreur désinscription Service Workers:', e);
  }
  try {
    if ('caches' in window) {
      const names = await caches.keys();
      await Promise.all(names.map((n) => caches.delete(n)));
      cachesCount = names.length;
    }
  } catch (e) {
    console.warn('⚠️ Erreur vidage Cache API:', e);
  }

  // 2. localStorage
  try {
    local = localStorage.length;
    localStorage.clear();
  } catch (e) {
    console.warn('⚠️ Erreur vidage localStorage:', e);
  }
  // 3. sessionStorage
  try {
    session = sessionStorage.length;
    sessionStorage.clear();
  } catch (e) {
    console.warn('⚠️ Erreur vidage sessionStorage:', e);
  }
  // 4. cookies
  cookies = clearAllCookies();
  // 5. IndexedDB (avec timeout pour ne pas bloquer)
  try {
    indexedDb = await Promise.race([
      clearIndexedDB(),
      new Promise<number>((r) => setTimeout(() => r(0), 1500))
    ]);
  } catch (e) {
    console.warn('⚠️ Erreur vidage IndexedDB:', e);
  }

  return { local, session, caches: cachesCount, cookies, indexedDb };
}

/**
 * RAISONNEMENT — Pourquoi vider chaque compartiment ?
 *
 * 1. localStorage
 *    Contient les préférences, le cache applicatif (cache_*), l’état (organisation, thème, etc.).
 *    En le vidant, l’app repart de zéro et recharge les nouveaux designs et données depuis le serveur.
 *
 * 2. sessionStorage
 *    Données de session (formulaires, état temporaire). Les vider évite de réutiliser un état
 *    obsolète après une mise à jour et force un chargement cohérent avec la nouvelle version.
 *
 * 3. Cookies
 *    Stockent les tokens d’auth (ex. Supabase), les session IDs. Les supprimer déconnecte l’utilisateur
 *    et force une nouvelle authentification, ce qui garantit que la session est liée à la nouvelle version.
 *
 * 4. Cache Storage (Cache API)
 *    Le navigateur y met les assets (JS, CSS, images) en cache. Tant qu’il n’est pas vidé, il peut
 *    resservir d’anciens bundles et empêcher le chargement des nouveaux designs. Le vider force
 *    le re-téléchargement de tous les assets depuis le serveur.
 *
 * 5. Service Workers
 *    Ils peuvent intercepter les requêtes et servir des réponses en cache. Sans les désinscrire,
 *    un ancien worker peut continuer à servir l’ancienne version. La désinscription assure que
 *    le prochain chargement passe par le réseau (ou un nouveau worker après déploiement).
 *
 * Réinitialise l’application pour forcer le chargement des nouveaux designs et données.
 * Ordre : localStorage → sessionStorage → cookies → Cache Storage → Service Workers → reload.
 */
export async function clearAllSiteData(): Promise<void> {
  // 1. localStorage
  try {
    localStorage.clear();
  } catch (e) {
    console.warn('⚠️ clearAllSiteData: localStorage', e);
  }
  // 2. sessionStorage
  try {
    sessionStorage.clear();
  } catch (e) {
    console.warn('⚠️ clearAllSiteData: sessionStorage', e);
  }
  // 3. Cookies
  clearAllCookies();
  // 4. Cache Storage (caches.keys() puis suppression)
  try {
    if ('caches' in window) {
      const names = await caches.keys();
      await Promise.all(names.map((name) => caches.delete(name)));
    }
  } catch (e) {
    console.warn('⚠️ clearAllSiteData: Cache API', e);
  }
  // 5. Désinscrire les Service Workers
  try {
    if ('serviceWorker' in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((r) => r.unregister()));
    }
  } catch (e) {
    console.warn('⚠️ clearAllSiteData: Service Workers', e);
  }
  // 6. Rechargement total depuis le serveur (reload(true) déprécié, reload() suffit)
  window.location.reload();
}
