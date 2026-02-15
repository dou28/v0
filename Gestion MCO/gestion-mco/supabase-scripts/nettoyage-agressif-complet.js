// Script de nettoyage agressif - Supprime TOUTES les données qui pourraient être des tests
// Utilise service_role pour contourner RLS
// Conforme à la règle Autonomie-Supabase-Expert

const { createClient } = require('@supabase/supabase-js');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://pqfatdcrzmvqlolnmxkb.supabase.co';
const serviceRoleKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY;

if (!serviceRoleKey) {
  console.error('❌ Erreur: VITE_SUPABASE_SERVICE_ROLE_KEY non définie dans .env');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

function isTestData(name, createdDate) {
  if (!name) return false;
  const nameLower = name.toLowerCase();
  const created = new Date(createdDate);
  const now = new Date();
  const daysDiff = (now - created) / (1000 * 60 * 60 * 24);
  
  // Patterns de test
  const testPatterns = [
    'test_',
    'test_permissions_',
    'test_diagnostic_',
    'test_temp_',
    'test_permission_check_',
    'test_delete_',
  ];
  
  // Vérifier les patterns exacts
  for (const pattern of testPatterns) {
    if (nameLower.startsWith(pattern)) return true;
  }
  
  // Vérifier si c'est exactement "test"
  if (nameLower === 'test' && daysDiff <= 30) return true;
  
  // Vérifier si le nom contient "test" et a été créé récemment
  if (nameLower.includes('test') && daysDiff <= 7) return true;
  
  return false;
}

async function nettoyageAgressif() {
  console.log('🚀 NETTOYAGE AGRESSIF COMPLET (Règle d\'Autonomie)\n');
  console.log('='.repeat(70));
  console.log('');

  try {
    let totalSupprime = 0;
    const details = {
      organizations: 0,
      notes: 0,
      vehicles: 0,
    };

    // 1. Récupérer TOUTES les organisations et filtrer celles qui sont des tests
    console.log('📋 Étape 1: Analyse de TOUTES les organisations...');
    const { data: allOrgs, error: orgsError } = await supabase
      .from('organizations')
      .select('id, name, created_at')
      .order('created_at', { ascending: false });

    if (orgsError) {
      console.error('❌ Erreur:', orgsError.message);
    } else {
      const testOrgs = allOrgs?.filter(org => isTestData(org.name, org.created_at)) || [];
      console.log(`   Trouvé: ${testOrgs.length} organisation(s) de test sur ${allOrgs?.length || 0} total`);

      if (testOrgs.length > 0) {
        // Supprimer d'abord les membres
        for (const org of testOrgs) {
          await supabase
            .from('organization_members')
            .delete()
            .eq('organization_id', org.id);
        }

        // Puis supprimer les organisations
        const orgIds = testOrgs.map(o => o.id);
        const { error: deleteError } = await supabase
          .from('organizations')
          .delete()
          .in('id', orgIds);

        if (!deleteError) {
          details.organizations = testOrgs.length;
          totalSupprime += testOrgs.length;
          console.log(`   ✅ ${testOrgs.length} organisation(s) supprimée(s)`);
          testOrgs.forEach(org => {
            console.log(`      - "${org.name}" (${org.id.substring(0, 8)}...)`);
          });
        } else {
          console.error(`   ❌ Erreur suppression: ${deleteError.message}`);
        }
      }
    }
    console.log('');

    // 2. Récupérer TOUTES les notes et filtrer celles qui sont des tests
    console.log('📋 Étape 2: Analyse de TOUTES les notes...');
    const { data: allNotes, error: notesError } = await supabase
      .from('notes')
      .select('id, title, created_at')
      .order('created_at', { ascending: false })
      .limit(100);

    if (notesError) {
      console.error('❌ Erreur:', notesError.message);
    } else {
      const testNotes = allNotes?.filter(note => isTestData(note.title, note.created_at)) || [];
      console.log(`   Trouvé: ${testNotes.length} note(s) de test sur ${allNotes?.length || 0} total`);

      if (testNotes.length > 0) {
        const noteIds = testNotes.map(n => n.id);
        const { error: deleteError } = await supabase
          .from('notes')
          .delete()
          .in('id', noteIds);

        if (!deleteError) {
          details.notes = testNotes.length;
          totalSupprime += testNotes.length;
          console.log(`   ✅ ${testNotes.length} note(s) supprimée(s)`);
          testNotes.forEach(note => {
            console.log(`      - "${note.title}" (${note.id.substring(0, 8)}...)`);
          });
        } else {
          console.error(`   ❌ Erreur suppression: ${deleteError.message}`);
        }
      }
    }
    console.log('');

    // 3. Récupérer TOUS les véhicules et filtrer ceux qui sont des tests
    console.log('📋 Étape 3: Analyse de TOUS les véhicules...');
    const { data: allVehicles, error: vehiclesError } = await supabase
      .from('vehicles')
      .select('id, immatriculation, created_at')
      .order('created_at', { ascending: false })
      .limit(100);

    if (vehiclesError) {
      console.error('❌ Erreur:', vehiclesError.message);
    } else {
      const testVehicles = allVehicles?.filter(v => isTestData(v.immatriculation, v.created_at)) || [];
      console.log(`   Trouvé: ${testVehicles.length} véhicule(s) de test sur ${allVehicles?.length || 0} total`);

      if (testVehicles.length > 0) {
        const vehicleIds = testVehicles.map(v => v.id);
        const { error: deleteError } = await supabase
          .from('vehicles')
          .delete()
          .in('id', vehicleIds);

        if (!deleteError) {
          details.vehicles = testVehicles.length;
          totalSupprime += testVehicles.length;
          console.log(`   ✅ ${testVehicles.length} véhicule(s) supprimé(s)`);
          testVehicles.forEach(vehicle => {
            console.log(`      - "${vehicle.immatriculation}" (${vehicle.id.substring(0, 8)}...)`);
          });
        } else {
          console.error(`   ❌ Erreur suppression: ${deleteError.message}`);
        }
      }
    }
    console.log('');

    // Résumé final
    console.log('📊 RÉSUMÉ FINAL:');
    console.log(`   ✅ Total données supprimées: ${totalSupprime}`);
    console.log(`      - Organisations: ${details.organizations}`);
    console.log(`      - Notes: ${details.notes}`);
    console.log(`      - Véhicules: ${details.vehicles}`);
    console.log('');

    if (totalSupprime > 0) {
      console.log('✅ NETTOYAGE RÉUSSI!');
      console.log(`   ${totalSupprime} donnée(s) de test supprimée(s) directement via service_role.`);
      console.log('   Toutes les restrictions RLS ont été contournées.\n');
    } else {
      console.log('⚠️  Aucune donnée de test identifiée avec service_role.');
      console.log('   Les données signalées par DiagnosticCenter sont peut-être');
      console.log('   visibles uniquement via RLS pour l\'utilisateur authentifié.\n');
      console.log('💡 SOLUTION: Mettez à jour la fonction RPC dans Supabase');
      console.log('   pour qu\'elle supprime aussi ces données.\n');
    }

  } catch (error) {
    console.error('❌ Erreur:', error.message);
    if (error.stack) {
      console.error('Stack:', error.stack);
    }
    process.exit(1);
  }
}

nettoyageAgressif();
