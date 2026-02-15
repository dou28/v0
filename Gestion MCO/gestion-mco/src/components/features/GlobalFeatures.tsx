import { CommandPalette } from './CommandPalette';
import { ChatAssistant } from './ChatAssistant';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

/**
 * Composant global qui intègre les fonctionnalités transversales :
 * - Barre de recherche universelle (Cmd+K)
 * - Widget Chatbot IA
 * 
 * À ajouter dans le layout principal de l'application
 */
export function GlobalFeatures() {
  const [currentContext, setCurrentContext] = useState<any>(null);

  // Détecter le contexte actuel basé sur l'URL (sans useLocation pour éviter erreur Router)
  useEffect(() => {
    const detectContext = async () => {
      const path = window.location.pathname;
      
      // Contexte véhicule
      if (path.includes('/vehicles/') && !path.includes('/new')) {
        const vehicleId = path.split('/vehicles/')[1]?.split('/')[0];
        if (vehicleId) {
          const { data } = await supabase
            .from('vehicles')
            .select('*')
            .eq('id', vehicleId)
            .single();
          
          if (data) {
            setCurrentContext({
              type: 'vehicle',
              data,
            });
            return;
          }
        }
      }
      
      // Contexte chauffeur
      if (path.includes('/drivers/') && !path.includes('/new')) {
        const driverId = path.split('/drivers/')[1]?.split('/')[0];
        if (driverId) {
          const { data } = await supabase
            .from('drivers')
            .select('*')
            .eq('id', driverId)
            .single();
          
          if (data) {
            setCurrentContext({
              type: 'driver',
              data,
            });
            return;
          }
        }
      }
      
      // Contexte maintenance
      if (path.includes('/maintenance')) {
        setCurrentContext({
          type: 'maintenance',
        });
        return;
      }
      
      // Contexte dashboard par défaut
      setCurrentContext({
        type: 'dashboard',
      });
    };

    detectContext();
  }, [location.pathname]);

  return (
    <>
      <CommandPalette />
      <ChatAssistant currentContext={currentContext} />
    </>
  );
}
