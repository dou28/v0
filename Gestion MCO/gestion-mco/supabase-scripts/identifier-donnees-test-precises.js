// Script pour identifier PRÉCISÉMENT les données de test détectées par le DiagnosticCenter
// Utilise la même logique que le DiagnosticCenter (requêtes avec RLS)

const { createClient } = require('@supabase/supabase-js');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://pqfatdcrzmvqlolnmxkb.supabase.co';
const anonKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!anonKey) {
  console.error('❌ Erreur: VITE_SUPABASE_ANON_KEY non définie dans .env');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, anonKey);

async function identifierDonneesTest() {
  console.log('🔍 IDENTIFICATION PRÉCISE DES DONNÉES DE TEST\n');
  console.log('='.repeat(70));
  console.log('');

  try {
    // 1. Organisations de test (même logique que DiagnosticCenter)
    console.log('📋 Étape 1: Recherche des organisations de test...');
    
    const patternsOrgs = [
      'TEST_%',
      'TEST_PERMISSIONS_%',
      'TEST_DIAGNOSTIC_%',
      'TEST_TEMP_ORG_%',
      'TEST_PERMISSION_CHECK_%',
    ];

    const allTestOrgs = [];
    for (const pattern of patternsOrgs) {
      const { data, error } = await supabase
        .from('organizations')
        .select('id, name, created_at')
        .ilike('name', pattern);

      if (!error && data && data.length > 0) {
        console.log(`   Pattern "${pattern}": ${data.length} organisation(s) trouvée(s)`);
        data.forEach(org => {
          console.log(`      - "${org.name}" (ID: ${org.id.substring(0, 8)}..., créée: ${org.created_at})`);
        });
        allTestOrgs.push(...data);
      }
    }

    const uniqueTestOrgs = Array.from(new Map(allTestOrgs.map(org => [org.id, org])).values());
    console.log(`\n   ✅ Total: ${uniqueTestOrgs.length} organisation(s) de test unique(s)\n`);

    // 2. Notes de test (même logique que DiagnosticCenter)
    console.log('📋 Étape 2: Recherche des notes de test...');
    
    const { data: testNotes, error: notesError } = await supabase
      .from('notes')
      .select('id, title, organization_id, created_at')
      .ilike('title', 'TEST_%');

    if (!notesError && testNotes && testNotes.length > 0) {
      console.log(`   Pattern "TEST_%": ${testNotes.length} note(s) trouvée(s)`);
      testNotes.forEach(note => {
        console.log(`      - "${note.title}" (ID: ${note.id.substring(0, 8)}..., org: ${note.organization_id ? note.organization_id.substring(0, 8) : 'N/A'}, créée: ${note.created_at})`);
      });
    } else {
      console.log('   Aucune note de test trouvée');
    }
    console.log('');

    // 3. Vérifier aussi les patterns élargis (ceux de la fonction RPC)
    console.log('📋 Étape 3: Recherche avec patterns élargis (fonction RPC)...');
    
    // Organisations nommées "test" (créées récemment)
    const { data: orgsTest, error: orgsTestError } = await supabase
      .from('organizations')
      .select('id, name, created_at')
      .ilike('name', 'test');

    if (!orgsTestError && orgsTest && orgsTest.length > 0) {
      const now = new Date();
      const recentTestOrgs = orgsTest.filter(org => {
        const created = new Date(org.created_at);
        const daysDiff = (now.getTime() - created.getTime()) / (1000 * 60 * 60 * 24);
        return daysDiff <= 30;
      });

      if (recentTestOrgs.length > 0) {
        console.log(`   Pattern "test" (récentes): ${recentTestOrgs.length} organisation(s) trouvée(s)`);
        recentTestOrgs.forEach(org => {
          console.log(`      - "${org.name}" (ID: ${org.id.substring(0, 8)}..., créée: ${org.created_at})`);
        });
      }
    }

    // Organisations contenant "test" (créées récemment)
    const { data: allOrgs, error: allOrgsError } = await supabase
      .from('organizations')
      .select('id, name, created_at');

    if (!allOrgsError && allOrgs) {
      const now = new Date();
      const orgsWithTest = allOrgs.filter(org => {
        const nameLower = org.name?.toLowerCase() || '';
        if (!nameLower.includes('test')) return false;
        const created = new Date(org.created_at);
        const daysDiff = (now.getTime() - created.getTime()) / (1000 * 60 * 60 * 24);
        return daysDiff <= 7;
      });

      if (orgsWithTest.length > 0) {
        console.log(`   Pattern "%test%" (récentes): ${orgsWithTest.length} organisation(s) trouvée(s)`);
        orgsWithTest.forEach(org => {
          console.log(`      - "${org.name}" (ID: ${org.id.substring(0, 8)}..., créée: ${org.created_at})`);
        });
      }
    }

    // Notes contenant "test" (créées récemment)
    const { data: allNotes, error: allNotesError } = await supabase
      .from('notes')
      .select('id, title, organization_id, created_at');

    if (!allNotesError && allNotes) {
      const now = new Date();
      const notesWithTest = allNotes.filter(note => {
        const titleLower = note.title?.toLowerCase() || '';
        if (!titleLower.includes('test')) return false;
        const created = new Date(note.created_at);
        const daysDiff = (now.getTime() - created.getTime()) / (1000 * 60 * 60 * 24);
        return daysDiff <= 7;
      });

      if (notesWithTest.length > 0) {
        console.log(`   Pattern "%test%" (récentes): ${notesWithTest.length} note(s) trouvée(s)`);
        notesWithTest.forEach(note => {
          console.log(`      - "${note.title}" (ID: ${note.id.substring(0, 8)}..., org: ${note.organization_id ? note.organization_id.substring(0, 8) : 'N/A'}, créée: ${note.created_at})`);
        });
      }
    }
    console.log('');

    // Résumé final
    console.log('📊 RÉSUMÉ:');
    console.log(`   Organisations de test (patterns exacts): ${uniqueTestOrgs.length}`);
    console.log(`   Notes de test (pattern TEST_%): ${testNotes?.length || 0}`);
    console.log(`   Total détecté par DiagnosticCenter: ${uniqueTestOrgs.length + (testNotes?.length || 0)}`);
    console.log('');

    if (uniqueTestOrgs.length + (testNotes?.length || 0) > 0) {
      console.log('💡 Ces données sont visibles via RLS mais peuvent ne pas être supprimées');
      console.log('   par la fonction RPC si leurs noms ne correspondent pas exactement aux patterns.');
      console.log('');
      console.log('🔧 SOLUTION:');
      console.log('   1. Vérifiez les noms exacts ci-dessus');
      console.log('   2. Si les noms ne correspondent pas aux patterns, mettez à jour la fonction RPC');
      console.log('   3. Ou supprimez-les manuellement via le dashboard Supabase');
    } else {
      console.log('✅ Aucune donnée de test détectée !');
    }

  } catch (error) {
    console.error('❌ Erreur:', error.message);
    if (error.stack) {
      console.error('Stack:', error.stack);
    }
    process.exit(1);
  }
}

identifierDonneesTest();
