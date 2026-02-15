// ============================================
// INTERCEPTION GLOBALE POUR CORRIGER LES ERREURS 406
// ============================================
// Intercepte TOUTES les requêtes Supabase et corrige les en-têtes
// ============================================

const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBxZmF0ZGNyem12cWxvbG5teGtiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjczNzM2OTcsImV4cCI6MjA4Mjk0OTY5N30.IE2tKnJ9PJLXY60BuRL59uuMwyaesY2SQbE_2oGC2gg';

// Intercepter fetch GLOBALEMENT pour toutes les requêtes Supabase
if (typeof window !== 'undefined' && !(window.fetch as any).__supabaseIntercepted) {
  const originalFetch = window.fetch;
  
  window.fetch = async function(...args) {
    const url = args[0] as string;
    const options = args[1] || {};
    
    // Intercepter uniquement les requêtes Supabase REST API
    if (url && typeof url === 'string' && url.includes('supabase.co/rest/v1/')) {
      // Convertir les headers
      let headers: Headers;
      if (options.headers instanceof Headers) {
        headers = new Headers(options.headers);
      } else if (options.headers) {
        headers = new Headers(options.headers as Record<string, string>);
      } else {
        headers = new Headers();
      }
      
      // FORCER les en-têtes nécessaires pour éviter les erreurs 406
      headers.set('apikey', SUPABASE_ANON_KEY);
      headers.set('Accept', 'application/json');
      headers.set('Content-Type', 'application/json');
      
      // S'assurer que Authorization est présent
      if (!headers.has('Authorization')) {
        try {
          const sessionStr = localStorage.getItem('sb-pqfatdcrzmvqlolnmxkb-auth-token');
          if (sessionStr) {
            const session = JSON.parse(sessionStr);
            if (session?.access_token) {
              headers.set('Authorization', `Bearer ${session.access_token}`);
            } else {
              headers.set('Authorization', `Bearer ${SUPABASE_ANON_KEY}`);
            }
          } else {
            headers.set('Authorization', `Bearer ${SUPABASE_ANON_KEY}`);
          }
        } catch (e) {
          headers.set('Authorization', `Bearer ${SUPABASE_ANON_KEY}`);
        }
      }
      
      // Créer de nouvelles options
      const newOptions = {
        ...options,
        headers: headers
      };
      
      // Exécuter la requête et logger seulement en cas de 406
      const response = await originalFetch.call(this, url, newOptions);
      if (response.status === 406 && (url.includes('/clients') || url.includes('/interventions'))) {
        console.warn('Interception 406 (requête corrigée):', url.substring(0, 80));
      }
      return response;
    }
    
    // Pour les autres requêtes, utiliser fetch normal
    return originalFetch.apply(this, args);
  };
  
  // Marquer comme intercepté
  (window.fetch as any).__supabaseIntercepted = true;
  
  console.log('✅ Interception globale fetch activée pour corriger les erreurs 406');
}
