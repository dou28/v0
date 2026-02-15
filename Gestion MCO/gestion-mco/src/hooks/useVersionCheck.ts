import { useCallback, useEffect, useRef, useState } from 'react';
import { clearAllCache } from '../utils/cache';

const BUILD_ID = import.meta.env.VITE_BUILD_ID || String(Date.now());
const BUILD_STORAGE_KEY = 'app_build_id';
const POLL_MS = 60 * 1000; // 1 min (était 3 min)

/**
 * Détecte un nouveau déploiement via polling de version.json et permet d'actualiser en vidant le cache.
 * - Poll /version.json : si buildId !== BUILD_ID → "Mise à jour disponible".
 * - Au clic Actualiser → vide le cache, recharge. Pas de déconnexion.
 */
export function useVersionCheck() {
  const [isChecking, setIsChecking] = useState(true);
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const refreshingRef = useRef(false);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const check = useCallback(async () => {
    try {
      const base = (import.meta.env.BASE_URL || '/').replace(/\/$/, '') || '';
      const path = `${base}/version.json?t=${Date.now()}`;
      const url = path.startsWith('http') ? path : new URL(path, window.location.origin).href;
      const res = await fetch(url, { cache: 'no-store', headers: { 'Cache-Control': 'no-cache' } });
      if (!res.ok) return;
      const text = await res.text();
      const data = JSON.parse(text) as { buildId?: string; version?: string };
      if (data.buildId && data.buildId !== BUILD_ID) {
        setUpdateAvailable(true);
      }
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    const stored = localStorage.getItem(BUILD_STORAGE_KEY);
    
    // Détection immédiate d'une nouvelle version au démarrage
    if (!stored) {
      localStorage.setItem(BUILD_STORAGE_KEY, BUILD_ID);
    } else if (stored !== BUILD_ID) {
      console.log('🔄 Nouvelle version détectée:', { ancien: stored, nouveau: BUILD_ID });
      
      // Vidage automatique et agressif du cache
      (async () => {
        try {
          console.log('🧹 Vidage automatique du cache...');
          
          // 1. Vider le cache applicatif
          clearAllCache();
          
          // 2. Vider tous les Service Worker caches
          if ('caches' in window) {
            const names = await caches.keys();
            console.log('🗑️ Suppression de', names.length, 'caches Service Worker');
            await Promise.all(names.map((n) => caches.delete(n)));
          }
          
          // 3. Vider sessionStorage
          sessionStorage.clear();
          
          // 4. Mettre à jour le BUILD_ID
          localStorage.setItem(BUILD_STORAGE_KEY, BUILD_ID);
          
          console.log('✅ Cache vidé, rechargement imminent...');
          
          // 5. Recharger la page pour appliquer la nouvelle version
          setTimeout(() => {
            window.location.reload();
          }, 500);
        } catch (e) {
          console.warn('⚠️ Erreur vidage cache:', e);
          localStorage.setItem(BUILD_STORAGE_KEY, BUILD_ID);
          window.location.reload();
        }
      })();
      
      return; // Pas besoin de continuer l'initialisation, on recharge
    }
    
    check().finally(() => setIsChecking(false));
    pollRef.current = setInterval(check, POLL_MS);

    // Vérifier immédiatement quand l'utilisateur revient sur l'onglet
    const onVisibility = () => {
      if (document.visibilityState === 'visible') check();
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [check]);

  const applyUpdate = useCallback(async () => {
    if (refreshingRef.current) return;
    refreshingRef.current = true;
    setRefreshing(true);
    try {
      // 1. Cache applicatif (localStorage cache_*)
      clearAllCache();
      sessionStorage.clear();

      // 2. Désinscrire le Service Worker (sinon il sert l'ancienne version)
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister()));
      }

      // 3. Vider tous les caches (Cache API du navigateur)
      if ('caches' in window) {
        const names = await caches.keys();
        await Promise.all(names.map((n) => caches.delete(n)));
      }

      // 4. Supprimer le build_id pour forcer une prise en compte de la nouvelle version
      localStorage.removeItem(BUILD_STORAGE_KEY);

      // 5. Recharger après vidage complet (SW et caches sont déjà vides, le reload ira au réseau)
      window.location.reload();
    } catch (e) {
      console.warn('Erreur vidage cache avant actualisation:', e);
      localStorage.removeItem(BUILD_STORAGE_KEY);
      if ('caches' in window) {
        try {
          const names = await caches.keys();
          await Promise.all(names.map((n) => caches.delete(n)));
        } catch {}
      }
      window.location.reload();
    }
  }, []);

  return { isChecking, updateAvailable, applyUpdate, refreshing };
}
