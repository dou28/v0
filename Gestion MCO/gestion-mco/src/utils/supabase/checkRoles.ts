import { supabase } from './client';

/**
 * Vérifie et affiche les informations sur les rôles utilisateurs
 * À utiliser dans la console du navigateur pour diagnostiquer les rôles
 */
export async function checkUserRole() {
  try {
    // 1. Récupérer l'utilisateur connecté
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      console.error('❌ Utilisateur non connecté:', authError);
      return null;
    }

    console.log('✅ Utilisateur connecté:', user.email);

    // 2. Récupérer le profil utilisateur
    const { data: profile, error: profileError } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('id', user.id)
      .single();

    if (profileError) {
      console.error('❌ Erreur récupération profil:', profileError);
      return null;
    }

    console.log('📝 Profil utilisateur:', {
      email: profile.email,
      name: profile.name,
      role: profile.role || '❌ PAS DE RÔLE DÉFINI',
      id: profile.id
    });

    // 3. Récupérer les rôles dans les organisations
    const { data: orgMemberships, error: orgError } = await supabase
      .from('organization_members')
      .select(`
        role,
        organization_id,
        organizations (
          name
        )
      `)
      .eq('user_id', user.id);

    if (orgError) {
      console.error('❌ Erreur récupération organisations:', orgError);
    } else {
      console.log('🏢 Rôles dans les organisations:', orgMemberships);
    }

    // 4. Résumé
    const isGlobalAdmin = profile.role === 'admin';
    const orgAdminCount = orgMemberships?.filter(m => m.role === 'admin').length || 0;

    console.log('\n📊 RÉSUMÉ:');
    console.log(`- Admin global: ${isGlobalAdmin ? '✅ OUI' : '❌ NON'}`);
    console.log(`- Admin dans ${orgAdminCount} organisation(s)`);
    console.log(`- Membre de ${orgMemberships?.length || 0} organisation(s)`);

    if (!isGlobalAdmin && orgAdminCount === 0) {
      console.warn('\n⚠️ ATTENTION: Vous n\'êtes admin nulle part !');
      console.log('Pour devenir admin, exécutez dans Supabase SQL Editor:');
      console.log(`UPDATE user_profiles SET role = 'admin' WHERE email = '${user.email}';`);
    }

    return {
      user,
      profile,
      organizations: orgMemberships,
      isGlobalAdmin,
      canAddCustomFields: isGlobalAdmin || orgAdminCount > 0
    };

  } catch (error) {
    console.error('❌ Erreur lors de la vérification:', error);
    return null;
  }
}

/**
 * Tente de définir l'utilisateur actuel comme admin
 * ⚠️ NE FONCTIONNERA QUE SI LES POLITIQUES RLS LE PERMETTENT
 */
export async function setMeAsAdmin() {
  try {
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      console.error('❌ Non connecté');
      return false;
    }

    const { error } = await supabase
      .from('user_profiles')
      .update({ role: 'admin' })
      .eq('id', user.id);

    if (error) {
      console.error('❌ Erreur:', error);
      console.log('\n⚠️ Cette opération peut être bloquée par les politiques RLS.');
      console.log('Utilisez plutôt le SQL Editor de Supabase pour exécuter:');
      console.log(`UPDATE user_profiles SET role = 'admin' WHERE email = '${user.email}';`);
      return false;
    }

    console.log('✅ Rôle admin défini avec succès !');
    return true;

  } catch (error) {
    console.error('❌ Erreur:', error);
    return false;
  }
}

/**
 * Liste tous les utilisateurs et leurs rôles
 * Utile pour voir qui est admin
 */
export async function listAllUsers() {
  try {
    const { data, error } = await supabase
      .from('user_profiles')
      .select('id, email, name, role, created_at')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('❌ Erreur:', error);
      return null;
    }

    console.table(data);
    return data;

  } catch (error) {
    console.error('❌ Erreur:', error);
    return null;
  }
}

// Exporter pour utilisation dans la console du navigateur
if (typeof window !== 'undefined') {
  (window as any).checkUserRole = checkUserRole;
  (window as any).setMeAsAdmin = setMeAsAdmin;
  (window as any).listAllUsers = listAllUsers;
}
