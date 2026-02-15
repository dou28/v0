/**
 * Initialiser tous les outils de debug au démarrage de l'application
 */
import { supabase } from '../lib/supabase';
import { getValidAccessToken } from './auth';
import { projectId, publicAnonKey } from './supabase/info';

// Fonction pour vérifier la session courante
(window as any).checkSession = async () => {
  console.log('');
  console.log('╔══════════════════════════════════════════════════════════╗');
  console.log('║  🔍 VÉRIFICATION DE LA SESSION                          ║');
  console.log('╚══════════════════════════════════════════════════════════╝');
  console.log('');
  
  try {
    const { data: { session }, error } = await supabase.auth.getSession();
    
    if (error) {
      console.error('❌ Erreur lors de la récupération de la session:', error);
      return { error };
    }
    
    if (!session) {
      console.log('❌ PAS DE SESSION ACTIVE');
      console.log('');
      console.log('📝 Vous devez vous connecter avec :');
      console.log('   - Email et mot de passe valides');
      console.log('   - Utilisateur existant dans Supabase');
      return { session: null };
    }
    
    console.log('✅ SESSION ACTIVE');
    console.log('');
    console.log('👤 Utilisateur:');
    console.log('   ID:', session.user.id);
    console.log('   Email:', session.user.email);
    console.log('   Rôle:', session.user.user_metadata?.role || '(aucun)');
    console.log('');
    console.log('🔑 Token:');
    console.log('   Longueur:', session.access_token.length);
    console.log('   Format JWT?:', session.access_token.split('.').length === 3);
    console.log('   Premier 50 chars:', session.access_token.substring(0, 50));
    console.log('   Est ANON_KEY?:', session.access_token === publicAnonKey);
    console.log('');
    console.log('⏰ Expiration:');
    if (session.expires_at) {
      const expiresDate = new Date(session.expires_at * 1000);
      const now = new Date();
      const isExpired = expiresDate < now;
      const timeLeft = Math.floor((expiresDate.getTime() - now.getTime()) / 1000 / 60);
      
      console.log('   Expire le:', expiresDate.toISOString());
      console.log('   Expiré?:', isExpired ? '❌ OUI' : '✅ NON');
      console.log('   Temps restant:', isExpired ? 'Expiré' : `${timeLeft} minutes`);
    }
    console.log('');
    
    // Décoder le payload
    if (session.access_token) {
      try {
        const parts = session.access_token.split('.');
        if (parts.length === 3) {
          let payload = parts[1];
          while (payload.length % 4 !== 0) {
            payload += '=';
          }
          const decoded = JSON.parse(atob(payload));
          console.log('📦 Payload JWT décodé:');
          console.log(JSON.stringify(decoded, null, 2));
        }
      } catch (e) {
        console.error('⚠️ Could not decode token:', e);
      }
    }
    
    return { session };
  } catch (err: any) {
    console.error('❌ Exception:', err.message);
    return { error: err };
  }
};

// Fonction pour vérifier le token valide
(window as any).checkToken = async () => {
  console.log('========================================');
  console.log('🔑 TOKEN CHECK');
  console.log('========================================');
  
  const token = await getValidAccessToken();
  
  if (!token) {
    console.error('❌ No valid token obtained');
    console.log('💡 Please sign in first');
    return;
  }
  
  console.log('✅ Valid token obtained');
  console.log('  - Token (first 50 chars):', token.substring(0, 50));
  console.log('  - Token length:', token.length);
  console.log('  - Is JWT:', token.split('.').length === 3);
  
  // Décoder
  try {
    const parts = token.split('.');
    if (parts.length === 3) {
      let payload = parts[1];
      while (payload.length % 4 !== 0) {
        payload += '=';
      }
      const decoded = JSON.parse(atob(payload));
      console.log('  - Payload:', decoded);
      
      const now = Math.floor(Date.now() / 1000);
      const timeLeft = (decoded.exp || 0) - now;
      console.log('  - Expires in:', Math.floor(timeLeft / 60), 'minutes');
    }
  } catch (e) {
    console.error('  - Could not decode:', e);
  }
  
  console.log('========================================');
};

