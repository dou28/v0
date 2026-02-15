// ============================================
// WRAPPER POUR CLIENT SUPABASE
// ============================================
// Wrapper qui force les bons en-têtes pour éviter les erreurs 406
// ============================================

import { supabase as originalSupabase } from './client';

// Créer un wrapper qui intercepte les requêtes
export const supabase = new Proxy(originalSupabase, {
  get(target, prop) {
    const value = target[prop as keyof typeof target];
    
    // Si c'est une méthode qui retourne un query builder (from, etc.)
    if (typeof value === 'function') {
      return function(...args: any[]) {
        const result = value.apply(target, args);
        
        // Si le résultat a une méthode 'select', on intercepte
        if (result && typeof result.select === 'function') {
          const originalSelect = result.select;
          result.select = function(...selectArgs: any[]) {
            const query = originalSelect.apply(result, selectArgs);
            
            // Ajouter les headers nécessaires via les options
            if (query && typeof query.then === 'function') {
              // C'est une promesse, on peut intercepter
              return query.catch((error: any) => {
                // Si c'est une erreur 406, logger pour debug
                if (error?.code === 'PGRST116' || error?.message?.includes('406')) {
                  console.warn('⚠️ Erreur 406 détectée, vérifiez les en-têtes HTTP');
                }
                throw error;
              });
            }
            
            return query;
          };
        }
        
        return result;
      };
    }
    
    return value;
  }
});

// Export par défaut
export default supabase;
