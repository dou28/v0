/**
 * useVehiclesQuery - Hook React Query pour les véhicules
 * Centralise le cache et évite les rechargements inutiles
 */

import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/utils/supabase/client';
import type { Database } from '@/types/database.types';
import { queueSheetSync } from '@/services/googleSheetsSync';

type VehicleRow = Database['public']['Tables']['vehicles']['Row'];

interface UseVehiclesQueryOptions {
  organizationId: string | null;
  enabled?: boolean;
}

export function useVehiclesQuery({ organizationId, enabled = true }: UseVehiclesQueryOptions) {
  return useQuery({
    queryKey: ['vehicles', organizationId],
    queryFn: async () => {
      if (!organizationId) return [];

      // Charger tous les véhicules en paginant
      let allVehicles: VehicleRow[] = [];
      let page = 0;
      const limit = 50;
      let hasMore = true;

      while (hasMore) {
        const { data, error } = await supabase
          .from('vehicles')
          .select('*')
          .eq('organization_id', organizationId)
          .range(page * limit, (page + 1) * limit - 1)
          .order('created_at', { ascending: false });

        if (error) throw error;

        const pageVehicles = data || [];
        allVehicles = [...allVehicles, ...pageVehicles];
        hasMore = pageVehicles.length === limit;
        page++;
      }

      return allVehicles;
    },
    enabled: enabled && !!organizationId,
    staleTime: 2 * 60 * 1000, // 2 min - Local-First, pas de refetch si inchangé
  });
}

export function useUpdateVehiclesMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ updates, organizationId }: { updates: any[]; organizationId: string }) => {
      // Mise à jour en parallèle pour éviter les erreurs RLS
      const updatePromises = updates.map(async (update) => {
        const { id, ...updateData } = update;
        const { error } = await supabase
          .from('vehicles')
          .update(updateData)
          .eq('id', id);
        
        if (error) throw { vehicleId: id, error };
        return id;
      });

      const results = await Promise.allSettled(updatePromises);
      const errors = results
        .filter((r): r is PromiseRejectedResult => r.status === 'rejected')
        .map(r => r.reason);
      
      if (errors.length > 0) {
        throw new Error(`${errors.length} erreur(s) lors de la mise à jour`);
      }

      return results.length;
    },
    onSuccess: (_, variables) => {
      // Invalider le cache pour forcer le rechargement
      queryClient.invalidateQueries({ queryKey: ['vehicles', variables.organizationId] });
      
      // Synchroniser avec Google Sheets (en arrière-plan, ne bloque pas l'UI)
      if (variables.organizationId) {
        queueSheetSync(variables.organizationId, 'vehicle', {
          vehicle: variables.updates[0], // Prendre le premier update comme exemple
        });
      }
    },
  });
}
