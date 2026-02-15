// ============================================
// FIX POUR ERREURS 406
// ============================================
// Intercepte les requêtes Supabase et corrige les en-têtes
// ============================================

// Clé API Supabase (même que dans client.tsx)
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBxZmF0ZGNyem12cWxvbG5teGtiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjczNzM2OTcsImV4cCI6MjA4Mjk0OTY5N30.IE2tKnJ9PJLXY60BuRL59uuMwyaesY2SQbE_2oGC2gg';

// Intercepter fetch pour corriger les en-têtes Supabase
// Seulement si window.fetch n'a pas déjà été modifié
if (typeof window !== 'undefined' && !(window.fetch as any).__supabaseFixed) {
  const originalFetch = window.fetch;
  
  window.fetch = async function(...args) {
    const url = args[0] as string;
    const options = args[1] || {};
    
    // Intercepter uniquement les requêtes Supabase REST API
    if (url && typeof url === 'string' && url.includes('supabase.co/rest/v1/')) {
      // Convertir les headers en Headers si nécessaire
      let headers: Headers;
      if (options.headers instanceof Headers) {
        headers = new Headers(options.headers);
      } else if (options.headers) {
        headers = new Headers(options.headers as Record<string, string>);
      } else {
        headers = new Headers();
      }
      
      // Forcer les en-têtes nécessaires
      headers.set('Accept', 'application/json');
      headers.set('Content-Type', 'application/json');
      headers.set('apikey', SUPABASE_ANON_KEY);
      
      // S'assurer que Authorization est présent si on a une session
      if (!headers.has('Authorization')) {
        // Essayer de récupérer le token depuis localStorage
        try {
          const sessionStr = localStorage.getItem('sb-pqfatdcrzmvqlolnmxkb-auth-token');
          if (sessionStr) {
            const session = JSON.parse(sessionStr);
            if (session?.access_token) {
              headers.set('Authorization', `Bearer ${session.access_token}`);
            }
          }
        } catch (e) {
          // Si pas de session, utiliser la clé anon comme Authorization
          headers.set('Authorization', `Bearer ${SUPABASE_ANON_KEY}`);
        }
      }
      
      // Créer de nouvelles options avec les headers corrigés
      const newOptions = {
        ...options,
        headers: headers
      };
      
      // Exécuter la requête avec les headers corrigés
      return originalFetch.call(this, url, newOptions);
    }
    
    // Pour les autres requêtes, utiliser fetch normal
    return originalFetch.apply(this, args);
  };
  
  // Marquer fetch comme modifié pour éviter les doubles modifications
  (window.fetch as any).__supabaseFixed = true;
  
  console.log('✅ Interception fetch activée pour corriger les erreurs 406');
}

// Exporter pour utilisation
export function enable406Fix() {
  // La fonction est déjà exécutée au chargement du module
  console.log('✅ Fix 406 activé');
}
