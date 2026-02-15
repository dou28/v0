/**
 * Hook pour cache de données avec stratégie SWR simple
 * Règle 400 : Cache de 30 secondes pour éviter les re-téléchargements
 */

import { useState, useEffect, useRef } from 'react';

interface CachedData<T> {
  data: T | null;
  timestamp: number;
  error: Error | null;
}

interface UseDataCacheOptions {
  cacheKey: string;
  fetchFn: () => Promise<{ data: T | null; error: Error | null }>;
  cacheDuration?: number; // En millisecondes (défaut: 30s)
  enabled?: boolean;
}

/**
 * Hook de cache simple avec stratégie SWR (30s par défaut)
 * Règle 400 : Ne re-télécharge pas si les données ont moins de 30 secondes
 */
export function useDataCache<T>({
  cacheKey,
  fetchFn,
  cacheDuration = 30000, // 30 secondes
  enabled = true
}: UseDataCacheOptions) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const cacheRef = useRef<Map<string, CachedData<T>>>(new Map());

  useEffect(() => {
    if (!enabled) return;

    const cached = cacheRef.current.get(cacheKey);
    const now = Date.now();

    // Si les données sont en cache et récentes (< 30s), les utiliser
    if (cached && (now - cached.timestamp) < cacheDuration) {
      setData(cached.data);
      setError(cached.error);
      setIsLoading(false);
      return;
    }

    // Sinon, recharger les données
    setIsLoading(true);
    fetchFn()
      .then((result) => {
        // Mettre en cache
        cacheRef.current.set(cacheKey, {
          data: result.data,
          timestamp: now,
          error: result.error
        });
        
        setData(result.data);
        setError(result.error);
        setIsLoading(false);
      })
      .catch((err) => {
        const error = err instanceof Error ? err : new Error(String(err));
        cacheRef.current.set(cacheKey, {
          data: null,
          timestamp: now,
          error
        });
        setError(error);
        setIsLoading(false);
      });
  }, [cacheKey, fetchFn, cacheDuration, enabled]);

  // Fonction pour invalider le cache
  const invalidate = () => {
    cacheRef.current.delete(cacheKey);
  };

  // Fonction pour forcer un rechargement
  const refetch = async () => {
    setIsLoading(true);
    const result = await fetchFn();
    const now = Date.now();
    cacheRef.current.set(cacheKey, {
      data: result.data,
      timestamp: now,
      error: result.error
    });
    setData(result.data);
    setError(result.error);
    setIsLoading(false);
  };

  return { data, error, isLoading, invalidate, refetch };
}
