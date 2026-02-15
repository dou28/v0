// Script pour vérifier quelles données de test existent réellement
// Utilise la clé service_role pour contourner RLS

const { createClient } = require('@supabase/supabase-js');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://pqfatdcrzmvqlolnmxkb.supabase.co';
const serviceRoleKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

async function verifierDonneesTest() {
  console.log('🔍 VÉRIFICATION DES DONNÉES DE TEST\n');
  console.log('='.repeat(70));
  console.log('');

  try {
    // Vérifier les organisations de test (même méthode que DiagnosticCenter)
    console.log('📋 Organisations de test:');
    
    // Utiliser les mêmes requêtes séparées que DiagnosticCenter
    const { data: testOrgs1 } = await supabase.from('organizations').select('id, name').ilike('name', 'TEST_%');
    const { data: testOrgs2 } = await supabase.from('organizations').select('id, name').ilike('name', 'TEST_PERMISSIONS_%');
    const { data: testOrgs3 } = await supabase.from('organizations').select('id, name').ilike('name', 'TEST_DIAGNOSTIC_%');
    const { data: testOrgs4 } = await supabase.from('organizations').select('id, name').ilike('name', 'TEST_TEMP_ORG_%');
    const { data: testOrgs5 } = await supabase.from('organizations').select('id, name').ilike('name', 'TEST_PERMISSION_CHECK_%');
    
    const allTestOrgs = [
      ...(testOrgs1 || []),
      ...(testOrgs2 || []),
      ...(testOrgs3 || []),
      ...(testOrgs4 || []),
      ...(testOrgs5 || [])
    ];
    const uniqueTestOrgs = Array.from(new Map(allTestOrgs.map(org => [org.id, org])).values());
    const orgs = uniqueTestOrgs;
    const orgsError = null;

    if (orgsError) {
      console.error('❌ Erreur:', orgsError.message);
    } else {
      console.log(`   Trouvé: ${orgs?.length || 0} organisation(s)`);
      orgs?.forEach((org, index) => {
        console.log(`   ${index + 1}. ${org.name} (${org.id.substring(0, 8)}...)`);
      });
    }
    console.log('');

    // Vérifier les notes de test (même méthode que DiagnosticCenter)
    console.log('📋 Notes de test:');
    const { data: notes, error: notesError } = await supabase
      .from('notes')
      .select('id, title, organization_id, created_at')
      .ilike('title', 'TEST_%');

    if (notesError) {
      console.error('❌ Erreur:', notesError.message);
    } else {
      console.log(`   Trouvé: ${notes?.length || 0} note(s)`);
      notes?.forEach((note, index) => {
        console.log(`   ${index + 1}. ${note.title} (${note.id.substring(0, 8)}...)`);
      });
    }
    console.log('');

    // Vérifier les véhicules de test (même méthode que DiagnosticCenter)
    console.log('📋 Véhicules de test:');
    const { data: testVehicles1 } = await supabase.from('vehicles').select('id, immatriculation').ilike('immatriculation', 'TEST_%');
    const { data: testVehicles2 } = await supabase.from('vehicles').select('id, immatriculation').ilike('immatriculation', 'TEST_TEMP_%');
    
    const allTestVehicles = [
      ...(testVehicles1 || []),
      ...(testVehicles2 || [])
    ];
    const uniqueTestVehicles = Array.from(new Map(allTestVehicles.map(v => [v.id, v])).values());
    const vehicles = uniqueTestVehicles;
    const vehiclesError = null;

    if (vehiclesError) {
      console.error('❌ Erreur:', vehiclesError.message);
    } else {
      console.log(`   Trouvé: ${vehicles?.length || 0} véhicule(s)`);
      vehicles?.forEach((vehicle, index) => {
        console.log(`   ${index + 1}. ${vehicle.immatriculation} (${vehicle.id.substring(0, 8)}...)`);
      });
    }
    console.log('');

    // Résumé
    const total = (orgs?.length || 0) + (notes?.length || 0) + (vehicles?.length || 0);
    console.log('📊 RÉSUMÉ:');
    console.log(`   Total données de test: ${total}`);
    console.log(`   - Organisations: ${orgs?.length || 0}`);
    console.log(`   - Notes: ${notes?.length || 0}`);
    console.log(`   - Véhicules: ${vehicles?.length || 0}`);
    console.log('');

    if (total === 0) {
      console.log('✅ Aucune donnée de test trouvée. La base de données est propre !\n');
    } else {
      console.log('⚠️  Des données de test ont été trouvées mais n\'ont pas été supprimées.');
      console.log('   Vérifiez que les patterns dans cleanup-test-data-rpc.sql correspondent.\n');
    }

  } catch (error) {
    console.error('❌ Erreur:', error.message);
    if (error.stack) {
      console.error('Stack:', error.stack);
    }
    process.exit(1);
  }
}

verifierDonneesTest();