// Fonction pour forcer une nouvelle connexion
(window as any).forceRelogin = async () => {
  console.log('🚪 Forcing logout and clearing session...');
  await supabase.auth.signOut();
  localStorage.clear();
  sessionStorage.clear();
  console.log('✅ Cleared. Please refresh and login again.');
  window.location.href = '/';
};

// Fonction pour tester la validation JWT
(window as any).testJWT = async () => {
  try {
    console.log('');
    console.log('========================================');
    console.log('🧪 TEST JWT - START');
    console.log('========================================');
    
    // Récupérer la session
    const { data: { session }, error: sessionError } = await supabase.auth.getSession();
    
    if (sessionError) {
      console.error('❌ Error getting session:', sessionError);
      return;
    }
    
    if (!session) {
      console.error('❌ No active session');
      console.error('');
      console.error('🔧 SOLUTION: Vous devez vous connecter d\'abord!');
      console.error('');
      console.error('Tapez dans la console:');
      console.error('');
      console.error('  await supabase.auth.signInWithPassword({');
      console.error('    email: "votre@email.com",');
      console.error('    password: "votre-password"');
      console.error('  })');
      console.error('');
      return { error: 'No session' };
    }
    
    console.log('✅ Session found');
    console.log('📋 User:', session.user.email);
    console.log('📋 Token (first 100 chars):', session.access_token.substring(0, 100));
    console.log('📋 Token length:', session.access_token.length);
    
    // Appeler l'endpoint de diagnostic
    console.log('');
    console.log('🔍 Calling diagnostic endpoint...');
    
    const response = await fetch(
      `https://${projectId}.supabase.co/functions/v1/make-server-9031a145/diagnostic/test-jwt`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
          'Content-Type': 'application/json'
        }
      }
    );
    
    const diagnosticResults = await response.json();
    
    console.log('');
    console.log('========================================');
    console.log('📊 DIAGNOSTIC RESULTS');
    console.log('========================================');
    console.log(JSON.stringify(diagnosticResults, null, 2));
    console.log('');
    
    // Afficher un résumé visuel
    console.log('📋 Summary:');
    diagnosticResults.tests.forEach((test: any) => {
      const icon = test.passed ? '✅' : '❌';
      console.log(`${icon} ${test.name}: ${JSON.stringify(test.value)}`);
    });
    
    if (diagnosticResults.error) {
      console.error('');
      console.error('❌ ERROR:', diagnosticResults.error);
    }
    
    console.log('');
    console.log('========================================');
    console.log('🧪 TEST JWT - END');
    console.log('========================================');
    console.log('');
    
    return diagnosticResults;
  } catch (error) {
    console.error('❌ Error in testJWT:', error);
    return { error: String(error) };
  }
};

// Fonction pour afficher directement ce que authenticatedFetch() voit
(window as any).testAuthFetch = async () => {
  try {
    console.log('');
    console.log('========================================');
    console.log('🔍 TEST AUTHENTICATED FETCH');
    console.log('========================================');
    
    // Importer getValidAccessToken
    const { getValidAccessToken } = await import('./auth');
    
    console.log('📋 Calling getValidAccessToken()...');
    const token = await getValidAccessToken();
    
    if (!token) {
      console.error('❌ getValidAccessToken() returned null!');
      console.error('');
      console.error('🔧 Cela signifie qu\'il n\'y a PAS de session active.');
      console.error('   Connectez-vous d\'abord avec:');
      console.error('');
      console.error('   await supabase.auth.signInWithPassword({');
      console.error('     email: "votre@email.com",');
      console.error('     password: "votre-password"');
      console.error('   })');
      console.error('');
      return { error: 'No token' };
    }
    
    console.log('✅ Token obtained!');
    console.log('📋 Token (first 100 chars):', token.substring(0, 100));
    console.log('📋 Token length:', token.length);
    console.log('📋 Is JWT?:', token.split('.').length === 3);
    
    // Tester un appel réel
    console.log('');
    console.log('🌐 Testing real API call to /organizations/my-organizations...');
    
    const url = `https://${projectId}.supabase.co/functions/v1/make-server-9031a145/organizations/my-organizations`;
    const response = await fetch(url, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    console.log('📊 Response status:', response.status);
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ API call failed:', errorText);
      return { error: errorText, status: response.status };
    }
    
    const data = await response.json();
    console.log('✅ API call successful!');
    console.log('📊 Organizations:', data);
    
    console.log('');
    console.log('========================================');
    console.log('🔍 TEST COMPLETED SUCCESSFULLY');
    console.log('========================================');
    console.log('');
    
    return data;
  } catch (error) {
    console.error('❌ Error in testAuthFetch:', error);
    return { error: String(error) };
  }
};

