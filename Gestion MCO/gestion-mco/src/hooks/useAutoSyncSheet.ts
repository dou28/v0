import { useEffect, useRef } from 'react';
import { supabase } from '@/utils/supabase/client';
import { updateOrganizationSheet, getOrganizationSheetFromDB } from '@/services/googleSheets';
import { toast } from 'sonner';

interface UseAutoSyncSheetOptions {
  organizationId: string | null;
  enabled: boolean;
  syncInterval?: number; // en millisecondes, défaut: 5 minutes
}

/**
 * Hook pour synchroniser automatiquement le Google Sheets d'une organisation
 * Écoute les changements dans les tables vehicles, drivers, etc. et met à jour le Sheets
 */
export function useAutoSyncSheet({ 
  organizationId, 
  enabled,
  syncInterval = 5 * 60 * 1000 // 5 minutes par défaut
}: UseAutoSyncSheetOptions) {
  const syncTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isSyncingRef = useRef(false);

  const performSync = async () => {
    if (!organizationId || !enabled || isSyncingRef.current) return;

    isSyncingRef.current = true;
    try {
      // Vérifier que le sheet existe
      const sheet = await getOrganizationSheetFromDB(organizationId);
      if (!sheet) {
        console.log('⏭️ No sheet found, skipping auto-sync');
        return;
      }

      // Récupérer les données
      const { data: vehicles } = await supabase
        .from('vehicles')
        .select('*')
        .eq('organization_id', organizationId);

      const { data: drivers } = await supabase
        .from('drivers')
        .select('*')
        .eq('organization_id', organizationId);

      // Calculer les crédits
      const vehiclesWithCredits = (vehicles || []).filter(v => 
        v.creditAmount && v.creditStartDate
      ).map(v => {
        const startDate = new Date(v.creditStartDate);
        const now = new Date();
        const monthsDiff = Math.max(0, 
          (now.getFullYear() - startDate.getFullYear()) * 12 + 
          (now.getMonth() - startDate.getMonth())
        );
        const currentBalance = Math.max(0, 
          (v.creditAmount || 0) - (monthsDiff * (v.creditMonthlyPayment || 0))
        );
        
        return {
          ...v,
          vehicle_id: v.id,
          currentBalance,
        };
      });

      // Mettre à jour le Sheets
      await updateOrganizationSheet(organizationId, {
        vehicles: vehicles || [],
        drivers: drivers || [],
        credits: vehiclesWithCredits,
      });

      console.log('✅ Auto-sync completed');
    } catch (error) {
      console.error('❌ Auto-sync error:', error);
      // Ne pas afficher de toast pour les erreurs silencieuses d'auto-sync
    } finally {
      isSyncingRef.current = false;
    }
  };

  useEffect(() => {
    if (!organizationId || !enabled) {
      if (syncTimeoutRef.current) {
        clearTimeout(syncTimeoutRef.current);
        syncTimeoutRef.current = null;
      }
      return;
    }

    // Synchronisation initiale après 30 secondes (pour laisser le temps au sheet de se charger)
    const initialTimeout = setTimeout(() => {
      performSync();
    }, 30000);

    // Puis synchronisation périodique
    const scheduleNextSync = () => {
      if (syncTimeoutRef.current) {
        clearTimeout(syncTimeoutRef.current);
      }
      syncTimeoutRef.current = setTimeout(() => {
        performSync().finally(() => {
          scheduleNextSync();
        });
      }, syncInterval);
    };

    scheduleNextSync();

    // Écouter les changements en temps réel via Supabase Realtime
    const vehiclesChannel = supabase
      .channel(`vehicles-${organizationId}`)
      .on('postgres_changes', 
        { event: '*', schema: 'public', table: 'vehicles', filter: `organization_id=eq.${organizationId}` },
        () => {
          console.log('🔄 Vehicle changed, scheduling sync...');
          // Attendre 2 secondes pour éviter trop de syncs rapides
          setTimeout(performSync, 2000);
        }
      )
      .subscribe();

    const driversChannel = supabase
      .channel(`drivers-${organizationId}`)
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'drivers', filter: `organization_id=eq.${organizationId}` },
        () => {
          console.log('🔄 Driver changed, scheduling sync...');
          setTimeout(performSync, 2000);
        }
      )
      .subscribe();

    return () => {
      clearTimeout(initialTimeout);
      if (syncTimeoutRef.current) {
        clearTimeout(syncTimeoutRef.current);
      }
      supabase.removeChannel(vehiclesChannel);
      supabase.removeChannel(driversChannel);
    };
  }, [organizationId, enabled, syncInterval]);
}
