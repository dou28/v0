// Script pour forcer le nettoyage complet via la fonction RPC
// Utilise la clé service_role pour contourner RLS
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

async function forcerNettoyageComplet() {
  console.log('🚀 NETTOYAGE COMPLET FORCÉ (Règle d\'Autonomie)\n');
  console.log('='.repeat(70));
  console.log('');

  try {
    // Étape 1: Vérifier la connexion
    console.log('📋 Étape 1: Vérification de la connexion Supabase...');
    const { data: connectionTest, error: connectionError } = await supabase
      .from('organizations')
      .select('id')
      .limit(1);

    if (connectionError) {
      throw new Error(`Erreur de connexion: ${connectionError.message}`);
    }
    console.log('✅ Connexion Supabase OK\n');

    // Étape 2: Exécuter la fonction RPC (contourne RLS)
    console.log('📋 Étape 2: Exécution de la fonction RPC cleanup_test_data()...');
    console.log('   (Utilise SECURITY DEFINER pour contourner toutes les restrictions RLS)\n');
    
    const { data: rpcResult, error: rpcError } = await supabase.rpc('cleanup_test_data');

    if (rpcError) {
      if (rpcError.message.includes('function') && (rpcError.message.includes('does not exist') || rpcError.code === '42883')) {
        console.log('❌ La fonction RPC cleanup_test_data() n\'existe pas encore.\n');
        console.log('📝 CRÉATION DE LA FONCTION REQUISE:');
        console.log('1. Allez sur: https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/sql/new');
        console.log('2. Copiez le contenu de: supabase-scripts/cleanup-test-data-rpc.sql');
        console.log('3. Collez et cliquez sur "Run"\n');
        return;
      }
      throw rpcError;
    }

    // La fonction a été exécutée
    console.log('✅ Fonction RPC exécutée avec succès!\n');
    console.log('📊 RÉSULTAT DU NETTOYAGE:');
    console.log(JSON.stringify(rpcResult, null, 2));
    console.log('');

    if (rpcResult && typeof rpcResult === 'object') {
      const cleaned = rpcResult.cleaned || 0;
      const errors = rpcResult.errors || [];
      const summary = rpcResult.summary || 'Nettoyage terminé';
      const details = rpcResult.details || {};

      console.log('📈 STATISTIQUES DÉTAILLÉES:');
      console.log(`   ✅ Données nettoyées: ${cleaned}`);
      if (details.organizations) console.log(`      - Organisations: ${details.organizations}`);
      if (details.notes) console.log(`      - Notes: ${details.notes}`);
      if (details.vehicles) console.log(`      - Véhicules: ${details.vehicles}`);
      if (details.clients) console.log(`      - Clients: ${details.clients}`);
      if (details.drivers) console.log(`      - Chauffeurs: ${details.drivers}`);
      if (details.interventions) console.log(`      - Interventions: ${details.interventions}`);
      
      if (errors.length > 0) {
        console.log(`\n   ⚠️  Erreurs: ${errors.length}`);
        errors.forEach((err, index) => {
          console.log(`      ${index + 1}. ${err}`);
        });
      }
      
      console.log(`\n   📝 Résumé: ${summary}`);
    }

    // Étape 3: Vérifier qu'il ne reste plus de données de test
    console.log('\n📋 Étape 3: Vérification post-nettoyage...');
    
    const { data: remainingOrgs } = await supabase
      .from('organizations')
      .select('id, name')
      .ilike('name', 'TEST_%')
      .limit(10);
    
    const { data: remainingNotes } = await supabase
      .from('notes')
      .select('id, title')
      .ilike('title', 'TEST_%')
      .limit(10);

    const remainingCount = (remainingOrgs?.length || 0) + (remainingNotes?.length || 0);

    if (remainingCount === 0) {
      console.log('✅ Aucune donnée de test restante! Base de données propre.\n');
    } else {
      console.log(`⚠️  ${remainingCount} donnée(s) de test encore présente(s):`);
      if (remainingOrgs && remainingOrgs.length > 0) {
        console.log(`   - ${remainingOrgs.length} organisation(s):`);
        remainingOrgs.forEach(org => {
          console.log(`     • ${org.name} (${org.id.substring(0, 8)}...)`);
        });
      }
      if (remainingNotes && remainingNotes.length > 0) {
        console.log(`   - ${remainingNotes.length} note(s):`);
        remainingNotes.forEach(note => {
          console.log(`     • ${note.title} (${note.id.substring(0, 8)}...)`);
        });
      }
      console.log('\n   💡 Ces données ne correspondent peut-être pas aux patterns dans la fonction RPC.');
      console.log('   Vérifiez le fichier cleanup-test-data-rpc.sql pour les patterns utilisés.\n');
    }

    console.log('✅ NETTOYAGE TERMINÉ!');
    console.log('   La fonction RPC a contourné toutes les restrictions RLS.\n');

  } catch (error) {
    console.error('❌ Erreur:', error.message);
    if (error.stack) {
      console.error('Stack:', error.stack);
    }
    process.exit(1);
  }
}

forcerNettoyageComplet();
