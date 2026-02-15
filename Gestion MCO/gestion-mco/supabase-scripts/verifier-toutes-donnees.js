// Script pour vérifier TOUTES les données (pas seulement les patterns TEST_)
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

// Client avec anon (soumis à RLS)
const supabaseAnon = createClient(supabaseUrl, anonKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function verifierToutesDonnees() {
  console.log('🔍 VÉRIFICATION COMPLÈTE DES DONNÉES\n');
  console.log('='.repeat(70));
  console.log('');

  try {
    // Vérifier TOUTES les organisations (pas seulement TEST_)
    console.log('📋 TOUTES les organisations (service_role):');
    const { data: allOrgsAdmin, error: orgsAdminError } = await supabaseAdmin
      .from('organizations')
      .select('id, name, created_at, is_deleted')
      .order('created_at', { ascending: false })
      .limit(20);

    if (orgsAdminError) {
      console.error('❌ Erreur:', orgsAdminError.message);
    } else {
      console.log(`   Total: ${allOrgsAdmin?.length || 0} organisation(s)`);
      allOrgsAdmin?.forEach((org, index) => {
        const isTest = org.name?.toUpperCase().includes('TEST');
        console.log(`   ${index + 1}. ${org.name} ${isTest ? '🔴 TEST' : ''} (${org.id.substring(0, 8)}...)`);
      });
    }
    console.log('');

    // Vérifier TOUTES les notes
    console.log('📋 TOUTES les notes (service_role):');
    const { data: allNotesAdmin, error: notesAdminError } = await supabaseAdmin
      .from('notes')
      .select('id, title, organization_id, created_at')
      .order('created_at', { ascending: false })
      .limit(20);

    if (notesAdminError) {
      console.error('❌ Erreur:', notesAdminError.message);
    } else {
      console.log(`   Total: ${allNotesAdmin?.length || 0} note(s)`);
      allNotesAdmin?.forEach((note, index) => {
        const isTest = note.title?.toUpperCase().includes('TEST');
        console.log(`   ${index + 1}. ${note.title} ${isTest ? '🔴 TEST' : ''} (${note.id.substring(0, 8)}...)`);
      });
    }
    console.log('');

    // Vérifier avec anon key (comme le DiagnosticCenter)
    console.log('📋 Organisations visibles avec clé anon (RLS actif):');
    const { data: orgsAnon, error: orgsAnonError } = await supabaseAnon
      .from('organizations')
      .select('id, name')
      .ilike('name', 'TEST_%')
      .limit(10);

    if (orgsAnonError) {
      console.error('❌ Erreur:', orgsAnonError.message);
    } else {
      console.log(`   Trouvé: ${orgsAnon?.length || 0} organisation(s) avec pattern TEST_%`);
      orgsAnon?.forEach((org, index) => {
        console.log(`   ${index + 1}. ${org.name} (${org.id.substring(0, 8)}...)`);
      });
    }
    console.log('');

    console.log('📋 Notes visibles avec clé anon (RLS actif):');
    const { data: notesAnon, error: notesAnonError } = await supabaseAnon
      .from('notes')
      .select('id, title, organization_id')
      .ilike('title', 'TEST_%')
      .limit(10);

    if (notesAnonError) {
      console.error('❌ Erreur:', notesAnonError.message);
    } else {
      console.log(`   Trouvé: ${notesAnon?.length || 0} note(s) avec pattern TEST_%`);
      notesAnon?.forEach((note, index) => {
        console.log(`   ${index + 1}. ${note.title} (${note.id.substring(0, 8)}...)`);
      });
    }
    console.log('');

    // Résumé
    console.log('📊 RÉSUMÉ:');
    console.log(`   Organisations (service_role): ${allOrgsAdmin?.length || 0}`);
    console.log(`   Organisations TEST_ (anon): ${orgsAnon?.length || 0}`);
    console.log(`   Notes (service_role): ${allNotesAdmin?.length || 0}`);
    console.log(`   Notes TEST_ (anon): ${notesAnon?.length || 0}`);
    console.log('');

    if ((orgsAnon?.length || 0) > 0 || (notesAnon?.length || 0) > 0) {
      console.log('⚠️  Des données de test sont visibles avec RLS mais pas avec service_role.');
      console.log('   Cela peut indiquer que les données sont dans des organisations spécifiques.');
      console.log('   La fonction RPC cleanup_test_data() devrait les supprimer.\n');
    } else {
      console.log('✅ Aucune donnée de test trouvée avec les deux méthodes.\n');
    }

  } catch (error) {
    console.error('❌ Erreur:', error.message);
    if (error.stack) {
      console.error('Stack:', error.stack);
    }
    process.exit(1);
  }
}

verifierToutesDonnees();
