/**
 * QueryProvider - TanStack Query (React Query) Provider
 * Local-First : cache long pour éviter les appels réseau inutiles
 * Règle 400 : Pas de refetch si les données n'ont pas changé
 */

import React, { useMemo } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

interface QueryProviderProps {
  children: React.ReactNode;
}

export function QueryProvider({ children }: QueryProviderProps) {
  const queryClient = useMemo(() => new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 2 * 60 * 1000, // 2 min - données fraîches, pas de refetch
        gcTime: 10 * 60 * 1000, // 10 min - garder en cache
        refetchOnWindowFocus: false,
        refetchOnMount: false, // Toujours utiliser le cache si dispo
        refetchOnReconnect: false,
        retry: 1,
      },
      mutations: {
        retry: 0,
      },
    },
  }), []);

  return (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  );
}
