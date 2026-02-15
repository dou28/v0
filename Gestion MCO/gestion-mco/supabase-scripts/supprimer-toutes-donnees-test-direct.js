// Script pour supprimer DIRECTEMENT toutes les données de test via service_role
// Contourne RLS et supprime toutes les données de test sans passer par la fonction RPC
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

async function supprimerToutesDonneesTest() {
  console.log('🚀 SUPPRESSION DIRECTE DE TOUTES LES DONNÉES DE TEST\n');
  console.log('='.repeat(70));
  console.log('');

  try {
    let totalSupprime = 0;
    const details = {
      organizations: 0,
      notes: 0,
      vehicles: 0,
      clients: 0,
      drivers: 0,
      interventions: 0
    };

    // 1. Supprimer les organisations de test (tous les patterns)
    console.log('📋 Étape 1: Suppression des organisations de test...');
    
    const patternsOrgs = [
      { pattern: 'TEST_%', method: 'ilike' },
      { pattern: 'TEST_PERMISSIONS_%', method: 'ilike' },
      { pattern: 'TEST_DIAGNOSTIC_%', method: 'ilike' },
      { pattern: 'TEST_TEMP_ORG_%', method: 'ilike' },
      { pattern: 'TEST_PERMISSION_CHECK_%', method: 'ilike' },
    ];

    let orgsSupprimees = 0;
    for (const { pattern } of patternsOrgs) {
      // Récupérer les IDs des organisations
      const { data: orgs, error: orgsError } = await supabase
        .from('organizations')
        .select('id')
        .ilike('name', pattern);

      if (!orgsError && orgs && orgs.length > 0) {
        // Supprimer d'abord les membres
        for (const org of orgs) {
          await supabase
            .from('organization_members')
            .delete()
            .eq('organization_id', org.id);
        }

        // Puis supprimer les organisations
        const { error: deleteError } = await supabase
          .from('organizations')
          .delete()
          .ilike('name', pattern);

        if (!deleteError) {
          orgsSupprimees += orgs.length;
        }
      }
    }

    // Supprimer aussi les organisations nommées "test" (minuscules)
    const { data: orgsTest, error: orgsTestError } = await supabase
      .from('organizations')
      .select('id, name, created_at')
      .ilike('name', 'test');

    if (!orgsTestError && orgsTest && orgsTest.length > 0) {
      // Filtrer celles créées récemment (30 jours)
      const recentTestOrgs = orgsTest.filter(org => {
        const created = new Date(org.created_at);
        const now = new Date();
        const daysDiff = (now - created) / (1000 * 60 * 60 * 24);
        return daysDiff <= 30;
      });

      if (recentTestOrgs.length > 0) {
        // Supprimer les membres
        for (const org of recentTestOrgs) {
          await supabase
            .from('organization_members')
            .delete()
            .eq('organization_id', org.id);
        }

        // Supprimer les organisations
        const { error: deleteError } = await supabase
          .from('organizations')
          .delete()
          .in('id', recentTestOrgs.map(o => o.id));

        if (!deleteError) {
          orgsSupprimees += recentTestOrgs.length;
        }
      }
    }

    details.organizations = orgsSupprimees;
    totalSupprime += orgsSupprimees;
    console.log(`   ✅ ${orgsSupprimees} organisation(s) supprimée(s)\n`);

    // 2. Supprimer les notes de test
    console.log('📋 Étape 2: Suppression des notes de test...');
    
    const patternsNotes = [
      { pattern: 'TEST_%' },
      { pattern: 'TEST_DELETE_%' },
      { pattern: 'TEST_DIAGNOSTIC_%' },
    ];

    let notesSupprimees = 0;
    for (const { pattern } of patternsNotes) {
      const { data: notes, error: notesError } = await supabase
        .from('notes')
        .select('id')
        .ilike('title', pattern);

      if (!notesError && notes && notes.length > 0) {
        const { error: deleteError } = await supabase
          .from('notes')
          .delete()
          .ilike('title', pattern);

        if (!deleteError) {
          notesSupprimees += notes.length;
        }
      }
    }

    details.notes = notesSupprimees;
    totalSupprime += notesSupprimees;
    console.log(`   ✅ ${notesSupprimees} note(s) supprimée(s)\n`);

    // 3. Supprimer les véhicules de test
    console.log('📋 Étape 3: Suppression des véhicules de test...');
    
    const patternsVehicles = [
      { pattern: 'TEST_%' },
      { pattern: 'TEST_TEMP_%' },
      { pattern: 'TEST_TEMP_MODIFIED_%' },
    ];

    let vehiclesSupprimes = 0;
    for (const { pattern } of patternsVehicles) {
      const { data: vehicles, error: vehiclesError } = await supabase
        .from('vehicles')
        .select('id')
        .ilike('immatriculation', pattern);

      if (!vehiclesError && vehicles && vehicles.length > 0) {
        const { error: deleteError } = await supabase
          .from('vehicles')
          .delete()
          .ilike('immatriculation', pattern);

        if (!deleteError) {
          vehiclesSupprimes += vehicles.length;
        }
      }
    }

    details.vehicles = vehiclesSupprimes;
    totalSupprime += vehiclesSupprimes;
    console.log(`   ✅ ${vehiclesSupprimes} véhicule(s) supprimé(s)\n`);

    // Résumé final
    console.log('📊 RÉSUMÉ FINAL:');
    console.log(`   ✅ Total données supprimées: ${totalSupprime}`);
    console.log(`      - Organisations: ${details.organizations}`);
    console.log(`      - Notes: ${details.notes}`);
    console.log(`      - Véhicules: ${details.vehicles}`);
    console.log(`      - Clients: ${details.clients}`);
    console.log(`      - Chauffeurs: ${details.drivers}`);
    console.log(`      - Interventions: ${details.interventions}`);
    console.log('');

    if (totalSupprime > 0) {
      console.log('✅ NETTOYAGE RÉUSSI!');
      console.log(`   ${totalSupprime} donnée(s) de test supprimée(s) directement via service_role.\n`);
    } else {
      console.log('⚠️  Aucune donnée de test supprimée.');
      console.log('   Les données peuvent ne pas correspondre aux patterns,');
      console.log('   ou avoir déjà été supprimées.\n');
    }

  } catch (error) {
    console.error('❌ Erreur:', error.message);
    if (error.stack) {
      console.error('Stack:', error.stack);
    }
    process.exit(1);
  }
}

supprimerToutesDonneesTest();
