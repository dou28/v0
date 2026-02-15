import { supabase } from '../lib/supabase';
import { publicAnonKey } from '../utils/supabase/info';

// Activer/désactiver les logs détaillés
const ENABLE_DETAILED_LOGS = true; // Réactivé pour faciliter le diagnostic

/**
 * Récupère un token d'accès valide et frais
 * Rafraîchit automatiquement le token si nécessaire
 */
export async function getValidAccessToken(): Promise<string | null> {
  try {
    const { data: { session }, error } = await supabase.auth.getSession();
    
    if (error) {
      console.error('❌ Error getting session:', error);
      return null;
    }
    
    if (!session) {
      console.error('');
      console.error('╔══════════════════════════════════════════════════════════╗');
      console.error('║  ❌ PAS DE SESSION ACTIVE                               ║');
      console.error('╟──────────────────────────────────────────────────────────╢');
      console.error('║  Aucune session Supabase trouvée.                       ║');
      console.error('║  Cela signifie que vous n\'êtes PAS connecté.            ║');
      console.error('║                                                          ║');
      console.error('║  🔧 Solutions possibles:                                ║');
      console.error('║  1. Connectez-vous d\'abord avec un email et password   ║');
      console.error('║  2. Si vous êtes sur la page de login, le problème     ║');
      console.error('║     vient peut-être du fait que LoginPage ne connecte  ║');
      console.error('║     pas vraiment l\'utilisateur à Supabase              ║');
      console.error('║                                                          ║');
      console.error('║  💡 Vérifiez:                                           ║');
      console.error('║  - Que le signIn() est bien appelé                     ║');
      console.error('║  - Qu\'il n\'y a pas d\'erreur dans la console            ║');
      console.error('╚══════════════════════════════════════════════════════════╝');
      console.error('');
      return null;
    }
    
    if (ENABLE_DETAILED_LOGS) {
      console.log('========================================');
      console.log('🔑 GETTING VALID ACCESS TOKEN - START');
      console.log('========================================');
    }
    
    // VÉRIFICATION CRITIQUE : S'assurer que ce n'est PAS l'anon key
    if (session.access_token === publicAnonKey) {
      console.error('❌ CRITICAL ERROR: Session access_token is the ANON KEY!');
      console.error('❌ This should never happen. The session is corrupted.');
      console.error('❌ Please run: openTokenDiagnostic()');
      return null;
    }
    
    // Vérifier si le token expire bientôt (dans moins de 5 minutes)
    const expiresAt = session.expires_at;
    if (expiresAt) {
      const now = Math.floor(Date.now() / 1000);
      const timeUntilExpiry = expiresAt - now;
      
      if (ENABLE_DETAILED_LOGS) {
        console.log(`🕐 Token expires in ${timeUntilExpiry} seconds (${Math.floor(timeUntilExpiry / 60)} minutes)`);
      }
      
      // Si le token expire dans moins de 5 minutes, le rafraîchir
      if (timeUntilExpiry < 300) {
        console.log('⚠️ Token expires soon, refreshing...');
        const { data: refreshData, error: refreshError } = await supabase.auth.refreshSession();
        
        if (refreshError) {
          console.error('❌ Error refreshing session:', refreshError);
          // Continuer avec le token actuel si le rafraîchissement échoue
        } else if (refreshData?.session?.access_token) {
          console.log('✅ Token refreshed successfully');
          return refreshData.session.access_token;
        }
      }
    }
    
    // Retourner le token actuel
    if (session.access_token) {
      if (ENABLE_DETAILED_LOGS) {
        console.log('✅ Valid token obtained (first 50 chars):', session.access_token.substring(0, 50));
        console.log('🔑 Token is JWT?:', session.access_token.split('.').length === 3);
      }
      return session.access_token;
    }
    
    console.error('❌ No access token in session');
    return null;
  } catch (error) {
    console.error('❌ Error getting valid access token:', error);
    return null;
  }
}

/**
 * Effectue une requête API authentifiée avec un token valide
 */
export async function authenticatedFetch(url: string, options: RequestInit = {}): Promise<Response> {
  const token = await getValidAccessToken();
  
  if (!token) {
    console.error('❌ No valid access token. Please sign in again.');
    console.error('❌ Run openTokenDiagnostic() for detailed analysis');
    throw new Error('No valid access token available. Please sign in again.');
  }
  
  const headers = {
    ...options.headers,
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json',
  };
  
  if (ENABLE_DETAILED_LOGS) {
    console.log('========================================');
    console.log('🌐 MAKING AUTHENTICATED REQUEST');
    console.log('========================================');
    console.log('🌐 URL:', url);
    console.log('🔑 Using token (first 50 chars):', token.substring(0, 50));
    console.log('🔑 Token length:', token.length);
    console.log('🔑 Token is JWT?:', token.split('.').length === 3);
    console.log('========================================');
  }
  
  return fetch(url, {
    ...options,
    headers,
  });
}

/**
 * Déconnexion résiliente - gère le 403 Forbidden sur /auth/v1/logout
 * Quand la session est déjà invalide côté serveur (JWT expiré), signOut() peut retourner 403.
 * Fallback: scope 'local' vide la session sans appeler le serveur.
 */
export async function robustSignOut(): Promise<{ error: Error | null }> {
  try {
    const { error } = await supabase.auth.signOut();
    if (error) {
      // 403 ou toute erreur serveur = vider la session localement (déconnexion réussie côté UX)
      await supabase.auth.signOut({ scope: 'local' });
      return { error: null };
    }
    return { error: null };
  } catch (err: unknown) {
    // Erreur (403, réseau, etc.) = vider la session localement
    try {
      await supabase.auth.signOut({ scope: 'local' });
    } catch {
      // Ignorer
    }
    return { error: null };
  }
}

/**
 * Force une déconnexion complète pour corriger les erreurs JWT 401
 * Vide le localStorage et fait un signOut complet
 * Règle 2000 - Autonomie : Exécution automatique
 */
export async function forceSignOut(): Promise<void> {
  try {
    console.log('🔓 Force SignOut - Déconnexion complète pour corriger JWT 401...');
    
    // 1. Déconnexion Supabase (résilient au 403)
    try {
      await robustSignOut();
      console.log('✅ Supabase signOut réussi');
    } catch (error: any) {
      console.warn('⚠️ Erreur signOut Supabase (peut être normal):', error.message);
    }
    
    // 2. Nettoyer le localStorage (tous les tokens et données de session)
    try {
      const keysToRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && (
          key.includes('supabase') ||
          key.includes('auth') ||
          key.includes('token') ||
          key.includes('session') ||
          key.startsWith('sb-')
        )) {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach(key => localStorage.removeItem(key));
      console.log(`✅ ${keysToRemove.length} clé(s) de session supprimée(s) du localStorage`);
    } catch (error: any) {
      console.warn('⚠️ Erreur nettoyage localStorage:', error.message);
    }
    
    // 3. Nettoyer le sessionStorage
    try {
      sessionStorage.clear();
      console.log('✅ sessionStorage nettoyé');
    } catch (error: any) {
      console.warn('⚠️ Erreur nettoyage sessionStorage:', error.message);
    }
    
    // 4. Recharger la page pour régénérer le token
    console.log('🔄 Rechargement de la page dans 1 seconde...');
    setTimeout(() => {
      window.location.reload();
    }, 1000);
    
  } catch (error: any) {
    console.error('❌ Erreur lors de forceSignOut:', error);
    // Recharger quand même la page
    setTimeout(() => {
      window.location.reload();
    }, 1000);
  }
}