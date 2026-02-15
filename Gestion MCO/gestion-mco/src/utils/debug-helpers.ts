import { supabase } from '../lib/supabase';
import { projectId, publicAnonKey } from './supabase/info';
import { getValidAccessToken } from './auth';

/**
 * Fonctions de diagnostic pour déboguer les problèmes d'authentification
 * Exposées globalement via window pour utilisation dans la console
 */

export async function checkSession() {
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
    
    return { session };
  } catch (err: any) {
    console.error('❌ Exception:', err.message);
    return { error: err };
  }
}

export async function checkToken() {
  console.log('');
  console.log('╔══════════════════════════════════════════════════════════╗');
  console.log('║  🔑 VÉRIFICATION DU TOKEN                               ║');
  console.log('╚══════════════════════════════════════════════════════════╝');
  console.log('');
  
  try {
    const token = await getValidAccessToken();
    
    if (!token) {
      console.log('❌ AUCUN TOKEN VALIDE');
      console.log('');
      console.log('📝 Cela signifie que:');
      console.log('   1. Vous n\'êtes pas connecté');
      console.log('   2. Votre session a expiré');
      console.log('   3. Le token est l\'ANON_KEY');
      console.log('');
      console.log('💡 Solution: Reconnectez-vous');
      return { token: null };
    }
    
    console.log('✅ TOKEN RÉCUPÉRÉ');
    console.log('');
    console.log('🔍 Détails:');
    console.log('   Longueur:', token.length);
    console.log('   Format JWT?:', token.split('.').length === 3);
    console.log('   Premier 50 chars:', token.substring(0, 50));
    console.log('   Est ANON_KEY?:', token === publicAnonKey);
    console.log('');
    
    // Décoder le payload
    if (token.split('.').length === 3) {
      try {
        let payload = token.split('.')[1];
        while (payload.length % 4 !== 0) {
          payload += '=';
        }
        const decoded = JSON.parse(atob(payload));
        
        console.log('📦 Payload JWT:');
        console.log('   User ID:', decoded.sub);
        console.log('   Email:', decoded.email);
        console.log('   Rôle:', decoded.role || decoded.user_metadata?.role || '(aucun)');
        console.log('   Expiration:', new Date(decoded.exp * 1000).toISOString());
        console.log('   Expiré?:', decoded.exp < Math.floor(Date.now() / 1000) ? '❌ OUI' : '✅ NON');
        console.log('');
      } catch (e: any) {
        console.log('⚠️ Impossible de décoder le payload:', e.message);
      }
    }
    
    return { token };
  } catch (err: any) {
    console.error('❌ Exception:', err.message);
    return { error: err };
  }
}

export async function forceRelogin() {
  console.log('');
  console.log('╔══════════════════════════════════════════════════════════╗');
  console.log('║  🔄 RECONNEXION FORCÉE                                  ║');
  console.log('╚══════════════════════════════════════════════════════════╝');
  console.log('');
  
  try {
    console.log('🔓 Déconnexion...');
    await supabase.auth.signOut();
    
    console.log('🗑️ Nettoyage du cache...');
    localStorage.clear();
    sessionStorage.clear();
    
    console.log('✅ Déconnexion complète réussie');
    console.log('');
    console.log('📝 Prochaines étapes:');
    console.log('   1. La page va se recharger dans 2 secondes');
    console.log('   2. Reconnectez-vous avec vos identifiants');
    console.log('');
    
    setTimeout(() => {
      window.location.reload();
    }, 2000);
    
    return { success: true };
  } catch (err: any) {
    console.error('❌ Erreur lors de la déconnexion:', err.message);
    return { error: err };
  }
}

