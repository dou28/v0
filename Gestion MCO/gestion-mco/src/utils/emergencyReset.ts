import { supabase } from '../lib/supabase';

/**
 * Reset d'urgence - Nettoie tout et force un redémarrage propre
 * À utiliser UNIQUEMENT si l'application est bloquée
 */
export async function emergencyReset() {
  console.log('');
  console.log('╔════════════════════════════════════════════════════════════╗');
  console.log('║        🚨 EMERGENCY RESET - RÉINITIALISATION TOTALE       ║');
  console.log('╚════════════════════════════════════════════════════════════╝');
  console.log('');
  
  const confirmReset = confirm(
    '⚠️ ATTENTION ⚠️\n\n' +
    'Cette action va :\n' +
    '• Déconnecter l\'utilisateur actuel\n' +
    '• Effacer tout le cache local\n' +
    '• Recharger complètement la page\n\n' +
    'Voulez-vous continuer ?'
  );
  
  if (!confirmReset) {
    console.log('❌ Reset annulé par l\'utilisateur');
    return;
  }
  
  console.log('🔄 Étape 1/5 - Déconnexion de Supabase...');
  try {
    await supabase.auth.signOut();
    console.log('✅ Déconnexion réussie');
  } catch (e: any) {
    console.warn('⚠️ Erreur lors de la déconnexion (normal si déjà déconnecté):', e.message);
  }
  
  console.log('🔄 Étape 2/5 - Nettoyage du localStorage...');
  try {
    localStorage.clear();
    console.log('✅ localStorage nettoyé');
  } catch (e: any) {
    console.warn('⚠️ Erreur lors du nettoyage du localStorage:', e.message);
  }
  
  console.log('🔄 Étape 3/5 - Nettoyage du sessionStorage...');
  try {
    sessionStorage.clear();
    console.log('✅ sessionStorage nettoyé');
  } catch (e: any) {
    console.warn('⚠️ Erreur lors du nettoyage du sessionStorage:', e.message);
  }
  
  console.log('🔄 Étape 4/5 - Nettoyage des cookies Supabase...');
  try {
    document.cookie.split(';').forEach(cookie => {
      const name = cookie.split('=')[0].trim();
      if (name.includes('supabase') || name.includes('sb-')) {
        document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;`;
        console.log('   Supprimé:', name);
      }
    });
    console.log('✅ Cookies nettoyés');
  } catch (e: any) {
    console.warn('⚠️ Erreur lors du nettoyage des cookies:', e.message);
  }
  
  console.log('🔄 Étape 5/5 - Rechargement de la page...');
  console.log('');
  console.log('✅ RESET TERMINÉ - Rechargement dans 2 secondes...');
  console.log('');
  
  setTimeout(() => {
    window.location.href = window.location.origin;
  }, 2000);
}

/**
 * Reset léger - Déconnexion et rechargement simple
 */
export async function softReset() {
  console.log('🔄 Soft Reset - Déconnexion et rechargement...');
  
  try {
    await supabase.auth.signOut();
    console.log('✅ Déconnexion réussie');
  } catch (e: any) {
    console.warn('⚠️ Erreur lors de la déconnexion:', e.message);
  }
  
  console.log('🔄 Rechargement de la page...');
  window.location.reload();
}

/**
 * Vérifier et réparer la session si nécessaire
 */
export async function repairSession() {
  console.log('🔧 Vérification et réparation de la session...');
  
  const { data: { session }, error } = await supabase.auth.getSession();
  
  if (error) {
    console.error('❌ Erreur lors de la récupération de la session:', error.message);
    console.log('💡 Solution: Utilisez emergencyReset()');
    return false;
  }
  
  if (!session) {
    console.log('⚠️ Aucune session active - vous devez vous connecter');
    return false;
  }
  
  // Vérifier si le token est expiré
  const now = Math.floor(Date.now() / 1000);
  const expiresAt = session.expires_at || 0;
  const isExpired = expiresAt < now;
  
  if (isExpired) {
    console.log('⏰ Token expiré - tentative de rafraîchissement...');
    
    const { data, error: refreshError } = await supabase.auth.refreshSession();
    
    if (refreshError) {
      console.error('❌ Impossible de rafraîchir le token:', refreshError.message);
      console.log('💡 Solution: Reconnectez-vous ou utilisez emergencyReset()');
      return false;
    }
    
    if (data.session) {
      console.log('✅ Token rafraîchi avec succès !');
      return true;
    }
  }
  
  console.log('✅ Session valide et fonctionnelle');
  return true;
}

// Export uniquement - l'initialisation globale est gérée par initDebugTools.ts