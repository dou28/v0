import { createClient } from "@supabase/supabase-js";
import type { Database } from "../../types/database.types";
// Importer l'interception globale pour corriger les erreurs 406
import "./intercept-406";

// Configuration HARDCODEE pour Electron
const supabaseUrl = 'https://pqfatdcrzmvqlolnmxkb.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBxZmF0ZGNyem12cWxvbG5teGtiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjczNzM2OTcsImV4cCI6MjA4Mjk0OTY5N30.IE2tKnJ9PJLXY60BuRL59uuMwyaesY2SQbE_2oGC2gg';

console.log('🔧 Supabase Client Init:', {
  url: supabaseUrl,
  hasKey: !!supabaseAnonKey
});

// Créer le client Supabase DIRECTEMENT
// Configuration avec timeout et gestion des erreurs améliorée
export const supabase = createClient<Database>(
  supabaseUrl,
  supabaseAnonKey,
  {
    auth: {
      storage: typeof window !== 'undefined' ? window.localStorage : undefined,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: true
    },
    global: {
      // Headers par défaut pour toutes les requêtes
      headers: {
        'x-client-info': 'gestion-mco@1.0.0',
        'Accept': 'application/json',
        'Content-Type': 'application/json'
        // NOTE: Ne pas ajouter 'apikey' ici - Supabase JS l'ajoute automatiquement
        // NOTE: Ne pas ajouter 'Prefer' ici - peut causer des conflits
      }
      // NOTE: On laisse Supabase gérer les timeouts naturellement
      // Un fetch personnalisé avec Promise.race peut causer des AbortError
    },
    db: {
      schema: 'public' // Forcer le schéma public
    }
  }
);

console.log('✅ Client Supabase créé');

// Export de la fonction pour compatibilité
export function getSupabaseClient() {
  return supabase;
}

// Export par défaut
export default supabase;