export async function testAuthFetch() {
  console.log('');
  console.log('╔══════════════════════════════════════════════════════════╗');
  console.log('║  🧪 TEST DE L\'AUTHENTIFICATION AVEC L\'API              ║');
  console.log('╚══════════════════════════════════════════════════════════╝');
  console.log('');
  
  try {
    console.log('🔑 Récupération du token...');
    const token = await getValidAccessToken();
    
    if (!token) {
      console.log('❌ Aucun token disponible');
      console.log('');
      console.log('💡 Essayez: forceRelogin()');
      return { error: 'No token' };
    }
    
    console.log('✅ Token récupéré');
    console.log('   Premier 50 chars:', token.substring(0, 50));
    console.log('');
    
    console.log('🌐 Appel de l\'API de diagnostic...');
    const response = await fetch(
      `https://${projectId}.supabase.co/functions/v1/make-server-9031a145/diagnostic/test-jwt`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      }
    );
    
    console.log('📡 Réponse reçue:');
    console.log('   Status:', response.status);
    console.log('   OK?:', response.ok);
    console.log('');
    
    const data = await response.json();
    
    console.log('📊 Résultats du diagnostic serveur:');
    console.log('');
    
    if (data.tests && Array.isArray(data.tests)) {
      data.tests.forEach((test: any, i: number) => {
        const icon = test.passed ? '✅' : '❌';
        console.log(`${icon} Test ${i + 1}: ${test.name}`);
        if (typeof test.value === 'object') {
          console.log('   Détails:', JSON.stringify(test.value, null, 2));
        } else {
          console.log('   Valeur:', test.value);
        }
        console.log('');
      });
    }
    
    if (data.error) {
      console.log('❌ ERREUR SERVEUR:', data.error);
      console.log('');
      console.log('🔍 Cela signifie probablement que:');
      console.log('   1. Le token est expiré');
      console.log('   2. Le token n\'est pas un JWT Supabase valide');
      console.log('   3. Il y a un problème avec les clés Supabase côté serveur');
      console.log('');
      console.log('💡 Solution: forceRelogin()');
    } else {
      console.log('✅ TOUS LES TESTS ONT RÉUSSI !');
      console.log('');
      console.log('🎉 Votre authentification fonctionne correctement');
    }
    
    return data;
  } catch (err: any) {
    console.error('❌ Exception:', err.message);
    console.log('');
    console.log('🔍 Détails de l\'erreur:');
    console.log(err);
    return { error: err };
  }
}

export async function testOrganizationsFetch() {
  console.log('');
  console.log('╔══════════════════════════════════════════════════════════╗');
  console.log('║  🏢 TEST DE RÉCUPÉRATION DES ORGANISATIONS             ║');
  console.log('╚══════════════════════════════════════════════════════════╝');
  console.log('');
  
  try {
    console.log('🔑 Récupération du token...');
    const token = await getValidAccessToken();
    
    if (!token) {
      console.log('❌ Aucun token disponible');
      return { error: 'No token' };
    }
    
    console.log('✅ Token récupéré');
    console.log('');
    
    console.log('🌐 Appel de l\'API des organisations...');
    const response = await fetch(
      `https://${projectId}.supabase.co/functions/v1/make-server-9031a145/organizations/my-organizations`,
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      }
    );
    
    console.log('📡 Réponse reçue:');
    console.log('   Status:', response.status);
    console.log('   OK?:', response.ok);
    console.log('');
    
    const data = await response.json();
    
    if (!response.ok) {
      console.log('❌ ERREUR:', data);
      console.log('');
      console.log('💡 Essayez: testAuthFetch() pour diagnostiquer le problème');
      return { error: data };
    }
    
    console.log('✅ SUCCÈS !');
    console.log('');
    console.log('📊 Organisations récupérées:', data.organizations?.length || 0);
    if (data.organizations && data.organizations.length > 0) {
      console.log('');
      data.organizations.forEach((org: any, i: number) => {
        console.log(`${i + 1}. ${org.name || org.id}`);
        console.log(`   ID: ${org.id}`);
        console.log(`   Rôle: ${org.role}`);
      });
    }
    
    return data;
  } catch (err: any) {
    console.error('❌ Exception:', err.message);
    return { error: err };
  }
}

// Exposer les fonctions globalement
if (typeof window !== 'undefined') {
  (window as any).checkSession = checkSession;
  (window as any).checkToken = checkToken;
  (window as any).forceRelogin = forceRelogin;
  (window as any).testAuthFetch = testAuthFetch;
  (window as any).testOrganizationsFetch = testOrganizationsFetch;
  
  console.log('');
  console.log('╔══════════════════════════════════════════════════════════╗');
  console.log('║  🛠️ OUTILS DE DIAGNOSTIC CHARGÉS                       ║');
  console.log('╟──────────────────────────────────────────────────────────╢');
  console.log('║  Tapez ces commandes dans la console:                   ║');
  console.log('║                                                          ║');
  console.log('║  checkSession()            - Vérifier la session        ║');
  console.log('║  checkToken()              - Vérifier le token          ║');
  console.log('║  testAuthFetch()           - Tester l\'API diagnostic    ║');
  console.log('║  testOrganizationsFetch()  - Tester l\'API orgs         ║');
  console.log('║  forceRelogin()            - Se reconnecter             ║');
  console.log('╚══════════════════════════════════════════════════════════╝');
  console.log('');
}
