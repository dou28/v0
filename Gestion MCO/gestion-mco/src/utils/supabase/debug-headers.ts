// ============================================
// Script de débogage pour vérifier les en-têtes HTTP
// ============================================
// À exécuter dans la console du navigateur pour diagnostiquer les erreurs 406
// ============================================

export function debugSupabaseHeaders() {
  console.log('========================================');
  console.log('🔍 DIAGNOSTIC DES EN-TÊTES SUPABASE');
  console.log('========================================');
  
  // Vérifier le client Supabase
  const supabase = (window as any).supabase || (globalThis as any).supabase;
  
  if (!supabase) {
    console.error('❌ Client Supabase non trouvé');
    return;
  }
  
  console.log('✅ Client Supabase trouvé');
  console.log('URL:', supabase.supabaseUrl);
  console.log('Anon Key (premiers 20 chars):', supabase.supabaseKey?.substring(0, 20));
  
  // Vérifier la session
  supabase.auth.getSession().then(({ data: { session }, error }) => {
    if (error) {
      console.error('❌ Erreur lors de la récupération de la session:', error);
      return;
    }
    
    if (!session) {
      console.warn('⚠️ Aucune session active');
      console.log('→ Les requêtes utiliseront la clé anon');
    } else {
      console.log('✅ Session active trouvée');
      console.log('User ID:', session.user.id);
      console.log('Access Token (premiers 50 chars):', session.access_token?.substring(0, 50));
      console.log('Token expires at:', new Date(session.expires_at! * 1000));
    }
    
    // Tester une requête GET
    console.log('========================================');
    console.log('🧪 TEST DE REQUÊTE GET');
    console.log('========================================');
    
    supabase
      .from('clients')
      .select('*')
      .limit(1)
      .then(({ data, error }) => {
        if (error) {
          console.error('❌ Erreur lors de la requête:', error);
          console.error('Code:', error.code);
          console.error('Message:', error.message);
          console.error('Details:', error.details);
          console.error('Hint:', error.hint);
        } else {
          console.log('✅ Requête réussie');
          console.log('Données:', data);
        }
      });
  });
}

// Fonction pour intercepter les requêtes fetch
export function interceptSupabaseRequests() {
  const originalFetch = window.fetch;
  
  window.fetch = async function(...args) {
    const url = args[0] as string;
    
    // Intercepter uniquement les requêtes Supabase
    if (url.includes('supabase.co/rest/v1/')) {
      console.log('========================================');
      console.log('🌐 REQUÊTE SUPABASE INTERCEPTÉE');
      console.log('========================================');
      console.log('URL:', url);
      console.log('Options:', args[1]);
      console.log('Headers:', args[1]?.headers);
      
      // Exécuter la requête originale
      const response = await originalFetch.apply(this, args);
      
      console.log('Status:', response.status);
      console.log('Status Text:', response.statusText);
      
      if (response.status === 406) {
        console.error('❌ ERREUR 406 DÉTECTÉE');
        console.error('URL:', url);
        console.error('Headers envoyés:', args[1]?.headers);
        
        // Cloner la réponse pour lire le body
        const clonedResponse = response.clone();
        clonedResponse.text().then(text => {
          console.error('Body de la réponse:', text);
        });
      }
      
      return response;
    }
    
    return originalFetch.apply(this, args);
  };
  
  console.log('✅ Interception des requêtes Supabase activée');
}

// Exporter pour utilisation dans la console
if (typeof window !== 'undefined') {
  (window as any).debugSupabaseHeaders = debugSupabaseHeaders;
  (window as any).interceptSupabaseRequests = interceptSupabaseRequests;
}
