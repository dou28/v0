/**
 * Client Supabase Standard
 * Utilise les variables d'environnement pour la configuration
 */

import { createClient } from '@supabase/supabase-js';

// Vérification que les variables d'environnement sont définies
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    '⚠️ Variables d\'environnement manquantes!\n' +
    'Assurez-vous que VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY sont définies dans votre fichier .env'
  );
}

// Créer et exporter le client Supabase
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    // Utiliser le localStorage pour la persistance de session
    storage: typeof window !== 'undefined' ? window.localStorage : undefined,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
  },
});

// Export par défaut pour compatibilité
export default supabase;
