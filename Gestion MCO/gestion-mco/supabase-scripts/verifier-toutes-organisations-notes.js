// Script pour vérifier TOUTES les organisations et notes, pas seulement celles avec patterns TEST_
// Identifie les données qui pourraient être considérées comme "test"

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

async function verifierToutesDonnees() {
  console.log('🔍 VÉRIFICATION COMPLÈTE - TOUTES LES DONNÉES\n');
  console.log('='.repeat(70));
  console.log('');

  try {
    // Toutes les organisations
    console.log('📋 TOUTES les organisations (service_role):');
    const { data: allOrgs, error: orgsError } = await supabase
      .from('organizations')
      .select('id, name, created_at, is_deleted')
      .order('created_at', { ascending: false });

    if (orgsError) {
      console.error('❌ Erreur:', orgsError.message);
    } else {
      console.log(`   Total: ${allOrgs?.length || 0} organisation(s)`);
      
      // Identifier celles qui pourraient être des tests
      const potentialTestOrgs = allOrgs?.filter(org => {
        const nameLower = org.name?.toLowerCase() || '';
        return nameLower.includes('test') || 
               nameLower.startsWith('test') ||
               nameLower === 'test';
      }) || [];

      if (potentialTestOrgs.length > 0) {
        console.log(`\n   🔴 Organisations potentiellement de test: ${potentialTestOrgs.length}`);
        potentialTestOrgs.forEach((org, index) => {
          const isDeleted = org.is_deleted ? ' (supprimée)' : '';
          console.log(`   ${index + 1}. "${org.name}" (ID: ${org.id.substring(0, 8)}..., Créée: ${new Date(org.created_at).toLocaleString('fr-FR')})${isDeleted}`);
        });
      } else {
        console.log('   ✅ Aucune organisation de test identifiée');
      }
    }
    console.log('');

    // Toutes les notes
    console.log('📋 TOUTES les notes (service_role):');
    const { data: allNotes, error: notesError } = await supabase
      .from('notes')
      .select('id, title, organization_id, created_at')
      .order('created_at', { ascending: false })
      .limit(50);

    if (notesError) {
      console.error('❌ Erreur:', notesError.message);
    } else {
      console.log(`   Total (50 premières): ${allNotes?.length || 0} note(s)`);
      
      // Identifier celles qui pourraient être des tests
      const potentialTestNotes = allNotes?.filter(note => {
        const titleLower = note.title?.toLowerCase() || '';
        return titleLower.includes('test') || 
               titleLower.startsWith('test');
      }) || [];

      if (potentialTestNotes.length > 0) {
        console.log(`\n   🔴 Notes potentiellement de test: ${potentialTestNotes.length}`);
        potentialTestNotes.forEach((note, index) => {
          console.log(`   ${index + 1}. "${note.title}" (ID: ${note.id.substring(0, 8)}..., Org: ${note.organization_id || 'null'})`);
        });
      } else {
        console.log('   ✅ Aucune note de test identifiée');
      }
    }
    console.log('');

    // Résumé
    const testOrgsCount = allOrgs?.filter(org => {
      const nameLower = org.name?.toLowerCase() || '';
      return nameLower.includes('test') || nameLower.startsWith('test') || nameLower === 'test';
    }).length || 0;
    
    const testNotesCount = allNotes?.filter(note => {
      const titleLower = note.title?.toLowerCase() || '';
      return titleLower.includes('test') || titleLower.startsWith('test');
    }).length || 0;

    console.log('📊 RÉSUMÉ:');
    console.log(`   Organisations potentiellement de test: ${testOrgsCount}`);
    console.log(`   Notes potentiellement de test: ${testNotesCount}`);
    console.log(`   Total: ${testOrgsCount + testNotesCount}`);
    console.log('');

    if (testOrgsCount + testNotesCount > 0) {
      console.log('💡 RECOMMANDATION:');
      console.log('   Mettez à jour la fonction RPC pour inclure ces patterns supplémentaires.');
      console.log('   Ou supprimez manuellement ces données via le dashboard Supabase.\n');
    } else {
      console.log('✅ Aucune donnée de test identifiée dans la base de données.\n');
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
