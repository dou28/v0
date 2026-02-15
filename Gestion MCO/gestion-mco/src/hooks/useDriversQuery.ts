/**
 * useDriversQuery - Hook React Query pour les chauffeurs
 * Centralise le cache et évite les rechargements inutiles
 */

import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/utils/supabase/client';
import type { Database } from '@/types/database.types';
import { queueSheetSync } from '@/services/googleSheetsSync';

type DriverRow = Database['public']['Tables']['drivers']['Row'];

interface UseDriversQueryOptions {
  organizationId: string | null;
  enabled?: boolean;
}

export function useDriversQuery({ organizationId, enabled = true }: UseDriversQueryOptions) {
  return useQuery({
    queryKey: ['drivers', organizationId],
    queryFn: async () => {
      if (!organizationId) return [];

      const { data, error } = await supabase
        .from('drivers')
        .select('id, nom, prenom, tel, email, statut, vehicule, dateEntree, visite_medicale, visite_sistel, isTaxi, fco_date, carte_pro_numero, carte_pro_validite, organization_id, technical_json, created_at')
        .eq('organization_id', organizationId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data || [];
    },
    enabled: enabled && !!organizationId,
    staleTime: 2 * 60 * 1000, // 2 min - Local-First, pas de refetch si inchangé
  });
}

export function useUpdateDriversMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ newDrivers, updates, organizationId }: { 
      newDrivers: any[]; 
      updates: any[]; 
      organizationId: string 
    }) => {
      // Insérer les nouveaux chauffeurs
      if (newDrivers.length > 0) {
        const { error: insertError } = await supabase
          .from('drivers')
          .insert(newDrivers);

        if (insertError) throw insertError;
      }

      // Mettre à jour les existants en parallèle
      if (updates.length > 0) {
        console.log(`[DEBUG] 🔄 Mise à jour de ${updates.length} chauffeur(s) en base`);
        const updatePromises = updates.map(async (update) => {
          const { id, ...updateData } = update;
          console.log(`[DEBUG] 🔄 Mise à jour chauffeur ID ${id}:`, Object.keys(updateData).join(', '));
          const { error, data } = await supabase
            .from('drivers')
            .update(updateData)
            .eq('id', id)
            .select();
          
          if (error) {
            console.error(`[ERROR] Erreur mise à jour chauffeur ${id}:`, error);
            throw { driverId: id, error };
          }
          
          // DEBUG: Vérifier les données réellement sauvegardées en base
          if (data && data.length > 0) {
            const savedDriver = data[0];
            console.log(`[DEBUG] ✅ Chauffeur ${id} mis à jour avec succès`);
            console.log(`[DEBUG] 📊 Données sauvegardées en base:`, {
              isTaxi: savedDriver.isTaxi,
              technical_json: savedDriver.technical_json,
              visite_medicale: savedDriver.visite_medicale,
              prenom: savedDriver.prenom,
              nom: savedDriver.nom
            });
            // DEBUG: Afficher le contenu complet du technical_json pour vérifier
            if (savedDriver.technical_json) {
              console.log(`[DEBUG] 📋 Contenu complet technical_json:`, JSON.stringify(savedDriver.technical_json, null, 2));
            } else {
              console.log(`[DEBUG] ⚠️ technical_json est null ou undefined`);
            }
          } else {
            console.log(`[DEBUG] ✅ Chauffeur ${id} mis à jour avec succès (pas de données retournées)`);
          }
          
          return id;
        });

        const results = await Promise.allSettled(updatePromises);
        const errors = results
          .filter((r): r is PromiseRejectedResult => r.status === 'rejected')
          .map(r => r.reason);
        
        if (errors.length > 0) {
          throw new Error(`${errors.length} erreur(s) lors de la mise à jour`);
        }
      }

      return { inserted: newDrivers.length, updated: updates.length };
    },
    onSuccess: (_, variables) => {
      // Invalider le cache pour forcer le rechargement
      queryClient.invalidateQueries({ queryKey: ['drivers', variables.organizationId] });
      
      // Synchroniser avec Google Sheets (en arrière-plan, ne bloque pas l'UI)
      if (variables.organizationId) {
        queueSheetSync(variables.organizationId, 'driver', {
          driver: variables.updates[0] || variables.newDrivers[0], // Prendre le premier update ou nouveau driver
        });
      }
    },
  });
}
