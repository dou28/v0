/* Configuration Supabase - HARDCODEE POUR ELECTRON */

// IMPORTANT: Ces valeurs sont hardcodées pour fonctionner avec Electron
// Ne pas utiliser import.meta.env dans un build Electron
export const supabaseUrl = 'https://pqfatdcrzmvqlolnmxkb.supabase.co';
export const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBxZmF0ZGNyem12cWxvbG5teGtiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjczNzM2OTcsImV4cCI6MjA4Mjk0OTY5N30.IE2tKnJ9PJLXY60BuRL59uuMwyaesY2SQbE_2oGC2gg';

// Extraction du projectId depuis l'URL pour compatibilité
export const projectId = supabaseUrl.replace('https://', '').replace('.supabase.co', '');
export const publicAnonKey = supabaseAnonKey;

// Log pour debug
console.log('🔧 Supabase Config:', {
  url: supabaseUrl,
  projectId: projectId,
  hasKey: !!supabaseAnonKey
});