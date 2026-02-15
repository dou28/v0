// Script pour identifier TOUTES les données de test (avec service_role pour contourner RLS)
// Compare avec ce que voit le DiagnosticCenter (avec RLS)

const { createClient } = require('@supabase/supabase-js');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://pqfatdcrzmvqlolnmxkb.supabase.co';
const anonKey = process.env.VITE_SUPABASE_ANON_KEY;
const serviceRoleKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY;

if (!anonKey || !serviceRoleKey) {
  console.error('❌ Erreur: Clés Supabase manquantes dans .env');
  process.exit(1);
}

const supabaseAnon = createClient(supabaseUrl, anonKey);
const supabaseService = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

async function identifierToutesDonneesTest() {
  console.log('🔍 IDENTIFICATION COMPLÈTE DES DONNÉES DE TEST\n');
  console.log('='.repeat(70));
  console.log('');

  try {
    // 1. Organisations avec ANON (ce que voit le DiagnosticCenter)
    console.log('📋 Étape 1: Organisations de test (ANON - ce que voit DiagnosticCenter)...');
    
    const patternsOrgs = [
      'TEST_%',
      'TEST_PERMISSIONS_%',
      'TEST_DIAGNOSTIC_%',
      'TEST_TEMP_ORG_%',
      'TEST_PERMISSION_CHECK_%',
    ];

    const allTestOrgsAnon = [];
    for (const pattern of patternsOrgs) {
      const { data, error } = await supabaseAnon
        .from('organizations')
        .select('id, name, created_at')
        .ilike('name', pattern);

      if (!error && data && data.length > 0) {
        allTestOrgsAnon.push(...data);
      }
    }

    const uniqueTestOrgsAnon = Array.from(new Map(allTestOrgsAnon.map(org => [org.id, org])).values());
    console.log(`   ANON: ${uniqueTestOrgsAnon.length} organisation(s) trouvée(s)`);
    uniqueTestOrgsAnon.forEach(org => {
      console.log(`      - "${org.name}" (ID: ${org.id.substring(0, 8)}...)`);
    });

    // Organisations avec SERVICE_ROLE (toutes les données)
    console.log('\n📋 Étape 2: Organisations de test (SERVICE_ROLE - toutes les données)...');
    
    const allTestOrgsService = [];
    for (const pattern of patternsOrgs) {
      const { data, error } = await supabaseService
        .from('organizations')
        .select('id, name, created_at')
        .ilike('name', pattern);

      if (!error && data && data.length > 0) {
        allTestOrgsService.push(...data);
      }
    }

    const uniqueTestOrgsService = Array.from(new Map(allTestOrgsService.map(org => [org.id, org])).values());
    console.log(`   SERVICE_ROLE: ${uniqueTestOrgsService.length} organisation(s) trouvée(s)`);
    uniqueTestOrgsService.forEach(org => {
      console.log(`      - "${org.name}" (ID: ${org.id.substring(0, 8)}...)`);
    });

    // Différence
    const orgsOnlyInService = uniqueTestOrgsService.filter(org => 
      !uniqueTestOrgsAnon.some(anonOrg => anonOrg.id === org.id)
    );
    if (orgsOnlyInService.length > 0) {
      console.log(`\n   ⚠️ ${orgsOnlyInService.length} organisation(s) visible(s) uniquement avec SERVICE_ROLE (protégées par RLS)`);
      orgsOnlyInService.forEach(org => {
        console.log(`      - "${org.name}" (ID: ${org.id.substring(0, 8)}...)`);
      });
    }

    // 2. Notes avec ANON
    console.log('\n📋 Étape 3: Notes de test (ANON - ce que voit DiagnosticCenter)...');
    
    const { data: testNotesAnon, error: notesErrorAnon } = await supabaseAnon
      .from('notes')
      .select('id, title, organization_id, created_at')
      .ilike('title', 'TEST_%');

    console.log(`   ANON: ${testNotesAnon?.length || 0} note(s) trouvée(s)`);
    if (testNotesAnon && testNotesAnon.length > 0) {
      testNotesAnon.forEach(note => {
        console.log(`      - "${note.title}" (ID: ${note.id.substring(0, 8)}...)`);
      });
    }

    // Notes avec SERVICE_ROLE
    console.log('\n📋 Étape 4: Notes de test (SERVICE_ROLE - toutes les données)...');
    
    const { data: testNotesService, error: notesErrorService } = await supabaseService
      .from('notes')
      .select('id, title, organization_id, created_at')
      .ilike('title', 'TEST_%');

    console.log(`   SERVICE_ROLE: ${testNotesService?.length || 0} note(s) trouvée(s)`);
    if (testNotesService && testNotesService.length > 0) {
      testNotesService.forEach(note => {
        console.log(`      - "${note.title}" (ID: ${note.id.substring(0, 8)}...)`);
      });
    }

    // Différence
    const notesOnlyInService = (testNotesService || []).filter(note => 
      !(testNotesAnon || []).some(anonNote => anonNote.id === note.id)
    );
    if (notesOnlyInService.length > 0) {
      console.log(`\n   ⚠️ ${notesOnlyInService.length} note(s) visible(s) uniquement avec SERVICE_ROLE (protégées par RLS)`);
      notesOnlyInService.forEach(note => {
        console.log(`      - "${note.title}" (ID: ${note.id.substring(0, 8)}...)`);
      });
    }

    // Résumé final
    console.log('\n📊 RÉSUMÉ FINAL:');
    console.log(`   Organisations (ANON): ${uniqueTestOrgsAnon.length}`);
    console.log(`   Organisations (SERVICE_ROLE): ${uniqueTestOrgsService.length}`);
    console.log(`   Notes (ANON): ${testNotesAnon?.length || 0}`);
    console.log(`   Notes (SERVICE_ROLE): ${testNotesService?.length || 0}`);
    console.log(`   Total détecté par DiagnosticCenter: ${uniqueTestOrgsAnon.length + (testNotesAnon?.length || 0)}`);
    console.log('');

    if (uniqueTestOrgsAnon.length + (testNotesAnon?.length || 0) > 0) {
      console.log('💡 Le DiagnosticCenter devrait voir ces données.');
      console.log('   Si le DiagnosticCenter en détecte 4 mais ce script n\'en trouve pas,');
      console.log('   il y a peut-être un problème de cache ou de session.');
    } else {
      console.log('✅ Aucune donnée de test détectée avec ANON.');
      console.log('   Le DiagnosticCenter ne devrait pas en détecter non plus.');
      console.log('   Si c\'est le cas, rafraîchissez la page ou relancez l\'analyse.');
    }

  } catch (error) {
    console.error('❌ Erreur:', error.message);
    if (error.stack) {
      console.error('Stack:', error.stack);
    }
    process.exit(1);
  }
}

identifierToutesDonneesTest();
