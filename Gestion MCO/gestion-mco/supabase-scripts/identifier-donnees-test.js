// Script pour identifier précisément les données de test signalées par DiagnosticCenter
// Compare ce que voit service_role vs ce que voit l'utilisateur avec RLS

const { createClient } = require('@supabase/supabase-js');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://pqfatdcrzmvqlolnmxkb.supabase.co';
const serviceRoleKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY;
const anonKey = process.env.VITE_SUPABASE_ANON_KEY;

// Client avec service_role (contourne RLS)
const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

// Client avec anon (soumis à RLS) - comme DiagnosticCenter
const supabaseAnon = createClient(supabaseUrl, anonKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function identifierDonneesTest() {
  console.log('🔍 IDENTIFICATION PRÉCISE DES DONNÉES DE TEST\n');
  console.log('='.repeat(70));
  console.log('');

  try {
    // Méthode exacte du DiagnosticCenter pour les organisations
    console.log('📋 Organisations de test (méthode DiagnosticCenter):');
    
    const { data: testOrgs1 } = await supabaseAnon.from('organizations').select('id, name, created_at').ilike('name', 'TEST_%');
    const { data: testOrgs2 } = await supabaseAnon.from('organizations').select('id, name, created_at').ilike('name', 'TEST_PERMISSIONS_%');
    const { data: testOrgs3 } = await supabaseAnon.from('organizations').select('id, name, created_at').ilike('name', 'TEST_DIAGNOSTIC_%');
    const { data: testOrgs4 } = await supabaseAnon.from('organizations').select('id, name, created_at').ilike('name', 'TEST_TEMP_ORG_%');
    const { data: testOrgs5 } = await supabaseAnon.from('organizations').select('id, name, created_at').ilike('name', 'TEST_PERMISSION_CHECK_%');
    
    const allTestOrgs = [
      ...(testOrgs1 || []),
      ...(testOrgs2 || []),
      ...(testOrgs3 || []),
      ...(testOrgs4 || []),
      ...(testOrgs5 || [])
    ];
    const uniqueTestOrgs = Array.from(new Map(allTestOrgs.map(org => [org.id, org])).values());
    
    console.log(`   Trouvé: ${uniqueTestOrgs.length} organisation(s) avec clé anon (RLS actif)`);
    uniqueTestOrgs.forEach((org, index) => {
      console.log(`   ${index + 1}. "${org.name}" (ID: ${org.id}, Créée: ${new Date(org.created_at).toLocaleString('fr-FR')})`);
    });
    console.log('');

    // Vérifier avec service_role
    console.log('📋 Vérification avec service_role (contourne RLS):');
    if (uniqueTestOrgs.length > 0) {
      for (const org of uniqueTestOrgs) {
        const { data: orgAdmin, error: orgAdminError } = await supabaseAdmin
          .from('organizations')
          .select('id, name')
          .eq('id', org.id)
          .single();
        
        if (orgAdminError) {
          console.log(`   ⚠️  Organisation "${org.name}" (${org.id.substring(0, 8)}...) : NON VISIBLE avec service_role`);
          console.log(`      Erreur: ${orgAdminError.message}`);
        } else {
          console.log(`   ✅ Organisation "${org.name}" (${org.id.substring(0, 8)}...) : VISIBLE avec service_role`);
        }
      }
    }
    console.log('');

    // Notes de test (méthode DiagnosticCenter)
    console.log('📋 Notes de test (méthode DiagnosticCenter):');
    const { data: testNotes, error: notesError } = await supabaseAnon
      .from('notes')
      .select('id, title, organization_id, created_at')
      .ilike('title', 'TEST_%');

    if (notesError) {
      console.error('❌ Erreur:', notesError.message);
    } else {
      console.log(`   Trouvé: ${testNotes?.length || 0} note(s) avec clé anon (RLS actif)`);
      testNotes?.forEach((note, index) => {
        console.log(`   ${index + 1}. "${note.title}" (ID: ${note.id}, Org: ${note.organization_id || 'null'})`);
      });
    }
    console.log('');

    // Vérifier avec service_role
    console.log('📋 Vérification avec service_role (contourne RLS):');
    if (testNotes && testNotes.length > 0) {
      for (const note of testNotes) {
        const { data: noteAdmin, error: noteAdminError } = await supabaseAdmin
          .from('notes')
          .select('id, title')
          .eq('id', note.id)
          .single();
        
        if (noteAdminError) {
          console.log(`   ⚠️  Note "${note.title}" (${note.id.substring(0, 8)}...) : NON VISIBLE avec service_role`);
          console.log(`      Erreur: ${noteAdminError.message}`);
        } else {
          console.log(`   ✅ Note "${note.title}" (${note.id.substring(0, 8)}...) : VISIBLE avec service_role`);
        }
      }
    }
    console.log('');

    // Résumé
    const total = uniqueTestOrgs.length + (testNotes?.length || 0);
    console.log('📊 RÉSUMÉ:');
    console.log(`   Total données de test (anon/RLS): ${total}`);
    console.log(`   - Organisations: ${uniqueTestOrgs.length}`);
    console.log(`   - Notes: ${testNotes?.length || 0}`);
    console.log('');

    if (total > 0) {
      console.log('💡 ANALYSE:');
      console.log('   Si les données sont visibles avec anon mais pas avec service_role,');
      console.log('   cela indique un problème de permissions ou de schéma.');
      console.log('   La fonction RPC devrait pouvoir les supprimer car elle utilise SECURITY DEFINER.');
      console.log('');
      console.log('🔧 SOLUTION:');
      console.log('   1. Vérifiez que la fonction RPC est bien mise à jour');
      console.log('   2. Exécutez: node supabase-scripts/forcer-nettoyage-complet.js');
      console.log('   3. Si toujours 0, vérifiez les patterns dans cleanup-test-data-rpc.sql\n');
    } else {
      console.log('✅ Aucune donnée de test trouvée avec la méthode DiagnosticCenter.\n');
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