// Fonction pour vérifier les variables d'environnement côté serveur
(window as any).checkServerEnv = async () => {
  try {
    console.log('');
    console.log('╔══════════════════════════════════════════════════════════╗');
    console.log('║  🔍 VÉRIFICATION DES VARIABLES D\'ENVIRONNEMENT          ║');
    console.log('╚══════════════════════════════════════════════════════════╝');
    console.log('');
    
    console.log('🌐 Calling server environment diagnostic...');
    
    const response = await fetch(
      `https://${projectId}.supabase.co/functions/v1/make-server-9031a145/diagnostic/env`
    );
    
    if (!response.ok) {
      console.error('❌ Failed to fetch environment info:', response.status);
      return { error: response.statusText };
    }
    
    const data = await response.json();
    
    console.log('📊 Variables d\'environnement côté serveur:');
    console.log('');
    console.log('🔑 SUPABASE_URL:', data.environment.SUPABASE_URL);
    console.log('🔑 SUPABASE_SERVICE_ROLE_KEY:', data.environment.SUPABASE_SERVICE_ROLE_KEY);
    console.log('🔑 SUPABASE_ANON_KEY:', data.environment.SUPABASE_ANON_KEY);
    console.log('');
    console.log('📝 Note:', data.note);
    console.log('');
    
    // Vérifier côté client aussi
    const { projectId: clientProjectId, publicAnonKey } = await import('./supabase/info');
    const expectedUrl = `https://${clientProjectId}.supabase.co`;
    
    console.log('📊 Comparaison client/serveur:');
    console.log('');
    console.log('🖥️ Client projectId:', clientProjectId);
    console.log('🖥️ Client URL attendue:', expectedUrl);
    console.log('🖥️ Client ANON_KEY (first 20):', publicAnonKey.substring(0, 20));
    console.log('');
    
    const urlMatch = data.environment.SUPABASE_URL === expectedUrl;
    const anonKeyMatch = data.environment.SUPABASE_ANON_KEY?.includes(publicAnonKey.substring(0, 20));
    
    console.log('✅ URL correspond?:', urlMatch ? '✅ OUI' : '❌ NON');
    console.log('✅ ANON_KEY correspond?:', anonKeyMatch ? '✅ OUI' : '❌ NON');
    console.log('');
    
    if (!urlMatch || !anonKeyMatch) {
      console.error('');
      console.error('╔══════════════════════════════════════════════════════════╗');
      console.error('║  ⚠️  PROBLÈME DE CONFIGURATION DÉTECTÉ                  ║');
      console.error('╟──────────────────────────────────────────────────────────╢');
      console.error('║  Les variables d\'environnement côté serveur ne          ║');
      console.error('║  correspondent pas au projet client !                   ║');
      console.error('║                                                          ║');
      console.error('║  🔧 Solution:                                           ║');
      console.error('║  Vérifiez que les secrets Supabase sont correctement   ║');
      console.error('║  configurés pour ce projet.                            ║');
      console.error('╚══════════════════════════════════════════════════════════╝');
      console.error('');
    }
    
    return data;
  } catch (error: any) {
    console.error('❌ Exception:', error.message);
    return { error: error.message };
  }
};

console.log('🛠️ Debug tools loaded!');
console.log('Available commands:');
console.log('  - checkSession()      : Check current Supabase session');
console.log('  - checkToken()        : Check if valid token can be obtained');
console.log('  - forceRelogin()      : Force logout and clear all storage');
console.log('  - openDiagnostic()    : Open diagnostic page');
console.log('  - openTokenDiagnostic() : Open token diagnostic page');
console.log('  - testJWT()           : Tester la validation JWT');
console.log('  - testAuthFetch()     : Tester authenticatedFetch()');
console.log('  - checkServerEnv()    : Check server environment variables');