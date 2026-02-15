import { supabase } from '../lib/supabase';
import { projectId } from './supabase/info';

/**
 * Vérification complète du système
 * Appeler cette fonction pour diagnostiquer tous les problèmes potentiels
 */
export async function systemCheck() {
  console.log('');
  console.log('╔════════════════════════════════════════════════════════════╗');
  console.log('║         🔍 SYSTEM CHECK - DIAGNOSTIC COMPLET              ║');
  console.log('╚════════════════════════════════════════════════════════════╝');
  console.log('');

  const results = {
    session: false,
    token: false,
    serverHealth: false,
    organizations: false,
  };

  // 1. Vérifier la session
  console.log('1️⃣ Vérification de la session Supabase...');
  try {
    const { data: { session }, error } = await supabase.auth.getSession();
    
    if (error) {
      console.error('   ❌ Erreur:', error.message);
    } else if (!session) {
      console.log('   ⚠️  Aucune session active (non connecté)');
    } else {
      console.log('   ✅ Session active');
      console.log('      User ID:', session.user.id);
      console.log('      Email:', session.user.email);
      console.log('      Token valide:', session.access_token ? 'Oui' : 'Non');
      results.session = true;
      results.token = !!session.access_token;
    }
  } catch (e: any) {
    console.error('   ❌ Exception:', e.message);
  }
  console.log('');

  // 2. Vérifier le serveur backend
  console.log('2️⃣ Vérification du serveur backend...');
  try {
    const healthUrl = `https://${projectId}.supabase.co/functions/v1/make-server-9031a145/health`;
    const response = await fetch(healthUrl);
    
    if (response.ok) {
      const data = await response.json();
      console.log('   ✅ Serveur accessible');
      console.log('      Status:', data.status);
      results.serverHealth = true;
    } else {
      console.error('   ❌ Serveur inaccessible');
      console.error('      Status:', response.status);
    }
  } catch (e: any) {
    console.error('   ❌ Exception:', e.message);
  }
  console.log('');

  // 3. Vérifier les organisations (si connecté)
  if (results.session && results.token) {
    console.log('3️⃣ Vérification des organisations...');
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;
      
      const orgsUrl = `https://${projectId}.supabase.co/functions/v1/make-server-9031a145/organizations/my-organizations`;
      const response = await fetch(orgsUrl, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      
      if (response.ok) {
        const data = await response.json();
        console.log('   ✅ Organisations accessibles');
        console.log('      Nombre:', data.organizations?.length || 0);
        results.organizations = true;
      } else {
        const errorText = await response.text();
        console.error('   ❌ Erreur lors de la récupération');
        console.error('      Status:', response.status);
        console.error('      Message:', errorText);
      }
    } catch (e: any) {
      console.error('   ❌ Exception:', e.message);
    }
    console.log('');
  }

  // Résumé
  console.log('╔════════════════════════════════════════════════════════════╗');
  console.log('║                      📊 RÉSUMÉ                             ║');
  console.log('╚════════════════════════════════════════════════════════════╝');
  console.log('');
  
  const allGood = Object.values(results).every(r => r);
  
  if (allGood) {
    console.log('   🎉 TOUT FONCTIONNE PARFAITEMENT !');
  } else {
    console.log('   ⚠️  Certains problèmes détectés :');
    if (!results.session) console.log('      - Session inactive (connectez-vous)');
    if (!results.token) console.log('      - Token invalide');
    if (!results.serverHealth) console.log('      - Serveur backend inaccessible');
    if (!results.organizations) console.log('      - Impossible de récupérer les organisations');
  }
  
  console.log('');
  console.log('═══════════════════════════════════════════════════════════');
  console.log('');

  return results;
}

// Export uniquement - l'initialisation globale est gérée par initDebugTools.ts