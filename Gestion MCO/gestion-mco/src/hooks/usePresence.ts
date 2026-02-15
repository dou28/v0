import { useEffect } from "react";
import { supabase } from "@/utils/supabase/client";

/**
 * Hook pour gérer la présence de l'utilisateur en temps réel
 * Met à jour le champ last_seen dans user_profiles toutes les 30 secondes
 */
export function usePresence() {
  useEffect(() => {
    let intervalId: NodeJS.Timeout | null = null;

    const updatePresence = async () => {
      try {
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        
        if (sessionError || !session?.user) {
          console.log('⏭️ Pas de session active, skip presence');
          return;
        }
        
        const { error } = await supabase
          .from('user_profiles')
          .update({ last_seen: new Date().toISOString() })
          .eq('id', session.user.id);

        if (error) {
          // Ne pas logger les erreurs AbortError (signal aborted)
          if (error.message && !error.message.includes('aborted')) {
            console.error('❌ Erreur mise à jour presence:', error);
          }
        } else {
          console.log('✅ Presence mise à jour');
        }
      } catch (error: any) {
        // Ne pas logger les erreurs AbortError
        if (error?.message && !error.message.includes('aborted')) {
          console.error('❌ Erreur updatePresence:', error);
        }
      }
    };

    // Mettre à jour immédiatement
    updatePresence();

    // Puis toutes les 30 secondes
    intervalId = setInterval(updatePresence, 30000);

    // Cleanup
    return () => {
      if (intervalId) {
        clearInterval(intervalId);
      }
    };
  }, []);
}
